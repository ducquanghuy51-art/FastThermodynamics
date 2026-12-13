import type { JsApiItem, JsMajorGroup } from '../../types/atlas';

function api(item: Omit<JsApiItem, 'modules' | 'relatedApis'> & Partial<Pick<JsApiItem, 'modules' | 'relatedApis'>>): JsApiItem {
  return {
    ...item,
    modules: item.modules ?? [{ name: item.subpath === '.' ? 'fastthermodynamics' : `fastthermodynamics${item.subpath.slice(1)}`, purpose: 'Subpath xuất API này' }],
    relatedApis: item.relatedApis ?? [],
  };
}

export const PILLAR_4_THEMES: JsMajorGroup = {
  id: 'pillar-4-themes',
  scope: 'public',
  name: '4. Giao diện, Theme & Màu sắc',
  description: '12 ThemeId chuẩn hệ sinh thái webdocs đạt chuẩn tương phản WCAG AA (>= 4.5) cho sách giáo khoa, slide và video.',
  groups: [
    {
      id: 'themes-presets',
      name: 'Danh mục 12 Theme Chuẩn (themes-presets)',
      description: 'Nhóm sáng/sách (7 theme) và nhóm tối/kỹ thuật (5 theme) ánh xạ 1-1 sang @webdocs/scene-renderer.',
      items: [
        api({
          id: 'ft-theme-ids',
          groupId: 'themes-presets',
          name: 'THEME_IDS',
          title: 'Danh sách 12 ThemeId Chuẩn (THEME_IDS)',
          kind: 'const',
          subpath: './themes',
          summary: 'Mảng bất biến chứa đủ 12 định danh theme chuẩn từ sgk-vietnam đến risograph-studio.',
          definition: 'Dùng để duyệt hoặc xác thực tên theme đồng bộ giữa các gói fast*.',
          syntax: { signature: 'const THEME_IDS: readonly ThemeId[]', parameters: [], returnType: 'readonly ThemeId[]' },
          exampleCode: `import { THEME_IDS, listThemes } from 'fastthermodynamics/themes';
return {
  themes: listThemes(),
  metrics: [{ label: 'Tổng số ThemeId', value: String(THEME_IDS.length) }],
  THEME_IDS,
};`,
        }),
        api({
          id: 'ft-themes-map',
          groupId: 'themes-presets',
          name: 'THEMES',
          title: 'Từ điển Cấu hình Theme (THEMES)',
          kind: 'const',
          subpath: './themes',
          summary: 'Bản đồ bất biến ánh xạ từng ThemeId tới ThemeSpec đầy đủ (meta + slots màu).',
          definition: 'Mỗi ThemeSpec đều có contrastRatio(ink, canvas) >= 4.5 (WCAG AA).',
          syntax: { signature: 'const THEMES: Readonly<Record<ThemeId, ThemeSpec>>', parameters: [], returnType: 'Readonly<Record<ThemeId, ThemeSpec>>' },
          exampleCode: `import { THEMES, listThemes } from 'fastthermodynamics/themes';
return {
  themes: listThemes(),
  metrics: [
    { label: 'SGK Việt Nam canvas', value: THEMES['sgk-vietnam'].slots.canvas },
    { label: 'Blueprint CAD canvas', value: THEMES['blueprint-cad'].slots.canvas },
  ],
};`,
        }),
        api({
          id: 'ft-list-themes',
          groupId: 'themes-presets',
          name: 'listThemes',
          title: 'Liệt kê toàn bộ ThemeSpec (listThemes)',
          kind: 'function',
          subpath: './themes',
          summary: 'Trả về mảng bất biến gồm toàn bộ 12 ThemeSpec kèm kiểm chứng tương phản WCAG.',
          definition: 'Thuận tiện để hiển thị bộ chọn theme trên Studio hoặc bảng swatch.',
          syntax: { signature: 'listThemes(): readonly ThemeSpec[]', parameters: [], returnType: 'readonly ThemeSpec[]' },
          exampleCode: `import { listThemes } from 'fastthermodynamics/themes';
const all = listThemes();
return {
  themes: all,
  metrics: [
    { label: 'Theme sáng', value: String(all.filter((t) => t.meta.mode === 'light').length) },
    { label: 'Theme tối', value: String(all.filter((t) => t.meta.mode === 'dark').length) },
  ],
};`,
        }),
      ],
    },
    {
      id: 'themes-scope',
      name: 'Truy xuất & Phân giải Theme (themes-scope)',
      description: 'Lấy ThemeSpec theo ID hoặc phân giải linh hoạt từ ID / đối tượng ThemeSpec.',
      items: [
        api({
          id: 'ft-get-theme',
          groupId: 'themes-scope',
          name: 'getTheme',
          title: 'Truy xuất Theme theo ID (getTheme)',
          kind: 'function',
          subpath: './themes',
          summary: 'Trả về ThemeSpec cho ThemeId chỉ định hoặc ném FastThermodynamicsError(NOT_FOUND).',
          definition: 'Fail-fast nếu truyền sai tên theme.',
          syntax: {
            signature: 'getTheme(id: ThemeId): ThemeSpec',
            parameters: [{ name: 'id', type: 'ThemeId', required: true, description: 'Một trong 12 ThemeId chuẩn.' }],
            returnType: 'ThemeSpec',
          },
          exampleCode: `import { getTheme, contrastRatio } from 'fastthermodynamics/themes';
const theme = getTheme('blueprint-cad');
return {
  theme,
  metrics: [
    { label: 'Tên Theme', value: theme.meta.name },
    { label: 'Chế độ', value: theme.meta.mode },
    { label: 'Tương phản ink/canvas', value: contrastRatio(theme.slots.ink, theme.slots.canvas).toFixed(2) + ':1' },
  ],
};`,
        }),
        api({
          id: 'ft-resolve-theme',
          groupId: 'themes-scope',
          name: 'resolveTheme',
          title: 'Phân giải Theme mặc định (resolveTheme)',
          kind: 'function',
          subpath: './themes',
          summary: 'Chấp nhận ThemeId, ThemeSpec hoặc undefined (mặc định sgk-vietnam) và trả về ThemeSpec.',
          definition: 'Dùng nội bộ trong lớp SceneIR và Drivers để chuẩn hóa đầu vào theme.',
          syntax: {
            signature: 'resolveTheme(themeOrId?: ThemeId | ThemeSpec): ThemeSpec',
            parameters: [{ name: 'themeOrId', type: 'ThemeId | ThemeSpec', required: false, description: 'ID hoặc đối tượng theme.' }],
            returnType: 'ThemeSpec',
          },
          exampleCode: `import { resolveTheme } from 'fastthermodynamics/themes';
const fallback = resolveTheme();
const dark = resolveTheme('chalkboard-atelier');
return {
  themes: [fallback, dark],
  metrics: [
    { label: 'Mặc định', value: fallback.id },
    { label: 'Chalkboard', value: dark.id },
  ],
};`,
        }),
      ],
    },
    {
      id: 'themes-color-wcag',
      name: 'Kiểm định Tương phản WCAG (themes-color-wcag)',
      description: 'Tính độ chói tương đối, tỉ lệ tương phản màu và kiểm định WCAG 2.1 AA.',
      items: [
        api({
          id: 'ft-relative-luminance',
          groupId: 'themes-color-wcag',
          name: 'relativeLuminance',
          title: 'Độ chói tương đối sRGB (relativeLuminance)',
          kind: 'function',
          subpath: './themes',
          summary: 'Tính độ chói tương đối theo chuẩn WCAG 2.1 (0 = đen tuyệt đối, 1 = trắng tuyệt đối).',
          definition: 'Tuyến tính hóa từng kênh sRGB rồi tổ hợp theo trọng số 0.2126R + 0.7152G + 0.0722B.',
          syntax: {
            signature: 'relativeLuminance(hex: string): number',
            parameters: [{ name: 'hex', type: 'string', required: true, description: 'Mã màu hex (#RGB hoặc #RRGGBB).' }],
            returnType: 'number',
          },
          exampleCode: `import { relativeLuminance } from 'fastthermodynamics/themes';
return {
  metrics: [
    { label: '#FFFFFF', value: relativeLuminance('#FFFFFF').toFixed(4) },
    { label: '#1D4ED8', value: relativeLuminance('#1D4ED8').toFixed(4) },
    { label: '#0F172A', value: relativeLuminance('#0F172A').toFixed(4) },
  ],
};`,
        }),
        api({
          id: 'ft-contrast-ratio',
          groupId: 'themes-color-wcag',
          name: 'contrastRatio',
          title: 'Tỉ lệ Tương phản WCAG (contrastRatio)',
          kind: 'function',
          subpath: './themes',
          summary: 'Tính tỉ lệ tương phản (1.0 .. 21.0) giữa màu chữ và màu nền.',
          definition: 'Dùng để kiểm định mọi theme trong gói đều vượt ngưỡng WCAG AA (>= 4.5).',
          syntax: {
            signature: 'contrastRatio(foregroundHex: string, backgroundHex: string): number',
            parameters: [
              { name: 'foregroundHex', type: 'string', required: true, description: 'Màu chữ / nét vẽ.' },
              { name: 'backgroundHex', type: 'string', required: true, description: 'Màu nền canvas.' },
            ],
            returnType: 'number',
          },
          exampleCode: `import { listThemes, contrastRatio } from 'fastthermodynamics/themes';
import { toTable } from 'fastthermodynamics/serialization';

const all = listThemes();
const table = toTable('Kiểm định WCAG AA cho toàn bộ 12 Theme', [
  { key: 'id', label: 'ThemeId', align: 'left' },
  { key: 'mode', label: 'Chế độ', align: 'left' },
  { key: 'ratio', label: 'Contrast', align: 'right' },
  { key: 'status', label: 'WCAG AA', align: 'left' },
], all.map((t) => {
  const r = contrastRatio(t.slots.ink, t.slots.canvas);
  return { id: t.id, mode: t.meta.mode, ratio: Number(r.toFixed(2)), status: r >= 4.5 ? 'ĐẠT' : 'KHÔNG ĐẠT' };
}));
return { themes: all, table };`,
        }),
        api({
          id: 'ft-is-wcag-aa',
          groupId: 'themes-color-wcag',
          name: 'isWcagAA',
          title: 'Kiểm định chuẩn WCAG AA (isWcagAA)',
          kind: 'function',
          subpath: './themes',
          summary: 'Trả về true nếu cặp màu đạt chuẩn WCAG AA (>= 4.5 cho chữ thường, >= 3.0 cho chữ lớn).',
          definition: 'Vị từ kiểm định màu tự chứa không phụ thuộc thư viện ngoài.',
          syntax: {
            signature: 'isWcagAA(foregroundHex: string, backgroundHex: string, largeText?: boolean): boolean',
            parameters: [
              { name: 'foregroundHex', type: 'string', required: true, description: 'Màu tiền cảnh.' },
              { name: 'backgroundHex', type: 'string', required: true, description: 'Màu hậu cảnh.' },
              { name: 'largeText', type: 'boolean', required: false, description: 'true nếu kiểm định chữ cỡ lớn.' },
            ],
            returnType: 'boolean',
          },
          exampleCode: `import { isWcagAA, getTheme } from 'fastthermodynamics/themes';
const t = getTheme('sgk-vietnam');
const okInk = isWcagAA(t.slots.ink, t.slots.canvas);
const okPrimary = isWcagAA(t.slots.primary, t.slots.canvas);
return {
  theme: t,
  metrics: [
    { label: 'ink / canvas WCAG AA', value: okInk ? 'Đạt' : 'Không đạt' },
    { label: 'primary / canvas WCAG AA', value: okPrimary ? 'Đạt' : 'Không đạt' },
  ],
};`,
        }),
      ],
    },
  ],
};

