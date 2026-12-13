/**
 * fastthermodynamics/types — Complete TypeScript type contracts.
 * Pure TypeScript ESM, zero runtime dependencies.
 */

export type Identifier = string;

export type AngleUnit = 'rad' | 'deg';

export type SignConvention = 'iupac' | 'engineering';
// 'iupac' (SGK Vật lý VN chuẩn): ΔU = A + Q (A > 0 khi hệ nhận công, A = -∫p dV)
// 'engineering' (Clausius / kỹ thuật): ΔU = Q - W (W > 0 khi hệ thực hiện công, W = ∫p dV)

export interface BaseEntity<K extends string = string> {
  readonly kind: K;
  readonly id: Identifier;
  readonly meta?: Readonly<Record<string, unknown>> | undefined;
}

export type Payload<K extends string, T extends Record<string, unknown>> = Readonly<
  { readonly kind: K } & T
>;

export interface MathValue {
  readonly value: number | null;
  readonly exact?: string | undefined;
  readonly display: string;
  readonly unit?: string | undefined;
}

export interface BigRat {
  readonly num: bigint;
  readonly den: bigint;
}

export interface GlobalSetupOptions {
  readonly locale?: 'vi' | 'en' | undefined;
  readonly theme?: ThemeId | undefined;
  readonly tolerance?: number | undefined;
  readonly seed?: number | null | undefined;
  readonly angleUnit?: AngleUnit | undefined;
  readonly precision?: number | undefined;
  readonly signConvention?: SignConvention | undefined;
}

export interface GlobalSetup {
  readonly locale: 'vi' | 'en';
  readonly theme: ThemeId;
  readonly tolerance: number;
  readonly seed: number | null;
  readonly angleUnit: AngleUnit;
  readonly precision: number;
  readonly signConvention: SignConvention;
}

export interface FastThermodynamicsContext {
  readonly kind: 'FastThermodynamicsContext';
  readonly locale: 'vi' | 'en';
  readonly theme: ThemeId;
  readonly tolerance: number;
  readonly seed: number | null;
  readonly angleUnit: AngleUnit;
  readonly precision: number;
  readonly signConvention: SignConvention;
}

// ---------------------------------------------------------------------------
// Units & Constants
// ---------------------------------------------------------------------------

export type PressureUnit = 'Pa' | 'kPa' | 'MPa' | 'atm' | 'bar' | 'mmHg';
export type VolumeUnit = 'm3' | 'L' | 'mL' | 'cm3';
export type EnergyUnit = 'J' | 'kJ' | 'cal' | 'kcal';
export type TemperatureUnit = 'K' | 'C';

export interface ThermoConstants {
  readonly R: number;          // J/(mol·K)
  readonly N_A: number;        // mol^-1
  readonly k_B: number;        // J/K
  readonly p0: number;         // Pa (1 atm standard)
  readonly T0: number;         // K (0 °C = 273.15 K)
  readonly g: number;          // m/s^2
  readonly atmToPa: number;
  readonly barToPa: number;
  readonly mmHgToPa: number;
  readonly calToJ: number;
  readonly rhoHg: number;      // kg/m^3
  readonly rhoWater: number;   // kg/m^3
  readonly cWater: number;     // J/(kg·K)
  readonly cIce: number;       // J/(kg·K)
  readonly cSteam: number;     // J/(kg·K)
  readonly lambdaIce: number;  // J/kg
  readonly LWater: number;     // J/kg
}

// ---------------------------------------------------------------------------
// Core Entities
// ---------------------------------------------------------------------------

export type GasAtomicity = 'monatomic' | 'diatomic' | 'polyatomic' | 'custom';

export interface GasState extends BaseEntity<'GasState'> {
  readonly p: number;   // Pa
  readonly V: number;   // m^3
  readonly T: number;   // K
  readonly n: number;   // mol
  readonly i: number;   // degrees of freedom (3, 5, 6, ...)
  readonly label?: string | undefined;
}

