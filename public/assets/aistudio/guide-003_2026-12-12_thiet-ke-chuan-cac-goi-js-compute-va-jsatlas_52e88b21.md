# Chuẩn Thiết kế Toàn diện cho Hệ sinh thái `js-compute-packages` & Tái hiện `JSAtlas`

**Ngày lập:** 2026-12-12  
**Phạm vi:** Toàn bộ các gói tính toán `js-compute-packages` (`fastgeo`, `fastcalc`, `fastgraph`, `faststats`, và mọi gói mới xây dựng sau này) cùng ứng dụng kiểm soát API `JSAtlas`.  
**Tài liệu liên quan:** [guide-002 (Kiểu đầu ra fast*)](../../js-compute-packages/docs/guide/guide-002_2026-12-10_kieu-du-lieu-dau-ra-fast-packages.md) · [plan-007 (SceneIR chung)](../plans/plan-007_2026-12-12_thong-nhat-hop-dong-hien-thi-sceneir-chung.md)

---

## 1. Triết lý & Ràng buộc Nền tảng (Bắt buộc 100%)

Mọi gói trong `js-compute-packages` (đặt tên dạng `fast<domain>`, ví dụ `fastgeo`, `fastcalc`, `fastgraph`, `faststats`, `fastphys`, `fastchem`, ...) phải tuân thủ **6 nguyên tắc bất biến**:

1. **Zero Runtime Dependencies:** Trong `package.json` tuyệt đối không khai báo `dependencies` ngoài. Mọi phép toán, phân tích biểu thức, sinh SVG/Canvas, kiểm định màu WCAG đều tự chứa để chạy sạch trên Node.js, trình duyệt, Web Worker và bundler (`vite`, `esbuild`, `webpack`/`turbopack`).
2. **Pure Functional & Deterministic:** Hàm tính toán là hàm thuần (không đọc DOM, không đụng `fs`, không phụ thuộc `Math.random()` nếu không truyền `seed`). Mọi trạng thái cấu hình cục bộ đi qua `Fast<Pkg>Context` (`createContext` / `defaultContext`).
3. **Bất biến tuyệt đối (`deepFreeze` / `Object.freeze`):** Mọi thực thể, kết quả tính toán, `SceneIR`, `ThemeSpec` và `ErrorDetails` trả về đều phải được đóng băng (`readonly` ở TypeScript và `Object.freeze` ở runtime).
4. **ESM thuần & Tree-shakeable:** `"type": "module"`, `"sideEffects": false`, chạy trên Node `>=20.11.0`.
5. **Fail-fast chuẩn hóa:** Không âm thầm nuốt lỗi hay trả giá trị mơ hồ; kiểm định đầu vào bằng `assertPlainObject`, `rejectUnknownKeys` và ném `Fast<Pkg>Error` với 12 mã `ErrorCode` chuẩn.
6. **Tách biệt Compute – IR – Driver:** Lõi tính toán không biết tới SVG hay Canvas; lớp `./ir` tạo `SceneIR` trung gian bất biến; các driver (`./svg`, `./canvas`) hoặc tầng giao diện (`@webdocs/scene-renderer`) chỉ đọc `SceneIR` để vẽ.

---

## 2. Cấu trúc Thư mục & Tệp Chuẩn của một Gói `fast<pkg>`

```text
js-compute-packages/fast<pkg>/
├── package.json                 # 8 subpath exports, scripts lint/build/test, zero dependencies
├── tsconfig.json                # Strict TS -> dist/
├── tsconfig.test.json           # Biên dịch cả tests/ -> dist-test/
├── src/
│   ├── index.ts                 # Lối vào chính (.) — version, context, factories, compute
│   ├── core/
│   │   ├── config.ts            # VERSION, VERSION_DATE, requireVersion, configureGlobal, getGlobalSetup
│   │   ├── context.ts           # Fast<Pkg>Context, createContext, defaultContext
│   │   └── factories.ts         # Hàm khởi tạo thực thể (createPoint, createFunction, ...)
│   ├── compute/
│   │   └── index.ts             # Các hàm tính toán, giải thuật, vị từ kiểm tra theo chuyên ngành
│   ├── ir/
│   │   └── index.ts             # SceneIR, createSceneBuilder, buildScene, fitViewport, toViewportPoint, niceTicks, axesLayer, legendLayer, hitTestScene, getSceneLatexLabels
│   ├── drivers/
│   │   ├── svg/index.ts         # SvgDriver, renderSvg (./svg)
│   │   └── canvas/index.ts      # CanvasDriver, renderCanvas (./canvas)
│   ├── themes/
│   │   └── index.ts             # 12 ThemeId chuẩn, getTheme, resolveTheme, contrastRatio (./themes)
│   ├── errors/
│   │   └── index.ts             # FAST<PKG>_ERROR_CODES, Fast<Pkg>Error, isFast<Pkg>Error, isFast<Pkg>ErrorCode (./errors)
│   ├── serialization/
│   │   └── index.ts             # encodeJson, decodeJson, toCsv, bảng/xuất dữ liệu (./serialization)
│   ├── types/
│   │   └── index.ts             # Toàn bộ TypeScript interfaces/types (./types)
│   └── internal/
│       ├── utils/freeze.ts      # deepFreeze()
│       └── validation/index.ts  # assertPlainObject(), rejectUnknownKeys(), validateFinite(), validateRange()
└── tests/
    └── *.test.ts                # Dùng node:test + node:assert/strict
```

---

## 3. Cấu hình `package.json` & `tsconfig.json` Chuẩn

### 3.1. `package.json`
Mọi gói phải xuất đủ **8 subpath** để `JSAtlas`, `slidekit-studio`, `remotion-studio`, và `mdx-book-studio` import đồng nhất:

```json
{
  "name": "fast<pkg>",
  "version": "2.0.0",
  "description": "Fast<Pkg> v2 — Pure Functional ...",
  "type": "module",
  "sideEffects": false,
  "exports": {
    ".": { "types": "./dist/index.d.ts", "import": "./dist/index.js" },
    "./ir": { "types": "./dist/ir/index.d.ts", "import": "./dist/ir/index.js" },
    "./svg": { "types": "./dist/drivers/svg/index.d.ts", "import": "./dist/drivers/svg/index.js" },
    "./canvas": { "types": "./dist/drivers/canvas/index.d.ts", "import": "./dist/drivers/canvas/index.js" },
    "./themes": { "types": "./dist/themes/index.d.ts", "import": "./dist/themes/index.js" },
    "./errors": { "types": "./dist/errors/index.d.ts", "import": "./dist/errors/index.js" },
    "./serialization": { "types": "./dist/serialization/index.d.ts", "import": "./dist/serialization/index.js" },
    "./types": { "types": "./dist/types/index.d.ts", "import": "./dist/types/index.js" }
  },
  "scripts": {
    "lint": "tsc --noEmit -p tsconfig.json",
    "build": "tsc -p tsconfig.json",
    "test": "tsc -p tsconfig.json && tsc -p tsconfig.test.json && node --test dist-test/tests/*.test.js"
  },
  "engines": {
    "node": ">=20.11.0"
  }
}
```