export const PILLAR_5_GRAPHICS: JsMajorGroup = {
  id: 'pillar-5-graphics',
  scope: 'public',
  name: '5. Đồ họa, Bảng biểu & Tuần tự hóa',
  description: 'Dựng hình trung gian SceneIR đa lớp (p-V, p-T, V-T, xi-lanh, bình thông nhau, động cơ nhiệt, chuyển pha T-Q), SVG/Canvas Drivers và xuất bảng CSV.',
  groups: [
    {
      id: 'graphics-scene',
      name: 'Dựng hình SceneIR & Trực quan hóa (graphics-scene)',
      description: 'SceneBuilder, Viewport, trục tọa độ, nhãn KaTeX, hit-test và các bộ dựng sơ đồ nhiệt học chuyên biệt.',
      items: [
        api({
          id: 'ft-create-scene-builder',
          groupId: 'graphics-scene',
          name: 'createSceneBuilder',
          title: 'Bộ dựng SceneIR dạng Fluent (createSceneBuilder)',
          kind: 'function',
          subpath: './ir',
          summary: 'Khởi tạo SceneBuilder cho phép nối chuỗi setViewport, addLayer, addPolyline, addText, build.',
          definition: 'Sinh đối tượng SceneIR bất biến hoàn toàn độc lập với SVG hay Canvas.',
          syntax: {
            signature: 'createSceneBuilder(options?: SceneBuilderOptions): SceneBuilder',
            parameters: [{ name: 'options', type: 'SceneBuilderOptions', required: false, description: '{ width, height, theme, grid, showAxes, xLabel, yLabel }' }],
            returnType: 'SceneBuilder',
          },
          exampleCode: `import { createSceneBuilder } from 'fastthermodynamics/ir';

const pts = Array.from({ length: 40 }, (_, k) => {
  const V = 1 + k * 0.2;
  return [V, 24 / V];
});
const scene = createSceneBuilder({ width: 540, height: 320, theme: 'sgk-vietnam', grid: true, showAxes: true, xLabel: 'V (L)', yLabel: 'p (atm)' })
  .setViewport({ x: [0, 10], y: [0, 26] })
  .addPolyline({ id: 'iso_curve', points: pts, stroke: { color: '#1D4ED8', width: 2.5 }, arrowMid: true })
  .addText({ id: 'iso_lbl', at: [4.2, 8.5], text: 'p·V = 24 L·atm', latex: 'pV = \\text{const}', color: '#1D4ED8', fontWeight: 'semibold' })
  .build();
return { scene, metrics: [{ label: 'Số lớp (layers)', value: String(scene.layers.length) }] };`,
        }),
        api({
          id: 'ft-build-scene',
          groupId: 'graphics-scene',
          name: 'buildScene',
          title: 'Lắp ráp SceneIR từ các Layer (buildScene)',
          kind: 'function',
          subpath: './ir',
          summary: 'Đóng gói mảng SceneLayer bất biến thành SceneIR và tự động trích xuất toàn bộ nhãn KaTeX.',
          definition: 'Hàm nền tảng cho mọi bộ dựng trực quan chuyên ngành trong ./ir.',
          syntax: {
            signature: 'buildScene(layers: readonly SceneLayer[], options?: object): SceneIR',
            parameters: [
              { name: 'layers', type: 'readonly SceneLayer[]', required: true, description: 'Danh sách lớp hiển thị.' },
              { name: 'options', type: 'object', required: false, description: 'Kích thước, theme, bounds, title.' },
            ],
            returnType: 'SceneIR',
          },
          exampleCode: `import { axesLayer, buildScene, fitViewport } from 'fastthermodynamics/ir';
const vp = fitViewport({ x: [0, 10], y: [0, 10] }, { width: 520, height: 300 });
const scene = buildScene([
  axesLayer(vp, 'nordic-textbook', { xLabel: 'T (×100 K)', yLabel: 'p (bar)' }),
  {
    id: 'line_layer',
    label: 'Đẳng tích',
    primitives: [
      { kind: 'line', id: 'l1', from: [2, 2], to: [8, 8], stroke: { color: '#0369A1', width: 2.5 }, arrowEnd: true },
    ],
  },
], { width: 520, height: 300, theme: 'nordic-textbook', bounds: vp.bounds });
return { scene };`,
        }),
        api({
          id: 'ft-fit-viewport',
          groupId: 'graphics-scene',
          name: 'fitViewport',
          title: 'Tính toán Khung nhìn Viewport (fitViewport)',
          kind: 'function',
          subpath: './ir',
          summary: 'Ánh xạ miền dữ liệu thế giới (Bounds2D) vào kích thước pixel (width, height) kèm lề padding.',
          definition: 'Tính sẵn hệ số tỉ lệ scaleX, scaleY để quy đổi tọa độ nhanh và chính xác.',
          syntax: {
            signature: 'fitViewport(bounds: Bounds2D, options?: { width?, height?, padding? }): Viewport',
            parameters: [
              { name: 'bounds', type: 'Bounds2D', required: true, description: '{ x: [min, max], y: [min, max] }' },
              { name: 'options', type: 'object', required: false, description: 'Chiều rộng, chiều cao và khoảng lề.' },
            ],
            returnType: 'Viewport',
          },
          exampleCode: `import { fitViewport } from 'fastthermodynamics/ir';
const vp = fitViewport({ x: [0, 20], y: [0, 400] }, { width: 560, height: 360 });
return {
  metrics: [
    { label: 'scaleX', value: vp.scaleX.toFixed(2), unit: 'px/unit' },
    { label: 'scaleY', value: vp.scaleY.toFixed(3), unit: 'px/unit' },
  ],
  vp,
};`,
        }),
        api({
          id: 'ft-to-viewport-point',
          groupId: 'graphics-scene',
          name: 'toViewportPoint',
          title: 'Quy đổi Tọa độ Thế giới sang Pixel (toViewportPoint)',
          kind: 'function',
          subpath: './ir',
          summary: 'Chuyển điểm [x, y] trong hệ trục Vật lý sang tọa độ màn hình [px, py] (trục y hướng xuống).',
          definition: 'Dùng chung bởi cả SvgDriver, CanvasDriver và hitTestScene.',
          syntax: {
            signature: 'toViewportPoint(pt: Point2D, viewport: Viewport): Point2D',
            parameters: [
              { name: 'pt', type: 'Point2D', required: true, description: 'Tọa độ thế giới [x, y].' },
              { name: 'viewport', type: 'Viewport', required: true, description: 'Khung nhìn Viewport.' },
            ],
            returnType: 'Point2D',
          },
          exampleCode: `import { fitViewport, toViewportPoint } from 'fastthermodynamics/ir';
const vp = fitViewport({ x: [0, 10], y: [0, 100] }, { width: 500, height: 320 });
const [px, py] = toViewportPoint([5, 50], vp);
return {
  metrics: [
    { label: 'Tọa độ thế giới', value: '(5, 50)' },
    { label: 'Pixel (px, py)', value: \`(\${px.toFixed(1)}, \${py.toFixed(1)})\` },
  ],
};`,
        }),
        api({
          id: 'ft-nice-ticks',
          groupId: 'graphics-scene',
          name: 'niceTicks',
          title: 'Sinh vạch chia Trục đẹp (niceTicks)',
          kind: 'function',
          subpath: './ir',
          summary: 'Tạo danh sách các mốc chia trục tọa độ tròn số (bội của 1, 2, 5 × 10^k).',
          definition: 'Đảm bảo nhãn trục p, V, T, Q dễ đọc và không bị rối chữ số thập phân.',
          syntax: {
            signature: 'niceTicks(min: number, max: number, count?: number): readonly number[]',
            parameters: [
              { name: 'min', type: 'number', required: true, description: 'Cận dưới.' },
              { name: 'max', type: 'number', required: true, description: 'Cận trên.' },
              { name: 'count', type: 'number', required: false, description: 'Số vạch mong muốn.' },
            ],
            returnType: 'readonly number[]',
          },
          exampleCode: `import { niceTicks } from 'fastthermodynamics/ir';
const ticks = niceTicks(0, 480, 6);
return {
  metrics: [
    { label: 'Số vạch chia', value: String(ticks.length) },
    { label: 'Các mốc', value: ticks.join(', ') },
  ],
  ticks,
};`,
        }),
        api({
          id: 'ft-axes-layer',
          groupId: 'graphics-scene',
          name: 'axesLayer',
          title: 'Tạo lớp Hệ trục & Lưới tọa độ (axesLayer)',
          kind: 'function',
          subpath: './ir',
          summary: 'Sinh SceneLayer chứa lưới nét đứt, hai trục mũi tên, vạch chia và nhãn trục có hỗ trợ KaTeX.',
          definition: 'Tự đồng bộ màu sắc theo ThemeId được chọn.',
          syntax: {
            signature: 'axesLayer(viewport: Viewport, themeId?: ThemeId, options?: object): SceneLayer',
            parameters: [
              { name: 'viewport', type: 'Viewport', required: true, description: 'Viewport đã tính.' },
              { name: 'themeId', type: 'ThemeId', required: false, description: 'Mã theme.' },
              { name: 'options', type: 'object', required: false, description: '{ grid?, xLabel?, yLabel?, xLatex?, yLatex? }' },
            ],
            returnType: 'SceneLayer',
          },
          exampleCode: `import { axesLayer, buildScene, fitViewport } from 'fastthermodynamics/ir';
const vp = fitViewport({ x: [0, 30], y: [0, 400] }, { width: 520, height: 300 });
const layer = axesLayer(vp, 'blueprint-cad', { grid: true, xLabel: 'V (L)', yLabel: 'p (kPa)' });
return { scene: buildScene([layer], { width: 520, height: 300, theme: 'blueprint-cad', bounds: vp.bounds }) };`,
        }),
        api({
          id: 'ft-legend-layer',
          groupId: 'graphics-scene',
          name: 'legendLayer',
          title: 'Tạo lớp Chú giải Đồ thị (legendLayer)',
          kind: 'function',
          subpath: './ir',
          summary: 'Sinh SceneLayer hộp chú giải góc trên phải theo tọa độ màn hình.',
          definition: 'Hiển thị mẫu màu nét vẽ tương ứng với từng quá trình hoặc giai đoạn chuyển thể.',
          syntax: {
            signature: 'legendLayer(items: readonly { label, color, dash? }[], viewport: Viewport, themeId?: ThemeId): SceneLayer',
            parameters: [
              { name: 'items', type: 'array', required: true, description: 'Danh sách mục chú giải.' },
              { name: 'viewport', type: 'Viewport', required: true, description: 'Khung nhìn Viewport.' },
              { name: 'themeId', type: 'ThemeId', required: false, description: 'Mã theme.' },
            ],
            returnType: 'SceneLayer',
          },
          exampleCode: `import { axesLayer, legendLayer, buildScene, fitViewport } from 'fastthermodynamics/ir';
const vp = fitViewport({ x: [0, 10], y: [0, 10] }, { width: 520, height: 300 });
const legend = legendLayer([
  { label: 'Đẳng nhiệt (T = const)', color: '#1D4ED8' },
  { label: 'Đoạn nhiệt (Q = 0)', color: '#B91C1C', dash: [5, 3] },
], vp, 'sgk-vietnam');
return { scene: buildScene([axesLayer(vp, 'sgk-vietnam'), legend], { width: 520, height: 300, bounds: vp.bounds }) };`,
        }),
        api({
          id: 'ft-hit-test-scene',
          groupId: 'graphics-scene',
          name: 'hitTestScene',
          title: 'Kiểm tra Chạm điểm trên SceneIR (hitTestScene)',
          kind: 'function',
          subpath: './ir',
          summary: 'Tìm đối tượng Primitive và Layer gần nhất tại tọa độ chuột [sx, sy] trên màn hình.',
          definition: 'Hỗ trợ tương tác chọn điểm trạng thái hoặc quá trình trên các Studio giao diện.',
          syntax: {
            signature: 'hitTestScene(scene: SceneIR, screenPoint: Point2D, tolerance?: number): HitTestResult',
            parameters: [
              { name: 'scene', type: 'SceneIR', required: true, description: 'SceneIR đầu vào.' },
              { name: 'screenPoint', type: 'Point2D', required: true, description: 'Tọa độ pixel [sx, sy].' },
              { name: 'tolerance', type: 'number', required: false, description: 'Bán kính bắt điểm (px).' },
            ],
            returnType: 'HitTestResult',
          },
          exampleCode: `import { createCarnotCycle } from 'fastthermodynamics';
import { buildPVDiagramScene, hitTestScene, toViewportPoint } from 'fastthermodynamics/ir';

const c = createCarnotCycle('hit_c', { Th: 600, Tc: 300, V1: 0.005, V2: 0.01 });
const scene = buildPVDiagramScene(c);
const s1 = c.states[0];
const screenPt = toViewportPoint([s1.V * 1000, s1.p / 1000], scene.viewport);
const hit = hitTestScene(scene, screenPt, 12);
return {
  scene,
  metrics: [
    { label: 'Trúng đối tượng', value: hit.hit ? 'Có' : 'Không' },
    { label: 'Primitive ID', value: hit.primitiveId ?? '—' },
    { label: 'Layer ID', value: hit.layerId ?? '—' },
  ],
  hit,
};`,
        }),
        api({
          id: 'ft-get-scene-latex-labels',
          groupId: 'graphics-scene',
          name: 'getSceneLatexLabels',
          title: 'Trích xuất Nhãn KaTeX từ SceneIR (getSceneLatexLabels)',
          kind: 'function',
          subpath: './ir',
          summary: 'Lấy toàn bộ danh sách nhãn toán học LaTeX kèm tọa độ thế giới và màn hình từ SceneIR.',
          definition: 'Giúp Slidekit-Studio và MDX-Book-Studio phủ lớp KaTeX sắc nét đúng vị trí.',
          syntax: {
            signature: 'getSceneLatexLabels(scene: SceneIR): readonly LatexLabel[]',
            parameters: [{ name: 'scene', type: 'SceneIR', required: true, description: 'SceneIR cần trích xuất.' }],
            returnType: 'readonly LatexLabel[]',
          },
          exampleCode: `import { createCarnotCycle } from 'fastthermodynamics';
import { buildPVDiagramScene, getSceneLatexLabels } from 'fastthermodynamics/ir';
import { toTable } from 'fastthermodynamics/serialization';

const scene = buildPVDiagramScene(createCarnotCycle('lx', { Th: 600, Tc: 300, V1: 0.005, V2: 0.01 }));
const labels = getSceneLatexLabels(scene);
const table = toTable('Danh sách Nhãn KaTeX trong SceneIR', [
  { key: 'id', label: 'ID', align: 'left' },
  { key: 'layerId', label: 'Layer', align: 'left' },
  { key: 'latex', label: 'Biểu thức LaTeX', align: 'left' },
], labels.map((l) => ({ id: l.id, layerId: l.layerId, latex: l.latex })));
return { scene, table, metrics: [{ label: 'Tổng nhãn KaTeX', value: String(labels.length) }] };`,
        }),
        api({
          id: 'ft-build-state-diagram-scene',
          groupId: 'graphics-scene',
          name: 'buildStateDiagramScene',
          title: 'Giản đồ Trạng thái Đa hệ trục p-V / p-T / V-T (buildStateDiagramScene)',
          kind: 'function',
          subpath: './ir',
          summary: 'Dựng SceneIR tách lớp cho quá trình hoặc chu trình trên hệ tọa độ p-V, p-T hoặc V-T.',
          definition: 'Tự động lấy mẫu đường cong đẳng nhiệt, đoạn nhiệt, vẽ mũi tên chiều và gắn nhãn trạng thái (1), (2), (3)...',
          syntax: {
            signature: 'buildStateDiagramScene(input: ThermoProcess | ThermoCycle | ProcessSolutionResult | CycleSolutionResult, options?: object): SceneIR',
            parameters: [
              { name: 'input', type: 'ThermoProcess | ThermoCycle | Solution', required: true, description: 'Quá trình hoặc chu trình nhiệt động.' },
              { name: 'options', type: 'object', required: false, description: '{ plane?: "pV"|"pT"|"VT", theme?, showWorkArea?, showIsotherms? }' },
            ],
            returnType: 'SceneIR',
          },
          exampleCode: `import { createOttoCycle, solveThermoCycle } from 'fastthermodynamics';
import { buildStateDiagramScene } from 'fastthermodynamics/ir';

const sol = solveThermoCycle(createOttoCycle('otto_pt', {
  p1: 100_000, V1: 0.002, T1: 300, compressionRatio: 7, peakTemperature: 1700,
}));
const scene = buildStateDiagramScene(sol, { plane: 'pT', theme: 'cinema-dark' });
return { scene, metrics: [{ label: 'Hệ trục', value: 'p – T' }, { label: 'Số lớp', value: String(scene.layers.length) }] };`,
        }),
        api({
          id: 'ft-build-pv-diagram-scene',
          groupId: 'graphics-scene',
          name: 'buildPVDiagramScene',
          title: 'Giản đồ p-V kèm Miền tô Công A (buildPVDiagramScene)',
          kind: 'function',
          subpath: './ir',
          summary: 'Dựng nhanh giản đồ p-V có đường đẳng nhiệt tham chiếu, miền tô công A = ∫p·dV và mũi tên chiều.',
          definition: 'Tách rõ các lớp axes, reference-isotherms, work-area, curves, states và legend.',
          syntax: {
            signature: 'buildPVDiagramScene(input: ThermoProcess | ThermoCycle | Solution, options?: object): SceneIR',
            parameters: [
              { name: 'input', type: 'ThermoProcess | ThermoCycle | Solution', required: true, description: 'Quá trình hoặc chu trình.' },
              { name: 'options', type: 'object', required: false, description: '{ width?, height?, theme?, showWorkArea?, showIsotherms? }' },
            ],
            returnType: 'SceneIR',
          },
          exampleCode: `import { createCarnotCycle, solveThermoCycle } from 'fastthermodynamics';
import { buildPVDiagramScene } from 'fastthermodynamics/ir';

const sol = solveThermoCycle(createCarnotCycle('carnot_pv', { Th: 640, Tc: 320, V1: 0.004, V2: 0.011, n: 1, i: 5 }));
const scene = buildPVDiagramScene(sol, { theme: 'sgk-vietnam', showWorkArea: true, showIsotherms: true });
return {
  scene,
  metrics: [
    { label: 'Công chu trình', value: (sol.totalWorkByGas / 1000).toFixed(2), unit: 'kJ' },
    { label: 'Hiệu suất η', value: (sol.efficiency * 100).toFixed(1), unit: '%' },
  ],
};`,
        }),
        api({
          id: 'ft-build-piston-scene',
          groupId: 'graphics-scene',
          name: 'buildPistonScene',
          title: 'Sơ đồ Xi-lanh Pít-tông trước–sau (buildPistonScene)',
          kind: 'function',
          subpath: './ir',
          summary: 'Minh họa xi-lanh pít-tông so sánh trực quan trạng thái (1) và trạng thái (2).',
          definition: 'Chiều cao buồng khí co giãn tỉ lệ theo thể tích V kèm mũi tên áp suất khí quyển và nhãn KaTeX.',
          syntax: {
            signature: 'buildPistonScene(params: { initial, final?, equilibrium? }, options?: object): SceneIR',
            parameters: [
              { name: 'params', type: 'object', required: true, description: 'Trạng thái đầu và trạng thái sau của khí trong xi-lanh.' },
              { name: 'options', type: 'object', required: false, description: 'Kích thước và theme.' },
            ],
            returnType: 'SceneIR',
          },
          exampleCode: `import { createGasState } from 'fastthermodynamics';
import { buildPistonScene } from 'fastthermodynamics/ir';

const s1 = createGasState('P1', { p: 101_325, V: 0.008, T: 300 });
const s2 = createGasState('P2', { p: 101_325, V: 0.014, T: 525 });
return { scene: buildPistonScene({ initial: s1, final: s2 }, { theme: 'architect-sketch' }) };`,
        }),
        api({
          id: 'ft-build-connected-vessels-scene',
          groupId: 'graphics-scene',
          name: 'buildConnectedVesselsScene',
          title: 'Sơ đồ Bình thông nhau có khóa K (buildConnectedVesselsScene)',
          kind: 'function',
          subpath: './ir',
          summary: 'Vẽ hai bình khí nối qua ống dẫn có khóa K kèm thông số trước và sau khi mở khóa.',
          definition: 'Tách lớp cấu trúc bình và lớp nhãn đại lượng KaTeX.',
          syntax: {
            signature: 'buildConnectedVesselsScene(input: ConnectedVesselsInput, result: ConnectedVesselsResult, options?: object): SceneIR',
            parameters: [
              { name: 'input', type: 'ConnectedVesselsInput', required: true, description: 'Dữ liệu các bình ban đầu.' },
              { name: 'result', type: 'ConnectedVesselsResult', required: true, description: 'Kết quả sau khi mở khóa K.' },
            ],
            returnType: 'SceneIR',
          },
          exampleCode: `import { solveConnectedVessels } from 'fastthermodynamics';
import { buildConnectedVesselsScene } from 'fastthermodynamics/ir';

const input = { vessels: [{ p: 250_000, V: 0.005, T: 300 }, { p: 100_000, V: 0.01, T: 300 }], finalTemperature: 300 };
const res = solveConnectedVessels(input);
return { scene: buildConnectedVesselsScene(input, res, { theme: 'sgk-vietnam' }) };`,
        }),
        api({
          id: 'ft-build-mercury-tube-scene',
          groupId: 'graphics-scene',
          name: 'buildMercuryTubeScene',
          title: 'Sơ đồ Ống thủy ngân giam khí (buildMercuryTubeScene)',
          kind: 'function',
          subpath: './ir',
          summary: 'Minh họa cột thủy ngân và chiều dài cột khí l₁, l₂ khi thay đổi tư thế ống.',
          definition: 'Hiển thị trực quan sự co/giãn cột khí giam trong ống thủy tinh tiết diện đều.',
          syntax: {
            signature: 'buildMercuryTubeScene(input: MercuryTubeInput, result: MercuryTubeResult, options?: object): SceneIR',
            parameters: [
              { name: 'input', type: 'MercuryTubeInput', required: true, description: 'Thông số ống thủy ngân.' },
              { name: 'result', type: 'MercuryTubeResult', required: true, description: 'Kết quả solveMercuryTube.' },
            ],
            returnType: 'SceneIR',
          },
          exampleCode: `import { solveMercuryTube } from 'fastthermodynamics';
import { buildMercuryTubeScene } from 'fastthermodynamics/ir';

const input = { pAtm: 101_325, mercuryLength: 0.16, initialGasLength: 0.22, initialOrientation: 'upward', finalOrientation: 'downward' };
const res = solveMercuryTube(input);
return { scene: buildMercuryTubeScene(input, res, { theme: 'manuscript-parchment' }) };`,
        }),
        api({
          id: 'ft-build-heat-engine-scene',
          groupId: 'graphics-scene',
          name: 'buildHeatEngineScene',
          title: 'Sơ đồ Động cơ Nhiệt T₁ → Tác nhân → T₂ (buildHeatEngineScene)',
          kind: 'function',
          subpath: './ir',
          summary: 'Dựng giản đồ dòng năng lượng Q₁, Q₂, A và hiệu suất η giữa nguồn nóng và nguồn lạnh.',
          definition: 'Tách 3 lớp: nguồn nhiệt, dòng năng lượng và nhãn KaTeX.',
          syntax: {
            signature: 'buildHeatEngineScene(params: { Th, Tc, Qh, Qc, W, efficiency? }, options?: object): SceneIR',
            parameters: [
              { name: 'params', type: 'object', required: true, description: 'Nhiệt độ 2 nguồn và các dòng Q₁, Q₂, A.' },
              { name: 'options', type: 'object', required: false, description: 'Kích thước và theme.' },
            ],
            returnType: 'SceneIR',
          },
          exampleCode: `import { buildHeatEngineScene } from 'fastthermodynamics/ir';
return {
  scene: buildHeatEngineScene({ Th: 700, Tc: 350, Qh: 6000, Qc: 3600, W: 2400 }, { theme: 'obsidian-glass' }),
};`,
        }),
        api({
          id: 'ft-build-phase-diagram-scene',
          groupId: 'graphics-scene',
          name: 'buildPhaseDiagramScene',
          title: 'Đồ thị Chuyển pha Nhiệt độ theo Nhiệt lượng T–Q (buildPhaseDiagramScene)',
          kind: 'function',
          subpath: './ir',
          summary: 'Vẽ đường gấp khúc chuyển thể rắn → nóng chảy → lỏng → hóa hơi → hơi kèm nhãn ẩn nhiệt KaTeX.',
          definition: 'Tự nhận diện và tô màu từng đoạn quá trình từ PhaseTransitionResult.',
          syntax: {
            signature: 'buildPhaseDiagramScene(result: PhaseTransitionResult, options?: object): SceneIR',
            parameters: [
              { name: 'result', type: 'PhaseTransitionResult', required: true, description: 'Kết quả từ solvePhaseTransition.' },
              { name: 'options', type: 'object', required: false, description: 'Kích thước, theme, tiêu đề.' },
            ],
            returnType: 'SceneIR',
          },
          exampleCode: `import { WATER_MATERIAL, solvePhaseTransition } from 'fastthermodynamics';
import { buildPhaseDiagramScene } from 'fastthermodynamics/ir';

const res = solvePhaseTransition({ material: WATER_MATERIAL, mass: 1, initialTemperature: 253.15, heatInput: 3_250_000 });
return { scene: buildPhaseDiagramScene(res, { theme: 'sgk-vietnam' }) };`,
        }),
      ],
    },
    {
      id: 'graphics-render',
      name: 'Trình kết xuất SVG & Canvas Drivers (graphics-render)',
      description: 'Đọc SceneIR bất biến và kết xuất sang chuỗi SVG chuẩn hoặc Canvas 2D context.',
      items: [
        api({
          id: 'ft-render-svg',
          groupId: 'graphics-render',
          name: 'renderSvg',
          title: 'Kết xuất SceneIR ra SVG (renderSvg)',
          kind: 'function',
          subpath: './svg',
          summary: 'Biên dịch SceneIR thành chuỗi XML <svg> sạch (có data-layer, không script inline).',
          definition: 'Hỗ trợ lọc visibleLayers để trình diễn từng bước trên Slidekit-Studio và Remotion-Studio.',
          syntax: {
            signature: 'renderSvg(scene: SceneIR, options?: SvgRenderOptions): string',
            parameters: [
              { name: 'scene', type: 'SceneIR', required: true, description: 'SceneIR cần vẽ.' },
              { name: 'options', type: 'SvgRenderOptions', required: false, description: '{ title?, className?, includeBackground?, visibleLayers? }' },
            ],
            returnType: 'string',
          },
          exampleCode: `import { createCarnotCycle } from 'fastthermodynamics';
import { buildPVDiagramScene } from 'fastthermodynamics/ir';
import { renderSvg } from 'fastthermodynamics/svg';

const scene = buildPVDiagramScene(createCarnotCycle('svg_c', { Th: 600, Tc: 300, V1: 0.005, V2: 0.012 }));
const svg = renderSvg(scene, { title: 'Chu trình Carnot SVG' });
return {
  svg,
  scene,
  metrics: [{ label: 'Độ dài chuỗi SVG', value: String(svg.length), unit: 'ký tự' }],
};`,
        }),
        api({
          id: 'ft-svg-driver',
          groupId: 'graphics-render',
          name: 'SvgDriver',
          title: 'Lớp trình điều khiển SVG (SvgDriver)',
          kind: 'driver',
          subpath: './svg',
          summary: 'Driver hướng đối tượng bọc renderSvg(scene, options) theo chuẩn đa driver của guide-003.',
          definition: 'Thích hợp cho pipeline kết xuất trừu tượng hóa giữa SVG và Canvas.',
          syntax: { signature: 'class SvgDriver { readonly name: "svg"; render(scene: SceneIR, options?: SvgRenderOptions): string }', parameters: [], returnType: 'string' },
          exampleCode: `import { createOttoCycle } from 'fastthermodynamics';
import { buildPVDiagramScene } from 'fastthermodynamics/ir';
import { SvgDriver } from 'fastthermodynamics/svg';

const driver = new SvgDriver();
const scene = buildPVDiagramScene(createOttoCycle('o_drv', { p1: 1e5, V1: 0.002, T1: 300, compressionRatio: 8, peakTemperature: 1800 }), { theme: 'ams-classic' });
const svg = driver.render(scene);
return { svg, scene, metrics: [{ label: 'Driver', value: driver.name }] };`,
        }),
        api({
          id: 'ft-render-canvas',
          groupId: 'graphics-render',
          name: 'renderCanvas',
          title: 'Kết xuất SceneIR ra Canvas 2D (renderCanvas)',
          kind: 'function',
          subpath: './canvas',
          summary: 'Vẽ toàn bộ các lớp và primitive của SceneIR lên HTML5 CanvasRenderingContext2D hoặc CanvasLikeContext.',
          definition: 'Không phụ thuộc DOM toàn cục; nhận đối tượng context truyền vào để chạy được cả trên OffscreenCanvas hoặc môi trường test.',
          syntax: {
            signature: 'renderCanvas(scene: SceneIR, ctx: CanvasLikeContext, options?: CanvasRenderOptions): void',
            parameters: [
              { name: 'scene', type: 'SceneIR', required: true, description: 'SceneIR đầu vào.' },
              { name: 'ctx', type: 'CanvasLikeContext', required: true, description: 'Ngữ cảnh vẽ 2D.' },
              { name: 'options', type: 'CanvasRenderOptions', required: false, description: '{ includeBackground?, visibleLayers? }' },
            ],
            returnType: 'void',
          },
          exampleCode: `import { createCarnotCycle } from 'fastthermodynamics';
import { buildPVDiagramScene } from 'fastthermodynamics/ir';
import { renderCanvas } from 'fastthermodynamics/canvas';

const scene = buildPVDiagramScene(createCarnotCycle('cvs_c', { Th: 650, Tc: 300, V1: 0.004, V2: 0.01 }), { theme: 'chalkboard-atelier' });
let ops = 0;
const counterCtx = {
  save(){}, restore(){}, clearRect(){ ops++; }, fillRect(){ ops++; }, strokeRect(){ ops++; },
  beginPath(){}, closePath(){}, moveTo(){}, lineTo(){}, arc(){}, fill(){ ops++; }, stroke(){ ops++; },
  setLineDash(){}, fillText(){ ops++; }, fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1, font: '', textAlign: 'left', textBaseline: 'middle',
};
renderCanvas(scene, counterCtx);
return {
  scene,
  metrics: [
    { label: 'Lệnh vẽ Canvas 2D', value: String(ops), unit: 'ops' },
    { label: 'Kích thước', value: \`\${scene.width}×\${scene.height}\`, unit: 'px' },
  ],
};`,
          exampleCaption: 'Chuyển sang tab Canvas ở khung kết quả để xem bản vẽ HTML5 Canvas 2D thực tế.',
        }),
        api({
          id: 'ft-canvas-driver',
          groupId: 'graphics-render',
          name: 'CanvasDriver',
          title: 'Lớp trình điều khiển Canvas (CanvasDriver)',
          kind: 'driver',
          subpath: './canvas',
          summary: 'Driver hướng đối tượng bọc renderCanvas(scene, ctx, options).',
          definition: 'Đối xứng với SvgDriver cho kết xuất raster tốc độ cao.',
          syntax: { signature: 'class CanvasDriver { readonly name: "canvas"; render(scene: SceneIR, ctx: CanvasLikeContext, options?: CanvasRenderOptions): void }', parameters: [], returnType: 'void' },
          exampleCode: `import { WATER_MATERIAL, solvePhaseTransition } from 'fastthermodynamics';
import { buildPhaseDiagramScene } from 'fastthermodynamics/ir';
import { CanvasDriver } from 'fastthermodynamics/canvas';

const driver = new CanvasDriver();
const scene = buildPhaseDiagramScene(solvePhaseTransition({ material: WATER_MATERIAL, mass: 1, initialTemperature: 263.15, heatInput: 2_800_000 }), { theme: 'risograph-studio' });
return { scene, metrics: [{ label: 'Driver', value: driver.name }, { label: 'Layers', value: String(scene.layers.length) }] };`,
        }),
      ],
    },
    {
      id: 'graphics-tables-exports',
      name: 'Bảng dữ liệu & Xuất CSV (graphics-tables-exports)',
      description: 'Tạo bảng ThermoTable bất biến và xuất định dạng RFC-4180 CSV.',
      items: [
        api({
          id: 'ft-to-table',
          groupId: 'graphics-tables-exports',
          name: 'toTable',
          title: 'Khởi tạo Bảng dữ liệu (toTable)',
          kind: 'function',
          subpath: './serialization',
          summary: 'Tạo đối tượng ThermoTable bất biến với danh sách cột (kèm đơn vị, căn lề) và hàng dữ liệu.',
          definition: 'Hiển thị trực tiếp trên tab Table của JSAtlas và xuất sang CSV.',
          syntax: {
            signature: 'toTable(title: string, columns: readonly TableColumn[], rows: readonly Record[]): ThermoTable',
            parameters: [
              { name: 'title', type: 'string', required: true, description: 'Tiêu đề bảng.' },
              { name: 'columns', type: 'readonly TableColumn[]', required: true, description: 'Định nghĩa cột.' },
              { name: 'rows', type: 'readonly Record[]', required: true, description: 'Dữ liệu hàng.' },
            ],
            returnType: 'ThermoTable',
          },
          exampleCode: `import { toTable } from 'fastthermodynamics/serialization';
const table = toTable('So sánh hiệu suất chu trình Carnot', [
  { key: 'Th', label: 'T₁', unit: 'K', align: 'right' },
  { key: 'Tc', label: 'T₂', unit: 'K', align: 'right' },
  { key: 'eta', label: 'η_max', unit: '%', align: 'right' },
], [
  { Th: 400, Tc: 300, eta: 25.0 },
  { Th: 600, Tc: 300, eta: 50.0 },
  { Th: 900, Tc: 300, eta: 66.7 },
]);
return { table };`,
        }),
        api({
          id: 'ft-to-csv',
          groupId: 'graphics-tables-exports',
          name: 'toCsv',
          title: 'Xuất Bảng sang CSV (toCsv)',
          kind: 'function',
          subpath: './serialization',
          summary: 'Chuyển ThermoTable thành chuỗi CSV chuẩn RFC-4180 (tự bọc ngoặc kép khi có dấu phẩy/xuống dòng).',
          definition: 'Cho phép tải xuống hoặc dán trực tiếp vào Excel/Google Sheets.',
          syntax: {
            signature: 'toCsv(table: ThermoTable): string',
            parameters: [{ name: 'table', type: 'ThermoTable', required: true, description: 'Bảng ThermoTable.' }],
            returnType: 'string',
          },
          exampleCode: `import { createGasState } from 'fastthermodynamics';
import { formatStateTable, toCsv } from 'fastthermodynamics/serialization';

const s1 = createGasState('S1', { p: 100_000, V: 0.01, T: 300 });
const s2 = createGasState('S2', { p: 200_000, V: 0.01, T: 600 });
const table = formatStateTable([s1, s2]);
const csv = toCsv(table);
return { table, csv, metrics: [{ label: 'Số dòng CSV', value: String(csv.split('\\n').length) }] };`,
        }),
        api({
          id: 'ft-format-state-table',
          groupId: 'graphics-tables-exports',
          name: 'formatStateTable',
          title: 'Bảng thông số các Trạng thái khí (formatStateTable)',
          kind: 'function',
          subpath: './serialization',
          summary: 'Biến mảng GasState thành bảng có sẵn cột p (kPa), V (L), T (K), n (mol), bậc tự do i.',
          definition: 'Trình bày mạch lạc các trạng thái (1), (2), (3)... của bài toán chất khí.',
          syntax: {
            signature: 'formatStateTable(states: readonly GasState[], title?: string): ThermoTable',
            parameters: [
              { name: 'states', type: 'readonly GasState[]', required: true, description: 'Mảng trạng thái khí.' },
              { name: 'title', type: 'string', required: false, description: 'Tiêu đề bảng.' },
            ],
            returnType: 'ThermoTable',
          },
          exampleCode: `import { createCarnotCycle } from 'fastthermodynamics';
import { formatStateTable } from 'fastthermodynamics/serialization';

const c = createCarnotCycle('C_tbl', { Th: 600, Tc: 300, V1: 0.005, V2: 0.012 });
return { table: formatStateTable(c.states, '4 Trạng thái Chu trình Carnot') };`,
        }),
        api({
          id: 'ft-format-cycle-table',
          groupId: 'graphics-tables-exports',
          name: 'formatCycleTable',
          title: 'Bảng Cân bằng Năng lượng Chu trình (formatCycleTable)',
          kind: 'function',
          subpath: './serialization',
          summary: 'Lập bảng ΔU, W, Q và ΔS cho từng quá trình kèm dòng tổng chu trình.',
          definition: 'Trình bày đầy đủ kiểm chứng Nguyên lý I (ΣΔU = 0, ΣW = ΣQ) và Nguyên lý II (ΣΔS = 0).',
          syntax: {
            signature: 'formatCycleTable(solution: CycleSolutionResult): ThermoTable',
            parameters: [{ name: 'solution', type: 'CycleSolutionResult', required: true, description: 'Kết quả solveThermoCycle.' }],
            returnType: 'ThermoTable',
          },
          exampleCode: `import { createDieselCycle, solveThermoCycle } from 'fastthermodynamics';
import { formatCycleTable } from 'fastthermodynamics/serialization';

const sol = solveThermoCycle(createDieselCycle('D_tbl', { p1: 1e5, V1: 0.003, T1: 300, compressionRatio: 16, cutoffRatio: 2 }));
return { table: formatCycleTable(sol) };`,
        }),
      ],
    },
  ],
};