export interface GasStateInput {
  readonly p?: number | undefined;
  readonly V?: number | undefined;
  readonly T?: number | undefined;
  readonly n?: number | undefined;
  readonly i?: number | undefined;
  readonly label?: string | undefined;
  readonly meta?: Readonly<Record<string, unknown>> | undefined;
}

export interface GasComponent {
  readonly name: string;
  readonly formula?: string | undefined;
  readonly moles: number;       // mol
  readonly molarMass: number;   // kg/mol (e.g., 0.028 for N2, 0.032 for O2)
  readonly dof: number;         // degrees of freedom i
}

export interface GasSample extends BaseEntity<'GasSample'> {
  readonly name: string;
  readonly atomicity: GasAtomicity;
  readonly components: readonly GasComponent[];
  readonly totalMoles: number;
  readonly totalMass: number;         // kg
  readonly averageMolarMass: number;  // kg/mol
  readonly effectiveDof: number;      // weighted i
  readonly gamma: number;             // Cp / Cv = (i + 2) / i
}

export interface GasSampleInput {
  readonly name?: string | undefined;
  readonly moles?: number | undefined;
  readonly mass?: number | undefined;
  readonly molarMass?: number | undefined;
  readonly dof?: number | undefined;
  readonly components?: readonly GasComponent[] | undefined;
  readonly meta?: Readonly<Record<string, unknown>> | undefined;
}

export type ProcessType =
  | 'isochoric'
  | 'isobaric'
  | 'isothermal'
  | 'adiabatic'
  | 'polytropic'
  | 'linear';

export interface ThermoProcess extends BaseEntity<'ThermoProcess'> {
  readonly processType: ProcessType;
  readonly from: GasState;
  readonly to: GasState;
  readonly polytropicIndex?: number | undefined;
  readonly label?: string | undefined;
}

export interface ThermoProcessInput {
  readonly processType: ProcessType;
  readonly from: GasState;
  readonly to?: GasState | undefined;
  readonly targetP?: number | undefined;
  readonly targetV?: number | undefined;
  readonly targetT?: number | undefined;
  readonly polytropicIndex?: number | undefined;
  readonly label?: string | undefined;
  readonly meta?: Readonly<Record<string, unknown>> | undefined;
}

export type CycleKind = 'carnot' | 'otto' | 'diesel' | 'custom';

export interface ThermoCycle extends BaseEntity<'ThermoCycle'> {
  readonly cycleType: CycleKind;
  readonly processes: readonly ThermoProcess[];
  readonly states: readonly GasState[];
  readonly closed: boolean;
  readonly label?: string | undefined;
}

export interface ThermoCycleInput {
  readonly cycleType?: CycleKind | undefined;
  readonly processes: readonly ThermoProcess[];
  readonly label?: string | undefined;
  readonly meta?: Readonly<Record<string, unknown>> | undefined;
}

export interface ThermalBody extends BaseEntity<'ThermalBody'> {
  readonly name: string;
  readonly mass: number;          // kg
  readonly specificHeat: number;  // J/(kg·K)
  readonly temperature: number;   // K
  readonly phase?: 'solid' | 'liquid' | 'gas' | undefined;
}

export interface ThermalBodyInput {
  readonly name?: string | undefined;
  readonly mass: number;
  readonly specificHeat: number;
  readonly temperature: number;   // K (or use celsius option)
  readonly temperatureUnit?: TemperatureUnit | undefined;
  readonly phase?: 'solid' | 'liquid' | 'gas' | undefined;
  readonly meta?: Readonly<Record<string, unknown>> | undefined;
}

export interface PhaseMaterial extends BaseEntity<'PhaseMaterial'> {
  readonly name: string;
  readonly cSolid: number;       // J/(kg·K)
  readonly cLiquid: number;      // J/(kg·K)
  readonly cGas: number;         // J/(kg·K)
  readonly meltingPoint: number; // K
  readonly boilingPoint: number; // K
  readonly latentFusion: number; // λ, J/kg
  readonly latentVapor: number;  // L, J/kg
  readonly molarMass?: number | undefined; // kg/mol (for Clausius-Clapeyron)
}