### 3.2. `tsconfig.json`
Bắt buộc bật cấu hình nghiêm ngặt nhất (giống `fastgeo`, `fastcalc`, `fastgraph`, `faststats`):

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "declaration": true,
    "declarationMap": false,
    "sourceMap": false,
    "skipLibCheck": true,
    "rootDir": "src",
    "outDir": "dist"
  },
  "include": ["src/**/*.ts"]
}
```

> [!IMPORTANT]
> Mọi `import` nội bộ trong `src/**/*.ts` phải ghi rõ đuôi `.js` (chuẩn `NodeNext`), ví dụ `import { deepFreeze } from '../internal/utils/freeze.js';`.

---

## 4. Hợp đồng Kiểu Dữ liệu, Ngữ cảnh & Lỗi

### 4.1. Kiểu lõi trong `./types`
Mọi gói dùng chung các hợp đồng sau:
- **`Identifier`:** Chuỗi khớp `/^[A-Za-z][A-Za-z0-9_-]*$/`.
- **`BaseEntity<K>`:** `{ readonly kind: K; readonly id: Identifier; readonly meta?: Readonly<Record<string, unknown>> | undefined }`.
- **`Payload<K, T>`:** `Readonly<{ readonly kind: K } & T>`.
- **`MathValue`:** `{ readonly value: number | null; readonly exact?: string | undefined; readonly display: string }`.
- **`BigRat`:** `{ readonly num: bigint; readonly den: bigint }` (cho số học hữu tỷ chính xác).
- **`GlobalSetupOptions`:** `{ readonly locale?: 'vi' | 'en'; readonly theme?: string; readonly tolerance?: number; readonly seed?: number | null; readonly angleUnit?: AngleUnit; readonly precision?: number }`.

### 4.2. Cấu hình & Ngữ cảnh (`src/core/config.ts`, `src/core/context.ts`)
Mỗi gói phải xuất:
- `VERSION` (`"2.0.0"`), `VERSION_DATE`, `requireVersion(minVersion)`
- `configureGlobal(options)`, `getGlobalSetup()`
- `Fast<Pkg>Context`, `createContext(options?)`, `defaultContext`

### 4.3. Hệ thống 12 Mã lỗi Chuẩn (`./errors`)
Mọi gói dùng chung đúng **12 `ErrorCode`**:
```text
INVALID_OPTION | INVALID_ID | MISSING_FIELD | NOT_FOUND | DUPLICATE_ID | WRONG_KIND
INVALID_INPUT  | PARSE_ERROR | COMPUTATION_FAILED | LIMIT_EXCEEDED | ABORTED | IO_ERROR
```
Lớp lỗi `Fast<Pkg>Error extends Error` chứa `readonly code: ErrorCode`, `readonly operation: string`, `readonly details: ErrorDetails | undefined`, định dạng thông báo `[${code}] ${operation}: ${message}`, kèm 2 type guard `isFast<Pkg>Error(value)` và `isFast<Pkg>ErrorCode(value)`.

---

## 5. Hệ thống Theme, `SceneIR`, Drivers & Tuần tự hóa

### 5.1. 12 `ThemeId` Chuẩn & Kiểm tra WCAG (`./themes`)
Mọi gói cài đặt đủ **12 `ThemeId`** thống nhất để `@webdocs/scene-renderer` (`plan-007`) ánh xạ 1-1 sang `slidekit-studio`, `remotion-studio`, `mdx-book-studio`:
- Nhóm sáng/sách: `sgk-vietnam`, `nordic-textbook`, `ams-classic`, `swiss-editorial`, `architect-sketch`, `manuscript-parchment`, `exam-universal`.
- Nhóm tối/kỹ thuật: `blueprint-cad`, `chalkboard-atelier`, `cinema-dark`, `obsidian-glass`, `risograph-studio`.

Mỗi `ThemeSpec` gồm `id`, `meta` (`name`, `mode: 'light' | 'dark'`, `printSafe`, `colorblindSafe`, `category`), `showBackground`, và `slots` (`canvas`, `grid`, `axis`, `ink`, `primary`, `secondary`, `accent`, `highlight`, `muted`, `series`). Độ tương phản `contrastRatio(slots.ink, slots.canvas)` phải đạt **WCAG AA (`>= 4.5`)**.

### 5.2. Hợp đồng Đồ họa Trung gian (`./ir`) & Drivers (`./svg`, `./canvas`)
- **`createSceneBuilder(options)`** & **`buildScene(input, options)`**: Trả về `SceneIR` bất biến gồm `version`, `width`, `height`, `theme`, `viewport`, `layers` (mỗi `Layer` có `id`, `label?`, `primitives`), `latexLabels?`.
- **Hàm tiện ích bắt buộc trong `./ir`:** `fitViewport`, `toViewportPoint`, `niceTicks`, `axesLayer`, `legendLayer`, `hitTestScene`, `getSceneLatexLabels`.
- **Drivers:**
  - `./svg`: Xuất `SvgDriver` và `renderSvg(scene, options?)` (tạo `<svg xmlns="http://www.w3.org/2000/svg" viewBox="..." ...>` kèm `<g data-layer="...">`, không chứa script/event inline).
  - `./canvas`: Xuất `CanvasDriver` và `renderCanvas(scene, ctx, options?)`.

### 5.3. Tuần tự hóa (`./serialization`)
- `encodeJson(target)`: Bọc `{ schemaVersion: '2.0', package: 'fast<pkg>', data: target }`, tự chuyển `bigint` → `{ __type: 'bigint', value }` và `NaN`/`Infinity`/`-Infinity` → `{ __type: 'special-number', value }`.
- `decodeJson(json)`: Khôi phục nguyên vẹn kiểu `bigint` và số đặc biệt, kiểm tra schema hợp lệ.

---

## 6. Đặc tả Kiến trúc `JSAtlas` (Dùng để Dựng lại Ứng dụng Kiểm soát API trên Máy Khác)

**`JSAtlas`** là ứng dụng web độc lập (Vite + React + TypeScript + Tailwind CSS, cổng mặc định `3001`) dùng để tra cứu, kiểm soát độ phủ API và **chạy thử trực tiếp (live sandbox)** mọi hàm, hằng số, theme, bảng và đồ họa SVG/Canvas của các gói `js-compute-packages`. Phần dưới đây mô tả đủ chi tiết để một AI trên máy khác dựng lại hoàn chỉnh `JSAtlas` từ đầu.

### 6.1. Cấu trúc Thư mục & `package.json` của `JSAtlas`

```text
JSAtlas/
├── index.html
├── package.json                  # React 19, Vite 6, Tailwind v4 (@tailwindcss/vite), lucide-react, TS 5.7
├── tsconfig.json
├── vite.config.ts                # resolve.alias tới dist/ của cả 8 subpath của từng gói fast*
├── scripts/
│   ├── sync-js-libraries.mjs     # Quét .d.ts / dist/ của các gói fast* -> sinh src/data/libraries/<pkg>.ts
│   ├── mwe-generator.mjs         # Sinh fallback MWE và kiểm định tính hợp lệ
│   ├── verify-examples.mjs       # Chạy thử 100% MWE trên Node thật (bắt buộc 0 failed, 0 stub)
│   └── mwe-registry/<pkg>.mjs    # Kho ví dụ tối thiểu chạy được (MWE) viết tay cho từng gói
└── src/
    ├── main.tsx & App.tsx        # Khung 2 cột: Sidebar + TopBar + LibraryOverview / ApiDetail
    ├── types/atlas.ts            # Hợp đồng dữ liệu JsLibrary, JsMajorGroup, JsGroup, JsApiItem
    ├── hooks/
    │   ├── useLibraryExplorer.ts # State chọn gói, mở rộng Pillar/Group, tìm kiếm, chọn API
    │   └── useTheme.ts           # Chuyển sáng/tối (Light/Dark)
    ├── data/libraries/           # File dữ liệu tự sinh bởi sync:libraries + index.ts
    ├── runtime/
    │   ├── sandboxWorker.ts      # Web Worker cô lập thực thi exampleCode
    │   └── workerRunner.ts       # Giao tiếp Promise + timeout với Web Worker
    └── components/
        ├── layout/TopBar.tsx
        ├── sidebar/{LibrarySwitcher.tsx, Sidebar.tsx}
        ├── overview/LibraryOverview.tsx
        ├── detail/ApiDetail.tsx
        └── ui/{JsCodeBlock.tsx, JsLiveRunner.tsx}
```

**Scripts chuẩn trong `JSAtlas/package.json`:**
- `"dev": "vite --port=3001 --host=0.0.0.0"`
- `"build": "vite build"`
- `"lint": "tsc --noEmit"`
- `"sync:libraries": "node scripts/sync-js-libraries.mjs"`
- `"verify:examples": "node scripts/verify-examples.mjs"`

**Cấu hình `vite.config.ts`:** Bắt buộc đặt `worker: { format: 'es' }` và `resolve.alias` trỏ 8 subpath của mỗi gói `fast<pkg>` thẳng tới `../fast<pkg>/dist/...`:
- `'fast<pkg>/ir'` → `fast<pkg>/dist/ir/index.js`
- `'fast<pkg>/svg'` → `fast<pkg>/dist/drivers/svg/index.js`
- `'fast<pkg>/canvas'` → `fast<pkg>/dist/drivers/canvas/index.js`
- `'fast<pkg>/themes'` → `fast<pkg>/dist/themes/index.js`
- `'fast<pkg>/errors'` → `fast<pkg>/dist/errors/index.js`
- `'fast<pkg>/serialization'` → `fast<pkg>/dist/serialization/index.js`
- `'fast<pkg>/types'` → `fast<pkg>/dist/types/index.js`
- `'fast<pkg>'` → `fast<pkg>/dist/index.js`

### 6.2. Hợp đồng Dữ liệu (`src/types/atlas.ts`)

```ts
export type ApiScope = 'public' | 'internal';

export interface ModuleDependency { name: string; purpose: string; }
export interface ApiDependency { name: string; targetId?: string; note: string; }
export interface ApiParameter { name: string; type: string; required: boolean; description: string; }

export interface JsApiItem {
  id: string;
  groupId: string;
  name: string;
  title: string;
  kind: 'function' | 'class' | 'const' | 'type' | 'driver';
  subpath: string;                 // '.', './ir', './svg', './canvas', './themes', './errors', './serialization', './types'
  summary: string;
  definition: string;
  modules: ModuleDependency[];
  relatedApis: ApiDependency[];
  syntax: {
    signature: string;
    parameters: ApiParameter[];
    returnType?: string;
  };
  exampleCode: string;             // Mã ESM chạy trực tiếp trong Web Worker
  exampleCaption?: string;
}

