import { useCallback, useMemo, useState } from "react";
import { Tree } from "react-arborist";
import type { NodeRendererProps } from "react-arborist";
import {
  File,
  FileCode,
  FileJson,
  FileText,
  Folder,
  Pencil,
  Check,
  X,
  Search,
  RotateCcw,
  ChevronRight,
  ChevronDown,
} from "lucide-react";

type OnCreateArgs = { parentId: string | null; index: number; type?: string };
type OnRenameArgs = { id: string; name: string };
type OnMoveArgs = { dragIds: string[]; parentId: string | null; index: number };
type OnDeleteArgs = { ids: string[] };
type OnSelectArgs = { ids: string[] };

type FileNode = {
  id: string;
  name: string;
  children?: FileNode[];
  icon?: React.ReactNode;
};

const initialTreeData: FileNode[] = [
  {
    id: "1",
    name: "domain-a",
    icon: <Folder size={16} />,
    children: [
      { id: "1-1", name: "index.ts", icon: <FileCode size={16} /> },
      { id: "1-2", name: "utils.ts", icon: <FileCode size={16} /> },
      {
        id: "1-3",
        name: "assets",
        icon: <Folder size={16} />,
        children: [
          { id: "1-3-1", name: "logo.svg", icon: <File size={16} /> },
          { id: "1-3-2", name: "theme.css", icon: <File size={16} /> },
        ],
      },
    ],
  },
  {
    id: "2",
    name: "domain-b",
    icon: <Folder size={16} />,
    children: [
      { id: "2-1", name: "schema.json", icon: <FileJson size={16} /> },
      { id: "2-2", name: "README.md", icon: <FileText size={16} /> },
      { id: "2-3", name: "App.tsx", icon: <FileCode size={16} /> },
    ],
  },
];

function getIconByName(name: string, isFolder: boolean): React.ReactNode {
  if (isFolder) return <Folder size={16} />;
  const ext = name.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "js":
    case "jsx":
    case "ts":
    case "tsx":
      return <FileCode size={16} />;
    case "json":
      return <FileJson size={16} />;
    case "md":
    case "txt":
      return <FileText size={16} />;
    default:
      return <File size={16} />;
  }
}

function updateNodeName(
  nodes: FileNode[],
  id: string,
  nextName: string
): FileNode[] {
  return nodes.map((n) => {
    if (n.id === id) return { ...n, name: nextName };
    if (n.children)
      return { ...n, children: updateNodeName(n.children, id, nextName) };
    return n;
  });
}

function removeNodesByIds(nodes: FileNode[], ids: Set<string>): FileNode[] {
  const dfs = (arr: FileNode[]): FileNode[] => {
    const out: FileNode[] = [];
    for (const n of arr) {
      if (ids.has(n.id)) continue;
      if (n.children) {
        const nextChildren = dfs(n.children);
        out.push({ ...n, children: nextChildren });
      } else {
        out.push(n);
      }
    }
    return out;
  };
  return dfs(nodes);
}

function findNodeById(nodes: FileNode[], id: string): FileNode | null {
  for (const n of nodes) {
    if (n.id === id) return n;
    if (n.children) {
      const f = findNodeById(n.children, id);
      if (f) return f;
    }
  }
  return null;
}

function insertNode(
  nodes: FileNode[],
  parentId: string | null,
  index: number,
  nodeToInsert: FileNode
): FileNode[] {
  if (parentId === null) {
    const next = nodes.slice();
    next.splice(Math.max(0, Math.min(index, next.length)), 0, nodeToInsert);
    return next;
  }
  return nodes.map((n) => {
    if (n.id === parentId) {
      const children = (n.children ?? []).slice();
      children.splice(
        Math.max(0, Math.min(index, children.length)),
        0,
        nodeToInsert
      );
      return { ...n, children };
    }
    if (n.children)
      return {
        ...n,
        children: insertNode(n.children, parentId, index, nodeToInsert),
      };
    return n;
  });
}

function filterTreeByPredicate(
  nodes: FileNode[],
  predicate: (n: FileNode) => boolean
): FileNode[] {
  const dfs = (arr: FileNode[]): FileNode[] => {
    const result: FileNode[] = [];
    for (const n of arr) {
      const child = n.children ? dfs(n.children) : undefined;
      const selfMatch = predicate(n);
      if (selfMatch || (child && child.length > 0)) {
        result.push({ ...n, children: child });
      }
    }
    return result;
  };
  return dfs(nodes);
}

function collectDescendantIds(node: FileNode): string[] {
  const out: string[] = [node.id];
  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      out.push(...collectDescendantIds(child));
    }
  }
  return out;
}

