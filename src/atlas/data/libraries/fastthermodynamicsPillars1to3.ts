import type { JsApiItem, JsMajorGroup } from '../../types/atlas';

function api(item: Omit<JsApiItem, 'modules' | 'relatedApis'> & Partial<Pick<JsApiItem, 'modules' | 'relatedApis'>>): JsApiItem {
  return {
    ...item,
    modules: item.modules ?? [{ name: item.subpath === '.' ? 'fastthermodynamics' : `fastthermodynamics${item.subpath.slice(1)}`, purpose: 'Subpath xuất API này' }],
    relatedApis: item.relatedApis ?? [],
  };
}

export const PILLAR_1_CONFIG: JsMajorGroup = {
  id: 'pillar-1-config',
  scope: 'public',
  name: '1. Cấu hình, Phiên bản & Ngữ cảnh',
  description: 'Quản lý phiên bản gói, thiết lập toàn cục và ngữ cảnh thực thi bất biến FastThermodynamicsContext.',
  groups: [
    {
      id: 'config-context',
      name: 'Phiên bản & Ngữ cảnh (config-context)',
      description: 'Các hằng phiên bản, kiểm tra tương thích và tạo ngữ cảnh tính toán cục bộ.',
      items: [
        api({
          id: 'ft-version',
          groupId: 'config-context',
          name: 'VERSION',
          title: 'Hằng phiên bản gói (VERSION)',
          kind: 'const',
          subpath: '.',
          summary: 'Chuỗi phiên bản ngữ nghĩa hiện tại của fastthermodynamics ("2.0.0").',
          definition: 'Xác định phiên bản phát hành hiện tại theo chuẩn SemVer để đồng bộ với JSAtlas và các Studio.',
          syntax: { signature: 'const VERSION: "2.0.0"', parameters: [], returnType: '"2.0.0"' },
          exampleCode: `import { VERSION, VERSION_DATE } from 'fastthermodynamics';
return {
  metrics: [
    { label: 'Phiên bản', value: VERSION },
    { label: 'Ngày phát hành', value: VERSION_DATE },
  ],
  VERSION,
  VERSION_DATE,
};`,
          exampleCaption: 'Kiểm tra hằng phiên bản và ngày phát hành gói.',
        }),
        api({
          id: 'ft-version-date',
          groupId: 'config-context',
          name: 'VERSION_DATE',
          title: 'Ngày phát hành phiên bản (VERSION_DATE)',
          kind: 'const',
          subpath: '.',
          summary: 'Ngày phát hành bản dựng theo định dạng ISO YYYY-MM-DD.',
          definition: 'Cung cấp mốc thời gian phát hành tương ứng với VERSION.',
          syntax: { signature: 'const VERSION_DATE: "2026-12-12"', parameters: [], returnType: '"2026-12-12"' },
          exampleCode: `import { VERSION_DATE, VERSION } from 'fastthermodynamics';
return {
  metrics: [{ label: 'Ngày phát hành', value: VERSION_DATE, note: \`v\${VERSION}\` }],
  VERSION_DATE,
};`,
        }),
        api({
          id: 'ft-require-version',
          groupId: 'config-context',
          name: 'requireVersion',
          title: 'Kiểm định phiên bản tối thiểu (requireVersion)',
          kind: 'function',
          subpath: '.',
          summary: 'Xác nhận phiên bản gói hiện tại >= minVersion hoặc ném FastThermodynamicsError.',
          definition: 'Fail-fast với mã LIMIT_EXCEEDED nếu phiên bản gói không đáp ứng yêu cầu tối thiểu.',
          syntax: {
            signature: 'requireVersion(minVersion: string): true',
            parameters: [{ name: 'minVersion', type: 'string', required: true, description: 'Chuỗi SemVer tối thiểu (ví dụ "2.0.0").' }],
            returnType: 'true',
          },
          exampleCode: `import { requireVersion, VERSION } from 'fastthermodynamics';
const compatible = requireVersion('2.0.0');
return {
  metrics: [
    { label: 'Yêu cầu >= 2.0.0', value: compatible ? 'Đạt' : 'Không đạt' },
    { label: 'Phiên bản hiện hành', value: VERSION },
  ],
  compatible,
};`,
        }),
        api({
          id: 'ft-configure-global',
          groupId: 'config-context',
          name: 'configureGlobal',
          title: 'Thiết lập cấu hình toàn cục (configureGlobal)',
          kind: 'function',
          subpath: '.',
          summary: 'Cập nhật cấu hình mặc định (locale, theme, tolerance, precision, signConvention).',
          definition: 'Xác thực chặt bằng rejectUnknownKeys và trả về bản sao GlobalSetup đã đóng băng.',
          syntax: {
            signature: 'configureGlobal(options: GlobalSetupOptions): GlobalSetup',
            parameters: [{ name: 'options', type: 'GlobalSetupOptions', required: true, description: 'Tùy chọn ngôn ngữ, theme, độ chính xác, quy ước dấu.' }],
            returnType: 'GlobalSetup',
          },
          exampleCode: `import { configureGlobal, getGlobalSetup } from 'fastthermodynamics';
const before = getGlobalSetup();
const updated = configureGlobal({ locale: 'vi', precision: 4, signConvention: 'iupac' });
return {
  metrics: [
    { label: 'Locale', value: updated.locale },
    { label: 'Quy ước dấu', value: updated.signConvention },
    { label: 'Độ chính xác', value: String(updated.precision), unit: 'chữ số' },
  ],
  before,
  updated,
};`,
        }),
        api({
          id: 'ft-get-global-setup',
          groupId: 'config-context',
          name: 'getGlobalSetup',
          title: 'Đọc cấu hình toàn cục (getGlobalSetup)',
          kind: 'function',
          subpath: '.',
          summary: 'Trả về đối tượng GlobalSetup hiện hành (bất biến).',
          definition: 'Truy xuất các thiết lập mặc định của gói mà không gây đột biến trạng thái.',
          syntax: { signature: 'getGlobalSetup(): GlobalSetup', parameters: [], returnType: 'GlobalSetup' },
          exampleCode: `import { getGlobalSetup } from 'fastthermodynamics';
const setup = getGlobalSetup();
return {
  metrics: [
    { label: 'Theme mặc định', value: setup.theme },
    { label: 'Sai số tolerance', value: String(setup.tolerance) },
    { label: 'Đơn vị góc', value: setup.angleUnit },
  ],
  setup,
};`,
        }),
        api({
          id: 'ft-create-context',
          groupId: 'config-context',
          name: 'createContext',
          title: 'Khởi tạo ngữ cảnh cục bộ (createContext)',
          kind: 'function',
          subpath: '.',
          summary: 'Tạo đối tượng FastThermodynamicsContext bất biến cho một phiên tính toán độc lập.',
          definition: 'Cho phép truyền cấu hình riêng (ví dụ quy ước dấu engineering ΔU = Q - W hoặc theme blueprint-cad) mà không thay đổi trạng thái toàn cục.',
          syntax: {
            signature: 'createContext(options?: GlobalSetupOptions): FastThermodynamicsContext',
            parameters: [{ name: 'options', type: 'GlobalSetupOptions', required: false, description: 'Các trường ghi đè so với GlobalSetup.' }],
            returnType: 'FastThermodynamicsContext',
          },
          exampleCode: `import { createContext } from 'fastthermodynamics';
const ctx = createContext({ theme: 'blueprint-cad', signConvention: 'engineering', precision: 5 });
return {
  metrics: [
    { label: 'Kind', value: ctx.kind },
    { label: 'Theme', value: ctx.theme },
    { label: 'Quy ước dấu', value: ctx.signConvention },
    { label: 'Đã đóng băng', value: String(Object.isFrozen(ctx)) },
  ],
  ctx,
};`,
        }),
        api({
          id: 'ft-default-context',
          groupId: 'config-context',
          name: 'defaultContext',
          title: 'Ngữ cảnh mặc định (defaultContext)',
          kind: 'const',
          subpath: '.',
          summary: 'Thể hiện FastThermodynamicsContext mặc định được khởi tạo sẵn và đóng băng.',
          definition: 'Ngữ cảnh chuẩn dùng chung cho các phép tính không truyền context riêng.',
          syntax: { signature: 'const defaultContext: FastThermodynamicsContext', parameters: [], returnType: 'FastThermodynamicsContext' },
          exampleCode: `import { defaultContext } from 'fastthermodynamics';
return {
  metrics: [
    { label: 'Locale', value: defaultContext.locale },
    { label: 'Theme', value: defaultContext.theme },
    { label: 'Quy ước dấu', value: defaultContext.signConvention },
  ],
  defaultContext,
};`,
        }),
      ],
    },
  ],
};