export interface PhaseMaterialInput {
  readonly name: string;
  readonly cSolid: number;
  readonly cLiquid: number;
  readonly cGas: number;
  readonly meltingPoint: number; // K
  readonly boilingPoint: number; // K
  readonly latentFusion: number; // J/kg
  readonly latentVapor: number;  // J/kg
  readonly molarMass?: number | undefined;
  readonly meta?: Readonly<Record<string, unknown>> | undefined;
}

// ---------------------------------------------------------------------------
// Computation Result Payloads
// ---------------------------------------------------------------------------

export interface IdealGasResult {
  readonly kind: 'IdealGasResult';
  readonly state: GasState;
  readonly solvedVariable: 'p' | 'V' | 'T' | 'n' | 'verified';
  readonly pV: number;
  readonly nRT: number;
  readonly residual: number;
}

export interface IsoProcessResult {
  readonly kind: 'IsoProcessResult';
  readonly law: 'boyle-mariotte' | 'charles' | 'gay-lussac';
  readonly initial: GasState;
  readonly final: GasState;
  readonly invariantName: string;
  readonly invariantValue: number;
}

export interface DaltonPartialPressure {
  readonly name: string;
  readonly moles: number;
  readonly moleFraction: number;
  readonly partialPressure: number;
}

export interface DaltonMixtureResult {
  readonly kind: 'DaltonMixtureResult';
  readonly totalPressure: number;
  readonly totalMoles: number;
  readonly averageMolarMass: number;
  readonly effectiveDof: number;
  readonly partials: readonly DaltonPartialPressure[];
}

export interface ConnectedVesselsInput {
  readonly vessels: readonly {
    readonly id?: string | undefined;
    readonly p: number;
    readonly V: number;
    readonly T: number;
    readonly i?: number | undefined;
  }[];
  readonly finalTemperature?: number | undefined;
  readonly adiabaticWalls?: boolean | undefined;
}

export interface ConnectedVesselsResult {
  readonly kind: 'ConnectedVesselsResult';
  readonly totalVolume: number;
  readonly totalMoles: number;
  readonly finalPressure: number;
  readonly finalTemperature: number;
  readonly finalState: GasState;
}

export type TubeOrientation = 'horizontal' | 'upward' | 'downward' | 'inclined';

export interface MercuryTubeInput {
  readonly pAtm: number;             // Pa
  readonly mercuryLength: number;    // m
  readonly initialGasLength: number; // m
  readonly initialOrientation: TubeOrientation;
  readonly finalOrientation: TubeOrientation;
  readonly initialAngleDeg?: number | undefined;
  readonly finalAngleDeg?: number | undefined;
  readonly initialTemperature?: number | undefined;
  readonly finalTemperature?: number | undefined;
  readonly rhoMercury?: number | undefined;
  readonly g?: number | undefined;
}

export interface MercuryTubeResult {
  readonly kind: 'MercuryTubeResult';
  readonly initialPressure: number;
  readonly finalPressure: number;
  readonly initialGasLength: number;
  readonly finalGasLength: number;
  readonly deltaLength: number;
  readonly mercuryPressureHead: number;
}

export interface PistonEquilibriumInput {
  readonly pAtm: number;             // Pa
  readonly area: number;             // m^2
  readonly pistonMass: number;       // kg
  readonly orientation: 'vertical-up' | 'vertical-down' | 'horizontal' | 'inclined';
  readonly angleDeg?: number | undefined;
  readonly springConstant?: number | undefined;     // N/m
  readonly springCompression?: number | undefined;  // m (+ compresses gas)
  readonly frictionForce?: number | undefined;      // N
  readonly frictionDirection?: 'oppose-expansion' | 'oppose-compression' | 'none' | undefined;
  readonly gasVolume?: number | undefined;          // m^3
  readonly gasTemperature?: number | undefined;     // K
  readonly g?: number | undefined;
}

export interface PistonEquilibriumResult {
  readonly kind: 'PistonEquilibriumResult';
  readonly gasPressure: number;
  readonly pressureRange: readonly [number, number];
  readonly gravityTermPa: number;
  readonly springTermPa: number;
  readonly frictionTermPa: number;
  readonly moles?: number | undefined;
}