function collectDescendantIdsById(all: FileNode[], id: string): string[] {
  const node = findNodeById(all, id);
  if (!node) return [];
  return collectDescendantIds(node);
}

export default function ReactArborist({
  onCreate,
  onRename,
  onMove,
  onDelete,
  onSelect,
}: {
  onCreate?: (args: OnCreateArgs) => void;
  onRename?: (args: OnRenameArgs) => void;
  onMove?: (args: OnMoveArgs) => void;
  onDelete?: (args: OnDeleteArgs) => void;
  onSelect?: (args: OnSelectArgs) => void;
}) {
  const [treeData, setTreeData] = useState<FileNode[]>(initialTreeData);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [keyword, setKeyword] = useState("");
  const [domain, setDomain] = useState<string | "all">("all");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());

  const domains = useMemo(
    () => treeData.map((n) => ({ id: n.id, name: n.name })),
    [treeData]
  );

  const filteredTree = useMemo(() => {
    const base =
      domain === "all" ? treeData : treeData.filter((n) => n.id === domain);
    if (!keyword.trim()) return base;
    const kw = keyword.trim().toLowerCase();
    return filterTreeByPredicate(base, (n) =>
      n.name.toLowerCase().includes(kw)
    );
  }, [treeData, keyword, domain]);

  const resetAll = useCallback(() => {
    setKeyword("");
    setDomain("all");
    setSelectedId(null);
    setHoveredId(null);
    setEditingId(null);
    setEditingName("");
    setCheckedIds(new Set());
  }, []);

  const handleRename = useCallback(
    ({ id, name }: OnRenameArgs) => {
      setTreeData((prev) => updateNodeName(prev, id, name.trim() || ""));
      onRename?.({ id, name });
    },
    [onRename]
  );

  const handleMove = useCallback(
    ({ dragIds, parentId, index }: OnMoveArgs) => {
      setTreeData((prev) => {
        // 1) pick nodes
        const picked: FileNode[] = [];
        for (const id of dragIds) {
          const node = findNodeById(prev, id);
          if (node) picked.push(node);
        }
        // 2) remove from original
        let next = removeNodesByIds(prev, new Set(dragIds));
        // 3) insert in order
        let cursor = index;
        for (const node of picked) {
          next = insertNode(next, parentId ?? null, cursor, node);
          cursor += 1;
        }
        return next;
      });
      onMove?.({ dragIds, parentId, index });
    },
    [onMove]
  );

  const handleDelete = useCallback(
    ({ ids }: OnDeleteArgs) => {
      setTreeData((prev) => removeNodesByIds(prev, new Set(ids)));
      onDelete?.({ ids });
    },
    [onDelete]
  );

  const handleCreate = useCallback(
    ({
      parentId,
      index,
      type,
    }: {
      parentId: string | null;
      index: number;
      type: "internal" | "leaf";
    }) => {
      const newId = `new-${Date.now()}`;
      const isFolder = type === "internal";
      const newNode: FileNode = {
        id: newId,
        name: isFolder ? "new-folder" : "new-file.ts",
        icon: isFolder ? <Folder size={16} /> : <FileCode size={16} />,
        children: isFolder ? [] : undefined,
      };
      setTreeData((prev) => insertNode(prev, parentId ?? null, index, newNode));
      onCreate?.({ parentId: parentId ?? null, index, type });
      setEditingId(newId);
      setEditingName(newNode.name);
      return { id: newId };
    },
    [onCreate]
  );

  const toggleCheck = useCallback(
    (id: string, isFolder: boolean) => {
      setCheckedIds((prev) => {
        const next = new Set(prev);
        const idsToToggle = isFolder
          ? collectDescendantIdsById(treeData, id)
          : [id];
        const hasUnchecked = idsToToggle.some((x) => !next.has(x));
        if (hasUnchecked) {
          for (const x of idsToToggle) next.add(x);
        } else {
          for (const x of idsToToggle) next.delete(x);
        }
        onSelect?.({ ids: Array.from(next) });
        return next;
      });
    },
    [treeData, onSelect]
  );

  const Node = ({ node, style, dragHandle }: NodeRendererProps<FileNode>) => {
    const isFolder =
      Array.isArray(node.data.children) && node.data.children.length > 0;
    const name: string = node.data.name as string;
    const icon = node.data.icon ?? getIconByName(name, isFolder);
    const isSelected = selectedId === node.id;
    const isHovered = hoveredId === node.id;
    const isEditing = editingId === node.id;

    // Checkbox state
    const descendantIds = isFolder
      ? collectDescendantIdsById(treeData, node.id)
      : [node.id];
    const selectedCount = descendantIds.filter((id) =>
      checkedIds.has(id)
    ).length;
    const isChecked =
      selectedCount > 0 && selectedCount === descendantIds.length;
    const isIndeterminate =
      selectedCount > 0 && selectedCount < descendantIds.length;

    return (
      <div
        style={style}
        ref={dragHandle}
        className={`flex items-center gap-2 px-2 py-1 rounded transition-colors ${
          isSelected || isHovered ? "bg-slate-100 dark:bg-slate-800" : ""
        }`}
        tabIndex={0}
        onMouseEnter={() => setHoveredId(node.id)}
        onMouseLeave={() => setHoveredId((id) => (id === node.id ? null : id))}
        onClick={() => setSelectedId(node.id)}
        onDoubleClick={() => {
          setEditingId(node.id);
          setEditingName(name);
        }}
        onKeyDown={(e) => {
          if (e.key === "F2") {
            e.preventDefault();
            setEditingId(node.id);
            setEditingName(name);
          }
        }}
      >
        {/* Switcher */}
        {!node.isLeaf ? (
          <button
            className="inline-flex items-center justify-center rounded p-0 hover:bg-slate-200 dark:hover:bg-slate-700"
            onClick={(e) => {
              e.stopPropagation();
              node.toggle();
            }}
            aria-label={node.isOpen ? "collapse" : "expand"}
          >
            {node.isOpen ? (
              <ChevronDown size={14} />
            ) : (
              <ChevronRight size={14} />
            )}
          </button>
        ) : (
          <span className="w-[14px]" />
        )}

        {/* Checkbox */}
        <input
          type="checkbox"
          className="w-4 h-4"
          checked={isChecked}
          ref={(el) => {
            if (el) el.indeterminate = isIndeterminate;
          }}
          onChange={(e) => {
            e.stopPropagation();
            toggleCheck(node.id, isFolder);
          }}
          onClick={(e) => e.stopPropagation()}
        />

        {/* Icon */}
        {icon}

        {/* Title / Editor */}
        {isEditing ? (
          <>
            <input
              autoFocus
              className="border rounded px-1 py-0.5 text-sm"
              value={editingName}
              onChange={(e) => setEditingName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleRename({ id: node.id, name: editingName });
                  setEditingId(null);
                }
                if (e.key === "Escape") {
                  setEditingId(null);
                  setEditingName("");
                }
              }}
              onClick={(e) => e.stopPropagation()}
              onBlur={() => {
                handleRename({ id: node.id, name: editingName });
                setEditingId(null);
              }}
            />
            <button
              className="inline-flex items-center justify-center rounded bg-emerald-600 text-white p-1"
              onClick={(e) => {
                e.stopPropagation();
                handleRename({ id: node.id, name: editingName });
                setEditingId(null);
              }}
              aria-label="confirm"
            >
              <Check size={14} />
            </button>
            <button
              className="inline-flex items-center justify-center rounded bg-slate-200 p-1"
              onClick={(e) => {
                e.stopPropagation();
                setEditingId(null);
                setEditingName("");
              }}
              aria-label="cancel"
            >
              <X size={14} />
            </button>
          </>
        ) : (
          <>
            <span className="text-sm">{name}</span>
            <button
              className="p-0 ml-auto inline-flex items-center justify-center rounded hover:bg-slate-200 dark:hover:bg-slate-700"
              onClick={(e) => {
                e.stopPropagation();
                setEditingId(node.id);
                setEditingName(name);
              }}
              aria-label="edit"
            >
              <Pencil size={14} />
            </button>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-2 w-full max-w-xl">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search
            className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400"
            size={16}
          />
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="파일명 검색"
            className="w-full pl-7 pr-2 py-1.5 rounded border text-sm"
          />
        </div>

        <select
          className="border rounded px-2 py-1 text-sm"
          value={domain}
          onChange={(e) => setDomain(e.target.value as string | "all")}
          aria-label="domain-filter"
        >
          <option value="all">All Domains</option>
          {domains.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>

        <button
          onClick={resetAll}
          className="inline-flex items-center gap-1 rounded border px-2 py-1 text-sm hover:bg-slate-50"
        >
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="h-[360px] overflow-auto rounded border p-1">
        <Tree
          data={filteredTree}
          openByDefault={false}
          width={600}
          height={344}
          indent={16}
          rowHeight={28}
          overscanCount={3}
          onMove={({ dragIds, parentId, index }) =>
            handleMove({ dragIds, parentId, index })
          }
          onRename={({ id, name }) => handleRename({ id, name })}
          onDelete={({ ids }) => handleDelete({ ids })}
          onCreate={({ parentId, index, type }) =>
            handleCreate({ parentId, index, type })
          }
        >
          {Node}
        </Tree>
      </div>
    </div>
  );
}