export interface JsGroup { id: string; name: string; description: string; items: JsApiItem[]; }
export interface JsMajorGroup { id: string; scope: ApiScope; name: string; description: string; groups: JsGroup[]; }
export interface JsLibrary {
  id: string;
  name: string;
  packageName: string;
  version: string;
  description: string;
  majorGroups: JsMajorGroup[];
  itemCount?: number;
  groupCount?: number;
}
```

### 6.3. Phân loại theo 7 Trụ cột (`MAJOR_PILLARS` trong `sync-js-libraries.mjs`)

Script `sync-js-libraries.mjs` đọc file `.d.ts` trong `dist/` của từng gói, trích xuất mọi `export` (function, class, const, interface/type), gắn MWE từ `scripts/mwe-registry/<pkg>.mjs`, rồi phân vào **7 Trụ cột** thống nhất:
1. **Cấu hình, Phiên bản & Ngữ cảnh** (`config-context`)
2. **Khởi tạo & Biến đổi Dữ liệu** (`data-create`, `data-special`, `data-transform`)
3. **Tính toán, Giải thuật & Kiểm tra** (`compute-metrics`, `compute-algorithms`, `compute-predicates`)
4. **Giao diện, Theme & Màu sắc** (`themes-presets`, `themes-scope`, `themes-color-wcag`)
5. **Đồ họa, Bảng biểu & Tuần tự hóa** (`graphics-scene`, `graphics-render`, `graphics-tables-exports`)
6. **Lỗi, Kiểm định & Chẩn đoán** (`errors-serialization`)
7. **Hợp đồng TypeScript** (`types-options`, `types-models-results`, `types-graphics-theme`)

### 6.4. Kiến trúc Giao diện & Sandbox Thực thi (`Web Worker` + `JsLiveRunner`)

1. **Giao diện 2 vùng (`App.tsx`):**
   - **Sidebar trái:** `LibrarySwitcher` (chuyển giữa các gói `fast*`), ô tìm kiếm tức thời theo tên/tóm tắt/subpath, cây `7 Trụ cột` → nhóm con → danh sách `JsApiItem` (phân biệt rõ `public` và `internal`).
   - **Vùng chính:** `TopBar` (breadcrumb + nút chuyển Light/Dark), mặc định hiện `LibraryOverview` (thống kê số API, thẻ truy cập nhanh từng nhóm); khi chọn một API sẽ mở `ApiDetail` gồm: mô tả, chữ ký hàm, bảng tham số, các API liên quan, `JsCodeBlock` (có nút copy & chỉnh sửa thử) và `JsLiveRunner`.
2. **Web Worker Sandbox (`src/runtime/sandboxWorker.ts`):**
   - Khai báo bảng `MODULE_LOADERS` ánh xạ từng specifier (`'fast<pkg>'`, `'fast<pkg>/ir'`, ...) tới `() => import(...)`.
   - Hàm `transformImports(rawCode)` viết lại các dòng `import { ... } from '...'` và `import * as ... from '...'` thành `const ... = __modules["..."];`, sau đó thực thi thân mã trong Worker cô lập.
   - `safeJsonStringify`: chuyển `bigint` thành `"<value>n"` để không văng `TypeError` khi serialize kết quả.
3. **6 Tab Hiển thị Kết quả (`JsLiveRunner.tsx`):**
   - `'svg'` (vẽ trực tiếp chuỗi `<svg>`), `'canvas'` (vẽ lên `<canvas>`), `'metrics'` (thẻ chỉ số số học/`MathValue`), `'table'` (bảng `Table` từ `serialization`), `'swatches'` (bảng màu & độ tương phản `ThemeSpec`), `'json'` (JSON đầy đủ kèm `BigInt`).

### 6.5. Quy trình Kiểm soát Khi Xây dựng Gói `fast<pkg>` Mới

Mỗi khi tạo một gói mới trên máy khác (theo chuẩn Mục 1–5) và gắn vào `JSAtlas`:
1. Build gói mới (`npm run build` & `npm test` trong `fast<pkg>/`).
2. Thêm 8 `resolve.alias` vào `JSAtlas/vite.config.ts` và 7 entry vào `MODULE_LOADERS` trong `JSAtlas/src/runtime/sandboxWorker.ts`.
3. Viết `JSAtlas/scripts/mwe-registry/fast<pkg>.mjs` và đăng ký gói vào `LIB_META` + `MWE_MAP` trong `scripts/sync-js-libraries.mjs`.
4. Chạy chuỗi kiểm soát:
   ```powershell
   npm run sync:libraries
   npm run verify:examples   # Bắt buộc 0 failed, 0 stub
   npm run lint
   npm run build
   npm run dev               # Mở http://localhost:3001 kiểm tra trực quan
   ```
*(Trạng thái kiểm chứng trên repo gốc: `JSAtlas` đã đồng bộ 4 gói `fastgeo`, `fastcalc`, `fastgraph`, `faststats`; `verify:examples` đạt **196/196** registry MWEs và **539/539** non-stub MWEs passed; `tsc --noEmit` và `vite build` đều **Pass**.)*

### 6.6. Chế độ Google AI Studio & Quy trình Tích hợp Ngược vào `webdocs`

Khi dùng **Google AI Studio (Build / App Builder)**, toàn bộ mã nguồn phải nằm gọn trong **một project Vite + React + TypeScript duy nhất** để chạy xem trước trực tiếp trên trình duyệt:

```text
<google-ai-studio-app>/
├── package.json                  # Chỉ chứa dependencies của JSAtlas (react, react-dom, lucide-react, tailwindcss, vite)
├── tsconfig.json                 # paths alias trỏ 8 subpath của <pkg> -> ./src/packages/<pkg>/...
├── vite.config.ts                # resolve.alias trỏ 8 subpath của <pkg> -> ./src/packages/<pkg>/...
└── src/
    ├── main.tsx                  # Render <AtlasApp />
    ├── packages/<pkg>/           # 100% mã thuần của gói tính toán (zero deps, KHÔNG import React/DOM/Node)
    │   ├── index.ts
    │   ├── core/, compute/, ir/, drivers/{svg,canvas}/, themes/, errors/, serialization/, types/, internal/
    │   └── tests/                # Bộ unit test thuần (không phụ thuộc UI) để chép thẳng sang webdocs
    └── atlas/                    # Giao diện JSAtlas (Sidebar 7 Trụ cột, ApiDetail, JsLiveRunner, nút Self-Test MWE)
```

> [!IMPORTANT]
> **Quy tắc tách ranh giới bắt buộc khi viết trên Google AI Studio:**
> 1. `src/packages/<pkg>/` tuyệt đối **không** import React, Tailwind, `lucide-react`, DOM (`window`/`document`) hay Node (`fs`/`path`), và **không** dùng thư viện ngoài nào.
> 2. Mọi lệnh import từ `src/atlas/` vào gói phải đi qua 8 subpath chuẩn (`<pkg>`, `<pkg>/ir`, `<pkg>/svg`, `<pkg>/canvas`, `<pkg>/themes`, `<pkg>/errors`, `<pkg>/serialization`, `<pkg>/types`) đã alias trong `vite.config.ts` & `tsconfig.json`.
> 3. Trên giao diện `JSAtlas`, bổ sung nút **"Chạy kiểm định tất cả MWE"** (in-browser runner) để xác minh 100% API đều chạy được (`0 failed`) ngay trong Google AI Studio mà không cần terminal Node.

**Quy trình 3 bước tích hợp ngược về `d:\webdocs` sau khi tải mã từ Google AI Studio:**
1. **Tách gói sang `js-compute-packages`:** Copy `src/packages/<pkg>/` vào `d:\webdocs\js-compute-packages\<pkg>\src\` (chuyển `tests/` ra `<pkg>\tests\`), thêm `package.json`, `tsconfig.json`, `tsconfig.test.json` theo Mục 3 rồi chạy `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd test`.
2. **Gắn vào `JSAtlas` gốc:** Thêm 8 alias vào `js-compute-packages/JSAtlas/vite.config.ts`, thêm `MODULE_LOADERS` vào `sandboxWorker.ts`, chuyển dữ liệu MWE sang `JSAtlas/scripts/mwe-registry/<pkg>.mjs`, cập nhật `LIB_META` + `MWE_MAP` trong `scripts/sync-js-libraries.mjs`, rồi chạy `npm.cmd run sync:libraries`, `npm.cmd run verify:examples`, `npm.cmd run build`.
3. **Tích hợp sang các Studio giao diện (`slidekit-studio`, `remotion-studio`, `mdx-book-studio`):** Khai báo `"<pkg>": "file:../../js-compute-packages/<pkg>"` trong `package.json` của studio cần dùng và render `SceneIR` trực tiếp qua `@webdocs/scene-renderer` (`plan-007`, `plan-008`).

---

## 7. Ví dụ Chuẩn mực Các Lệnh Đặc trưng (Để AI Noi theo)

Mọi gói mới phải giữ đúng phong cách gọi hàm thuần, đặt `id` rõ ràng, trả payload bất biến, dựng `SceneIR` tách lớp (`layers`) và xuất SVG/JSON nhất quán như các mẫu dưới đây:

### 7.1. Mẫu Giải tích & Khảo sát Hàm (`fastcalc`)
```ts
import { computeIntegral, computeValueTable, computeVariationTable, createFunction } from 'fastcalc';
import { createSceneBuilder } from 'fastcalc/ir';
import { renderSvg } from 'fastcalc/svg';

