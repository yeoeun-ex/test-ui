## test-ui

React 19 + TypeScript + Vite 7 기반의 UI 실험용 프로젝트입니다. Tailwind CSS v4 환경에 아이콘(`lucide-react`), 트리 컴포넌트(`rc-tree`, `react-arborist`) 데모가 포함되어 있습니다.

## 빠른 시작

```bash
# 의존성 설치 (yarn 사용 권장)
yarn

# 개발 서버 실행 (기본: http://localhost:5173)
yarn dev

# 프로덕션 빌드
yarn build

# 빌드 결과 프리뷰
yarn preview

# 린트 검사
yarn lint
```

## 기술 스택

- **빌드/런타임**: Vite 7, React 19 (SWC 플러그인 `@vitejs/plugin-react-swc`)
- **언어/품질**: TypeScript 5, ESLint (React Hooks/Refresh 플러그인)
- **스타일**: Tailwind CSS v4, `tailwindcss-animate`, `tw-animate-css`
- **아이콘**: `lucide-react`
- **트리 컴포넌트 데모**: `rc-tree`, `react-arborist`
- **유틸**: `clsx`, `tailwind-merge`, `class-variance-authority`

## 프로젝트 구조

```
.
├── index.html
├── package.json
├── public/
│   └── vite.svg
├── src/
│   ├── App.tsx                 # 샘플 컴포넌트
│   ├── main.tsx                # 엔트리. 현재 ReactArborist 렌더링
│   ├── index.css               # Tailwind v4 설정 및 전역 스타일
│   ├── assets/
│   │   └── react.svg
│   ├── lib/
│   │   └── utils.ts            # cn() 헬퍼 (clsx + tailwind-merge)
│   ├── rcTree.tsx              # rc-tree 데모
│   └── react_arborist.tsx      # react-arborist 데모
├── components.json             # shadcn/ui 설정
├── eslint.config.js
├── tailwind.config.js          # v4 설정 (plugin: tailwindcss-animate)
├── tsconfig.json               # 경로 별칭 등 공통 설정
├── tsconfig.app.json           # 앱 빌드 설정
├── tsconfig.node.json
├── vite.config.ts              # Vite + React SWC + Tailwind 플러그인, '@' 별칭
└── yarn.lock
```

## 엔트리 컴포넌트 전환 (`src/main.tsx`)

현재는 `ReactArborist`를 렌더링합니다. 데모를 바꾸려면 주석을 전환하세요.

```tsx
import App from "./App.tsx";
import RCTree from "./rcTree.tsx";
import ReactArborist from "./react_arborist.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* <App /> */}
    {/* <RCTree /> */}
    <ReactArborist />
  </StrictMode>
);
```

## Tailwind 설정

- `tailwind.config.js`
  - `content`: `./index.html`, `./src/**/*.{js,ts,jsx,tsx}`
  - `plugins`: `tailwindcss-animate`
- `src/index.css`
  - `@import "tailwindcss"`, `@plugin "tailwindcss-animate"`, `@import "tw-animate-css"`
  - CSS 변수와 다크 테마 토큰 정의
  - `rc-tree` 기본 아이콘/간격 커스텀 포함

## ESLint & TypeScript

- `eslint.config.js`
  - `@eslint/js` 추천 규칙, `typescript-eslint` 추천, React Hooks/Refresh 설정
- `tsconfig.app.json`
  - `strict`, `noUnusedLocals/Parameters` 등 엄격 모드 활성화
- 경로 별칭: `@/*` → `./src/*` (Vite `resolve.alias` 및 TS `paths` 동기화)

## NPM 스크립트

- `dev`: 개발 서버 실행
- `build`: TypeScript 빌드(`tsc -b`) 후 Vite 빌드
- `preview`: 빌드 결과 미리보기 서버
- `lint`: ESLint 실행

## 참고

- rc-tree: `https://github.com/react-component/tree`
- react-arborist: `https://github.com/brimdata/react-arborist`