export const PILLAR_6_ERRORS: JsMajorGroup = {
  id: 'pillar-6-errors',
  scope: 'public',
  name: '6. Lỗi, Kiểm định & Chẩn đoán',
  description: 'Hệ thống 12 mã lỗi chuẩn hóa, lớp FastThermodynamicsError và tuần tự hóa JSON bảo toàn BigInt / số đặc biệt.',
  groups: [
    {
      id: 'errors-serialization',
      name: 'Mã lỗi & Tuần tự hóa JSON (errors-serialization)',
      description: 'Xử lý lỗi fail-fast có cấu trúc và mã hóa/giải mã JSON v2.0.',
      items: [
        api({
          id: 'ft-error-codes',
          groupId: 'errors-serialization',
          name: 'FASTTHERMODYNAMICS_ERROR_CODES',
          title: 'Danh sách 12 Mã lỗi Chuẩn (FASTTHERMODYNAMICS_ERROR_CODES)',
          kind: 'const',
          subpath: './errors',
          summary: 'Tập 12 mã lỗi chuẩn thống nhất trên toàn hệ sinh thái js-compute-packages.',
          definition: 'INVALID_OPTION, INVALID_ID, MISSING_FIELD, NOT_FOUND, DUPLICATE_ID, WRONG_KIND, INVALID_INPUT, PARSE_ERROR, COMPUTATION_FAILED, LIMIT_EXCEEDED, ABORTED, IO_ERROR.',
          syntax: { signature: 'const FASTTHERMODYNAMICS_ERROR_CODES: readonly ErrorCode[]', parameters: [], returnType: 'readonly ErrorCode[]' },
          exampleCode: `import { FASTTHERMODYNAMICS_ERROR_CODES } from 'fastthermodynamics/errors';
import { toTable } from 'fastthermodynamics/serialization';

const table = toTable('12 Mã lỗi Chuẩn fastthermodynamics', [
  { key: 'idx', label: '#', align: 'right' },
  { key: 'code', label: 'ErrorCode', align: 'left' },
], FASTTHERMODYNAMICS_ERROR_CODES.map((code, i) => ({ idx: i + 1, code })));
return { table, metrics: [{ label: 'Tổng mã lỗi chuẩn', value: String(FASTTHERMODYNAMICS_ERROR_CODES.length) }] };`,
        }),
        api({
          id: 'ft-error-class',
          groupId: 'errors-serialization',
          name: 'FastThermodynamicsError',
          title: 'Lớp Lỗi chuẩn hóa (FastThermodynamicsError)',
          kind: 'class',
          subpath: './errors',
          summary: 'Lớp lỗi kế thừa Error mang code, operation và details bất biến, định dạng [CODE] operation: message.',
          definition: 'Mọi lỗi đầu vào hay lỗi giải vật lý trong gói đều ném thể hiện của lớp này.',
          syntax: {
            signature: 'new FastThermodynamicsError(code: ErrorCode, operation: string, message: string, details?: ErrorDetails)',
            parameters: [
              { name: 'code', type: 'ErrorCode', required: true, description: 'Một trong 12 mã lỗi chuẩn.' },
              { name: 'operation', type: 'string', required: true, description: 'Tên hàm phát sinh lỗi.' },
              { name: 'message', type: 'string', required: true, description: 'Thông báo lỗi rõ ràng.' },
              { name: 'details', type: 'ErrorDetails', required: false, description: 'Ngữ cảnh chi tiết (bị deepFreeze).' },
            ],
            returnType: 'FastThermodynamicsError',
          },
          exampleCode: `import { FastThermodynamicsError } from 'fastthermodynamics/errors';
const err = new FastThermodynamicsError('INVALID_INPUT', 'solveCarnotCycle', 'Th must exceed Tc.', { Th: 280, Tc: 300 });
return {
  metrics: [
    { label: 'Code', value: err.code },
    { label: 'Operation', value: err.operation },
    { label: 'details frozen', value: String(Object.isFrozen(err.details)) },
  ],
  message: err.message,
  details: err.details,
};`,
        }),
        api({
          id: 'ft-is-error',
          groupId: 'errors-serialization',
          name: 'isFastThermodynamicsError',
          title: 'Type Guard Kiểm tra Lỗi gói (isFastThermodynamicsError)',
          kind: 'function',
          subpath: './errors',
          summary: 'Thu hẹp kiểu lỗi unknown thành FastThermodynamicsError trong khối try/catch.',
          definition: 'Giúp xử lý an toàn err.code và err.details mà không cần ép kiểu thủ công.',
          syntax: {
            signature: 'isFastThermodynamicsError(value: unknown): value is FastThermodynamicsError',
            parameters: [{ name: 'value', type: 'unknown', required: true, description: 'Giá trị bắt được trong catch.' }],
            returnType: 'boolean',
          },
          exampleCode: `import { createGasState } from 'fastthermodynamics';
import { isFastThermodynamicsError } from 'fastthermodynamics/errors';

let caughtCode = 'NONE';
let caughtMsg = '';
try {
  createGasState('bad id!', { p: 1e5, V: 0.01, T: 300 });
} catch (err) {
  if (isFastThermodynamicsError(err)) {
    caughtCode = err.code;
    caughtMsg = err.message;
  }
}
return {
  metrics: [
    { label: 'Bắt được mã lỗi', value: caughtCode },
  ],
  caughtMsg,
};`,
        }),
        api({
          id: 'ft-is-error-code',
          groupId: 'errors-serialization',
          name: 'isFastThermodynamicsErrorCode',
          title: 'Type Guard Kiểm tra ErrorCode (isFastThermodynamicsErrorCode)',
          kind: 'function',
          subpath: './errors',
          summary: 'Kiểm tra một chuỗi có thuộc tập 12 mã ErrorCode chuẩn hay không.',
          definition: 'Hữu ích khi kiểm định payload lỗi truyền qua Worker hoặc mạng.',
          syntax: {
            signature: 'isFastThermodynamicsErrorCode(value: unknown): value is ErrorCode',
            parameters: [{ name: 'value', type: 'unknown', required: true, description: 'Giá trị cần kiểm tra.' }],
            returnType: 'boolean',
          },
          exampleCode: `import { isFastThermodynamicsErrorCode } from 'fastthermodynamics/errors';
const valid = isFastThermodynamicsErrorCode('INVALID_INPUT');
const invalid = isFastThermodynamicsErrorCode('RANDOM_ERR');
return {
  metrics: [
    { label: 'INVALID_INPUT', value: String(valid) },
    { label: 'RANDOM_ERR', value: String(invalid) },
  ],
};`,
        }),
        api({
          id: 'ft-encode-json',
          groupId: 'errors-serialization',
          name: 'encodeJson',
          title: 'Tuần tự hóa JSON v2.0 (encodeJson)',
          kind: 'function',
          subpath: './serialization',
          summary: 'Bọc dữ liệu trong phong bì schemaVersion 2.0, tự mã hóa BigInt và NaN/Infinity/-Infinity.',
          definition: 'Không bao giờ văng TypeError với BigInt và bảo toàn chính xác số đặc biệt IEEE-754.',
          syntax: {
            signature: 'encodeJson<T>(target: T, pretty?: number): string',
            parameters: [
              { name: 'target', type: 'T', required: true, description: 'Dữ liệu cần tuần tự hóa.' },
              { name: 'pretty', type: 'number', required: false, description: 'Số khoảng trắng thụt lề (mặc định 2).' },
            ],
            returnType: 'string',
          },
          exampleCode: `import { createGasState } from 'fastthermodynamics';
import { encodeJson } from 'fastthermodynamics/serialization';

const state = createGasState('S1', { p: 101_325, V: 0.0224, T: 273.15 });
const json = encodeJson({ state, ratio: { num: 5n, den: 3n }, limit: Infinity });
return {
  metrics: [{ label: 'Độ dài JSON', value: String(json.length), unit: 'chars' }],
  encodedPreview: JSON.parse(json),
};`,
        }),
        api({
          id: 'ft-decode-json',
          groupId: 'errors-serialization',
          name: 'decodeJson',
          title: 'Giải mã JSON v2.0 (decodeJson)',
          kind: 'function',
          subpath: './serialization',
          summary: 'Khôi phục nguyên vẹn BigInt, NaN/Infinity/-Infinity và đóng băng đối tượng từ chuỗi encodeJson.',
          definition: 'Kiểm tra hợp lệ schemaVersion === "2.0" và package === "fastthermodynamics", ném PARSE_ERROR nếu sai.',
          syntax: {
            signature: 'decodeJson<T = unknown>(json: string): T',
            parameters: [{ name: 'json', type: 'string', required: true, description: 'Chuỗi JSON tạo bởi encodeJson.' }],
            returnType: 'T',
          },
          exampleCode: `import { encodeJson, decodeJson } from 'fastthermodynamics/serialization';
const raw = encodeJson({ gammaRat: { num: 7n, den: 5n }, inf: Number.POSITIVE_INFINITY });
const restored = decodeJson(raw);
return {
  metrics: [
    { label: 'typeof num', value: typeof restored.gammaRat.num },
    { label: 'num / den', value: \`\${restored.gammaRat.num}/\${restored.gammaRat.den}\` },
    { label: 'inf === Infinity', value: String(restored.inf === Infinity) },
    { label: 'Frozen', value: String(Object.isFrozen(restored)) },
  ],
  restored,
};`,
        }),
      ],
    },
  ],
};