export interface KineticTheoryResult {
  readonly kind: 'KineticTheoryResult';
  readonly numberDensity: number;        // n0 (molecules/m^3)
  readonly pressure: number;             // Pa
  readonly meanTranslationalKE: number;  // E_d = (3/2) k_B T (J)
  readonly vRms: number;                 // m/s
  readonly vMean: number;                // m/s
  readonly vMostProbable: number;        // m/s
  readonly internalEnergy: number;       // U = (i/2) n R T (J)
  readonly molarMass: number;            // kg/mol
}

export interface MolarHeatsResult {
  readonly kind: 'MolarHeatsResult';
  readonly dof: number;
  readonly Cv: number;      // J/(mol·K)
  readonly Cp: number;      // J/(mol·K)
  readonly gamma: number;   // Cp / Cv
}

export interface InternalEnergyResult {
  readonly kind: 'InternalEnergyResult';
  readonly U: number;
  readonly dof: number;
  readonly Cv: number;
}

export interface ProcessSolutionResult {
  readonly kind: 'ProcessSolutionResult';
  readonly process: ThermoProcess;
  readonly deltaU: number;          // J
  readonly workByGas: number;       // W = ∫p dV (J, >0 expansion)
  readonly workOnGas: number;       // A = -W (J, IUPAC convention)
  readonly heat: number;            // Q = ΔU + W (J, >0 absorbed)
  readonly heatAbsorbed: number;    // Q_in >= 0 (accounts for reversal on linear p-V!)
  readonly heatReleased: number;    // Q_out >= 0 (magnitude released)
  readonly deltaS: number;          // J/K
  readonly signConvention: SignConvention;
  readonly heatReversalPoint?: {
    readonly V: number;
    readonly p: number;
    readonly T: number;
    readonly fraction: number;
  } | undefined;
}

export interface CycleSolutionResult {
  readonly kind: 'CycleSolutionResult';
  readonly cycle: ThermoCycle;
  readonly steps: readonly ProcessSolutionResult[];
  readonly totalWorkByGas: number;   // A_ích = ∮ p dV
  readonly totalHeatAbsorbed: number; // Q_nhận
  readonly totalHeatReleased: number; // |Q_tỏa|
  readonly netDeltaU: number;
  readonly netDeltaS: number;
  readonly efficiency: number;       // η = W_net / Q_in (0..1)
  readonly isHeatEngine: boolean;    // W_net > 0
  readonly copCooling?: number | undefined;
  readonly copHeating?: number | undefined;
  readonly carnotEfficiencyBound: number;
  readonly maxTemperature: number;
  readonly minTemperature: number;
}

export interface CarnotResult {
  readonly kind: 'CarnotResult';
  readonly Th: number;
  readonly Tc: number;
  readonly efficiency: number;
  readonly copRefrigerator: number;
  readonly copHeatPump: number;
  readonly Qh?: number | undefined;
  readonly Qc?: number | undefined;
  readonly W?: number | undefined;
}

export interface HeatEngineResult {
  readonly kind: 'HeatEngineResult';
  readonly Qh: number;
  readonly Qc: number;
  readonly W: number;
  readonly efficiency: number;
  readonly carnotMaxEfficiency?: number | undefined;
  readonly secondLawValid: boolean;
}

export interface RefrigeratorResult {
  readonly kind: 'RefrigeratorResult';
  readonly mode: 'refrigerator' | 'heat-pump';
  readonly Qc: number;
  readonly Qh: number;
  readonly W: number;
  readonly cop: number;
  readonly carnotMaxCop?: number | undefined;
}

export interface EntropyResult {
  readonly kind: 'EntropyResult';
  readonly deltaS: number;         // J/K
  readonly from: GasState;
  readonly to: GasState;
  readonly thermalTerm: number;    // n Cv ln(T2/T1)
  readonly volumeTerm: number;     // n R ln(V2/V1)
}

export interface ThermalEquilibriumOptions {
  readonly environmentHeatLoss?: number | undefined; // J lost to surroundings
  readonly vesselCapacity?: number | undefined;      // C_vessel = m*c (J/K)
  readonly vesselTemperature?: number | undefined;   // K
}