const fn = createFunction('x^3 - 3*x');
const variation = computeVariationTable(fn, { range: [-2.5, 2.5] });
const integral = computeIntegral(fn, { range: [0, 2] });
const table = computeValueTable(fn, { range: [-2, 2.5], steps: 64 });

const points = table.rows
  .filter((r) => typeof r.y === 'number' && Number.isFinite(r.y))
  .map((r) => [r.x, r.y] as const);

const scene = createSceneBuilder({ width: 520, height: 320, theme: 'sgk-vietnam', grid: true, showAxes: true })
  .setViewport({ x: [-2.5, 2.5], y: [-4, 4] })
  .addPolyline({ id: 'curve', points, width: 2.2 })
  .addText({ id: 'lbl', at: [1.1, 1.5], text: `I = ${integral.value.toFixed(2)}`, latex: '\\int_0^2 (x^3-3x)\\,dx' })
  .build();

const svg = renderSvg(scene);
```

### 7.2. Mẫu Hình học Phẳng & Phân lớp Bước dựng (`fastgeo`)
```ts
import { createCircleFromPoints, createLine, createPoint, createTriangle, createTriangleCenter } from 'fastgeo';
import { createSceneBuilder, shapeLayer } from 'fastgeo/ir';
import { renderSvg } from 'fastgeo/svg';

const A = createPoint('A', 0, 0);
const B = createPoint('B', 6, 0);
const C = createPoint('C', 2.2, 4.2);
const tri = createTriangle('ABC', A, B, C);
const O = createTriangleCenter('O', tri, 'circumcenter');
const G = createTriangleCenter('G', tri, 'centroid');
const H = createTriangleCenter('H', tri, 'orthocenter');
const circumcircle = createCircleFromPoints('cABC', A, B, C);
const euler = createLine('Euler', O, H);

const scene = createSceneBuilder({ width: 520, height: 320, theme: 'sgk-vietnam', grid: false, showAxes: false })
  .setViewport({ x: [-1.5, 7.5], y: [-2, 5.5] })
  .addLayer({ ...shapeLayer([A, B, C, tri], 'sgk-vietnam'), id: 'base', label: 'Tam giác ABC' })
  .addLayer({ ...shapeLayer([O, circumcircle], 'sgk-vietnam'), id: 'circle', label: 'Đường tròn ngoại tiếp' })
  .addLayer({ ...shapeLayer([G, H, euler], 'sgk-vietnam'), id: 'euler', label: 'Đường thẳng Euler' })
  .build();

const svg = renderSvg(scene);
```

### 7.3. Mẫu Đồ thị & Giải thuật (`fastgraph`)
```ts
import { createGraph, dijkstra } from 'fastgraph';
import { buildScene } from 'fastgraph/ir';
import { renderSvg } from 'fastgraph/svg';

const graph = createGraph('G1', {
  directed: false,
  weighted: true,
  vertices: ['A', 'B', 'C', 'D', 'E'],
  edges: [
    { from: 'A', to: 'B', weight: 4 },
    { from: 'A', to: 'C', weight: 2 },
    { from: 'C', to: 'B', weight: 1 },
    { from: 'B', to: 'D', weight: 5 },
    { from: 'D', to: 'E', weight: 2 },
  ],
});

const shortest = dijkstra(graph, 'A', 'E');
const scene = buildScene(graph, { width: 520, height: 320, theme: 'sgk-vietnam' });
const svg = renderSvg(scene);
```

### 7.4. Mẫu Thống kê & Biểu đồ (`faststats`)
```ts
import { createCategorical, createRaw, statMean, statMedian, statStdDev } from 'faststats';
import { axesLayer, buildScene, chartLayer, fitViewport } from 'faststats/ir';
import { renderSvg } from 'faststats/svg';

const raw = createRaw([10, 12, 14, 15, 16, 18, 20]);
const mean = statMean(raw);
const median = statMedian(raw);
const sd = statStdDev(raw);

const cat = createCategorical([
  { label: 'Nhóm 1', count: 5 },
  { label: 'Nhóm 2', count: 9 },
  { label: 'Nhóm 3', count: 7 },
]);
const vp = fitViewport({ x: [0, 3], y: [0, 11] }, { width: 520, height: 300 });
const scene = buildScene([axesLayer(vp, 'sgk-vietnam'), chartLayer(cat, 'bar', vp, 'sgk-vietnam')], {
  width: 520,
  height: 300,
  theme: 'sgk-vietnam',
  bounds: vp.bounds,
});
const svg = renderSvg(scene);
```

### 7.5. Mẫu Xử lý Lỗi, Theme WCAG & Tuần tự hóa (`./errors`, `./themes`, `./serialization`)
```ts
import { encodeJson, decodeJson } from 'fastgeo/serialization';
import { isFastGeoError } from 'fastgeo/errors';