export const PILLAR_2_DATA: JsMajorGroup = {
  id: 'pillar-2-data',
  scope: 'public',
  name: '2. Khởi tạo & Biến đổi Dữ liệu',
  description: 'Khởi tạo các thực thể nhiệt động bất biến, hằng số chuẩn SI, vật liệu chuyển thể và quy đổi đơn vị.',
  groups: [
    {
      id: 'data-create',
      name: 'Khởi tạo Thực thể (data-create)',
      description: 'Tạo GasState, GasSample, ThermoProcess, ThermoCycle, ThermalBody và PhaseMaterial bất biến.',
      items: [
        api({
          id: 'ft-create-gas-state',
          groupId: 'data-create',
          name: 'createGasState',
          title: 'Khởi tạo Trạng thái Khí lý tưởng (createGasState)',
          kind: 'function',
          subpath: '.',
          summary: 'Khởi tạo thực thể GasState (p, V, T, n, i) bất biến; tự giải đại lượng còn thiếu từ pV = nRT.',
          definition: 'Truyền ít nhất 3 trong 4 đại lượng (p, V, T, n); hàm tự suy đại lượng thứ 4 theo phương trình Clapeyron–Mendeleev và đóng băng kết quả.',
          syntax: {
            signature: 'createGasState(id: Identifier, input: GasStateInput): GasState',
            parameters: [
              { name: 'id', type: 'Identifier', required: true, description: 'Mã định danh hợp lệ (/^[A-Za-z][A-Za-z0-9_-]*$/).' },
              { name: 'input', type: 'GasStateInput', required: true, description: 'Thông số { p?, V?, T?, n?, i?, label? } theo hệ SI.' },
            ],
            returnType: 'GasState',
          },
          relatedApis: [{ name: 'solveIdealGas', targetId: 'ft-solve-ideal-gas', note: 'Giải phương trình trạng thái kèm độ lệch dư' }],
          exampleCode: `import { createGasState } from 'fastthermodynamics';
import { formatStateTable } from 'fastthermodynamics/serialization';

const s1 = createGasState('S1', { p: 200_000, V: 0.012, T: 300, i: 5, label: '1' });
const s2 = createGasState('S2', { V: 0.024, T: 450, n: s1.n, i: 5, label: '2' });
return {
  metrics: [
    { label: 'Số mol n', value: s1.n.toFixed(4), unit: 'mol' },
    { label: 'Áp suất p₂', value: (s2.p / 1000).toFixed(2), unit: 'kPa' },
    { label: 'Bất biến (deepFreeze)', value: String(Object.isFrozen(s1)) },
  ],
  table: formatStateTable([s1, s2]),
  s1,
  s2,
};`,
        }),
        api({
          id: 'ft-create-gas-sample',
          groupId: 'data-create',
          name: 'createGasSample',
          title: 'Khởi tạo Mẫu khí / Hỗn hợp khí (createGasSample)',
          kind: 'function',
          subpath: '.',
          summary: 'Khởi tạo mẫu khí đơn chất hoặc hỗn hợp nhiều khí, tự tính khối lượng mol trung bình và γ.',
          definition: 'Tính tổng số mol, tổng khối lượng, M trung bình, bậc tự do hiệu dụng i và hệ số đoạn nhiệt γ = (i+2)/i.',
          syntax: {
            signature: 'createGasSample(id: Identifier, input: GasSampleInput): GasSample',
            parameters: [
              { name: 'id', type: 'Identifier', required: true, description: 'Mã định danh mẫu khí.' },
              { name: 'input', type: 'GasSampleInput', required: true, description: 'Thông số khí đơn hoặc mảng components.' },
            ],
            returnType: 'GasSample',
          },
          exampleCode: `import { createGasSample } from 'fastthermodynamics';
const air = createGasSample('dry_air', {
  name: 'Hỗn hợp He + N₂',
  components: [
    { name: 'Helium', formula: 'He', moles: 1.0, molarMass: 0.004, dof: 3 },
    { name: 'Nitrogen', formula: 'N₂', moles: 3.0, molarMass: 0.028, dof: 5 },
  ],
});
return {
  metrics: [
    { label: 'Tổng số mol', value: air.totalMoles.toFixed(2), unit: 'mol' },
    { label: 'M trung bình', value: (air.averageMolarMass * 1000).toFixed(2), unit: 'g/mol' },
    { label: 'Bậc tự do hiệu dụng i', value: air.effectiveDof.toFixed(2) },
    { label: 'Hệ số đoạn nhiệt γ', value: air.gamma.toFixed(4) },
  ],
  air,
};`,
        }),
        api({
          id: 'ft-create-thermo-process',
          groupId: 'data-create',
          name: 'createThermoProcess',
          title: 'Khởi tạo Quá trình Nhiệt động (createThermoProcess)',
          kind: 'function',
          subpath: '.',
          summary: 'Tạo quá trình đẳng tích, đẳng áp, đẳng nhiệt, đoạn nhiệt, đa hướng hoặc tuyến tính p-V.',
          definition: 'Nếu không truyền trạng thái cuối `to`, tự động giải trạng thái cuối từ loại quá trình và đích targetP/targetV/targetT.',
          syntax: {
            signature: 'createThermoProcess(id: Identifier, input: ThermoProcessInput): ThermoProcess',
            parameters: [
              { name: 'id', type: 'Identifier', required: true, description: 'Mã định danh quá trình.' },
              { name: 'input', type: 'ThermoProcessInput', required: true, description: '{ processType, from, to? | targetP/V/T?, polytropicIndex? }' },
            ],
            returnType: 'ThermoProcess',
          },
          exampleCode: `import { createGasState, createThermoProcess } from 'fastthermodynamics';
import { buildPVDiagramScene } from 'fastthermodynamics/ir';

const s1 = createGasState('S1', { p: 400_000, V: 0.005, T: 400, i: 5, label: '1' });
const proc = createThermoProcess('adiab12', {
  processType: 'adiabatic',
  from: s1,
  targetV: 0.015,
  label: '1→2 Giãn đoạn nhiệt',
});
const scene = buildPVDiagramScene(proc, { theme: 'sgk-vietnam' });
return {
  scene,
  metrics: [
    { label: 'p₂', value: (proc.to.p / 1000).toFixed(2), unit: 'kPa' },
    { label: 'T₂', value: proc.to.T.toFixed(1), unit: 'K' },
    { label: 'Chỉ số γ', value: String(proc.polytropicIndex?.toFixed(2)) },
  ],
  proc,
};`,
        }),
        api({
          id: 'ft-create-thermo-cycle',
          groupId: 'data-create',
          name: 'createThermoCycle',
          title: 'Khởi tạo Chu trình Nhiệt động (createThermoCycle)',
          kind: 'function',
          subpath: '.',
          summary: 'Gộp danh sách các ThermoProcess thành một ThermoCycle và kiểm tra tính khép kín.',
          definition: 'Kiểm tra trùng lặp ID quá trình và tự xác định trường `closed` dựa trên sự khớp trạng thái đầu–cuối.',
          syntax: {
            signature: 'createThermoCycle(id: Identifier, input: ThermoCycleInput): ThermoCycle',
            parameters: [
              { name: 'id', type: 'Identifier', required: true, description: 'Mã chu trình.' },
              { name: 'input', type: 'ThermoCycleInput', required: true, description: '{ cycleType?, processes, label? }' },
            ],
            returnType: 'ThermoCycle',
          },
          exampleCode: `import { createGasState, createThermoProcess, createThermoCycle, solveThermoCycle } from 'fastthermodynamics';
import { buildPVDiagramScene } from 'fastthermodynamics/ir';

const s1 = createGasState('A', { p: 100_000, V: 0.01, T: 300, i: 3, label: '1' });
const s2 = createGasState('B', { p: 300_000, V: 0.01, n: s1.n, i: 3, label: '2' });
const s3 = createGasState('C', { p: 100_000, V: 0.03, n: s1.n, i: 3, label: '3' });
const cycle = createThermoCycle('tri_cycle', {
  cycleType: 'custom',
  label: 'Chu trình tam giác 1-2-3-1',
  processes: [
    createThermoProcess('p12', { processType: 'isochoric', from: s1, to: s2, label: '1→2 Đẳng tích' }),
    createThermoProcess('p23', { processType: 'linear', from: s2, to: s3, label: '2→3 Đoạn thẳng' }),
    createThermoProcess('p31', { processType: 'isobaric', from: s3, to: s1, label: '3→1 Đẳng áp' }),
  ],
});
const sol = solveThermoCycle(cycle);
return {
  scene: buildPVDiagramScene(sol),
  metrics: [
    { label: 'Khép kín', value: cycle.closed ? 'Có' : 'Không' },
    { label: 'Công chu trình A', value: (sol.totalWorkByGas / 1000).toFixed(2), unit: 'kJ' },
    { label: 'Hiệu suất η', value: (sol.efficiency * 100).toFixed(2), unit: '%' },
  ],
  cycle,
};`,
        }),
        api({
          id: 'ft-create-thermal-body',
          groupId: 'data-create',
          name: 'createThermalBody',
          title: 'Khởi tạo Vật trao đổi nhiệt (createThermalBody)',
          kind: 'function',
          subpath: '.',
          summary: 'Tạo thực thể ThermalBody (khối lượng m, nhiệt dung riêng c, nhiệt độ T) cho nhiệt lượng học.',
          definition: 'Hỗ trợ nhập nhiệt độ theo °C hoặc K và tự quy đổi chuẩn sang Kelvin.',
          syntax: {
            signature: 'createThermalBody(id: Identifier, input: ThermalBodyInput): ThermalBody',
            parameters: [
              { name: 'id', type: 'Identifier', required: true, description: 'Mã vật.' },
              { name: 'input', type: 'ThermalBodyInput', required: true, description: '{ name?, mass, specificHeat, temperature, temperatureUnit? }' },
            ],
            returnType: 'ThermalBody',
          },
          exampleCode: `import { createThermalBody } from 'fastthermodynamics';
const copper = createThermalBody('cu_block', {
  name: 'Khối đồng',
  mass: 0.5,
  specificHeat: 380,
  temperature: 120,
  temperatureUnit: 'C',
  phase: 'solid',
});
return {
  metrics: [
    { label: 'Khối lượng m', value: copper.mass.toFixed(2), unit: 'kg' },
    { label: 'Nhiệt dung riêng c', value: String(copper.specificHeat), unit: 'J/(kg·K)' },
    { label: 'Nhiệt độ T', value: copper.temperature.toFixed(2), unit: 'K' },
  ],
  copper,
};`,
        }),
        api({
          id: 'ft-create-phase-material',
          groupId: 'data-create',
          name: 'createPhaseMaterial',
          title: 'Khởi tạo Vật liệu Chuyển thể (createPhaseMaterial)',
          kind: 'function',
          subpath: '.',
          summary: 'Định nghĩa vật liệu với nhiệt dung riêng 3 pha, điểm nóng chảy/sôi và ẩn nhiệt λ, L.',
          definition: 'Kiểm định boilingPoint > meltingPoint và trả về thực thể PhaseMaterial bất biến.',
          syntax: {
            signature: 'createPhaseMaterial(id: Identifier, input: PhaseMaterialInput): PhaseMaterial',
            parameters: [
              { name: 'id', type: 'Identifier', required: true, description: 'Mã vật liệu.' },
              { name: 'input', type: 'PhaseMaterialInput', required: true, description: 'Thông số 3 pha và ẩn nhiệt chuyển thể.' },
            ],
            returnType: 'PhaseMaterial',
          },
          exampleCode: `import { createPhaseMaterial } from 'fastthermodynamics';
const aluminum = createPhaseMaterial('aluminum', {
  name: 'Nhôm (Al)',
  cSolid: 880,
  cLiquid: 1080,
  cGas: 750,
  meltingPoint: 933.5,
  boilingPoint: 2792,
  latentFusion: 3.97e5,
  latentVapor: 1.05e7,
  molarMass: 0.02698,
});
return {
  metrics: [
    { label: 'Điểm nóng chảy', value: aluminum.meltingPoint.toFixed(1), unit: 'K' },
    { label: 'Điểm sôi', value: aluminum.boilingPoint.toFixed(1), unit: 'K' },
    { label: 'Nhiệt nóng chảy λ', value: (aluminum.latentFusion / 1e5).toFixed(2), unit: '×10⁵ J/kg' },
  ],
  aluminum,
};`,
        }),
      ],
    },
    {
      id: 'data-special',
      name: 'Hằng số & Chu trình Mẫu (data-special)',
      description: 'Hằng số SI chuẩn, mẫu nước H₂O và bộ dựng nhanh các chu trình kinh điển Carnot, Otto, Diesel.',
      items: [
        api({
          id: 'ft-thermo-constants',
          groupId: 'data-special',
          name: 'THERMO_CONSTANTS',
          title: 'Bảng Hằng số Nhiệt động SI (THERMO_CONSTANTS)',
          kind: 'const',
          subpath: '.',
          summary: 'Hằng số CODATA chuẩn: R, N_A, k_B, p₀, T₀, g, hệ số đổi atm/bar/mmHg/cal và thông số nước.',
          definition: 'Đối tượng bất biến cung cấp mọi hằng số nền tảng dùng xuyên suốt thư viện.',
          syntax: { signature: 'const THERMO_CONSTANTS: ThermoConstants', parameters: [], returnType: 'ThermoConstants' },
          exampleCode: `import { THERMO_CONSTANTS } from 'fastthermodynamics';
import { toTable } from 'fastthermodynamics/serialization';

const table = toTable('Hằng số Vật lý Nhiệt động học (SI)', [
  { key: 'sym', label: 'Ký hiệu', align: 'left' },
  { key: 'val', label: 'Giá trị', align: 'right' },
  { key: 'unit', label: 'Đơn vị', align: 'left' },
], [
  { sym: 'R', val: THERMO_CONSTANTS.R, unit: 'J/(mol·K)' },
  { sym: 'N_A', val: THERMO_CONSTANTS.N_A.toExponential(4), unit: 'mol⁻¹' },
  { sym: 'k_B', val: THERMO_CONSTANTS.k_B.toExponential(4), unit: 'J/K' },
  { sym: 'p₀', val: THERMO_CONSTANTS.p0, unit: 'Pa' },
  { sym: 'T₀', val: THERMO_CONSTANTS.T0, unit: 'K' },
]);
return { table, THERMO_CONSTANTS };`,
        }),
        api({
          id: 'ft-water-material',
          groupId: 'data-special',
          name: 'WATER_MATERIAL',
          title: 'Vật liệu chuẩn Nước H₂O (WATER_MATERIAL)',
          kind: 'const',
          subpath: '.',
          summary: 'PhaseMaterial dựng sẵn cho nước (c_đá = 2100, c_nước = 4186, λ = 3.34e5, L = 2.26e6 J/kg).',
          definition: 'Dùng trực tiếp cho các bài toán nóng chảy nước đá, hóa hơi và đồ thị chuyển pha T–Q.',
          syntax: { signature: 'const WATER_MATERIAL: PhaseMaterial', parameters: [], returnType: 'PhaseMaterial' },
          exampleCode: `import { WATER_MATERIAL, solvePhaseTransition } from 'fastthermodynamics';
import { buildPhaseDiagramScene } from 'fastthermodynamics/ir';

const res = solvePhaseTransition({
  material: WATER_MATERIAL,
  mass: 0.5,
  initialTemperature: 263.15,
  heatInput: 1_600_000,
});
return {
  scene: buildPhaseDiagramScene(res),
  metrics: [
    { label: 'Nhiệt độ cuối', value: res.finalTemperatureC.toFixed(1), unit: '°C' },
    { label: 'Pha cuối', value: res.finalPhase },
  ],
  WATER_MATERIAL,
};`,
        }),
        api({
          id: 'ft-create-carnot-cycle',
          groupId: 'data-special',
          name: 'createCarnotCycle',
          title: 'Dựng chu trình Carnot thuận nghịch (createCarnotCycle)',
          kind: 'function',
          subpath: '.',
          summary: 'Khởi tạo nhanh chu trình Carnot gồm 2 đường đẳng nhiệt (Th, Tc) và 2 đường đoạn nhiệt.',
          definition: 'Tự tính V₃, V₄ khép kín chính xác theo phương trình đoạn nhiệt để hiệu suất bằng đúng 1 - Tc/Th.',
          syntax: {
            signature: 'createCarnotCycle(id: string, params: { Th, Tc, V1, V2, n?, i? }): ThermoCycle',
            parameters: [
              { name: 'id', type: 'string', required: true, description: 'Mã chu trình.' },
              { name: 'params', type: 'object', required: true, description: 'Nhiệt độ nguồn nóng Th, lạnh Tc, thể tích V1 < V2.' },
            ],
            returnType: 'ThermoCycle',
          },
          exampleCode: `import { createCarnotCycle, solveThermoCycle } from 'fastthermodynamics';
import { buildPVDiagramScene } from 'fastthermodynamics/ir';
import { formatCycleTable } from 'fastthermodynamics/serialization';

const carnot = createCarnotCycle('carnot_demo', { Th: 600, Tc: 300, V1: 0.005, V2: 0.012, n: 1, i: 5 });
const sol = solveThermoCycle(carnot);
return {
  scene: buildPVDiagramScene(sol, { theme: 'sgk-vietnam' }),
  table: formatCycleTable(sol),
  metrics: [
    { label: 'Hiệu suất η', value: (sol.efficiency * 100).toFixed(2), unit: '%' },
    { label: 'Công có ích A', value: (sol.totalWorkByGas / 1000).toFixed(2), unit: 'kJ' },
    { label: 'ΔS chu trình', value: sol.netDeltaS.toFixed(6), unit: 'J/K' },
  ],
};`,
        }),
        api({
          id: 'ft-create-otto-cycle',
          groupId: 'data-special',
          name: 'createOttoCycle',
          title: 'Dựng chu trình Otto động cơ xăng (createOttoCycle)',
          kind: 'function',
          subpath: '.',
          summary: 'Khởi tạo chu trình Otto gồm 2 đoạn nhiệt và 2 đẳng tích với tỉ số nén r.',
          definition: 'Xác định đủ 4 trạng thái khí và trả về ThermoCycle khép kín với η = 1 - 1/r^(γ-1).',
          syntax: {
            signature: 'createOttoCycle(id: string, params: { p1, V1, T1, compressionRatio, peakTemperature, i? }): ThermoCycle',
            parameters: [
              { name: 'id', type: 'string', required: true, description: 'Mã chu trình.' },
              { name: 'params', type: 'object', required: true, description: 'Trạng thái đầu, tỉ số nén r > 1 và nhiệt độ đỉnh T3.' },
            ],
            returnType: 'ThermoCycle',
          },
          exampleCode: `import { createOttoCycle, solveThermoCycle } from 'fastthermodynamics';
import { buildPVDiagramScene } from 'fastthermodynamics/ir';

const otto = createOttoCycle('otto_demo', {
  p1: 100_000,
  V1: 0.002,
  T1: 300,
  compressionRatio: 8,
  peakTemperature: 1800,
  i: 5,
});
const sol = solveThermoCycle(otto);
return {
  scene: buildPVDiagramScene(sol, { theme: 'nordic-textbook' }),
  metrics: [
    { label: 'Hiệu suất Otto η', value: (sol.efficiency * 100).toFixed(2), unit: '%' },
    { label: 'Công chu trình', value: sol.totalWorkByGas.toFixed(1), unit: 'J' },
    { label: 'Nhiệt nhận Q₁', value: sol.totalHeatAbsorbed.toFixed(1), unit: 'J' },
  ],
};`,
        }),
        api({
          id: 'ft-create-diesel-cycle',
          groupId: 'data-special',
          name: 'createDieselCycle',
          title: 'Dựng chu trình Diesel (createDieselCycle)',
          kind: 'function',
          subpath: '.',
          summary: 'Khởi tạo chu trình Diesel gồm nén đoạn nhiệt, đốt đẳng áp (tỉ số giãn sớm rc), giãn đoạn nhiệt và xả đẳng tích.',
          definition: 'Mô phỏng chính xác động cơ Diesel lý tưởng với tỉ số nén r và tỉ số cắt nhiên liệu rc.',
          syntax: {
            signature: 'createDieselCycle(id: string, params: { p1, V1, T1, compressionRatio, cutoffRatio, i? }): ThermoCycle',
            parameters: [
              { name: 'id', type: 'string', required: true, description: 'Mã chu trình.' },
              { name: 'params', type: 'object', required: true, description: 'Thông số ban đầu, r > rc > 1.' },
            ],
            returnType: 'ThermoCycle',
          },
          exampleCode: `import { createDieselCycle, solveThermoCycle } from 'fastthermodynamics';
import { buildPVDiagramScene } from 'fastthermodynamics/ir';

const diesel = createDieselCycle('diesel_demo', {
  p1: 100_000,
  V1: 0.003,
  T1: 300,
  compressionRatio: 16,
  cutoffRatio: 2.2,
  i: 5,
});
const sol = solveThermoCycle(diesel);
return {
  scene: buildPVDiagramScene(sol, { theme: 'swiss-editorial' }),
  metrics: [
    { label: 'Hiệu suất Diesel η', value: (sol.efficiency * 100).toFixed(2), unit: '%' },
    { label: 'Giới hạn Carnot', value: (sol.carnotEfficiencyBound * 100).toFixed(2), unit: '%' },
    { label: 'Công chu trình', value: (sol.totalWorkByGas / 1000).toFixed(2), unit: 'kJ' },
  ],
};`,
        }),
      ],
    },
    {
      id: 'data-transform',
      name: 'Quy đổi Đơn vị & Định dạng (data-transform)',
      description: 'Chuyển đổi chuẩn xác giữa °C ↔ K, Pa/kPa/MPa/atm/bar/mmHg, m³/L/mL và J/kJ/cal/kcal.',
      items: [
        api({
          id: 'ft-celsius-to-kelvin',
          groupId: 'data-transform',
          name: 'celsiusToKelvin',
          title: 'Đổi độ Celsius sang Kelvin (celsiusToKelvin)',
          kind: 'function',
          subpath: '.',
          summary: 'Chuyển đổi nhiệt độ từ °C sang K (T = t + 273.15), kiểm định không dưới 0 K.',
          definition: 'Ném INVALID_INPUT nếu giá trị nhỏ hơn độ không tuyệt đối (-273.15 °C).',
          syntax: {
            signature: 'celsiusToKelvin(celsius: number): number',
            parameters: [{ name: 'celsius', type: 'number', required: true, description: 'Nhiệt độ theo °C.' }],
            returnType: 'number',
          },
          exampleCode: `import { celsiusToKelvin } from 'fastthermodynamics';
const k27 = celsiusToKelvin(27);
const k100 = celsiusToKelvin(100);
return {
  metrics: [
    { label: '27 °C → K', value: k27.toFixed(2), unit: 'K' },
    { label: '100 °C → K', value: k100.toFixed(2), unit: 'K' },
  ],
  k27,
  k100,
};`,
        }),
        api({
          id: 'ft-kelvin-to-celsius',
          groupId: 'data-transform',
          name: 'kelvinToCelsius',
          title: 'Đổi độ Kelvin sang Celsius (kelvinToCelsius)',
          kind: 'function',
          subpath: '.',
          summary: 'Chuyển đổi nhiệt độ từ K sang °C (t = T - 273.15), từ chối nhiệt độ Kelvin âm.',
          definition: 'Đảm bảo tính hợp lệ vật lý của thang nhiệt độ tuyệt đối.',
          syntax: {
            signature: 'kelvinToCelsius(kelvin: number): number',
            parameters: [{ name: 'kelvin', type: 'number', required: true, description: 'Nhiệt độ tuyệt đối (K >= 0).' }],
            returnType: 'number',
          },
          exampleCode: `import { kelvinToCelsius } from 'fastthermodynamics';
const cRoom = kelvinToCelsius(300.15);
const cZero = kelvinToCelsius(0);
return {
  metrics: [
    { label: '300.15 K → °C', value: cRoom.toFixed(2), unit: '°C' },
    { label: '0 K → °C', value: cZero.toFixed(2), unit: '°C' },
  ],
  cRoom,
  cZero,
};`,
        }),
        api({
          id: 'ft-convert-pressure',
          groupId: 'data-transform',
          name: 'convertPressure',
          title: 'Quy đổi đơn vị Áp suất (convertPressure)',
          kind: 'function',
          subpath: '.',
          summary: 'Quy đổi chính xác giữa Pa, kPa, MPa, atm, bar và mmHg.',
          definition: 'Dùng chuẩn 1 atm = 101325 Pa = 760 mmHg, 1 bar = 10⁵ Pa.',
          syntax: {
            signature: 'convertPressure(value: number, from: PressureUnit, to: PressureUnit): number',
            parameters: [
              { name: 'value', type: 'number', required: true, description: 'Giá trị áp suất.' },
              { name: 'from', type: 'PressureUnit', required: true, description: 'Đơn vị nguồn.' },
              { name: 'to', type: 'PressureUnit', required: true, description: 'Đơn vị đích.' },
            ],
            returnType: 'number',
          },
          exampleCode: `import { convertPressure } from 'fastthermodynamics';
return {
  metrics: [
    { label: '1 atm → Pa', value: convertPressure(1, 'atm', 'Pa').toFixed(0), unit: 'Pa' },
    { label: '1 atm → mmHg', value: convertPressure(1, 'atm', 'mmHg').toFixed(1), unit: 'mmHg' },
    { label: '2.5 bar → kPa', value: convertPressure(2.5, 'bar', 'kPa').toFixed(1), unit: 'kPa' },
  ],
};`,
        }),
        api({
          id: 'ft-convert-volume',
          groupId: 'data-transform',
          name: 'convertVolume',
          title: 'Quy đổi đơn vị Thể tích (convertVolume)',
          kind: 'function',
          subpath: '.',
          summary: 'Quy đổi chính xác giữa m³, L, mL và cm³.',
          definition: '1 m³ = 1000 L = 10⁶ cm³.',
          syntax: {
            signature: 'convertVolume(value: number, from: VolumeUnit, to: VolumeUnit): number',
            parameters: [
              { name: 'value', type: 'number', required: true, description: 'Giá trị thể tích.' },
              { name: 'from', type: 'VolumeUnit', required: true, description: 'Đơn vị nguồn.' },
              { name: 'to', type: 'VolumeUnit', required: true, description: 'Đơn vị đích.' },
            ],
            returnType: 'number',
          },
          exampleCode: `import { convertVolume } from 'fastthermodynamics';
return {
  metrics: [
    { label: '22.4 L → m³', value: convertVolume(22.4, 'L', 'm3').toFixed(4), unit: 'm³' },
    { label: '0.005 m³ → L', value: convertVolume(0.005, 'm3', 'L').toFixed(1), unit: 'L' },
    { label: '250 cm³ → L', value: convertVolume(250, 'cm3', 'L').toFixed(2), unit: 'L' },
  ],
};`,
        }),
        api({
          id: 'ft-convert-energy',
          groupId: 'data-transform',
          name: 'convertEnergy',
          title: 'Quy đổi đơn vị Năng lượng / Nhiệt lượng (convertEnergy)',
          kind: 'function',
          subpath: '.',
          summary: 'Quy đổi giữa J, kJ, cal và kcal (1 cal = 4.184 J).',
          definition: 'Dùng để chuyển đổi nhanh giữa công cơ học (J) và nhiệt lượng (cal).',
          syntax: {
            signature: 'convertEnergy(value: number, from: EnergyUnit, to: EnergyUnit): number',
            parameters: [
              { name: 'value', type: 'number', required: true, description: 'Giá trị năng lượng.' },
              { name: 'from', type: 'EnergyUnit', required: true, description: 'Đơn vị nguồn.' },
              { name: 'to', type: 'EnergyUnit', required: true, description: 'Đơn vị đích.' },
            ],
            returnType: 'number',
          },
          exampleCode: `import { convertEnergy } from 'fastthermodynamics';
return {
  metrics: [
    { label: '500 cal → J', value: convertEnergy(500, 'cal', 'J').toFixed(1), unit: 'J' },
    { label: '4.184 kJ → kcal', value: convertEnergy(4.184, 'kJ', 'kcal').toFixed(3), unit: 'kcal' },
  ],
};`,
        }),
        api({
          id: 'ft-format-math-value',
          groupId: 'data-transform',
          name: 'formatMathValue',
          title: 'Đóng gói Giá trị Toán học (formatMathValue)',
          kind: 'function',
          subpath: '.',
          summary: 'Tạo đối tượng MathValue bất biến gồm giá trị số, biểu diễn hiển thị và ký hiệu chính xác.',
          definition: 'Chuẩn hóa hiển thị số thập phân hoặc ký hiệu khoa học kèm đơn vị theo guide-003.',
          syntax: {
            signature: 'formatMathValue(value: number | null, unit?: string, precision?: number, exact?: string): MathValue',
            parameters: [
              { name: 'value', type: 'number | null', required: true, description: 'Giá trị số học.' },
              { name: 'unit', type: 'string', required: false, description: 'Đơn vị đo.' },
              { name: 'precision', type: 'number', required: false, description: 'Số chữ số thập phân.' },
              { name: 'exact', type: 'string', required: false, description: 'Biểu diễn dạng chính xác/LaTeX.' },
            ],
            returnType: 'MathValue',
          },
          exampleCode: `import { formatMathValue, THERMO_CONSTANTS } from 'fastthermodynamics';
const mvR = formatMathValue(THERMO_CONSTANTS.R, 'J/(mol·K)', 3);
const mvKb = formatMathValue(THERMO_CONSTANTS.k_B, 'J/K', 3, '1.380649 × 10⁻²³');
return {
  metrics: [
    { label: 'Hằng số R', value: mvR.display },
    { label: 'Hằng số Boltzmann k_B', value: mvKb.display },
  ],
  mvR,
  mvKb,
};`,
        }),
      ],
    },
  ],
};