export interface ThermalEquilibriumResult {
  readonly kind: 'ThermalEquilibriumResult';
  readonly equilibriumTemperatureK: number;
  readonly equilibriumTemperatureC: number;
  readonly bodyHeatTransfers: readonly {
    readonly id: Identifier;
    readonly name: string;
    readonly deltaQ: number;
  }[];
  readonly totalHeatExchanged: number;
}

export interface PhaseTransitionInput {
  readonly material: PhaseMaterial;
  readonly mass: number;              // kg
  readonly initialTemperature: number; // K
  readonly initialPhase?: 'solid' | 'liquid' | 'gas' | undefined;
  readonly heatInput: number;         // J (+ heating, - cooling)
}

export interface PhaseSegment {
  readonly stage: 'heat-solid' | 'melt' | 'heat-liquid' | 'boil' | 'heat-gas' | 'cool-gas' | 'condense' | 'cool-liquid' | 'freeze' | 'cool-solid';
  readonly label: string;
  readonly qStart: number;
  readonly qEnd: number;
  readonly tStart: number;
  readonly tEnd: number;
}

export interface PhaseTransitionResult {
  readonly kind: 'PhaseTransitionResult';
  readonly finalTemperatureK: number;
  readonly finalTemperatureC: number;
  readonly solidMass: number;
  readonly liquidMass: number;
  readonly gasMass: number;
  readonly finalPhase: 'solid' | 'solid-liquid' | 'liquid' | 'liquid-gas' | 'gas';
  readonly segments: readonly PhaseSegment[];
  readonly totalHeatUsed: number;
}

export interface BoilingPointResult {
  readonly kind: 'BoilingPointResult';
  readonly boilingPointK: number;
  readonly boilingPointC: number;
  readonly pressurePa: number;
  readonly referenceBoilingPointK: number;
}

export interface HumidityInput {
  readonly temperatureC: number;
  readonly relativeHumidity?: number | undefined;  // % (0..100)
  readonly absoluteHumidity?: number | undefined;  // g/m^3
}

export interface HumidityResult {
  readonly kind: 'HumidityResult';
  readonly temperatureC: number;
  readonly saturationVaporPressurePa: number;
  readonly maxAbsoluteHumidity: number;     // A (g/m^3)
  readonly absoluteHumidity: number;        // a (g/m^3)
  readonly relativeHumidity: number;        // f (%)
  readonly dewPointC: number;               // °C
}

export interface ThermalExpansionInput {
  readonly mode: 'linear' | 'volumetric';
  readonly initialMeasure: number;  // l0 (m) or V0 (m^3)
  readonly coefficient: number;     // α (1/K) for linear, or β (1/K) for volumetric (or pass alpha + isLinearCoeff)
  readonly deltaT: number;          // K or °C
  readonly coefficientIsLinear?: boolean | undefined;
}

export interface ThermalExpansionResult {
  readonly kind: 'ThermalExpansionResult';
  readonly mode: 'linear' | 'volumetric';
  readonly initialMeasure: number;
  readonly deltaMeasure: number;
  readonly finalMeasure: number;
  readonly effectiveCoefficient: number;
}

export interface ConductionLayer {
  readonly name: string;
  readonly thickness: number;    // d (m)
  readonly conductivity: number; // k (W/(m·K))
}

export interface HeatConductionInput {
  readonly layers: readonly ConductionLayer[];
  readonly area: number;         // m^2
  readonly tHot: number;         // K or °C
  readonly tCold: number;        // K or °C
  readonly duration?: number | undefined; // s
}

export interface HeatConductionResult {
  readonly kind: 'HeatConductionResult';
  readonly totalThermalResistance: number; // K/W
  readonly heatFluxRate: number;           // P = dQ/dt (W)
  readonly totalHeat?: number | undefined; // Q = P * t (J)
  readonly interfaceTemperatures: readonly number[];
}

// ---------------------------------------------------------------------------
// Error System (12 Standard ErrorCodes)
// ---------------------------------------------------------------------------