try {
  const json = encodeJson({ ratio: { num: 3n, den: 4n }, inf: Number.POSITIVE_INFINITY });
  const restored = decodeJson(json);
} catch (err) {
  if (isFastGeoError(err)) {
    console.error(err.code, err.operation, err.message, err.details);
  }
}
```

---

## 8. Prompt Mẫu (Copy-Paste Kèm File Này cho AI trên Máy Khác)

Khi làm việc trên máy mới, gửi kèm file `guide-003_2026-12-12_thiet-ke-chuan-cac-goi-js-compute-va-jsatlas.md` và dán prompt dưới đây (thay các phần trong `<...>`):

````text
Hãy đọc kỹ toàn bộ file `guide-003_2026-12-12_thiet-ke-chuan-cac-goi-js-compute-va-jsatlas.md` đính kèm (đặc biệt Mục 1–6.6) và tuân thủ tuyệt đối 100% chuẩn thiết kế trong đó.

Tôi muốn bạn xây dựng trên **Google AI Studio** một project React + Vite + TypeScript hoàn chỉnh (để sau này tôi tách thư mục gói chép ngược về `js-compute-packages/` của hệ sinh thái `webdocs`) gồm 2 phần tách biệt ranh giới rõ ràng trong cùng project:
1. Gói thư viện tính toán thuần: `<TÊN_GÓI>` (ví dụ: `fastphys` / `fastchem` / `fastlinalg`)
   - Mô tả chuyên ngành: `<MÔ_TẢ_CHUYÊN_NGÀNH>`
   - Các nhóm tính năng cốt lõi cần có: `<DANH_SÁCH_TÍNH_NĂNG>`
   - **Vị trí mã nguồn bắt buộc:** Đặt toàn bộ mã nguồn gói tại `src/packages/<TÊN_GÓI>/` (tuyệt đối không import React, DOM, Node hay dependency ngoài; chỉ dùng Pure TypeScript ESM).
   - **Bắt buộc tuân thủ:** zero runtime dependencies trong gói, `deepFreeze` bất biến, TypeScript strict (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), đủ 8 subpath exports (`.`, `./ir`, `./svg`, `./canvas`, `./themes`, `./errors`, `./serialization`, `./types`), 12 `ErrorCode` chuẩn, 12 `ThemeId` đạt WCAG AA (`>= 4.5`), `SceneIR` + `SvgDriver` + `CanvasDriver`, kèm thư mục `src/packages/<TÊN_GÓI>/tests/` dùng `node:test`.

2. Ứng dụng kiểm soát & chạy thử `JSAtlas` tại `src/atlas/` (hiển thị mặc định khi mở app):
   - Dựng đầy đủ theo đặc tả Mục 6 & 6.6 trong `guide-003`: React + TypeScript + Tailwind, `vite.config.ts` & `tsconfig.json` khai báo alias cho đủ 8 subpath của `<TÊN_GÓI>` trỏ tới `src/packages/<TÊN_GÓI>/...`.
   - Giao diện 2 cột (`Sidebar` phân loại mọi API của `<TÊN_GÓI>` vào đúng **7 Trụ cột `MAJOR_PILLARS`**, tìm kiếm tức thời; `ApiDetail` có mô tả, signature, bảng tham số, `JsCodeBlock` chỉnh sửa được, và `JsLiveRunner` hỗ trợ 6 tab xem trước `svg`, `canvas`, `metrics`, `table`, `swatches`, `json`).
   - Có **kho MWE đầy đủ cho 100% API** của `<TÊN_GÓI>` và **nút "Chạy kiểm định tất cả MWE"** ngay trên thanh trên cùng (`TopBar` / `LibraryOverview`) để tôi bấm kiểm tra tất cả ví dụ chạy thành công (`0 failed`) ngay trên trình duyệt Google AI Studio.

Yêu cầu nghiệm thu trên Google AI Studio:
- Ứng dụng build & chạy preview sạch lỗi TypeScript (`strict`) và render `JSAtlas` ngay lập tức.
- Mọi API trong `<TÊN_GÓI>` đều có ví dụ chạy thật, hiển thị được SVG/Canvas/Metrics/JSON trên `JsLiveRunner` và nút kiểm định toàn bộ MWE đạt `0 failed`.
- Mã nguồn `src/packages/<TÊN_GÓI>/` hoàn toàn độc lập với `src/atlas/` để tôi copy nguyên thư mục đó sang `d:\webdocs\js-compute-packages\<TÊN_GÓI>\` là dùng được ngay.
````

---

## 9. Prompt Đầy đủ Sẵn sàng Dùng cho Gói `fastmechanicdynamics` (Cơ học, Động lực học, Dao động & Sóng cơ)

Copy toàn bộ khối dưới đây kèm file `guide-003` gửi cho AI trên máy khác để dựng trọn bộ gói `fastmechanicdynamics` + `JSAtlas`:

````text
Hãy đọc kỹ toàn bộ file `guide-003_2026-12-12_thiet-ke-chuan-cac-goi-js-compute-va-jsatlas.md` đính kèm (đặc biệt Mục 1–6.6) và tuân thủ tuyệt đối 100% chuẩn thiết kế trong đó.

Tôi muốn bạn xây dựng trên **Google AI Studio** một project React + Vite + TypeScript hoàn chỉnh (để sau này tôi tách thư mục gói chép ngược về `js-compute-packages/` của hệ sinh thái `webdocs`) gồm 2 phần tách biệt ranh giới rõ ràng trong cùng project:
1. Gói thư viện tính toán thuần: `fastmechanicdynamics`
   - Mô tả chuyên ngành: Thư viện tính toán thuần (pure functional, deterministic) và dựng hình SceneIR (2D/vector/đồ thị/sóng) cho toàn bộ Cơ học: Động học, Động lực học chất điểm & vật rắn, Năng lượng–Bảo toàn, và Dao động & Sóng cơ chương trình THPT / Đại học đại cương / Bồi dưỡng HSG Vật lý.
   - Các nhóm tính năng cốt lõi cần có:
     1) Đại lượng, Hệ đơn vị & Vector lực (Core & Vectors):
        - Khởi tạo thực thể bất biến: ForceVector2D/3D (trọng lực P, phản lực N, ma sát F_ms, lực kéo F, lực căng dây T, lực đàn hồi F_dh, lực hướng tâm F_ht, lực quán tính F_qt), Body (chất điểm m, vị trí, vận tốc), RigidBody (m, momen quán tính I, góc θ, ω, α), MechanicalSystem (hệ vật nối dây/lò xo/mặt phẳng nghiêng).
        - Tổng hợp lực (F_hl = ∑F_i), phân tích lực lên hệ trục chuẩn và hệ trục nghiêng góc α, quy đổi đơn vị SI chuẩn (N, J, W, kg·m², rad/s).
     2) Động học & Động lực học Chất điểm (Kinematics & Newtonian Dynamics):
        - Mô tả chuyển động 1D/2D: chuyển động thẳng đều, thẳng biến đổi đều, rơi tự do, ném ngang & ném xiên, cộng vận tốc, chuyển động tròn đều & tròn biến đổi đều (ω, T, f, a_ht, a_t).
        - Các định luật Newton, điều kiện cân bằng tĩnh học, lực ma sát (nghỉ cực đại μ_s, trượt μ_k, lăn), lực đàn hồi (Hooke, ghép lò xo nối tiếp/song song), lực hấp dẫn (vạn vật hấp dẫn, gia tốc trọng trường theo độ cao, vệ tinh), bài toán lực kéo tối ưu trên mặt ngang & mặt phẳng nghiêng góc α.
        - Hệ vật nối dây qua ròng rọc (ròng rọc cố định, ròng rọc động, máy Atwood, hệ trên mặt nghiêng): tính gia tốc chung a, lực căng dây T và phản lực.
        - Lực hướng tâm (xe qua cầu vồng/lõm, con lắc nón, đường nghiêng không trượt) và hệ quy chiếu phi quán tính (lực quán tính trong thang máy, xe có gia tốc).
     3) Công, Năng lượng, Động lượng & Va chạm:
        - Công cơ học A = F·s·cos(θ), công của lực biến đổi theo quãng đường, công suất tức thời/trung bình, động năng, thế năng trọng trường/đàn hồi, định lý động năng và bảo toàn cơ năng (kể cả khi có công lực ma sát).
        - Động lượng p = m·v, xung lượng của lực (F·Δt = Δp), định luật bảo toàn động lượng.
        - Va chạm đàn hồi và va chạm mềm 1D/2D (vận tốc sau va chạm, độ hụt cơ năng ΔW), bài toán đạn nổ / giật lùi.
     4) Động lực học Vật rắn, Dao động & Sóng cơ (Rigid Body, Oscillations & Mechanical Waves):
        - Mômen lực M = r × F, quy tắc mômen, cân bằng vật rắn có trục quay cố định (đòn bẩy, thanh tựa tường), mômen quán tính (chất điểm, thanh mảnh, đĩa tròn, vành, hình trụ), phương trình M = I·α, lăn không trượt trên mặt phẳng nghiêng, ròng rọc có khối lượng.
        - Dao động điều hòa: phương trình x(t), v(t), a(t), lực kéo về, năng lượng W_đ/W_t/W, đường tròn pha, tổng hợp 2 dao động điều hòa; con lắc lò xo (ngang, thẳng đứng, mặt nghiêng) & con lắc đơn; dao động tắt dần, cưỡng bức, cộng hưởng cơ.
        - Sóng cơ & Sóng âm: phương trình sóng truyền u(x, t), bước sóng λ, tốc độ truyền sóng, độ lệch pha; giao thoa hai nguồn kết hợp; sóng dừng trên dây hai đầu cố định / một đầu tự do và cột khí; cường độ âm I, mức cường độ âm L (dB), hiệu ứng Doppler cơ bản.
     5) Dựng hình SceneIR & Trực quan hóa Đa lớp (./ir, ./svg, ./canvas):
        - Dựng SceneIR có layers tách bước (hỗ trợ trình diễn từng bước trên Slidekit-Studio, Remotion-Studio, MDX-Book-Studio):
          + Sơ đồ phân tích lực (Free Body Diagram: P, N, F_ms, F, T, F_đh, góc α, chiều chuyển động), mặt phẳng nghiêng, ròng rọc / máy Atwood, lò xo, va chạm trước–sau.
          + Quỹ đạo ném xiên / chuyển động tròn kèm vector v, a; đồ thị biến thiên động lực học & năng lượng (x-t, v-t, a-t, F-x, W_đ/W_t).
          + Đường tròn pha dao động điều hòa, đồ thị sóng cơ u(x, t), vân giao thoa & bụng/nút sóng dừng kèm nhãn KaTeX chuẩn xác.
   - **Vị trí mã nguồn bắt buộc:** Đặt toàn bộ mã nguồn gói tại `src/packages/fastmechanicdynamics/` (tuyệt đối không import React, DOM, Node hay dependency ngoài; chỉ dùng Pure TypeScript ESM).
   - **Bắt buộc tuân thủ:** zero runtime dependencies trong gói, `deepFreeze` bất biến, TypeScript strict (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), đủ 8 subpath exports (`.`, `./ir`, `./svg`, `./canvas`, `./themes`, `./errors`, `./serialization`, `./types`), 12 `ErrorCode` chuẩn, 12 `ThemeId` đạt WCAG AA (`>= 4.5`), `SceneIR` + `SvgDriver` + `CanvasDriver`, kèm thư mục `src/packages/fastmechanicdynamics/tests/` dùng `node:test`.

2. Ứng dụng kiểm soát & chạy thử `JSAtlas` tại `src/atlas/` (hiển thị mặc định khi mở app):
   - Dựng đầy đủ theo đặc tả Mục 6 & 6.6 trong `guide-003`: React + TypeScript + Tailwind, `vite.config.ts` & `tsconfig.json` khai báo alias cho đủ 8 subpath của `fastmechanicdynamics` trỏ tới `src/packages/fastmechanicdynamics/...`.
   - Giao diện 2 cột (`Sidebar` phân loại mọi API của `fastmechanicdynamics` vào đúng **7 Trụ cột `MAJOR_PILLARS`**, tìm kiếm tức thời; `ApiDetail` có mô tả, signature, bảng tham số, `JsCodeBlock` chỉnh sửa được, và `JsLiveRunner` hỗ trợ 6 tab xem trước `svg`, `canvas`, `metrics`, `table`, `swatches`, `json`).
   - Có **kho MWE đầy đủ cho 100% API** của `fastmechanicdynamics` và **nút "Chạy kiểm định tất cả MWE"** ngay trên thanh trên cùng (`TopBar` / `LibraryOverview`) để tôi bấm kiểm tra tất cả ví dụ chạy thành công (`0 failed`) ngay trên trình duyệt Google AI Studio.

Yêu cầu nghiệm thu trên Google AI Studio:
- Ứng dụng build & chạy preview sạch lỗi TypeScript (`strict`) và render `JSAtlas` ngay lập tức.
- Mọi API trong `fastmechanicdynamics` đều có ví dụ chạy thật, hiển thị được SVG/Canvas/Metrics/JSON trên `JsLiveRunner` và nút kiểm định toàn bộ MWE đạt `0 failed`.
- Mã nguồn `src/packages/fastmechanicdynamics/` hoàn toàn độc lập với `src/atlas/` để tôi copy nguyên thư mục đó sang `d:\webdocs\js-compute-packages\fastmechanicdynamics\` là dùng được ngay.
````

---

## 10. Prompt Đầy đủ Sẵn sàng Dùng cho Gói `fastelectromagnetics` (Điện từ học)

Copy toàn bộ khối dưới đây kèm file `guide-003` gửi cho AI trên máy khác để dựng trọn bộ gói `fastelectromagnetics` + `JSAtlas`:

````text
Hãy đọc kỹ toàn bộ file `guide-003_2026-12-12_thiet-ke-chuan-cac-goi-js-compute-va-jsatlas.md` đính kèm (đặc biệt Mục 1–6.6) và tuân thủ tuyệt đối 100% chuẩn thiết kế trong đó.

Tôi muốn bạn xây dựng trên **Google AI Studio** một project React + Vite + TypeScript hoàn chỉnh (để sau này tôi tách thư mục gói chép ngược về `js-compute-packages/` của hệ sinh thái `webdocs`) gồm 2 phần tách biệt ranh giới rõ ràng trong cùng project:
1. Gói thư viện tính toán thuần: `fastelectromagnetics`
   - Mô tả chuyên ngành: Thư viện tính toán thuần (pure functional, deterministic) và dựng hình SceneIR (2D/vector/đường sức/mạch điện/sóng điện từ) cho toàn bộ Điện từ học: Điện học (tĩnh điện, dòng điện không đổi), Từ học & Cảm ứng điện từ, và Dòng điện xoay chiều & Sóng điện từ chương trình THPT / Đại học đại cương / Bồi dưỡng HSG Vật lý.
   - Các nhóm tính năng cốt lõi cần có:
     1) Thực thể, Hằng số Vật lý & Vector Trường (Core & Fields):
        - Hằng số vật lý chuẩn SI (k, ε₀, μ₀, e, m_e, m_p), quy đổi đơn vị (C, μC, nC, V/m, V, F, Ω, A, T, Wb, H).
        - Khởi tạo thực thể bất biến: PointCharge (q, vị trí), ElectricDipole, Capacitor (C, U, Q, điện môi ε), Resistor/Source (E, r, R), CurrentWire (dây thẳng dài, vòng dây tròn, ống dây solenoid), MagneticField (B đều hoặc tổng hợp), CoilLoop (N, S, góc α), ChargedParticle (m, q, v trong trường E, B).
     2) Điện trường Tĩnh & Tụ điện (Electrostatics):
        - Định luật Coulomb (lực tương tác giữa hệ nhiều điện tích điểm, điều kiện cân bằng điện tích, con lắc tích điện trong điện trường đều).
        - Cường độ điện trường E, nguyên lý chồng chất điện trường tại điểm M, dò tìm điểm triệt tiêu E = 0.
        - Công của lực điện A = q·E·d, hiệu điện thế U, điện thế V, thế năng tĩnh điện, chuyển động của hạt mang điện trong điện trường đều (bài toán ném ngang/lệch bản tụ).
        - Tụ điện phẳng, ghép tụ nối tiếp / song song / hỗn hợp, năng lượng điện trường trong tụ W = ½·C·U², bảo toàn điện tích khi ngắt nguồn / nối tụ.
     3) Dòng điện Không đổi & Mạch điện (DC Circuits):
        - Định luật Ôm cho toàn mạch và các loại đoạn mạch (chứa nguồn, máy thu), ghép nguồn nối tiếp / song song / hỗn hợp.
        - Giải mạch điện DC bất kỳ (cầu Wheatstone, mạch đối xứng, mạch nhiều mắt lưới) bằng phương pháp Kirchhoff / thế nút.
        - Công suất nguồn, công suất mạch ngoài cực đại (R = r), hiệu suất nguồn, định luật Jun–Lenxơ, điện phân (Định luật Faraday).
     4) Từ học & Cảm ứng Điện từ (Magnetostatics & Electromagnetic Induction):
        - Từ trường của dòng điện thẳng dài (B = 2·10⁻⁷·I/r), vòng dây tròn tại tâm, ống dây solenoid (B = 4π·10⁻⁷·n·I), nguyên lý chồng chất vector cảm ứng từ B.
        - Lực từ Ampère tác dụng lên đoạn dây dẫn mang dòng điện (F = B·I·l·sin α), tương tác giữa hai dòng điện thẳng song song, mômen ngẫu lực từ tác dụng lên khung dây.
        - Lực Lorentz (f = |q|·v·B·sin α): quỹ đạo tròn trong từ trường đều (bán kính R = m·v/(|q|·B), chu kỳ T), quỹ đạo xoắn ốc, bộ lọc vận tốc / máy khối phổ (trường E vuông góc B).
        - Cảm ứng điện từ: từ thông Φ = N·B·S·cos α, suất điện động cảm ứng (Định luật Faraday e_c = -ΔΦ/Δt) và quy tắc chiều dòng cảm ứng (Lenz).
        - Suất điện động cảm ứng trong thanh kim loại chuyển động cắt đường sức từ (e = B·l·v·sin α, bài toán thanh trượt trên hai ray dẫn có ma sát/nguồn/tụ); hiện tượng tự cảm, độ tự cảm L, suất điện động tự cảm, năng lượng từ trường trong cuộn cảm W = ½·L·I².
     5) Dòng điện Xoay chiều, Máy điện & Sóng Điện từ (AC Circuits, Generators, Transformers & EM Waves):
        - Mạch RLC nối tiếp xoay chiều: Z_L, Z_C, tổng trở Z, độ lệch pha φ, công suất P, hệ số công suất cos φ, cộng hưởng điện, đồ thị u(t), i(t) và giản đồ vector Fresnel.
        - Máy phát điện xoay chiều 1 pha / 3 pha (tần số f = n·p), động cơ không đồng bộ, máy biến áp lý tưởng & thực tế (U₁/U₂ = N₁/N₂ = I₂/I₁), bài toán truyền tải điện năng đi xa và độ giảm công suất hao phí ΔP.
        - Dao động điện từ (mạch dao động LC lý tưởng & tắt dần: ω = 1/√(LC), q(t), i(t), năng lượng điện–từ trường) và bản chất sóng điện từ (sóng ngang E ⊥ B ⊥ v, thuyết điện từ Maxwell, thang sóng điện từ, nguyên tắc truyền thông tin bằng sóng vô tuyến).
     6) Dựng hình SceneIR & Trực quan hóa Đa lớp (./ir, ./svg, ./canvas):
        - Dựng SceneIR có layers tách bước (hỗ trợ trình diễn từng bước trên Slidekit-Studio, Remotion-Studio, MDX-Book-Studio):
          + Hệ điện tích điểm: lưới vector cường độ điện trường E, đường sức điện & mặt đẳng thế.
          + Sơ đồ lực tĩnh điện / lực từ / lực Lorentz (ký hiệu đường sức B đi vào ⊗, đi ra ⊙, góc α, quỹ đạo tròn/xoắn ốc của hạt mang điện).
          + Sơ đồ mạch điện DC/AC/LC, sơ đồ máy biến áp / máy phát điện, và giản đồ vector Fresnel cho mạch RLC.
          + Mô hình sóng điện từ lan truyền (dao động E và B vuông pha theo không gian) và đồ thị biến thiên (Φ-t, e_c-t, u-t/i-t, P theo R hoặc ω) kèm nhãn KaTeX chuẩn xác.
   - **Vị trí mã nguồn bắt buộc:** Đặt toàn bộ mã nguồn gói tại `src/packages/fastelectromagnetics/` (tuyệt đối không import React, DOM, Node hay dependency ngoài; chỉ dùng Pure TypeScript ESM).
   - **Bắt buộc tuân thủ:** zero runtime dependencies trong gói, `deepFreeze` bất biến, TypeScript strict (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), đủ 8 subpath exports (`.`, `./ir`, `./svg`, `./canvas`, `./themes`, `./errors`, `./serialization`, `./types`), 12 `ErrorCode` chuẩn, 12 `ThemeId` đạt WCAG AA (`>= 4.5`), `SceneIR` + `SvgDriver` + `CanvasDriver`, kèm thư mục `src/packages/fastelectromagnetics/tests/` dùng `node:test`.

2. Ứng dụng kiểm soát & chạy thử `JSAtlas` tại `src/atlas/` (hiển thị mặc định khi mở app):
   - Dựng đầy đủ theo đặc tả Mục 6 & 6.6 trong `guide-003`: React + TypeScript + Tailwind, `vite.config.ts` & `tsconfig.json` khai báo alias cho đủ 8 subpath của `fastelectromagnetics` trỏ tới `src/packages/fastelectromagnetics/...`.
   - Giao diện 2 cột (`Sidebar` phân loại mọi API của `fastelectromagnetics` vào đúng **7 Trụ cột `MAJOR_PILLARS`**, tìm kiếm tức thời; `ApiDetail` có mô tả, signature, bảng tham số, `JsCodeBlock` chỉnh sửa được, và `JsLiveRunner` hỗ trợ 6 tab xem trước `svg`, `canvas`, `metrics`, `table`, `swatches`, `json`).
   - Có **kho MWE đầy đủ cho 100% API** của `fastelectromagnetics` và **nút "Chạy kiểm định tất cả MWE"** ngay trên thanh trên cùng (`TopBar` / `LibraryOverview`) để tôi bấm kiểm tra tất cả ví dụ chạy thành công (`0 failed`) ngay trên trình duyệt Google AI Studio.

Yêu cầu nghiệm thu trên Google AI Studio:
- Ứng dụng build & chạy preview sạch lỗi TypeScript (`strict`) và render `JSAtlas` ngay lập tức.
- Mọi API trong `fastelectromagnetics` đều có ví dụ chạy thật, hiển thị được SVG/Canvas/Metrics/JSON trên `JsLiveRunner` và nút kiểm định toàn bộ MWE đạt `0 failed`.
- Mã nguồn `src/packages/fastelectromagnetics/` hoàn toàn độc lập với `src/atlas/` để tôi copy nguyên thư mục đó sang `d:\webdocs\js-compute-packages\fastelectromagnetics\` là dùng được ngay.
````

---

## 11. Prompt Đầy đủ Sẵn sàng Dùng cho Gói `fastthermodynamics` (Nhiệt học & Chất khí)

Copy toàn bộ khối dưới đây kèm file `guide-003` gửi cho AI trên máy khác để dựng trọn bộ gói `fastthermodynamics` + `JSAtlas`:

````text
Hãy đọc kỹ toàn bộ file `guide-003_2026-12-12_thiet-ke-chuan-cac-goi-js-compute-va-jsatlas.md` đính kèm (đặc biệt Mục 1–6.6) và tuân thủ tuyệt đối 100% chuẩn thiết kế trong đó.

Tôi muốn bạn xây dựng trên **Google AI Studio** một project React + Vite + TypeScript hoàn chỉnh (để sau này tôi tách thư mục gói chép ngược về `js-compute-packages/` của hệ sinh thái `webdocs`) gồm 2 phần tách biệt ranh giới rõ ràng trong cùng project:
1. Gói thư viện tính toán thuần: `fastthermodynamics`
   - Mô tả chuyên ngành: Thư viện tính toán thuần (pure functional, deterministic) và dựng hình SceneIR (2D/đồ thị trạng thái p-V, p-T, V-T/sơ đồ xi-lanh & chuyển pha) cho Nhiệt học, Nhiệt động lực học và Chất khí chương trình THPT / Đại học đại cương / Bồi dưỡng HSG Vật lý.
   - Các nhóm tính năng cốt lõi cần có:
     1) Hằng số, Đơn vị & Thực thể Nhiệt động (Core & State Entities):
        - Hằng số chuẩn SI (R, N_A, k_B, p₀, T₀), quy đổi đơn vị (°C ↔ K, Pa ↔ atm ↔ bar ↔ mmHg, m³ ↔ L, J ↔ cal).
        - Khởi tạo thực thể bất biến: GasState (p, V, T, n, bậc tự do i), GasSample (khí đơn/đa nguyên tử hoặc hỗn hợp khí), ThermoProcess (đẳng tích, đẳng áp, đẳng nhiệt, đoạn nhiệt, đa hướng/tuyến tính), ThermoCycle (Carnot, Otto, Diesel, chu trình bất kỳ), ThermalBody (m, c, T), PhaseMaterial (nhiệt nóng chảy λ, nhiệt hóa hơi L, điểm nóng chảy/sôi).
     2) Thuyết Động học Phân tử & Các Định luật Chất khí (Ideal Gas Laws):
        - Phương trình trạng thái khí lý tưởng Clapeyron–Mendeleev (p·V = n·R·T) và các đẳng quá trình (Boyle–Mariotte, Charles, Gay-Lussac).
        - Định luật Dalton cho hỗn hợp khí (áp suất riêng phần, khối lượng mol trung bình), bài toán bình thông nhau có khóa K, ống thủy ngân (Torricelli), xi-lanh pít-tông cân bằng (đứng/nghiêng/có ma sát hoặc lò xo).
        - Thuyết động học phân tử: mật độ phân tử n₀, áp suất lên thành bình, động năng tịnh tiến trung bình, vận tốc căn quân phương v_rms, nội năng khí lý tưởng U = (i/2)·n·R·T.
     3) Nội năng & Các Nguyên lý Nhiệt động lực học (Internal Energy, Thermodynamics Laws & Cycles):
        - Nội năng và biến thiên nội năng (U = (i/2)·n·R·T, ΔU = A + Q theo quy ước dấu chuẩn, hoặc ΔU = Q - W rõ ràng theo option), tính công A = ∫p·dV, nhiệt lượng Q, nhiệt dung mol C_V, C_P, hệ số đoạn nhiệt γ.
        - Giải đầy đủ các quá trình khí lý tưởng (đẳng tích, đẳng áp, đẳng nhiệt, đoạn nhiệt p·V^γ = const, quá trình thẳng trên p-V có đổi chiều nhận/tỏa nhiệt).
        - Nguyên lý I & Nguyên lý II nhiệt động lực học, hiệu suất chu trình động cơ nhiệt η = A_ích / Q_nhận, chu trình Carnot thuận nghịch (η_max = 1 - T₂/T₁), hệ số làm lạnh máy lạnh/bơm nhiệt ε, biến thiên entropy ΔS.
     4) Nhiệt lượng học, Sự chuyển thể & Độ ẩm (Calorimetry, Phase Transitions & Humidity):
        - Phương trình cân bằng nhiệt nhiều vật (có xét trao đổi nhiệt với bình/môi trường).
        - Sự chuyển thể: nóng chảy, đông đặc, hóa hơi, ngưng tụ, điểm sôi phụ thuộc áp suất (tính nhiệt lượng chuyển thể và trạng thái cân bằng cuối gồm pha rắn/lỏng/hơi, khối lượng từng pha).
        - Độ ẩm tuyệt đối, độ ẩm cực đại, độ ẩm tỉ đối, điểm sương; sự nở dài/khối của chất rắn–lỏng; dẫn nhiệt qua vách phẳng nhiều lớp cơ bản.
     5) Dựng hình SceneIR & Trực quan hóa Đa lớp (./ir, ./svg, ./canvas):
        - Dựng SceneIR có layers tách bước (hỗ trợ trình diễn từng bước trên Slidekit-Studio, Remotion-Studio, MDX-Book-Studio):
          + Giản đồ trạng thái (p-V, p-T, V-T) với đường cong đẳng nhiệt/đoạn nhiệt, mũi tên chiều quá trình/chu trình, miền tô công A = ∫p·dV, đánh dấu trạng thái (1), (2), (3)...
          + Sơ đồ xi-lanh pít-tông / bình thông nhau / ống thủy ngân theo từng trạng thái trước–sau.
          + Giản đồ chu trình động cơ nhiệt (nguồn nóng T₁ → tác nhân → nguồn lạnh T₂, dòng Q₁, Q₂, A) và đồ thị nhiệt độ theo nhiệt lượng/thời gian khi chuyển pha (T-Q) kèm nhãn KaTeX chuẩn xác.
   - **Vị trí mã nguồn bắt buộc:** Đặt toàn bộ mã nguồn gói tại `src/packages/fastthermodynamics/` (tuyệt đối không import React, DOM, Node hay dependency ngoài; chỉ dùng Pure TypeScript ESM).
   - **Bắt buộc tuân thủ:** zero runtime dependencies trong gói, `deepFreeze` bất biến, TypeScript strict (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), đủ 8 subpath exports (`.`, `./ir`, `./svg`, `./canvas`, `./themes`, `./errors`, `./serialization`, `./types`), 12 `ErrorCode` chuẩn, 12 `ThemeId` đạt WCAG AA (`>= 4.5`), `SceneIR` + `SvgDriver` + `CanvasDriver`, kèm thư mục `src/packages/fastthermodynamics/tests/` dùng `node:test`.

2. Ứng dụng kiểm soát & chạy thử `JSAtlas` tại `src/atlas/` (hiển thị mặc định khi mở app):
   - Dựng đầy đủ theo đặc tả Mục 6 & 6.6 trong `guide-003`: React + TypeScript + Tailwind, `vite.config.ts` & `tsconfig.json` khai báo alias cho đủ 8 subpath của `fastthermodynamics` trỏ tới `src/packages/fastthermodynamics/...`.
   - Giao diện 2 cột (`Sidebar` phân loại mọi API của `fastthermodynamics` vào đúng **7 Trụ cột `MAJOR_PILLARS`**, tìm kiếm tức thời; `ApiDetail` có mô tả, signature, bảng tham số, `JsCodeBlock` chỉnh sửa được, và `JsLiveRunner` hỗ trợ 6 tab xem trước `svg`, `canvas`, `metrics`, `table`, `swatches`, `json`).
   - Có **kho MWE đầy đủ cho 100% API** của `fastthermodynamics` và **nút "Chạy kiểm định tất cả MWE"** ngay trên thanh trên cùng (`TopBar` / `LibraryOverview`) để tôi bấm kiểm tra tất cả ví dụ chạy thành công (`0 failed`) ngay trên trình duyệt Google AI Studio.

Yêu cầu nghiệm thu trên Google AI Studio:
- Ứng dụng build & chạy preview sạch lỗi TypeScript (`strict`) và render `JSAtlas` ngay lập tức.
- Mọi API trong `fastthermodynamics` đều có ví dụ chạy thật, hiển thị được SVG/Canvas/Metrics/JSON trên `JsLiveRunner` và nút kiểm định toàn bộ MWE đạt `0 failed`.
- Mã nguồn `src/packages/fastthermodynamics/` hoàn toàn độc lập với `src/atlas/` để tôi copy nguyên thư mục đó sang `d:\webdocs\js-compute-packages\fastthermodynamics\` là dùng được ngay.
````

---

## 12. Prompt Đầy đủ Sẵn sàng Dùng cho Gói `fastnuclearquantum` (Vật lý Hạt nhân & Lượng tử)

Copy toàn bộ khối dưới đây kèm file `guide-003` gửi cho AI trên máy khác để dựng trọn bộ gói `fastnuclearquantum` + `JSAtlas`:

````text
Hãy đọc kỹ toàn bộ file `guide-003_2026-12-12_thiet-ke-chuan-cac-goi-js-compute-va-jsatlas.md` đính kèm (đặc biệt Mục 1–6.6) và tuân thủ tuyệt đối 100% chuẩn thiết kế trong đó.

Tôi muốn bạn xây dựng trên **Google AI Studio** một project React + Vite + TypeScript hoàn chỉnh (để sau này tôi tách thư mục gói chép ngược về `js-compute-packages/` của hệ sinh thái `webdocs`) gồm 2 phần tách biệt ranh giới rõ ràng trong cùng project:
1. Gói thư viện tính toán thuần: `fastnuclearquantum`
   - Mô tả chuyên ngành: Thư viện tính toán thuần (pure functional, deterministic) và dựng hình SceneIR (giản đồ mức năng lượng, đồ thị phóng xạ, sơ đồ phản ứng hạt nhân, quang điện) cho Vật lý Lượng tử & Vật lý Hạt nhân chương trình THPT / Đại học đại cương / Bồi dưỡng HSG Vật lý.
   - Các nhóm tính năng cốt lõi cần có:
     1) Hằng số, Đơn vị & Thực thể Lượng tử – Hạt nhân (Core & Entities):
        - Hằng số chuẩn SI & nguyên tử (h, ℏ, c, e, m_e, m_p, m_n, u, N_A, R_H, r₀, 1 u·c² = 931.5 MeV), quy đổi đơn vị (eV ↔ keV ↔ MeV ↔ J, Å ↔ nm ↔ m, Bq ↔ Ci, s ↔ ngày ↔ năm).
        - Khởi tạo thực thể bất biến: Photon (λ, f, năng lượng ε, động lượng p), AtomBohr (Z, mức n, trạng thái kích thích), Photocell (công thoát A, giới hạn λ₀, U_AK), Nucleus (ký hiệu, Z, A, khối lượng nghỉ m), RadioactiveSample (N₀ hoặc m₀, chu kỳ bán rã T, hằng số λ), NuclearReaction (hạt tương tác, hạt sản phẩm, năng lượng).
     2) Lượng tử Ánh sáng & Mẫu nguyên tử Bohr (Quantum Optics & Atomic Physics):
        - Hiện tượng quang điện: giới hạn quang điện λ₀ = hc/A, phương trình Einstein ε = A + ½·m_e·v_max², hiệu điện thế hãm U_h, chuyển động electron quang điện trong điện trường/từ trường đều, dòng quang điện bão hòa và hiệu suất lượng tử.
        - Tiên đề Bohr & nguyên tử Hydro/giống Hydro: bán kính quỹ đạo dừng r_n = n²·r₀, mức năng lượng E_n = -13.6·Z²/n² (eV), bước sóng/tần số vạch quang phổ phát xạ & hấp thụ (dãy Lyman, Balmer, Paschen), số bức xạ tối đa khi kích thích.
        - Tia X (bước sóng ngắn nhất λ_min = hc/(e·U)), lượng tử năng lượng & bước sóng de Broglie (λ = h/p), hệ thức bất định Heisenberg cơ bản.
     3) Cấu tạo Hạt nhân & Năng lượng Liên kết (Nuclear Structure):
        - Phân tích cấu tạo hạt nhân (số proton Z, số neutron N = A - Z, bán kính R = R₀·A^(1/3), mật độ hạt nhân).
        - Tính độ hụt khối Δm = Z·m_p + (A - Z)·m_n - m_X, năng lượng liên kết W_lk = Δm·c², năng lượng liên kết riêng ε_lk = W_lk / A và so sánh độ bền vững giữa các hạt nhân.
     4) Phản ứng Hạt nhân & Phóng xạ (Nuclear Reactions & Radioactivity):
        - Cân bằng và kiểm tra định luật bảo toàn số khối A, điện tích Z trong phản ứng hạt nhân; tính năng lượng tỏa/thu ΔE theo độ hụt khối, năng lượng liên kết hoặc động năng các hạt.
        - Bài toán động học phản ứng hạt nhân (bảo toàn động lượng & năng lượng toàn phần, tính động năng và góc bay giữa các hạt sản phẩm, phản ứng phân hạch & nhiệt hạch).
        - Định luật phóng xạ: N(t) = N₀·2^(-t/T), khối lượng còn lại/bị phân rã, độ phóng xạ H(t) = λ·N(t), tỉ số hạt nhân con/mẹ, xác định tuổi mẫu vật (C¹⁴, U²³⁸), chuỗi phóng xạ α, β⁻, β⁺, γ (đếm số phân rã α và β).
     5) Dựng hình SceneIR & Trực quan hóa Đa lớp (./ir, ./svg, ./canvas):
        - Dựng SceneIR có layers tách bước (hỗ trợ trình diễn từng bước trên Slidekit-Studio, Remotion-Studio, MDX-Book-Studio):
          + Giản đồ mức năng lượng nguyên tử Bohr (các mức n = 1, 2, 3... và mũi tên chuyển mức phát xạ/hấp thụ kèm bước sóng λ).
          + Sơ đồ thí nghiệm tế bào quang điện & đồ thị phụ thuộc W_đ,max(f) hoặc đặc trưng V-A (I theo U_AK).
          + Đồ thị phân rã phóng xạ N(t), H(t) theo các mốc t = T, 2T, 3T... và tỉ lệ hạt nhân con/mẹ.
          + Sơ đồ cấu tạo/phản ứng hạt nhân & tam giác vector động lượng sản phẩm kèm nhãn KaTeX chuẩn xác.
   - **Vị trí mã nguồn bắt buộc:** Đặt toàn bộ mã nguồn gói tại `src/packages/fastnuclearquantum/` (tuyệt đối không import React, DOM, Node hay dependency ngoài; chỉ dùng Pure TypeScript ESM).
   - **Bắt buộc tuân thủ:** zero runtime dependencies trong gói, `deepFreeze` bất biến, TypeScript strict (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), đủ 8 subpath exports (`.`, `./ir`, `./svg`, `./canvas`, `./themes`, `./errors`, `./serialization`, `./types`), 12 `ErrorCode` chuẩn, 12 `ThemeId` đạt WCAG AA (`>= 4.5`), `SceneIR` + `SvgDriver` + `CanvasDriver`, kèm thư mục `src/packages/fastnuclearquantum/tests/` dùng `node:test`.

2. Ứng dụng kiểm soát & chạy thử `JSAtlas` tại `src/atlas/` (hiển thị mặc định khi mở app):
   - Dựng đầy đủ theo đặc tả Mục 6 & 6.6 trong `guide-003`: React + TypeScript + Tailwind, `vite.config.ts` & `tsconfig.json` khai báo alias cho đủ 8 subpath của `fastnuclearquantum` trỏ tới `src/packages/fastnuclearquantum/...`.
   - Giao diện 2 cột (`Sidebar` phân loại mọi API của `fastnuclearquantum` vào đúng **7 Trụ cột `MAJOR_PILLARS`**, tìm kiếm tức thời; `ApiDetail` có mô tả, signature, bảng tham số, `JsCodeBlock` chỉnh sửa được, và `JsLiveRunner` hỗ trợ 6 tab xem trước `svg`, `canvas`, `metrics`, `table`, `swatches`, `json`).
   - Có **kho MWE đầy đủ cho 100% API** của `fastnuclearquantum` và **nút "Chạy kiểm định tất cả MWE"** ngay trên thanh trên cùng (`TopBar` / `LibraryOverview`) để tôi bấm kiểm tra tất cả ví dụ chạy thành công (`0 failed`) ngay trên trình duyệt Google AI Studio.

Yêu cầu nghiệm thu trên Google AI Studio:
- Ứng dụng build & chạy preview sạch lỗi TypeScript (`strict`) và render `JSAtlas` ngay lập tức.
- Mọi API trong `fastnuclearquantum` đều có ví dụ chạy thật, hiển thị được SVG/Canvas/Metrics/JSON trên `JsLiveRunner` và nút kiểm định toàn bộ MWE đạt `0 failed`.
- Mã nguồn `src/packages/fastnuclearquantum/` hoàn toàn độc lập với `src/atlas/` để tôi copy nguyên thư mục đó sang `d:\webdocs\js-compute-packages\fastnuclearquantum\` là dùng được ngay.
````