export const PILLAR_7_TYPES: JsMajorGroup = {
  id: 'pillar-7-types',
  scope: 'public',
  name: '7. Hợp đồng TypeScript',
  description: 'Các interface và type chuẩn xuất từ subpath ./types đảm bảo strict TypeScript và tương thích @webdocs/scene-renderer.',
  groups: [
    {
      id: 'types-options',
      name: 'Kiểu Tùy chọn & Ngữ cảnh (types-options)',
      description: 'Hợp đồng tùy chọn cấu hình, ngữ cảnh thực thi, quy ước dấu và đơn vị đo.',
      items: [
        api({
          id: 'ft-type-global-setup-options',
          groupId: 'types-options',
          name: 'GlobalSetupOptions',
          title: 'Hợp đồng GlobalSetupOptions',
          kind: 'type',
          subpath: './types',
          summary: 'Interface cấu hình toàn cục (locale, theme, tolerance, seed, angleUnit, precision, signConvention).',
          definition: 'Tuân thủ exactOptionalPropertyTypes theo guide-003 §4.1.',
          syntax: { signature: 'interface GlobalSetupOptions { locale?: "vi" | "en"; theme?: ThemeId; tolerance?: number; precision?: number; signConvention?: SignConvention }', parameters: [] },
          exampleCode: `import { createContext } from 'fastthermodynamics';
const opts = { locale: 'vi', theme: 'sgk-vietnam', tolerance: 1e-9, precision: 4, signConvention: 'iupac' };
const ctx = createContext(opts);
return { metrics: [{ label: 'Hợp lệ hợp đồng', value: 'GlobalSetupOptions' }], ctx };`,
        }),
        api({
          id: 'ft-type-sign-convention',
          groupId: 'types-options',
          name: 'SignConvention',
          title: 'Hợp đồng Quy ước dấu Nhiệt động (SignConvention)',
          kind: 'type',
          subpath: './types',
          summary: 'Hai quy ước dấu chuẩn: "iupac" (ΔU = A + Q, SGK VN) và "engineering" (ΔU = Q - W).',
          definition: 'Giúp đồng nhất bài giảng THPT Việt Nam với tài liệu cơ khí/nhiệt kỹ thuật quốc tế.',
          syntax: { signature: 'type SignConvention = "iupac" | "engineering"', parameters: [] },
          exampleCode: `import { createGasState, createThermoProcess, solveThermoProcess } from 'fastthermodynamics';
const s1 = createGasState('S1', { p: 1e5, V: 0.01, T: 300 });
const proc = createThermoProcess('isoP', { processType: 'isobaric', from: s1, targetV: 0.02 });
const iupac = solveThermoProcess(proc, { signConvention: 'iupac' });
const eng = solveThermoProcess(proc, { signConvention: 'engineering' });
return {
  metrics: [
    { label: 'Công khí sinh W', value: eng.workByGas.toFixed(0), unit: 'J' },
    { label: 'Công khí nhận A = -W', value: iupac.workOnGas.toFixed(0), unit: 'J' },
  ],
};`,
        }),
        api({
          id: 'ft-type-pressure-unit',
          groupId: 'types-options',
          name: 'PressureUnit',
          title: 'Hợp đồng Đơn vị Áp suất (PressureUnit)',
          kind: 'type',
          subpath: './types',
          summary: 'Tập đơn vị áp suất hợp lệ: "Pa" | "kPa" | "MPa" | "atm" | "bar" | "mmHg".',
          definition: 'Dùng cho convertPressure và các bảng quy đổi đơn vị.',
          syntax: { signature: 'type PressureUnit = "Pa" | "kPa" | "MPa" | "atm" | "bar" | "mmHg"', parameters: [] },
          exampleCode: `import { convertPressure } from 'fastthermodynamics';
const units = ['Pa', 'kPa', 'MPa', 'atm', 'bar', 'mmHg'];
const values = Object.fromEntries(units.map((u) => [u, Number(convertPressure(1, 'atm', u).toPrecision(5))]));
return { metrics: units.map((u) => ({ label: \`1 atm → \${u}\`, value: String(values[u]), unit: u })), values };`,
        }),
      ],
    },
    {
      id: 'types-models-results',
      name: 'Kiểu Thực thể & Kết quả (types-models-results)',
      description: 'Hợp đồng dữ liệu cho GasState, ThermoProcess, ThermoCycle, ProcessSolutionResult, MathValue và BigRat.',
      items: [
        api({
          id: 'ft-type-gas-state',
          groupId: 'types-models-results',
          name: 'GasState',
          title: 'Hợp đồng Thực thể GasState',
          kind: 'type',
          subpath: './types',
          summary: 'Thực thể bất biến kế thừa BaseEntity<"GasState"> chứa p (Pa), V (m³), T (K), n (mol), i.',
          definition: 'Mọi trường đều readonly và được deepFreeze tại thời điểm khởi tạo.',
          syntax: { signature: 'interface GasState extends BaseEntity<"GasState"> { readonly p: number; readonly V: number; readonly T: number; readonly n: number; readonly i: number }', parameters: [] },
          exampleCode: `import { createGasState } from 'fastthermodynamics';
const state = createGasState('S_contract', { p: 150_000, V: 0.01, T: 300, i: 5 });
return { metrics: [{ label: 'kind', value: state.kind }, { label: 'id', value: state.id }], state };`,
        }),
        api({
          id: 'ft-type-cycle-solution',
          groupId: 'types-models-results',
          name: 'CycleSolutionResult',
          title: 'Hợp đồng Kết quả Chu trình (CycleSolutionResult)',
          kind: 'type',
          subpath: './types',
          summary: 'Payload trả về của solveThermoCycle chứa steps, totalWorkByGas, efficiency, carnotEfficiencyBound.',
          definition: 'Đầy đủ thông số cho cả động cơ nhiệt (η) và chu trình ngược (COP).',
          syntax: { signature: 'interface CycleSolutionResult { readonly kind: "CycleSolutionResult"; readonly steps: readonly ProcessSolutionResult[]; readonly efficiency: number; ... }', parameters: [] },
          exampleCode: `import { createCarnotCycle, solveThermoCycle } from 'fastthermodynamics';
const sol = solveThermoCycle(createCarnotCycle('CS', { Th: 600, Tc: 300, V1: 0.005, V2: 0.01 }));
return { metrics: [{ label: 'kind', value: sol.kind }, { label: 'efficiency', value: (sol.efficiency * 100).toFixed(1) + '%' }], sol };`,
        }),
        api({
          id: 'ft-type-math-value-bigrat',
          groupId: 'types-models-results',
          name: 'MathValue & BigRat',
          title: 'Hợp đồng MathValue & BigRat',
          kind: 'type',
          subpath: './types',
          summary: 'Kiểu số học chuẩn (MathValue) và phân số hữu tỷ chính xác (BigRat với bigint num/den).',
          definition: 'Tương thích trực tiếp với encodeJson/decodeJson và hệ sinh thái fast*.',
          syntax: { signature: 'interface MathValue { value: number | null; exact?: string; display: string }\ninterface BigRat { num: bigint; den: bigint }', parameters: [] },
          exampleCode: `import { formatMathValue } from 'fastthermodynamics';
import { encodeJson, decodeJson } from 'fastthermodynamics/serialization';

const gammaRat = { num: 7n, den: 5n };
const mv = formatMathValue(Number(gammaRat.num) / Number(gammaRat.den), undefined, 2, '7/5');
const restored = decodeJson(encodeJson({ gammaRat, mv }));
return { metrics: [{ label: 'MathValue', value: mv.display }, { label: 'BigRat', value: \`\${restored.gammaRat.num}/\${restored.gammaRat.den}\` }], restored };`,
        }),
      ],
    },
    {
      id: 'types-graphics-theme',
      name: 'Kiểu Đồ họa & Giao diện (types-graphics-theme)',
      description: 'Hợp đồng SceneIR, SceneLayer, ThemeSpec, ErrorCode và ThermoTable.',
      items: [
        api({
          id: 'ft-type-scene-ir',
          groupId: 'types-graphics-theme',
          name: 'SceneIR',
          title: 'Hợp đồng Đồ họa Trung gian (SceneIR)',
          kind: 'type',
          subpath: './types',
          summary: 'Hợp đồng chung plan-007 chứa version, width, height, theme, viewport, layers và latexLabels.',
          definition: 'Là cầu nối duy nhất giữa lõi tính toán fastthermodynamics và mọi trình kết xuất SVG/Canvas/Studio.',
          syntax: { signature: 'interface SceneIR { readonly kind: "SceneIR"; readonly version: string; readonly layers: readonly SceneLayer[]; readonly latexLabels: readonly LatexLabel[] }', parameters: [] },
          exampleCode: `import { buildHeatEngineScene } from 'fastthermodynamics/ir';
const scene = buildHeatEngineScene({ Th: 600, Tc: 300, Qh: 1000, Qc: 500, W: 500 });
return {
  scene,
  metrics: [
    { label: 'kind', value: scene.kind },
    { label: 'version', value: scene.version },
    { label: 'layers', value: String(scene.layers.length) },
    { label: 'latexLabels', value: String(scene.latexLabels.length) },
  ],
};`,
        }),
        api({
          id: 'ft-type-theme-spec',
          groupId: 'types-graphics-theme',
          name: 'ThemeSpec & ThemeId',
          title: 'Hợp đồng ThemeSpec & ThemeId',
          kind: 'type',
          subpath: './types',
          summary: 'Cấu trúc 12 ThemeId và 10 slot màu chuẩn (canvas, grid, axis, ink, primary, secondary, accent, highlight, muted, series).',
          definition: 'Ánh xạ đồng nhất cho tất cả các gói fastgeo, fastcalc, fastgraph, faststats và fastthermodynamics.',
          syntax: { signature: 'interface ThemeSpec { readonly id: ThemeId; readonly meta: ThemeMeta; readonly showBackground: boolean; readonly slots: ThemeSlots }', parameters: [] },
          exampleCode: `import { getTheme } from 'fastthermodynamics/themes';
const spec = getTheme('exam-universal');
return { theme: spec, metrics: [{ label: 'id', value: spec.id }, { label: 'printSafe', value: String(spec.meta.printSafe) }] };`,
        }),
        api({
          id: 'ft-type-error-code',
          groupId: 'types-graphics-theme',
          name: 'ErrorCode & ThermoTable',
          title: 'Hợp đồng ErrorCode & ThermoTable',
          kind: 'type',
          subpath: './types',
          summary: 'Kiểu union 12 mã lỗi chuẩn và kiểu cấu trúc bảng dữ liệu có đơn vị.',
          definition: 'Đảm bảo kiểm định kiểu tĩnh ở biên giới giữa thư viện và ứng dụng tiêu thụ.',
          syntax: { signature: 'type ErrorCode = "INVALID_OPTION" | "INVALID_ID" | ... | "IO_ERROR"\ninterface ThermoTable { readonly kind: "ThermoTable"; readonly columns: readonly TableColumn[]; readonly rows: readonly Record[] }', parameters: [] },
          exampleCode: `import { FASTTHERMODYNAMICS_ERROR_CODES } from 'fastthermodynamics/errors';
import { toTable } from 'fastthermodynamics/serialization';

const table = toTable('Kiểm tra Hợp đồng ErrorCode', [
  { key: 'code', label: 'ErrorCode', align: 'left' },
], FASTTHERMODYNAMICS_ERROR_CODES.slice(0, 6).map((code) => ({ code })));
return { table };`,
        }),
      ],
    },
  ],
};