export type ErrorCode =
  | 'INVALID_OPTION'
  | 'INVALID_ID'
  | 'MISSING_FIELD'
  | 'NOT_FOUND'
  | 'DUPLICATE_ID'
  | 'WRONG_KIND'
  | 'INVALID_INPUT'
  | 'PARSE_ERROR'
  | 'COMPUTATION_FAILED'
  | 'LIMIT_EXCEEDED'
  | 'ABORTED'
  | 'IO_ERROR';

export interface ErrorDetails {
  readonly field?: string | undefined;
  readonly expected?: string | undefined;
  readonly received?: unknown;
  readonly hint?: string | undefined;
  readonly [key: string]: unknown;
}

// ---------------------------------------------------------------------------
// Theme System (12 Standard ThemeIds)
// ---------------------------------------------------------------------------

export type ThemeId =
  | 'sgk-vietnam'
  | 'nordic-textbook'
  | 'ams-classic'
  | 'swiss-editorial'
  | 'architect-sketch'
  | 'manuscript-parchment'
  | 'exam-universal'
  | 'blueprint-cad'
  | 'chalkboard-atelier'
  | 'cinema-dark'
  | 'obsidian-glass'
  | 'risograph-studio';

export interface ThemeMeta {
  readonly name: string;
  readonly mode: 'light' | 'dark';
  readonly printSafe: boolean;
  readonly colorblindSafe: boolean;
  readonly category: 'textbook' | 'editorial' | 'technical' | 'creative';
}

export interface ThemeSlots {
  readonly canvas: string;
  readonly grid: string;
  readonly axis: string;
  readonly ink: string;
  readonly primary: string;
  readonly secondary: string;
  readonly accent: string;
  readonly highlight: string;
  readonly muted: string;
  readonly series: readonly string[];
}

export interface ThemeSpec {
  readonly id: ThemeId;
  readonly meta: ThemeMeta;
  readonly showBackground: boolean;
  readonly slots: ThemeSlots;
}

// ---------------------------------------------------------------------------
// SceneIR & Drivers
// ---------------------------------------------------------------------------

export type Point2D = readonly [number, number];

export interface Bounds2D {
  readonly x: readonly [number, number];
  readonly y: readonly [number, number];
}