export const PILLAR_3_COMPUTE: JsMajorGroup = {
  id: 'pillar-3-compute',
  scope: 'public',
  name: '3. Tính toán, Giải thuật & Kiểm tra',
  description: 'Toàn bộ bộ giải Vật lý Nhiệt: Khí lý tưởng, Động học phân tử, Nguyên lý I & II, Chu trình, Nhiệt lượng học, Chuyển pha & Độ ẩm.',
  groups: [
    {
      id: 'compute-metrics',
      name: 'Đại lượng & Chỉ số Nhiệt động (compute-metrics)',
      description: 'Tính vận tốc phân tử, nội năng, nhiệt dung mol, entropy, điểm sôi, độ ẩm, nở nhiệt và dẫn nhiệt.',
      items: [
        api({
          id: 'ft-compute-kinetic-theory',
          groupId: 'compute-metrics',
          name: 'computeKineticTheory',
          title: 'Thuyết Động học Phân tử (computeKineticTheory)',
          kind: 'function',
          subpath: '.',
          summary: 'Tính mật độ phân tử n₀, động năng tịnh tiến trung bình, v_rms, v_tb, v_xs và nội năng U.',
          definition: 'Áp dụng công thức thuyết động học phân tử cho khí lý tưởng với khối lượng mol M (kg/mol).',
          syntax: {
            signature: 'computeKineticTheory(state: GasState, molarMass?: number): KineticTheoryResult',
            parameters: [
              { name: 'state', type: 'GasState', required: true, description: 'Trạng thái khí.' },
              { name: 'molarMass', type: 'number', required: false, description: 'Khối lượng mol (kg/mol), mặc định không khí 0.02897.' },
            ],
            returnType: 'KineticTheoryResult',
          },
          exampleCode: `import { createGasState, computeKineticTheory } from 'fastthermodynamics';
const he = createGasState('He_300K', { p: 101_325, V: 0.0246, T: 300, i: 3 });
const kin = computeKineticTheory(he, 0.004);
return {
  metrics: [
    { label: 'Mật độ n₀', value: kin.numberDensity.toExponential(3), unit: 'm⁻³' },
    { label: 'Động năng TB E_đ', value: kin.meanTranslationalKE.toExponential(3), unit: 'J' },
    { label: 'Vận tốc v_rms (He)', value: kin.vRms.toFixed(1), unit: 'm/s' },
    { label: 'Nội năng U', value: (kin.internalEnergy / 1000).toFixed(2), unit: 'kJ' },
  ],
  kin,
};`,
        }),
        api({
          id: 'ft-compute-molar-heats',
          groupId: 'compute-metrics',
          name: 'computeMolarHeats',
          title: 'Nhiệt dung mol & Hệ số đoạn nhiệt (computeMolarHeats)',
          kind: 'function',
          subpath: '.',
          summary: 'Tính C_V = (i/2)R, C_P = C_V + R (hệ thức Mayer) và γ = C_P / C_V.',
          definition: 'Áp dụng cho khí đơn nguyên tử (i=3), lưỡng nguyên tử (i=5) và đa nguyên tử (i=6).',
          syntax: {
            signature: 'computeMolarHeats(dof: number): MolarHeatsResult',
            parameters: [{ name: 'dof', type: 'number', required: true, description: 'Số bậc tự do i > 0.' }],
            returnType: 'MolarHeatsResult',
          },
          exampleCode: `import { computeMolarHeats } from 'fastthermodynamics';
import { toTable } from 'fastthermodynamics/serialization';

const rows = [3, 5, 6].map((i) => {
  const m = computeMolarHeats(i);
  return { dof: i, Cv: Number(m.Cv.toFixed(2)), Cp: Number(m.Cp.toFixed(2)), gamma: Number(m.gamma.toFixed(4)) };
});
return {
  table: toTable('Nhiệt dung mol khí lý tưởng', [
    { key: 'dof', label: 'Bậc tự do i', align: 'right' },
    { key: 'Cv', label: 'C_V', unit: 'J/(mol·K)', align: 'right' },
    { key: 'Cp', label: 'C_P', unit: 'J/(mol·K)', align: 'right' },
    { key: 'gamma', label: 'γ = C_P/C_V', align: 'right' },
  ], rows),
  rows,
};`,
        }),
        api({
          id: 'ft-compute-internal-energy',
          groupId: 'compute-metrics',
          name: 'computeInternalEnergy',
          title: 'Nội năng Khí lý tưởng (computeInternalEnergy)',
          kind: 'function',
          subpath: '.',
          summary: 'Tính nội năng tuyệt đối U = (i/2)·n·R·T của một trạng thái khí lý tưởng.',
          definition: 'Nội năng của khí lý tưởng chỉ phụ thuộc vào nhiệt độ tuyệt đối T, số mol n và bậc tự do i.',
          syntax: {
            signature: 'computeInternalEnergy(state: GasState): InternalEnergyResult',
            parameters: [{ name: 'state', type: 'GasState', required: true, description: 'Thực thể GasState.' }],
            returnType: 'InternalEnergyResult',
          },
          exampleCode: `import { createGasState, computeInternalEnergy } from 'fastthermodynamics';
const s = createGasState('N2_gas', { p: 200_000, V: 0.015, T: 350, i: 5 });
const res = computeInternalEnergy(s);
return {
  metrics: [
    { label: 'Nội năng U', value: (res.U / 1000).toFixed(3), unit: 'kJ' },
    { label: 'C_V', value: res.Cv.toFixed(2), unit: 'J/(mol·K)' },
  ],
  res,
};`,
        }),
        api({
          id: 'ft-compute-entropy-change',
          groupId: 'compute-metrics',
          name: 'computeEntropyChange',
          title: 'Biến thiên Entropy (computeEntropyChange)',
          kind: 'function',
          subpath: '.',
          summary: 'Tính ΔS = n·C_V·ln(T₂/T₁) + n·R·ln(V₂/V₁) tách riêng thành phần nhiệt và thể tích.',
          definition: 'Hàm trạng thái không phụ thuộc đường đi, dùng kiểm định Nguyên lý II nhiệt động lực học.',
          syntax: {
            signature: 'computeEntropyChange(from: GasState, to: GasState): EntropyResult',
            parameters: [
              { name: 'from', type: 'GasState', required: true, description: 'Trạng thái đầu.' },
              { name: 'to', type: 'GasState', required: true, description: 'Trạng thái cuối.' },
            ],
            returnType: 'EntropyResult',
          },
          exampleCode: `import { createGasState, computeEntropyChange } from 'fastthermodynamics';
const s1 = createGasState('S1', { p: 100_000, V: 0.01, T: 300, i: 5 });
const s2 = createGasState('S2', { V: 0.025, T: 450, n: s1.n, i: 5 });
const ent = computeEntropyChange(s1, s2);
return {
  metrics: [
    { label: 'ΔS tổng', value: ent.deltaS.toFixed(3), unit: 'J/K' },
    { label: 'Thành phần nhiệt', value: ent.thermalTerm.toFixed(3), unit: 'J/K' },
    { label: 'Thành phần thể tích', value: ent.volumeTerm.toFixed(3), unit: 'J/K' },
  ],
  ent,
};`,
        }),
        api({
          id: 'ft-compute-boiling-point',
          groupId: 'compute-metrics',
          name: 'computeBoilingPoint',
          title: 'Điểm sôi phụ thuộc Áp suất (computeBoilingPoint)',
          kind: 'function',
          subpath: '.',
          summary: 'Tính nhiệt độ sôi mới theo phương trình Clausius–Clapeyron khi áp suất thay đổi.',
          definition: 'Ứng dụng giải thích nấu ăn trên núi cao (p < 1 atm) và nồi áp suất (p > 1 atm).',
          syntax: {
            signature: 'computeBoilingPoint(material: PhaseMaterial, pressurePa: number, referencePressurePa?: number): BoilingPointResult',
            parameters: [
              { name: 'material', type: 'PhaseMaterial', required: true, description: 'Vật liệu (ví dụ WATER_MATERIAL).' },
              { name: 'pressurePa', type: 'number', required: true, description: 'Áp suất môi trường (Pa).' },
              { name: 'referencePressurePa', type: 'number', required: false, description: 'Áp suất chuẩn (mặc định 101325 Pa).' },
            ],
            returnType: 'BoilingPointResult',
          },
          exampleCode: `import { WATER_MATERIAL, computeBoilingPoint } from 'fastthermodynamics';
const mountain = computeBoilingPoint(WATER_MATERIAL, 70_000);
const cooker = computeBoilingPoint(WATER_MATERIAL, 180_000);
return {
  metrics: [
    { label: 'Sôi ở 70 kPa (núi cao)', value: mountain.boilingPointC.toFixed(1), unit: '°C' },
    { label: 'Sôi ở 180 kPa (nồi áp suất)', value: cooker.boilingPointC.toFixed(1), unit: '°C' },
  ],
  mountain,
  cooker,
};`,
        }),
        api({
          id: 'ft-compute-humidity',
          groupId: 'compute-metrics',
          name: 'computeHumidity',
          title: 'Độ ẩm Không khí & Điểm sương (computeHumidity)',
          kind: 'function',
          subpath: '.',
          summary: 'Tính độ ẩm cực đại A (g/m³), độ ẩm tuyệt đối a, độ ẩm tỉ đối f (%) và điểm sương (°C).',
          definition: 'Sử dụng công thức áp suất hơi bão hòa Magnus–Tetens chuẩn khí tượng.',
          syntax: {
            signature: 'computeHumidity(input: HumidityInput): HumidityResult',
            parameters: [{ name: 'input', type: 'HumidityInput', required: true, description: '{ temperatureC, relativeHumidity? | absoluteHumidity? }' }],
            returnType: 'HumidityResult',
          },
          exampleCode: `import { computeHumidity } from 'fastthermodynamics';
const hum = computeHumidity({ temperatureC: 30, relativeHumidity: 65 });
return {
  metrics: [
    { label: 'Độ ẩm cực đại A', value: hum.maxAbsoluteHumidity.toFixed(2), unit: 'g/m³' },
    { label: 'Độ ẩm tuyệt đối a', value: hum.absoluteHumidity.toFixed(2), unit: 'g/m³' },
    { label: 'Độ ẩm tỉ đối f', value: hum.relativeHumidity.toFixed(1), unit: '%' },
    { label: 'Điểm sương t_s', value: hum.dewPointC.toFixed(1), unit: '°C' },
  ],
  hum,
};`,
        }),
        api({
          id: 'ft-compute-thermal-expansion',
          groupId: 'compute-metrics',
          name: 'computeThermalExpansion',
          title: 'Sự nở dài & nở khối vì nhiệt (computeThermalExpansion)',
          kind: 'function',
          subpath: '.',
          summary: 'Tính độ nở dài Δl = l₀·α·ΔT và độ nở khối ΔV = V₀·β·ΔT (tự nhân β = 3α khi cần).',
          definition: 'Áp dụng cho bài toán khe hở đường ray, nhiệt kế thủy ngân và bình tràn.',
          syntax: {
            signature: 'computeThermalExpansion(input: ThermalExpansionInput): ThermalExpansionResult',
            parameters: [{ name: 'input', type: 'ThermalExpansionInput', required: true, description: '{ mode, initialMeasure, coefficient, deltaT, coefficientIsLinear? }' }],
            returnType: 'ThermalExpansionResult',
          },
          exampleCode: `import { computeThermalExpansion } from 'fastthermodynamics';
const rail = computeThermalExpansion({ mode: 'linear', initialMeasure: 12.5, coefficient: 1.2e-5, deltaT: 40 });
const sphere = computeThermalExpansion({ mode: 'volumetric', initialMeasure: 0.002, coefficient: 1.7e-5, deltaT: 100, coefficientIsLinear: true });
return {
  metrics: [
    { label: 'Độ nở thanh ray Δl', value: (rail.deltaMeasure * 1000).toFixed(2), unit: 'mm' },
    { label: 'Chiều dài sau l', value: rail.finalMeasure.toFixed(5), unit: 'm' },
    { label: 'Độ nở khối cầu ΔV', value: (sphere.deltaMeasure * 1e6).toFixed(2), unit: 'cm³' },
  ],
  rail,
  sphere,
};`,
        }),
        api({
          id: 'ft-compute-heat-conduction',
          groupId: 'compute-metrics',
          name: 'computeHeatConduction',
          title: 'Dẫn nhiệt qua vách phẳng nhiều lớp (computeHeatConduction)',
          kind: 'function',
          subpath: '.',
          summary: 'Tính nhiệt trở tổng R_th, công suất truyền nhiệt P = dQ/dt và nhiệt độ tại các mặt tiếp giáp.',
          definition: 'Giải định luật Fourier ổn định qua vách phẳng ghép nối tiếp nhiều lớp vật liệu.',
          syntax: {
            signature: 'computeHeatConduction(input: HeatConductionInput): HeatConductionResult',
            parameters: [{ name: 'input', type: 'HeatConductionInput', required: true, description: '{ layers, area, tHot, tCold, duration? }' }],
            returnType: 'HeatConductionResult',
          },
          exampleCode: `import { computeHeatConduction } from 'fastthermodynamics';
const res = computeHeatConduction({
  layers: [
    { name: 'Tường gạch', thickness: 0.2, conductivity: 0.8 },
    { name: 'Lớp cách nhiệt EPS', thickness: 0.05, conductivity: 0.04 },
  ],
  area: 12,
  tHot: 38,
  tCold: 22,
  duration: 3600,
});
return {
  metrics: [
    { label: 'Nhiệt trở tổng', value: res.totalThermalResistance.toFixed(4), unit: 'K/W' },
    { label: 'Công suất truyền nhiệt', value: res.heatFluxRate.toFixed(1), unit: 'W' },
    { label: 'Nhiệt độ mặt giáp', value: res.interfaceTemperatures[1].toFixed(1), unit: '°C' },
    { label: 'Nhiệt lượng trong 1 giờ', value: ((res.totalHeat ?? 0) / 1000).toFixed(1), unit: 'kJ' },
  ],
  res,
};`,
        }),
      ],
    },
    {
      id: 'compute-algorithms',
      name: 'Bộ giải Bài toán & Định luật (compute-algorithms)',
      description: 'Giải các định luật chất khí, bình thông nhau, ống thủy ngân, pít-tông, quá trình, chu trình và cân bằng nhiệt.',
      items: [
        api({
          id: 'ft-solve-ideal-gas',
          groupId: 'compute-algorithms',
          name: 'solveIdealGas',
          title: 'Phương trình trạng thái Clapeyron–Mendeleev (solveIdealGas)',
          kind: 'function',
          subpath: '.',
          summary: 'Giải ẩn còn thiếu trong phương trình p·V = n·R·T hoặc kiểm chứng tính nhất quán.',
          definition: 'Trả về IdealGasResult chứa GasState, tên ẩn đã giải và độ lệch dư |pV - nRT|.',
          syntax: {
            signature: 'solveIdealGas(input: GasStateInput, id?: string): IdealGasResult',
            parameters: [
              { name: 'input', type: 'GasStateInput', required: true, description: '3 hoặc 4 thông số trong { p, V, T, n }.' },
              { name: 'id', type: 'string', required: false, description: 'Mã định danh GasState.' },
            ],
            returnType: 'IdealGasResult',
          },
          exampleCode: `import { solveIdealGas } from 'fastthermodynamics';
const sol = solveIdealGas({ V: 0.0224, T: 273.15, n: 1, i: 5 }, 'STP');
return {
  metrics: [
    { label: 'Ẩn đã giải', value: sol.solvedVariable },
    { label: 'Áp suất p', value: (sol.state.p / 1000).toFixed(2), unit: 'kPa' },
    { label: 'Độ lệch dư', value: sol.residual.toExponential(2) },
  ],
  sol,
};`,
        }),
        api({
          id: 'ft-solve-boyle',
          groupId: 'compute-algorithms',
          name: 'solveBoyle',
          title: 'Định luật Boyle–Mariotte (solveBoyle)',
          kind: 'function',
          subpath: '.',
          summary: 'Giải quá trình đẳng nhiệt (T = const): p₁·V₁ = p₂·V₂.',
          definition: 'Tính trạng thái cuối khi biết target.p hoặc target.V ở nhiệt độ không đổi.',
          syntax: {
            signature: 'solveBoyle(initial: GasState, target: { p?: number; V?: number }): IsoProcessResult',
            parameters: [
              { name: 'initial', type: 'GasState', required: true, description: 'Trạng thái ban đầu.' },
              { name: 'target', type: '{ p?: number; V?: number }', required: true, description: 'Áp suất hoặc thể tích đích.' },
            ],
            returnType: 'IsoProcessResult',
          },
          exampleCode: `import { createGasState, solveBoyle, createThermoProcess } from 'fastthermodynamics';
import { buildPVDiagramScene } from 'fastthermodynamics/ir';

const s1 = createGasState('S1', { p: 100_000, V: 0.02, T: 300, i: 5, label: '1' });
const res = solveBoyle(s1, { V: 0.008 });
const proc = createThermoProcess('boyle12', { processType: 'isothermal', from: res.initial, to: res.final, label: 'Nén đẳng nhiệt' });
return {
  scene: buildPVDiagramScene(proc),
  metrics: [
    { label: 'Hằng số p·V', value: res.invariantValue.toFixed(1), unit: 'J' },
    { label: 'Áp suất sau p₂', value: (res.final.p / 1000).toFixed(1), unit: 'kPa' },
  ],
  res,
};`,
        }),
        api({
          id: 'ft-solve-charles',
          groupId: 'compute-algorithms',
          name: 'solveCharles',
          title: 'Định luật Charles – Đẳng tích (solveCharles)',
          kind: 'function',
          subpath: '.',
          summary: 'Giải quá trình đẳng tích (V = const): p₁/T₁ = p₂/T₂.',
          definition: 'Tuân theo quy ước SGK Vật lý Việt Nam (đẳng tích Charles) với bất biến p/T.',
          syntax: {
            signature: 'solveCharles(initial: GasState, target: { p?: number; T?: number }): IsoProcessResult',
            parameters: [
              { name: 'initial', type: 'GasState', required: true, description: 'Trạng thái đầu.' },
              { name: 'target', type: '{ p?: number; T?: number }', required: true, description: 'Áp suất hoặc nhiệt độ đích.' },
            ],
            returnType: 'IsoProcessResult',
          },
          exampleCode: `import { createGasState, solveCharles, createThermoProcess } from 'fastthermodynamics';
import { buildStateDiagramScene } from 'fastthermodynamics/ir';

const s1 = createGasState('S1', { p: 120_000, V: 0.01, T: 300, label: '1' });
const res = solveCharles(s1, { T: 450 });
const proc = createThermoProcess('ch12', { processType: 'isochoric', from: res.initial, to: res.final, label: 'Đẳng tích 1→2' });
return {
  scene: buildStateDiagramScene(proc, { plane: 'pT' }),
  metrics: [
    { label: 'Bất biến p/T', value: res.invariantValue.toFixed(2), unit: 'Pa/K' },
    { label: 'Áp suất sau p₂', value: (res.final.p / 1000).toFixed(1), unit: 'kPa' },
  ],
  res,
};`,
        }),
        api({
          id: 'ft-solve-gay-lussac',
          groupId: 'compute-algorithms',
          name: 'solveGayLussac',
          title: 'Định luật Gay-Lussac – Đẳng áp (solveGayLussac)',
          kind: 'function',
          subpath: '.',
          summary: 'Giải quá trình đẳng áp (p = const): V₁/T₁ = V₂/T₂.',
          definition: 'Tính trạng thái cuối ở áp suất không đổi và vẽ trực quan trên hệ tọa độ V-T.',
          syntax: {
            signature: 'solveGayLussac(initial: GasState, target: { V?: number; T?: number }): IsoProcessResult',
            parameters: [
              { name: 'initial', type: 'GasState', required: true, description: 'Trạng thái đầu.' },
              { name: 'target', type: '{ V?: number; T?: number }', required: true, description: 'Thể tích hoặc nhiệt độ đích.' },
            ],
            returnType: 'IsoProcessResult',
          },
          exampleCode: `import { createGasState, solveGayLussac, createThermoProcess } from 'fastthermodynamics';
import { buildStateDiagramScene } from 'fastthermodynamics/ir';

const s1 = createGasState('S1', { p: 101_325, V: 0.01, T: 300, label: '1' });
const res = solveGayLussac(s1, { T: 540 });
const proc = createThermoProcess('gl12', { processType: 'isobaric', from: res.initial, to: res.final, label: 'Đẳng áp 1→2' });
return {
  scene: buildStateDiagramScene(proc, { plane: 'VT' }),
  metrics: [
    { label: 'Thể tích sau V₂', value: (res.final.V * 1000).toFixed(2), unit: 'L' },
    { label: 'Bất biến V/T', value: (res.invariantValue * 1e6).toFixed(2), unit: 'mL/K' },
  ],
  res,
};`,
        }),
        api({
          id: 'ft-solve-dalton-mixture',
          groupId: 'compute-algorithms',
          name: 'solveDaltonMixture',
          title: 'Định luật Dalton cho hỗn hợp khí (solveDaltonMixture)',
          kind: 'function',
          subpath: '.',
          summary: 'Tính áp suất riêng phần từng thành phần khí, tổng áp suất và khối lượng mol trung bình.',
          definition: 'p_tổng = Σ p_i = (Σ n_i)·R·T / V.',
          syntax: {
            signature: 'solveDaltonMixture(sample: GasSample, volume: number, temperature: number): DaltonMixtureResult',
            parameters: [
              { name: 'sample', type: 'GasSample', required: true, description: 'Mẫu hỗn hợp khí.' },
              { name: 'volume', type: 'number', required: true, description: 'Thể tích bình chứa (m³).' },
              { name: 'temperature', type: 'number', required: true, description: 'Nhiệt độ hỗn hợp (K).' },
            ],
            returnType: 'DaltonMixtureResult',
          },
          exampleCode: `import { createGasSample, solveDaltonMixture } from 'fastthermodynamics';
import { toTable } from 'fastthermodynamics/serialization';

const mix = createGasSample('mix1', {
  components: [
    { name: 'N₂', moles: 0.78, molarMass: 0.028, dof: 5 },
    { name: 'O₂', moles: 0.21, molarMass: 0.032, dof: 5 },
    { name: 'Ar', moles: 0.01, molarMass: 0.040, dof: 3 },
  ],
});
const res = solveDaltonMixture(mix, 0.02, 300);
const table = toTable('Áp suất riêng phần (Định luật Dalton)', [
  { key: 'name', label: 'Khí', align: 'left' },
  { key: 'x', label: 'Phần mol', align: 'right' },
  { key: 'p_kPa', label: 'p riêng phần', unit: 'kPa', align: 'right' },
], res.partials.map((p) => ({ name: p.name, x: Number(p.moleFraction.toFixed(3)), p_kPa: Number((p.partialPressure / 1000).toFixed(2)) })));
return {
  table,
  metrics: [
    { label: 'Tổng áp suất', value: (res.totalPressure / 1000).toFixed(2), unit: 'kPa' },
    { label: 'M trung bình', value: (res.averageMolarMass * 1000).toFixed(2), unit: 'g/mol' },
  ],
  res,
};`,
        }),
        api({
          id: 'ft-solve-connected-vessels',
          groupId: 'compute-algorithms',
          name: 'solveConnectedVessels',
          title: 'Bài toán Bình thông nhau có khóa K (solveConnectedVessels)',
          kind: 'function',
          subpath: '.',
          summary: 'Giải trạng thái cân bằng sau khi mở khóa K nối nhiều bình khí (đẳng nhiệt hoặc cách nhiệt).',
          definition: 'Bảo toàn tổng số mol và (khi không cố định T_cuối) bảo toàn nội năng tổng Σ(i_k n_k T_k).',
          syntax: {
            signature: 'solveConnectedVessels(input: ConnectedVesselsInput): ConnectedVesselsResult',
            parameters: [{ name: 'input', type: 'ConnectedVesselsInput', required: true, description: 'Mảng các bình { p, V, T, i? } và tùy chọn finalTemperature.' }],
            returnType: 'ConnectedVesselsResult',
          },
          exampleCode: `import { solveConnectedVessels } from 'fastthermodynamics';
import { buildConnectedVesselsScene } from 'fastthermodynamics/ir';

const input = {
  vessels: [
    { id: 'B1', p: 300_000, V: 0.004, T: 300, i: 5 },
    { id: 'B2', p: 100_000, V: 0.006, T: 400, i: 5 },
  ],
};
const res = solveConnectedVessels(input);
return {
  scene: buildConnectedVesselsScene(input, res),
  metrics: [
    { label: 'Áp suất cân bằng', value: (res.finalPressure / 1000).toFixed(2), unit: 'kPa' },
    { label: 'Nhiệt độ cân bằng', value: res.finalTemperature.toFixed(1), unit: 'K' },
    { label: 'Tổng thể tích', value: (res.totalVolume * 1000).toFixed(1), unit: 'L' },
  ],
  res,
};`,
        }),
        api({
          id: 'ft-solve-mercury-tube',
          groupId: 'compute-algorithms',
          name: 'solveMercuryTube',
          title: 'Bài toán Ống thủy ngân Torricelli (solveMercuryTube)',
          kind: 'function',
          subpath: '.',
          summary: 'Tính chiều dài cột khí bị giam bởi cột thủy ngân khi quay ống (ngang/thẳng đứng/nghiêng) hoặc nung nóng.',
          definition: 'Xét cân bằng áp suất p = p_0 ± ρ·g·h·sin(α) kết hợp phương trình trạng thái khí lý tưởng.',
          syntax: {
            signature: 'solveMercuryTube(input: MercuryTubeInput): MercuryTubeResult',
            parameters: [{ name: 'input', type: 'MercuryTubeInput', required: true, description: 'Thông số pAtm, mercuryLength, initialGasLength, hướng đầu & cuối.' }],
            returnType: 'MercuryTubeResult',
          },
          exampleCode: `import { solveMercuryTube } from 'fastthermodynamics';
import { buildMercuryTubeScene } from 'fastthermodynamics/ir';

const input = {
  pAtm: 101_325,
  mercuryLength: 0.15,
  initialGasLength: 0.24,
  initialOrientation: 'upward',
  finalOrientation: 'downward',
};
const res = solveMercuryTube(input);
return {
  scene: buildMercuryTubeScene(input, res),
  metrics: [
    { label: 'Áp suất ban đầu p₁', value: (res.initialPressure / 1000).toFixed(1), unit: 'kPa' },
    { label: 'Áp suất lúc sau p₂', value: (res.finalPressure / 1000).toFixed(1), unit: 'kPa' },
    { label: 'Chiều dài cột khí l₂', value: (res.finalGasLength * 100).toFixed(1), unit: 'cm' },
  ],
  res,
};`,
        }),
        api({
          id: 'ft-solve-piston-equilibrium',
          groupId: 'compute-algorithms',
          name: 'solvePistonEquilibrium',
          title: 'Cân bằng Xi-lanh Pít-tông (solvePistonEquilibrium)',
          kind: 'function',
          subpath: '.',
          summary: 'Tính áp suất khí và khoảng cân bằng khi pít-tông chịu trọng lực, lò xo và ma sát nghỉ.',
          definition: 'Hỗ trợ mọi tư thế xi-lanh: đứng miệng lên, đứng miệng xuống, nằm ngang hoặc nghiêng góc α.',
          syntax: {
            signature: 'solvePistonEquilibrium(input: PistonEquilibriumInput): PistonEquilibriumResult',
            parameters: [{ name: 'input', type: 'PistonEquilibriumInput', required: true, description: 'pAtm, area, pistonMass, orientation, spring/friction.' }],
            returnType: 'PistonEquilibriumResult',
          },
          exampleCode: `import { createGasState, solvePistonEquilibrium } from 'fastthermodynamics';
import { buildPistonScene } from 'fastthermodynamics/ir';

const eq = solvePistonEquilibrium({
  pAtm: 101_325,
  area: 0.01,
  pistonMass: 12,
  orientation: 'vertical-up',
  springConstant: 500,
  springCompression: 0.08,
  frictionForce: 15,
  frictionDirection: 'oppose-expansion',
  gasVolume: 0.004,
  gasTemperature: 320,
});
const s1 = createGasState('P1', { p: eq.gasPressure, V: 0.004, T: 320 });
const s2 = createGasState('P2', { p: eq.gasPressure, V: 0.006, T: 480 });
return {
  scene: buildPistonScene({ initial: s1, final: s2, equilibrium: eq }),
  metrics: [
    { label: 'Áp suất khí p', value: (eq.gasPressure / 1000).toFixed(2), unit: 'kPa' },
    { label: 'Thành phần trọng lực', value: (eq.gravityTermPa / 1000).toFixed(2), unit: 'kPa' },
    { label: 'Thành phần lò xo', value: (eq.springTermPa / 1000).toFixed(2), unit: 'kPa' },
    { label: 'Số mol khí', value: (eq.moles ?? 0).toFixed(4), unit: 'mol' },
  ],
  eq,
};`,
        }),
        api({
          id: 'ft-solve-thermo-process',
          groupId: 'compute-algorithms',
          name: 'solveThermoProcess',
          title: 'Giải đầy đủ một Quá trình Nhiệt động (solveThermoProcess)',
          kind: 'function',
          subpath: '.',
          summary: 'Tính ΔU, công W = ∫p·dV, A = -W, nhiệt lượng Q, ΔS và tự dò điểm đổi dấu nhận/tỏa nhiệt trên quá trình thẳng p-V.',
          definition: 'Với quá trình thẳng p(V) = aV + b có độ dốc âm, hàm tìm chính xác điểm V* mà dQ/dV = 0 để tách Q_nhận và Q_tỏa.',
          syntax: {
            signature: 'solveThermoProcess(process: ThermoProcess, options?: { signConvention?: SignConvention }): ProcessSolutionResult',
            parameters: [
              { name: 'process', type: 'ThermoProcess', required: true, description: 'Quá trình cần giải.' },
              { name: 'options', type: 'object', required: false, description: 'Quy ước dấu iupac (ΔU = A + Q) hoặc engineering (ΔU = Q - W).' },
            ],
            returnType: 'ProcessSolutionResult',
          },
          exampleCode: `import { createGasState, createThermoProcess, solveThermoProcess } from 'fastthermodynamics';
import { buildPVDiagramScene } from 'fastthermodynamics/ir';

const s1 = createGasState('S1', { p: 400_000, V: 0.001, n: 0.1, i: 3, label: '1' });
const s2 = createGasState('S2', { p: 100_000, V: 0.004, n: 0.1, i: 3, label: '2' });
const proc = createThermoProcess('lin12', { processType: 'linear', from: s1, to: s2, label: 'Quá trình thẳng p-V' });
const sol = solveThermoProcess(proc);
return {
  scene: buildPVDiagramScene(sol),
  metrics: [
    { label: 'Công khí thực hiện W', value: sol.workByGas.toFixed(1), unit: 'J' },
    { label: 'Nhiệt nhận Q_nhận', value: sol.heatAbsorbed.toFixed(1), unit: 'J' },
    { label: 'Nhiệt tỏa |Q_tỏa|', value: sol.heatReleased.toFixed(1), unit: 'J' },
    { label: 'Điểm đổi dấu V*', value: ((sol.heatReversalPoint?.V ?? 0) * 1000).toFixed(3), unit: 'L' },
  ],
  sol,
};`,
        }),
        api({
          id: 'ft-solve-thermo-cycle',
          groupId: 'compute-algorithms',
          name: 'solveThermoCycle',
          title: 'Giải toàn bộ Chu trình Nhiệt động (solveThermoCycle)',
          kind: 'function',
          subpath: '.',
          summary: 'Tính công có ích A_ích, tổng Q_nhận, hiệu suất η, giới hạn Carnot và COP nếu chạy ngược.',
          definition: 'Tổng hợp năng lượng từng nhánh quá trình thành bảng cân bằng đầy đủ cho động cơ nhiệt hoặc máy lạnh.',
          syntax: {
            signature: 'solveThermoCycle(cycle: ThermoCycle, options?: { signConvention?: SignConvention }): CycleSolutionResult',
            parameters: [
              { name: 'cycle', type: 'ThermoCycle', required: true, description: 'Chu trình cần giải.' },
              { name: 'options', type: 'object', required: false, description: 'Tùy chọn quy ước dấu.' },
            ],
            returnType: 'CycleSolutionResult',
          },
          exampleCode: `import { createCarnotCycle, solveThermoCycle } from 'fastthermodynamics';
import { buildPVDiagramScene } from 'fastthermodynamics/ir';
import { formatCycleTable } from 'fastthermodynamics/serialization';

const cycle = createCarnotCycle('C1', { Th: 750, Tc: 300, V1: 0.004, V2: 0.01, n: 1, i: 3 });
const sol = solveThermoCycle(cycle);
return {
  scene: buildPVDiagramScene(sol),
  table: formatCycleTable(sol),
  metrics: [
    { label: 'Hiệu suất η', value: (sol.efficiency * 100).toFixed(2), unit: '%' },
    { label: 'Công có ích A', value: (sol.totalWorkByGas / 1000).toFixed(2), unit: 'kJ' },
    { label: 'Q_nhận', value: (sol.totalHeatAbsorbed / 1000).toFixed(2), unit: 'kJ' },
  ],
};`,
        }),
        api({
          id: 'ft-solve-carnot-cycle',
          groupId: 'compute-algorithms',
          name: 'solveCarnotCycle',
          title: 'Định lý Carnot (solveCarnotCycle)',
          kind: 'function',
          subpath: '.',
          summary: 'Tính hiệu suất cực đại η_max = 1 - T₂/T₁, hệ số làm lạnh và hệ số bơm nhiệt Carnot.',
          definition: 'Cho phép truyền thêm Qh hoặc W để suy ra đầy đủ dòng nhiệt năng và công cơ học.',
          syntax: {
            signature: 'solveCarnotCycle(Th: number, Tc: number, options?: { Qh?: number; W?: number }): CarnotResult',
            parameters: [
              { name: 'Th', type: 'number', required: true, description: 'Nhiệt độ nguồn nóng T₁ (K).' },
              { name: 'Tc', type: 'number', required: true, description: 'Nhiệt độ nguồn lạnh T₂ (K).' },
              { name: 'options', type: 'object', required: false, description: 'Nhiệt nhận Qh hoặc công W (J).' },
            ],
            returnType: 'CarnotResult',
          },
          exampleCode: `import { solveCarnotCycle } from 'fastthermodynamics';
import { buildHeatEngineScene } from 'fastthermodynamics/ir';

const res = solveCarnotCycle(800, 320, { Qh: 5000 });
return {
  scene: buildHeatEngineScene({ Th: res.Th, Tc: res.Tc, Qh: res.Qh ?? 5000, Qc: res.Qc ?? 2000, W: res.W ?? 3000, efficiency: res.efficiency }),
  metrics: [
    { label: 'Hiệu suất Carnot η_max', value: (res.efficiency * 100).toFixed(1), unit: '%' },
    { label: 'Công sinh ra W', value: (res.W ?? 0).toFixed(0), unit: 'J' },
    { label: 'COP Máy lạnh', value: res.copRefrigerator.toFixed(2) },
    { label: 'COP Bơm nhiệt', value: res.copHeatPump.toFixed(2) },
  ],
  res,
};`,
        }),
        api({
          id: 'ft-solve-heat-engine',
          groupId: 'compute-algorithms',
          name: 'solveHeatEngine',
          title: 'Phân tích Động cơ Nhiệt (solveHeatEngine)',
          kind: 'function',
          subpath: '.',
          summary: 'Tính η = W/Qh từ bất kỳ 2 trong 3 đại lượng (Qh, Qc, W) và kiểm định Nguyên lý II.',
          definition: 'Kiểm tra tính khả thi vật lý η <= 1 - Tc/Th khi cung cấp nhiệt độ 2 nguồn.',
          syntax: {
            signature: 'solveHeatEngine(input: { Qh?, Qc?, W?, Th?, Tc? }): HeatEngineResult',
            parameters: [{ name: 'input', type: 'object', required: true, description: 'Ít nhất 2 đại lượng trong (Qh, Qc, W) và tùy chọn (Th, Tc).' }],
            returnType: 'HeatEngineResult',
          },
          exampleCode: `import { solveHeatEngine } from 'fastthermodynamics';
import { buildHeatEngineScene } from 'fastthermodynamics/ir';

const eng = solveHeatEngine({ Qh: 4200, Qc: 2600, Th: 650, Tc: 300 });
return {
  scene: buildHeatEngineScene({ Th: 650, Tc: 300, Qh: eng.Qh, Qc: eng.Qc, W: eng.W, efficiency: eng.efficiency }),
  metrics: [
    { label: 'Hiệu suất thực η', value: (eng.efficiency * 100).toFixed(2), unit: '%' },
    { label: 'Hiệu suất Carnot', value: ((eng.carnotMaxEfficiency ?? 0) * 100).toFixed(2), unit: '%' },
    { label: 'Hợp lệ Nguyên lý II', value: eng.secondLawValid ? 'Có' : 'Vi phạm' },
  ],
  eng,
};`,
        }),
        api({
          id: 'ft-solve-refrigerator',
          groupId: 'compute-algorithms',
          name: 'solveRefrigerator',
          title: 'Máy lạnh & Bơm nhiệt (solveRefrigerator)',
          kind: 'function',
          subpath: '.',
          summary: 'Tính hệ số làm lạnh ε = Qc/W (máy lạnh) hoặc hệ số sưởi Qh/W (bơm nhiệt) kèm giới hạn Carnot.',
          definition: 'Đáp ứng bài toán chu trình ngược (máy điều hòa, tủ lạnh, bơm nhiệt).',
          syntax: {
            signature: 'solveRefrigerator(input: { mode?, Qc?, Qh?, W?, Th?, Tc? }): RefrigeratorResult',
            parameters: [{ name: 'input', type: 'object', required: true, description: 'Chế độ refrigerator | heat-pump và 2 trong 3 đại lượng (Qc, Qh, W).' }],
            returnType: 'RefrigeratorResult',
          },
          exampleCode: `import { solveRefrigerator } from 'fastthermodynamics';
const fridge = solveRefrigerator({ mode: 'refrigerator', Qc: 1800, W: 450, Th: 305, Tc: 275 });
const pump = solveRefrigerator({ mode: 'heat-pump', Qc: 1800, W: 450, Th: 305, Tc: 275 });
return {
  metrics: [
    { label: 'COP Máy lạnh ε', value: fridge.cop.toFixed(2), note: \`Max \${fridge.carnotMaxCop?.toFixed(2)}\` },
    { label: 'COP Bơm nhiệt', value: pump.cop.toFixed(2), note: \`Max \${pump.carnotMaxCop?.toFixed(2)}\` },
    { label: 'Nhiệt thải Qh', value: fridge.Qh.toFixed(0), unit: 'J' },
  ],
  fridge,
  pump,
};`,
        }),
        api({
          id: 'ft-solve-thermal-equilibrium',
          groupId: 'compute-algorithms',
          name: 'solveThermalEquilibrium',
          title: 'Phương trình Cân bằng Nhiệt (solveThermalEquilibrium)',
          kind: 'function',
          subpath: '.',
          summary: 'Giải nhiệt độ cân bằng của hệ nhiều vật trao đổi nhiệt (có xét nhiệt lượng kế và tổn thất môi trường).',
          definition: 'Áp dụng Σ m_k c_k (T_cb - T_k) = -Q_tổn_thất và trả về ΔQ của từng vật.',
          syntax: {
            signature: 'solveThermalEquilibrium(bodies: readonly ThermalBody[], options?: ThermalEquilibriumOptions): ThermalEquilibriumResult',
            parameters: [
              { name: 'bodies', type: 'readonly ThermalBody[]', required: true, description: 'Danh sách ít nhất 2 vật trao đổi nhiệt.' },
              { name: 'options', type: 'ThermalEquilibriumOptions', required: false, description: 'Nhiệt dung bình chứa và tổn thất nhiệt.' },
            ],
            returnType: 'ThermalEquilibriumResult',
          },
          exampleCode: `import { createThermalBody, solveThermalEquilibrium } from 'fastthermodynamics';
const water = createThermalBody('water', { name: 'Nước', mass: 0.8, specificHeat: 4186, temperature: 25, temperatureUnit: 'C' });
const iron = createThermalBody('iron', { name: 'Miếng sắt', mass: 0.4, specificHeat: 460, temperature: 180, temperatureUnit: 'C' });
const eq = solveThermalEquilibrium([water, iron], { vesselCapacity: 120, vesselTemperature: 298.15 });
return {
  metrics: [
    { label: 'Nhiệt độ cân bằng', value: eq.equilibriumTemperatureC.toFixed(2), unit: '°C' },
    { label: 'Nhiệt lượng trao đổi', value: (eq.totalHeatExchanged / 1000).toFixed(2), unit: 'kJ' },
  ],
  eq,
};`,
        }),
        api({
          id: 'ft-solve-phase-transition',
          groupId: 'compute-algorithms',
          name: 'solvePhaseTransition',
          title: 'Giải bài toán Chuyển thể & Cân bằng pha (solvePhaseTransition)',
          kind: 'function',
          subpath: '.',
          summary: 'Theo dõi quá trình đun nóng hoặc làm lạnh qua rắn–lỏng–hơi, tính khối lượng từng pha và các đoạn T–Q.',
          definition: 'Xử lý chính xác trường hợp nóng chảy/hóa hơi một phần (hỗn hợp 2 pha đồng tồn tại).',
          syntax: {
            signature: 'solvePhaseTransition(input: PhaseTransitionInput): PhaseTransitionResult',
            parameters: [{ name: 'input', type: 'PhaseTransitionInput', required: true, description: '{ material, mass, initialTemperature, heatInput }' }],
            returnType: 'PhaseTransitionResult',
          },
          exampleCode: `import { WATER_MATERIAL, solvePhaseTransition } from 'fastthermodynamics';
import { buildPhaseDiagramScene } from 'fastthermodynamics/ir';

const res = solvePhaseTransition({
  material: WATER_MATERIAL,
  mass: 1.0,
  initialTemperature: 253.15,
  heatInput: 3_150_000,
});
return {
  scene: buildPhaseDiagramScene(res, { theme: 'sgk-vietnam' }),
  metrics: [
    { label: 'Nhiệt độ cuối', value: res.finalTemperatureC.toFixed(1), unit: '°C' },
    { label: 'Trạng thái pha', value: res.finalPhase },
    { label: 'Khối lượng hơi', value: res.gasMass.toFixed(2), unit: 'kg' },
    { label: 'Số giai đoạn', value: String(res.segments.length) },
  ],
  res,
};`,
        }),
      ],
    },
    {
      id: 'compute-predicates',
      name: 'Vị từ Kiểm tra Trạng thái (compute-predicates)',
      description: 'Các hàm thuần kiểm tra tính hợp lệ trạng thái khí, đẳng nhiệt, đoạn nhiệt và độ khép kín chu trình.',
      items: [
        api({
          id: 'ft-is-valid-gas-state',
          groupId: 'compute-predicates',
          name: 'isValidGasState',
          title: 'Kiểm tra Trạng thái Khí hợp lệ (isValidGasState)',
          kind: 'function',
          subpath: '.',
          summary: 'Xác minh p, V, T, n, i > 0 và thỏa mãn phương trình Clapeyron–Mendeleev trong sai số cho phép.',
          definition: 'Vị từ thuần trả về boolean.',
          syntax: {
            signature: 'isValidGasState(state: GasState, tolerance?: number): boolean',
            parameters: [
              { name: 'state', type: 'GasState', required: true, description: 'Đối tượng GasState.' },
              { name: 'tolerance', type: 'number', required: false, description: 'Sai số tương đối (mặc định 1e-3).' },
            ],
            returnType: 'boolean',
          },
          exampleCode: `import { createGasState, isValidGasState } from 'fastthermodynamics';
const s = createGasState('S1', { p: 101_325, V: 0.0224, T: 273.15 });
const valid = isValidGasState(s);
return { metrics: [{ label: 'isValidGasState', value: valid ? 'true' : 'false' }], valid };`,
        }),
        api({
          id: 'ft-is-isothermal',
          groupId: 'compute-predicates',
          name: 'isIsothermal',
          title: 'Kiểm tra cặp trạng thái Đẳng nhiệt (isIsothermal)',
          kind: 'function',
          subpath: '.',
          summary: 'Kiểm tra hai trạng thái khí có cùng nhiệt độ tuyệt đối T trong sai số tolerance hay không.',
          definition: 'Dùng để xác minh đường đẳng nhiệt trong chu trình Carnot hoặc bài toán Boyle–Mariotte.',
          syntax: {
            signature: 'isIsothermal(a: GasState, b: GasState, tolerance?: number): boolean',
            parameters: [
              { name: 'a', type: 'GasState', required: true, description: 'Trạng thái 1.' },
              { name: 'b', type: 'GasState', required: true, description: 'Trạng thái 2.' },
              { name: 'tolerance', type: 'number', required: false, description: 'Sai số tương đối.' },
            ],
            returnType: 'boolean',
          },
          exampleCode: `import { createGasState, solveBoyle, isIsothermal } from 'fastthermodynamics';
const s1 = createGasState('S1', { p: 100_000, V: 0.01, T: 300 });
const s2 = solveBoyle(s1, { V: 0.02 }).final;
const check = isIsothermal(s1, s2);
return { metrics: [{ label: 'isIsothermal(S1, S2)', value: String(check) }], check };`,
        }),
        api({
          id: 'ft-is-adiabatic',
          groupId: 'compute-predicates',
          name: 'isAdiabatic',
          title: 'Kiểm tra cặp trạng thái Đoạn nhiệt (isAdiabatic)',
          kind: 'function',
          subpath: '.',
          summary: 'Kiểm tra hai trạng thái khí có thỏa mãn phương trình Poisson p₁·V₁^γ = p₂·V₂^γ hay không.',
          definition: 'Xác minh nhanh các nhánh đoạn nhiệt trong chu trình Carnot, Otto, Diesel.',
          syntax: {
            signature: 'isAdiabatic(a: GasState, b: GasState, tolerance?: number): boolean',
            parameters: [
              { name: 'a', type: 'GasState', required: true, description: 'Trạng thái 1.' },
              { name: 'b', type: 'GasState', required: true, description: 'Trạng thái 2.' },
              { name: 'tolerance', type: 'number', required: false, description: 'Sai số tương đối.' },
            ],
            returnType: 'boolean',
          },
          exampleCode: `import { createCarnotCycle, isAdiabatic } from 'fastthermodynamics';
const c = createCarnotCycle('C1', { Th: 600, Tc: 300, V1: 0.005, V2: 0.01 });
const proc23 = c.processes[1];
const check = isAdiabatic(proc23.from, proc23.to);
return { metrics: [{ label: 'Nhánh 2→3 đoạn nhiệt', value: String(check) }], check };`,
        }),
        api({
          id: 'ft-is-cycle-closed',
          groupId: 'compute-predicates',
          name: 'isCycleClosed',
          title: 'Kiểm tra Chu trình Khép kín (isCycleClosed)',
          kind: 'function',
          subpath: '.',
          summary: 'Xác nhận trạng thái cuối của quá trình sau cùng trùng khớp trạng thái đầu của chu trình.',
          definition: 'Đảm bảo ΔU_chu_trình = 0 và ΔS_chu_trình = 0.',
          syntax: {
            signature: 'isCycleClosed(cycle: ThermoCycle): boolean',
            parameters: [{ name: 'cycle', type: 'ThermoCycle', required: true, description: 'Thực thể ThermoCycle.' }],
            returnType: 'boolean',
          },
          exampleCode: `import { createOttoCycle, isCycleClosed } from 'fastthermodynamics';
const otto = createOttoCycle('O1', { p1: 1e5, V1: 0.002, T1: 300, compressionRatio: 8, peakTemperature: 1800 });
const closed = isCycleClosed(otto);
return { metrics: [{ label: 'isCycleClosed(Otto)', value: String(closed) }], closed };`,
        }),
      ],
    },
  ],
};
