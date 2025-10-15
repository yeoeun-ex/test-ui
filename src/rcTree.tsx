import { useCallback, useMemo, useState } from "react";
import Tree from "rc-tree";
import "rc-tree/assets/index.css";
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

type Key = string;

type RcNode = {
  key: React.Key;
  title?: React.ReactNode;
  children?: RcNode[];
  icon?: React.ReactNode;
};

type FileNode = {
  name: string;
  children?: FileNode[];
  key: Key;
  icon?: React.ReactNode;
};

const initialTreeData: FileNode[] = [
  {
    key: "1",
    name: "folder 1",
    icon: <Folder size={16} />,
    children: [
      { key: "1-1", name: "Node 1-1.js", icon: <FileCode size={16} /> },
      { key: "1-2", name: "Node 1-2.ts", icon: <FileCode size={16} /> },
      {
        key: "3",
        name: "folder 3",
        icon: <Folder size={16} />,
        children: [
          { key: "3-1", name: "Node 3-1.html", icon: <File size={16} /> },
          { key: "3-2", name: "Node 3-2.css", icon: <File size={16} /> },
        ],
      },
    ],
  },
  {
    key: "2",
    name: "folder 2",
    icon: <Folder size={16} />,
    children: [
      { key: "2-1", name: "Node 2-1.json", icon: <FileJson size={16} /> },
      { key: "2-2", name: "Node 2-2.tsx", icon: <FileCode size={16} /> },
    ],
  },
];

function mapToRcTree(nodes: FileNode[]): RcNode[] {
  return nodes.map((n) => ({
    key: String(n.key),
    title: n.name,
    icon: n.icon,
    children: n.children ? mapToRcTree(n.children) : undefined,
  }));
}

function findAllKeys(nodes: FileNode[]): Key[] {
  const out: Key[] = [];
  const walk = (arr: FileNode[]) => {
    for (const node of arr) {
      out.push(String(node.key));
      if (node.children) walk(node.children);
    }
  };
  walk(nodes);
  return out;
}