export interface ViewportPadding {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

export interface Viewport {
  readonly bounds: Bounds2D;
  readonly width: number;
  readonly height: number;
  readonly padding: ViewportPadding;
  readonly scaleX: number;
  readonly scaleY: number;
}

export interface StrokeStyle {
  readonly color?: string | undefined;
  readonly width?: number | undefined;
  readonly dash?: readonly number[] | undefined;
  readonly opacity?: number | undefined;
}

export interface FillStyle {
  readonly color?: string | undefined;
  readonly opacity?: number | undefined;
}

export type Primitive =
  | {
      readonly kind: 'line';
      readonly id: string;
      readonly from: Point2D;
      readonly to: Point2D;
      readonly stroke?: StrokeStyle | undefined;
      readonly arrowEnd?: boolean | undefined;
      readonly arrowStart?: boolean | undefined;
      readonly coordSpace?: 'world' | 'screen' | undefined;
    }
  | {
      readonly kind: 'polyline';
      readonly id: string;
      readonly points: readonly Point2D[];
      readonly closed?: boolean | undefined;
      readonly stroke?: StrokeStyle | undefined;
      readonly fill?: FillStyle | undefined;
      readonly arrowMid?: boolean | undefined;
      readonly coordSpace?: 'world' | 'screen' | undefined;
    }
  | {
      readonly kind: 'polygon';
      readonly id: string;
      readonly points: readonly Point2D[];
      readonly stroke?: StrokeStyle | undefined;
      readonly fill?: FillStyle | undefined;
      readonly coordSpace?: 'world' | 'screen' | undefined;
    }
  | {
      readonly kind: 'rect';
      readonly id: string;
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
      readonly rx?: number | undefined;
      readonly stroke?: StrokeStyle | undefined;
      readonly fill?: FillStyle | undefined;
      readonly coordSpace?: 'world' | 'screen' | undefined;
    }
  | {
      readonly kind: 'circle';
      readonly id: string;
      readonly cx: number;
      readonly cy: number;
      readonly r: number;
      readonly stroke?: StrokeStyle | undefined;
      readonly fill?: FillStyle | undefined;
      readonly coordSpace?: 'world' | 'screen' | undefined;
    }
  | {
      readonly kind: 'text';
      readonly id: string;
      readonly at: Point2D;
      readonly text: string;
      readonly latex?: string | undefined;
      readonly color?: string | undefined;
      readonly fontSize?: number | undefined;
      readonly fontWeight?: 'normal' | 'medium' | 'semibold' | 'bold' | undefined;
      readonly align?: 'start' | 'middle' | 'end' | undefined;
      readonly baseline?: 'top' | 'middle' | 'bottom' | undefined;
      readonly coordSpace?: 'world' | 'screen' | undefined;
    };

export interface SceneLayer {
  readonly id: string;
  readonly label?: string | undefined;
  readonly visible?: boolean | undefined;
  readonly primitives: readonly Primitive[];
}

export interface LatexLabel {
  readonly id: string;
  readonly layerId: string;
  readonly at: Point2D;
  readonly screenAt: Point2D;
  readonly text: string;
  readonly latex: string;
}

export interface SceneIR {
  readonly kind: 'SceneIR';
  readonly version: string;
  readonly width: number;
  readonly height: number;
  readonly theme: ThemeId;
  readonly viewport: Viewport;
  readonly layers: readonly SceneLayer[];
  readonly latexLabels: readonly LatexLabel[];
  readonly title?: string | undefined;
}

export interface SceneBuilderOptions {
  readonly width?: number | undefined;
  readonly height?: number | undefined;
  readonly theme?: ThemeId | undefined;
  readonly grid?: boolean | undefined;
  readonly showAxes?: boolean | undefined;
  readonly xLabel?: string | undefined;
  readonly yLabel?: string | undefined;
  readonly title?: string | undefined;
  readonly padding?: Partial<ViewportPadding> | undefined;
}

export interface HitTestResult {
  readonly hit: boolean;
  readonly primitiveId?: string | undefined;
  readonly layerId?: string | undefined;
  readonly distance?: number | undefined;
}

export interface SvgRenderOptions {
  readonly title?: string | undefined;
  readonly className?: string | undefined;
  readonly includeBackground?: boolean | undefined;
  readonly visibleLayers?: readonly string[] | undefined;
}

export interface CanvasLikeContext {
  save(): void;
  restore(): void;
  clearRect(x: number, y: number, w: number, h: number): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  strokeRect(x: number, y: number, w: number, h: number): void;
  beginPath(): void;
  closePath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  arc(x: number, y: number, r: number, startAngle: number, endAngle: number): void;
  fill(): void;
  stroke(): void;
  setLineDash(segments: number[]): void;
  fillText(text: string, x: number, y: number): void;
  fillStyle: string;
  strokeStyle: string;
  lineWidth: number;
  globalAlpha: number;
  font: string;
  textAlign: 'left' | 'right' | 'center' | 'start' | 'end';
  textBaseline: 'top' | 'hanging' | 'middle' | 'alphabetic' | 'ideographic' | 'bottom';
}

export interface CanvasRenderOptions {
  readonly dpr?: number | undefined;
  readonly includeBackground?: boolean | undefined;
  readonly visibleLayers?: readonly string[] | undefined;
}

// ---------------------------------------------------------------------------
// Serialization & Table
// ---------------------------------------------------------------------------

export interface EncodedEnvelope<T = unknown> {
  readonly schemaVersion: '2.0';
  readonly package: 'fastthermodynamics';
  readonly data: T;
}

export interface TableColumn {
  readonly key: string;
  readonly label: string;
  readonly unit?: string | undefined;
  readonly align?: 'left' | 'right' | 'center' | undefined;
}

export interface ThermoTable {
  readonly kind: 'ThermoTable';
  readonly title: string;
  readonly columns: readonly TableColumn[];
  readonly rows: readonly Readonly<Record<string, string | number | boolean | null>>[];
}