function updateNodeName(
  nodes: FileNode[],
  key: Key,
  nextName: string
): FileNode[] {
  return nodes.map((n) => {
    if (String(n.key) === String(key)) {
      return { ...n, name: nextName };
    }
    if (n.children) {
      return { ...n, children: updateNodeName(n.children, key, nextName) };
    }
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
    case "html":
    case "css":
      return <File size={16} />;
    default:
      return <File size={16} />;
  }
}

function getParentKeyMap(nodes: FileNode[]): Record<Key, Key | null> {
  const map: Record<Key, Key | null> = {};
  const walk = (arr: FileNode[], parent: Key | null) => {
    for (const n of arr) {
      map[String(n.key)] = parent;
      if (n.children) walk(n.children, n.key as Key);
    }
  };
  walk(nodes, null);
  return map;
}

export default function RCTree() {
  const [treeData, setTreeData] = useState<FileNode[]>(initialTreeData);
  const [expandedKeys, setExpandedKeys] = useState<Key[]>([]);
  const [selectedKeys, setSelectedKeys] = useState<Key[]>([]);
  const [hoveredKey, setHoveredKey] = useState<Key | null>(null);
  const [editingKey, setEditingKey] = useState<Key | null>(null);
  const [editingName, setEditingName] = useState("");
  const [keyword, setKeyword] = useState("");
  const [domain, setDomain] = useState<Key | "all">("all");
  const [checkedKeys, setCheckedKeys] = useState<Key[]>([]);

  const parentMap = useMemo(() => getParentKeyMap(treeData), [treeData]);

  const domains = useMemo(
    () => treeData.map((n) => ({ key: String(n.key), name: n.name })),
    [treeData]
  );

  const filteredTree = useMemo(() => {
    const base =
      domain === "all"
        ? treeData
        : treeData.filter((n) => String(n.key) === String(domain));
    if (!keyword.trim()) return base;
    const kw = keyword.trim().toLowerCase();
    return filterTreeByPredicate(base, (n) =>
      n.name.toLowerCase().includes(kw)
    );
  }, [treeData, keyword, domain]);

  const flattenedVisibleKeys = useMemo(
    () => findAllKeys(filteredTree),
    [filteredTree]
  );

  const ensureParentsExpanded = useCallback(
    (keys: Key[]) => {
      const set = new Set(expandedKeys);
      for (const key of keys) {
        let p = parentMap[String(key)];
        while (p) {
          set.add(String(p));
          p = parentMap[String(p)];
        }
      }
      setExpandedKeys(Array.from(set));
    },
    [expandedKeys, parentMap]
  );

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      setKeyword(value);
      if (value.trim()) {
        // Expand all parents of matched nodes to reveal results
        ensureParentsExpanded(flattenedVisibleKeys);
      }
    },
    [ensureParentsExpanded, flattenedVisibleKeys]
  );

  const handleDomainChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const v = e.target.value as Key | "all";
      setDomain(v);
      // collapse then expand selected domain for visibility
      if (v !== "all") {
        setExpandedKeys((prev) => Array.from(new Set([...prev, String(v)])));
      }
    },
    []
  );

  const resetAll = useCallback(() => {
    setKeyword("");
    setDomain("all");
    setSelectedKeys([]);
    setExpandedKeys([]);
    setHoveredKey(null);
    setEditingKey(null);
    setEditingName("");
    setCheckedKeys([]);
  }, []);

  const switcherIcon = (props: { expanded?: boolean; isLeaf?: boolean }) => {
    if (props.isLeaf) return null;
    return props.expanded ? (
      <ChevronDown size={14} />
    ) : (
      <ChevronRight size={14} />
    );
  };

  const titleRender = useCallback(
    (node: RcNode) => {
      const fileNode = node as unknown as FileNode;
      const isSelected = selectedKeys.includes(String(node.key));
      const isHovered = hoveredKey === node.key;
      const isEditing = editingKey === node.key;

      const name = (fileNode.name ?? String(node.title)) as string;
      const isFolder =
        Array.isArray(fileNode.children) && fileNode.children.length > 0;
      const icon = fileNode.icon ?? getIconByName(name, isFolder);

      if (isEditing) {
        return (
          <div
            className={`flex items-center gap-2 px-2 py-1 rounded ${
              isSelected ? "bg-sky-50 ring-1 ring-sky-300" : ""
            }`}
          >
            {icon}
            <input
              autoFocus
              className="border rounded px-1 py-0.5 text-sm"
              value={editingName}
              onChange={(e) => setEditingName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setTreeData((prev) =>
                    updateNodeName(
                      prev,
                      String(node.key),
                      editingName.trim() || name
                    )
                  );
                  setEditingKey(null);
                }
                if (e.key === "Escape") {
                  setEditingKey(null);
                  setEditingName("");
                }
              }}
            />
            <button
              className="inline-flex items-center justify-center rounded bg-emerald-600 text-white p-1"
              onClick={() => {
                setTreeData((prev) =>
                  updateNodeName(
                    prev,
                    String(node.key),
                    editingName.trim() || name
                  )
                );
                setEditingKey(null);
              }}
              aria-label="confirm"
            >
              <Check size={14} />
            </button>
            <button
              className="inline-flex items-center justify-center rounded bg-slate-200"
              onClick={() => {
                setEditingKey(null);
                setEditingName("");
              }}
              aria-label="cancel"
            >
              <X size={14} />
            </button>
          </div>
        );
      }

      // highlight keyword
      let display: React.ReactNode = name;
      if (keyword.trim()) {
        const idx = name.toLowerCase().indexOf(keyword.toLowerCase());
        if (idx >= 0) {
          const before = name.slice(0, idx);
          const match = name.slice(idx, idx + keyword.length);
          const after = name.slice(idx + keyword.length);
          display = (
            <span>
              {before}
              <span className="bg-yellow-200">{match}</span>
              {after}
            </span>
          );
        }
      }

      return (
        <div
          className={`flex items-center gap-2 px-2 py-1 rounded transition-colors ${
            isSelected || isHovered ? "bg-slate-100 dark:bg-slate-800" : ""
          }`}
          onMouseEnter={() => setHoveredKey(String(node.key))}
          onMouseLeave={() => setHoveredKey((k) => (k === node.key ? null : k))}
        >
          {icon}
          <span className="text-sm">{display}</span>
          <button
            className="p-0 ml-auto inline-flex items-center justify-center rounded hover:bg-slate-200 dark:hover:bg-slate-700"
            onClick={(e) => {
              e.stopPropagation();
              setEditingKey(String(node.key));
              setEditingName(name);
            }}
            aria-label="edit"
          >
            <Pencil size={14} />
          </button>
        </div>
      );
    },
    [selectedKeys, hoveredKey, editingKey, editingName, keyword]
  );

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
            onChange={handleSearchChange}
            placeholder="파일명 검색"
            className="w-full pl-7 pr-2 py-1.5 rounded border text-sm"
          />
        </div>
        <select
          className="border rounded px-2 py-1 text-sm"
          value={domain}
          onChange={handleDomainChange}
          aria-label="domain-filter"
        >
          <option value="all">All Domains</option>
          {domains.map((d) => (
            <option key={d.key} value={d.key}>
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
          treeData={mapToRcTree(filteredTree)}
          showIcon={false}
          switcherIcon={switcherIcon}
          checkable
          checkedKeys={checkedKeys}
          onCheck={(keys) => {
            const next = Array.isArray(keys) ? keys : keys.checked;
            setCheckedKeys((next as React.Key[]).map(String) as Key[]);
          }}
          expandedKeys={expandedKeys}
          onExpand={(keys) => setExpandedKeys(keys as Key[])}
          selectedKeys={selectedKeys}
          onSelect={(keys) => setSelectedKeys(keys as Key[])}
          titleRender={titleRender}
        />
      </div>
    </div>
  );
}
