import { THERMO_CONSTANTS } from '../core/constants.js';
import { getGlobalSetup } from '../core/config.js';
import { createGasState, createThermoCycle, createThermoProcess } from '../core/factories.js';
import { FastThermodynamicsError } from '../errors/index.js';
import { deepFreeze } from '../internal/utils/freeze.js';
import {
  assertPlainObject,
  validateFinite,
  validatePositive,
} from '../internal/validation/index.js';
import type {
  CarnotResult,
  CycleSolutionResult,
  EntropyResult,
  GasState,
  HeatEngineResult,
  InternalEnergyResult,
  MolarHeatsResult,
  ProcessSolutionResult,
  RefrigeratorResult,
  SignConvention,
  ThermoCycle,
  ThermoProcess,
} from '../types/index.js';

const R = THERMO_CONSTANTS.R;

/**
 * Compute molar heat capacities Cv, Cp, and adiabatic index gamma for degrees of freedom i.
 */
export function computeMolarHeats(dof: number): MolarHeatsResult {
  const i = validatePositive(dof, 'dof', 'computeMolarHeats');
  const Cv = (i / 2) * R;
  const Cp = Cv + R;
  const gamma = Cp / Cv;
  return deepFreeze({
    kind: 'MolarHeatsResult' as const,
    dof: i,
    Cv,
    Cp,
    gamma,
  });
}

/**
 * Internal energy of an ideal gas state: U = (i/2) * n * R * T.
 */
export function computeInternalEnergy(state: GasState): InternalEnergyResult {
  if (!state || state.kind !== 'GasState') {
    throw new FastThermodynamicsError('WRONG_KIND', 'computeInternalEnergy', 'state must be a GasState.');
  }
  const Cv = (state.i / 2) * R;
  const U = state.n * Cv * state.T;
  return deepFreeze({
    kind: 'InternalEnergyResult' as const,
    U,
    dof: state.i,
    Cv,
  });
}

/**
 * Entropy change between two GasStates: ΔS = n*Cv*ln(T2/T1) + n*R*ln(V2/V1).
 */
export function computeEntropyChange(from: GasState, to: GasState): EntropyResult {
  if (!from || from.kind !== 'GasState' || !to || to.kind !== 'GasState') {
    throw new FastThermodynamicsError('WRONG_KIND', 'computeEntropyChange', 'from and to must be GasState instances.');
  }
  const Cv = (from.i / 2) * R;
  const thermalTerm = from.n * Cv * Math.log(to.T / from.T);
  const volumeTerm = from.n * R * Math.log(to.V / from.V);
  return deepFreeze({
    kind: 'EntropyResult' as const,
    deltaS: thermalTerm + volumeTerm,
    from,
    to,
    thermalTerm,
    volumeTerm,
  });
}

/**
 * Solve a thermodynamic process: ΔU, work W = ∫p dV, A = -W, Q, Q_absorbed, Q_released, ΔS.
 * Handles exact heat-sign reversal on linear p-V processes!
 */
export function solveThermoProcess(
  process: ThermoProcess,
  options?: { readonly signConvention?: SignConvention | undefined },
): ProcessSolutionResult {
  if (!process || process.kind !== 'ThermoProcess') {
    throw new FastThermodynamicsError('WRONG_KIND', 'solveThermoProcess', 'process must be a ThermoProcess.');
  }
  const signConvention = options?.signConvention ?? getGlobalSetup().signConvention;
  const { from, to, processType } = process;
  const i = from.i;
  const n = from.n;
  const Cv = (i / 2) * R;
  const deltaU = n * Cv * (to.T - from.T);
  const deltaS = computeEntropyChange(from, to).deltaS;

  let workByGas = 0;
  let heat = 0;
  let heatAbsorbed = 0;
  let heatReleased = 0;
  let heatReversalPoint: ProcessSolutionResult['heatReversalPoint'];

  if (processType === 'isochoric') {
    workByGas = 0;
    heat = deltaU;
  } else if (processType === 'isobaric') {
    workByGas = from.p * (to.V - from.V);
    heat = deltaU + workByGas;
  } else if (processType === 'isothermal') {
    workByGas = n * R * from.T * Math.log(to.V / from.V);
    heat = deltaU + workByGas;
  } else if (processType === 'adiabatic') {
    const gamma = (i + 2) / i;
    workByGas = (from.p * from.V - to.p * to.V) / (gamma - 1);
    heat = 0;
  } else if (processType === 'polytropic') {
    const k = process.polytropicIndex ?? (i + 2) / i;
    if (Math.abs(k - 1) < 1e-9) {
      workByGas = n * R * from.T * Math.log(to.V / from.V);
    } else {
      workByGas = (from.p * from.V - to.p * to.V) / (k - 1);
    }
    heat = deltaU + workByGas;
  } else if (processType === 'linear') {
    // Straight line p(V) = a*V + b
    workByGas = 0.5 * (from.p + to.p) * (to.V - from.V);
    heat = deltaU + workByGas;

    // Check for heat-sign reversal point where dQ/dV = 0:
    // dQ/dV = (i + 1) * a * V + (i/2 + 1) * b = 0  => V* = -((i + 2) * b) / (2 * (i + 1) * a)
    const dV = to.V - from.V;
    if (Math.abs(dV) > 1e-15) {
      const a = (to.p - from.p) / dV;
      const b = from.p - a * from.V;
      if (Math.abs(a) > 1e-15) {
        const vStar = -((i + 2) * b) / (2 * (i + 1) * a);
        const frac = (vStar - from.V) / dV;
        if (frac > 1e-6 && frac < 1 - 1e-6 && vStar > 0) {
          const pStar = a * vStar + b;
          if (pStar > 0) {
            const tStar = (pStar * vStar) / (n * R);
            heatReversalPoint = { V: vStar, p: pStar, T: tStar, fraction: frac };

            const dU1 = n * Cv * (tStar - from.T);
            const w1 = 0.5 * (from.p + pStar) * (vStar - from.V);
            const q1 = dU1 + w1;

            const dU2 = n * Cv * (to.T - tStar);
            const w2 = 0.5 * (pStar + to.p) * (to.V - vStar);
            const q2 = dU2 + w2;

            heatAbsorbed = (q1 > 0 ? q1 : 0) + (q2 > 0 ? q2 : 0);
            heatReleased = (q1 < 0 ? -q1 : 0) + (q2 < 0 ? -q2 : 0);
          }
        }
      }
    }
  }

  if (heatReversalPoint === undefined) {
    if (heat >= 0) {
      heatAbsorbed = heat;
      heatReleased = 0;
    } else {
      heatAbsorbed = 0;
      heatReleased = -heat;
    }
  }

  return deepFreeze({
    kind: 'ProcessSolutionResult' as const,
    process,
    deltaU,
    workByGas,
    workOnGas: -workByGas,
    heat,
    heatAbsorbed,
    heatReleased,
    deltaS,
    signConvention,
    heatReversalPoint,
  });
}

/**
 * Solve a complete thermodynamic cycle (Carnot, Otto, Diesel, or custom).
 */
export function solveThermoCycle(
  cycle: ThermoCycle,
  options?: { readonly signConvention?: SignConvention | undefined },
): CycleSolutionResult {
  if (!cycle || cycle.kind !== 'ThermoCycle') {
    throw new FastThermodynamicsError('WRONG_KIND', 'solveThermoCycle', 'cycle must be a ThermoCycle.');
  }

  const steps = cycle.processes.map((proc) => solveThermoProcess(proc, options));
  let totalWorkByGas = 0;
  let totalHeatAbsorbed = 0;
  let totalHeatReleased = 0;
  let netDeltaU = 0;
  let netDeltaS = 0;

  let maxTemperature = -Infinity;
  let minTemperature = Infinity;
  for (const s of cycle.states) {
    if (s.T > maxTemperature) maxTemperature = s.T;
    if (s.T < minTemperature) minTemperature = s.T;
  }

  for (const step of steps) {
    totalWorkByGas += step.workByGas;
    totalHeatAbsorbed += step.heatAbsorbed;
    totalHeatReleased += step.heatReleased;
    netDeltaU += step.deltaU;
    netDeltaS += step.deltaS;
    if (step.heatReversalPoint) {
      if (step.heatReversalPoint.T > maxTemperature) maxTemperature = step.heatReversalPoint.T;
      if (step.heatReversalPoint.T < minTemperature) minTemperature = step.heatReversalPoint.T;
    }
  }

  const isHeatEngine = totalWorkByGas > 0;
  const efficiency =
    isHeatEngine && totalHeatAbsorbed > 0 ? totalWorkByGas / totalHeatAbsorbed : 0;
  const carnotEfficiencyBound =
    maxTemperature > 0 ? Math.max(0, 1 - minTemperature / maxTemperature) : 0;

  const copCooling =
    !isHeatEngine && Math.abs(totalWorkByGas) > 0
      ? totalHeatAbsorbed / Math.abs(totalWorkByGas)
      : undefined;
  const copHeating =
    !isHeatEngine && Math.abs(totalWorkByGas) > 0
      ? totalHeatReleased / Math.abs(totalWorkByGas)
      : undefined;

  return deepFreeze({
    kind: 'CycleSolutionResult' as const,
    cycle,
    steps,
    totalWorkByGas,
    totalHeatAbsorbed,
    totalHeatReleased,
    netDeltaU,
    netDeltaS,
    efficiency,
    isHeatEngine,
    copCooling,
    copHeating,
    carnotEfficiencyBound,
    maxTemperature,
    minTemperature,
  });
}

/**
 * Convenience builder: reversible Carnot cycle given Th, Tc, V1, V2, n, dof.
 */
export function createCarnotCycle(
  id: string,
  params: {
    readonly Th: number;
    readonly Tc: number;
    readonly V1: number;
    readonly V2: number;
    readonly n?: number | undefined;
    readonly i?: number | undefined;
  },
): ThermoCycle {
  assertPlainObject(params, 'createCarnotCycle', 'params');
  const Th = validatePositive(params.Th, 'Th', 'createCarnotCycle');
  const Tc = validatePositive(params.Tc, 'Tc', 'createCarnotCycle');
  if (Th <= Tc) {
    throw new FastThermodynamicsError('INVALID_INPUT', 'createCarnotCycle', 'Th must be greater than Tc.', { Th, Tc });
  }
  const V1 = validatePositive(params.V1, 'V1', 'createCarnotCycle');
  const V2 = validatePositive(params.V2, 'V2', 'createCarnotCycle');
  if (V2 <= V1) {
    throw new FastThermodynamicsError('INVALID_INPUT', 'createCarnotCycle', 'V2 must be greater than V1 for Carnot expansion.', { V1, V2 });
  }
  const n = params.n !== undefined ? validatePositive(params.n, 'n', 'createCarnotCycle') : 1;
  const i = params.i !== undefined ? validatePositive(params.i, 'i', 'createCarnotCycle') : 5;
  const gamma = (i + 2) / i;

  const s1 = createGasState(`${id}_1`, { V: V1, T: Th, n, i, label: '1' });
  const s2 = createGasState(`${id}_2`, { V: V2, T: Th, n, i, label: '2' });
  const V3 = V2 * Math.pow(Th / Tc, 1 / (gamma - 1));
  const V4 = V1 * Math.pow(Th / Tc, 1 / (gamma - 1));
  const s3 = createGasState(`${id}_3`, { V: V3, T: Tc, n, i, label: '3' });
  const s4 = createGasState(`${id}_4`, { V: V4, T: Tc, n, i, label: '4' });

  const p12 = createThermoProcess(`${id}_12`, { processType: 'isothermal', from: s1, to: s2, label: '1→2 Đẳng nhiệt' });
  const p23 = createThermoProcess(`${id}_23`, { processType: 'adiabatic', from: s2, to: s3, label: '2→3 Đoạn nhiệt' });
  const p34 = createThermoProcess(`${id}_34`, { processType: 'isothermal', from: s3, to: s4, label: '3→4 Đẳng nhiệt' });
  const p41 = createThermoProcess(`${id}_41`, { processType: 'adiabatic', from: s4, to: s1, label: '4→1 Đoạn nhiệt' });

  return createThermoCycle(id, {
    cycleType: 'carnot',
    processes: [p12, p23, p34, p41],
    label: `Chu trình Carnot (${Th} K / ${Tc} K)`,
  });
}

/**
 * Convenience builder: ideal Otto cycle (2 adiabats + 2 isochores).
 */
export function createOttoCycle(
  id: string,
  params: {
    readonly p1: number;
    readonly V1: number;
    readonly T1: number;
    readonly compressionRatio: number;
    readonly peakTemperature: number;
    readonly i?: number | undefined;
  },
): ThermoCycle {
  assertPlainObject(params, 'createOttoCycle', 'params');
  const p1 = validatePositive(params.p1, 'p1', 'createOttoCycle');
  const V1 = validatePositive(params.V1, 'V1', 'createOttoCycle');
  const T1 = validatePositive(params.T1, 'T1', 'createOttoCycle');
  const r = validatePositive(params.compressionRatio, 'compressionRatio', 'createOttoCycle');
  if (r <= 1) {
    throw new FastThermodynamicsError('INVALID_INPUT', 'createOttoCycle', 'compressionRatio must be > 1.');
  }
  const T3 = validatePositive(params.peakTemperature, 'peakTemperature', 'createOttoCycle');
  const i = params.i !== undefined ? validatePositive(params.i, 'i', 'createOttoCycle') : 5;
  const gamma = (i + 2) / i;

  const s1 = createGasState(`${id}_1`, { p: p1, V: V1, T: T1, i, label: '1' });
  const V2 = V1 / r;
  const T2 = T1 * Math.pow(r, gamma - 1);
  if (T3 <= T2) {
    throw new FastThermodynamicsError('INVALID_INPUT', 'createOttoCycle', 'peakTemperature must exceed T2 after adiabatic compression.', { T2, T3 });
  }
  const s2 = createGasState(`${id}_2`, { V: V2, T: T2, n: s1.n, i, label: '2' });
  const s3 = createGasState(`${id}_3`, { V: V2, T: T3, n: s1.n, i, label: '3' });
  const T4 = T3 / Math.pow(r, gamma - 1);
  const s4 = createGasState(`${id}_4`, { V: V1, T: T4, n: s1.n, i, label: '4' });

  return createThermoCycle(id, {
    cycleType: 'otto',
    processes: [
      createThermoProcess(`${id}_12`, { processType: 'adiabatic', from: s1, to: s2, label: '1→2 Nén đoạn nhiệt' }),
      createThermoProcess(`${id}_23`, { processType: 'isochoric', from: s2, to: s3, label: '2→3 Đốt đẳng tích' }),
      createThermoProcess(`${id}_34`, { processType: 'adiabatic', from: s3, to: s4, label: '3→4 Giãn đoạn nhiệt' }),
      createThermoProcess(`${id}_41`, { processType: 'isochoric', from: s4, to: s1, label: '4→1 Xả đẳng tích' }),
    ],
    label: `Chu trình Otto (r = ${r})`,
  });
}

/**
 * Convenience builder: ideal Diesel cycle (adiabatic compression, isobaric heating, adiabatic expansion, isochoric cooling).
 */
export function createDieselCycle(
  id: string,
  params: {
    readonly p1: number;
    readonly V1: number;
    readonly T1: number;
    readonly compressionRatio: number;
    readonly cutoffRatio: number;
    readonly i?: number | undefined;
  },
): ThermoCycle {
  assertPlainObject(params, 'createDieselCycle', 'params');
  const p1 = validatePositive(params.p1, 'p1', 'createDieselCycle');
  const V1 = validatePositive(params.V1, 'V1', 'createDieselCycle');
  const T1 = validatePositive(params.T1, 'T1', 'createDieselCycle');
  const r = validatePositive(params.compressionRatio, 'compressionRatio', 'createDieselCycle');
  const rc = validatePositive(params.cutoffRatio, 'cutoffRatio', 'createDieselCycle');
  if (r <= 1) {
    throw new FastThermodynamicsError('INVALID_INPUT', 'createDieselCycle', 'compressionRatio must be > 1.');
  }
  if (rc <= 1 || rc >= r) {
    throw new FastThermodynamicsError('INVALID_INPUT', 'createDieselCycle', 'cutoffRatio must satisfy 1 < rc < compressionRatio.', { r, rc });
  }
  const i = params.i !== undefined ? validatePositive(params.i, 'i', 'createDieselCycle') : 5;
  const gamma = (i + 2) / i;

  const s1 = createGasState(`${id}_1`, { p: p1, V: V1, T: T1, i, label: '1' });
  const V2 = V1 / r;
  const T2 = T1 * Math.pow(r, gamma - 1);
  const s2 = createGasState(`${id}_2`, { V: V2, T: T2, n: s1.n, i, label: '2' });
  const V3 = V2 * rc;
  const T3 = T2 * rc;
  const s3 = createGasState(`${id}_3`, { p: s2.p, V: V3, T: T3, n: s1.n, i, label: '3' });
  const T4 = T3 * Math.pow(V3 / V1, gamma - 1);
  const s4 = createGasState(`${id}_4`, { V: V1, T: T4, n: s1.n, i, label: '4' });

  return createThermoCycle(id, {
    cycleType: 'diesel',
    processes: [
      createThermoProcess(`${id}_12`, { processType: 'adiabatic', from: s1, to: s2, label: '1→2 Nén đoạn nhiệt' }),
      createThermoProcess(`${id}_23`, { processType: 'isobaric', from: s2, to: s3, label: '2→3 Đốt đẳng áp' }),
      createThermoProcess(`${id}_34`, { processType: 'adiabatic', from: s3, to: s4, label: '3→4 Giãn đoạn nhiệt' }),
      createThermoProcess(`${id}_41`, { processType: 'isochoric', from: s4, to: s1, label: '4→1 Xả đẳng tích' }),
    ],
    label: `Chu trình Diesel (r = ${r}, rc = ${rc})`,
  });
}

/**
 * Reversible Carnot theorem: η_max = 1 - Tc / Th, COP_fridge, COP_pump.
 */
export function solveCarnotCycle(
  Th: number,
  Tc: number,
  options?: { readonly Qh?: number | undefined; readonly W?: number | undefined },
): CarnotResult {
  const th = validatePositive(Th, 'Th', 'solveCarnotCycle');
  const tc = validatePositive(Tc, 'Tc', 'solveCarnotCycle');
  if (th <= tc) {
    throw new FastThermodynamicsError('INVALID_INPUT', 'solveCarnotCycle', 'Th must be strictly greater than Tc.', { Th: th, Tc: tc });
  }
  const efficiency = 1 - tc / th;
  const copRefrigerator = tc / (th - tc);
  const copHeatPump = th / (th - tc);

  let Qh: number | undefined;
  let Qc: number | undefined;
  let W: number | undefined;

  if (options?.Qh !== undefined) {
    Qh = validatePositive(options.Qh, 'Qh', 'solveCarnotCycle');
    W = Qh * efficiency;
    Qc = Qh - W;
  } else if (options?.W !== undefined) {
    W = validatePositive(options.W, 'W', 'solveCarnotCycle');
    Qh = W / efficiency;
    Qc = Qh - W;
  }

  return deepFreeze({
    kind: 'CarnotResult' as const,
    Th: th,
    Tc: tc,
    efficiency,
    copRefrigerator,
    copHeatPump,
    Qh,
    Qc,
    W,
  });
}

/**
 * General heat engine analyzer (First & Second Law check).
 */
export function solveHeatEngine(input: {
  readonly Qh?: number | undefined;
  readonly Qc?: number | undefined;
  readonly W?: number | undefined;
  readonly Th?: number | undefined;
  readonly Tc?: number | undefined;
}): HeatEngineResult {
  assertPlainObject(input, 'solveHeatEngine', 'input');
  let Qh = input.Qh !== undefined ? validatePositive(input.Qh, 'Qh', 'solveHeatEngine') : undefined;
  let Qc = input.Qc !== undefined ? validateNonNegative(input.Qc, 'Qc', 'solveHeatEngine') : undefined;
  let W = input.W !== undefined ? validatePositive(input.W, 'W', 'solveHeatEngine') : undefined;

  if (Qh !== undefined && Qc !== undefined && W === undefined) {
    W = Qh - Qc;
  } else if (Qh !== undefined && W !== undefined && Qc === undefined) {
    Qc = Qh - W;
  } else if (Qc !== undefined && W !== undefined && Qh === undefined) {
    Qh = Qc + W;
  } else if (Qh === undefined || Qc === undefined || W === undefined) {
    throw new FastThermodynamicsError(
      'MISSING_FIELD',
      'solveHeatEngine',
      'Provide at least 2 of (Qh, Qc, W).',
    );
  }

  if (W <= 0 || Qc < 0 || Qh <= 0) {
    throw new FastThermodynamicsError(
      'INVALID_INPUT',
      'solveHeatEngine',
      'Heat engine requires Qh > 0, Qc >= 0, and W = Qh - Qc > 0.',
      { Qh, Qc, W },
    );
  }

  const efficiency = W / Qh;
  let carnotMaxEfficiency: number | undefined;
  let secondLawValid = true;
  if (input.Th !== undefined && input.Tc !== undefined) {
    const th = validatePositive(input.Th, 'Th', 'solveHeatEngine');
    const tc = validatePositive(input.Tc, 'Tc', 'solveHeatEngine');
    carnotMaxEfficiency = 1 - tc / th;
    secondLawValid = efficiency <= carnotMaxEfficiency + 1e-9;
  }

  return deepFreeze({
    kind: 'HeatEngineResult' as const,
    Qh,
    Qc,
    W,
    efficiency,
    carnotMaxEfficiency,
    secondLawValid,
  });
}

/**
 * Refrigerator or Heat Pump COP calculator.
 */
export function solveRefrigerator(input: {
  readonly mode?: 'refrigerator' | 'heat-pump' | undefined;
  readonly Qc?: number | undefined;
  readonly Qh?: number | undefined;
  readonly W?: number | undefined;
  readonly Th?: number | undefined;
  readonly Tc?: number | undefined;
}): RefrigeratorResult {
  assertPlainObject(input, 'solveRefrigerator', 'input');
  const mode = input.mode ?? 'refrigerator';
  let Qc = input.Qc !== undefined ? validatePositive(input.Qc, 'Qc', 'solveRefrigerator') : undefined;
  let Qh = input.Qh !== undefined ? validatePositive(input.Qh, 'Qh', 'solveRefrigerator') : undefined;
  let W = input.W !== undefined ? validatePositive(input.W, 'W', 'solveRefrigerator') : undefined;

  if (Qc !== undefined && W !== undefined && Qh === undefined) {
    Qh = Qc + W;
  } else if (Qh !== undefined && W !== undefined && Qc === undefined) {
    Qc = Qh - W;
  } else if (Qh !== undefined && Qc !== undefined && W === undefined) {
    W = Qh - Qc;
  } else if (Qc === undefined || Qh === undefined || W === undefined) {
    throw new FastThermodynamicsError('MISSING_FIELD', 'solveRefrigerator', 'Provide at least 2 of (Qc, Qh, W).');
  }

  if (W <= 0 || Qc <= 0 || Qh <= 0) {
    throw new FastThermodynamicsError('INVALID_INPUT', 'solveRefrigerator', 'Require Qc > 0, Qh > 0, W > 0.');
  }

  const cop = mode === 'refrigerator' ? Qc / W : Qh / W;
  let carnotMaxCop: number | undefined;
  if (input.Th !== undefined && input.Tc !== undefined) {
    const th = validatePositive(input.Th, 'Th', 'solveRefrigerator');
    const tc = validatePositive(input.Tc, 'Tc', 'solveRefrigerator');
    if (th > tc) {
      carnotMaxCop = mode === 'refrigerator' ? tc / (th - tc) : th / (th - tc);
    }
  }

  return deepFreeze({
    kind: 'RefrigeratorResult' as const,
    mode,
    Qc,
    Qh,
    W,
    cop,
    carnotMaxCop,
  });
}

// ---------------------------------------------------------------------------
// Predicates
// ---------------------------------------------------------------------------

export function isValidGasState(state: GasState, tolerance = 1e-3): boolean {
  if (!state || state.kind !== 'GasState') return false;
  if (state.p <= 0 || state.V <= 0 || state.T <= 0 || state.n <= 0 || state.i <= 0) return false;
  const lhs = state.p * state.V;
  const rhs = state.n * R * state.T;
  return Math.abs(lhs - rhs) / Math.max(lhs, rhs) <= tolerance;
}

export function isIsothermal(a: GasState, b: GasState, tolerance = 1e-3): boolean {
  validateFinite(tolerance, 'tolerance', 'isIsothermal');
  return Math.abs(a.T - b.T) / Math.max(a.T, b.T, 1) <= tolerance;
}

export function isAdiabatic(a: GasState, b: GasState, tolerance = 1e-2): boolean {
  validateFinite(tolerance, 'tolerance', 'isAdiabatic');
  const gamma = (a.i + 2) / a.i;
  const c1 = a.p * Math.pow(a.V, gamma);
  const c2 = b.p * Math.pow(b.V, gamma);
  return Math.abs(c1 - c2) / Math.max(c1, c2, 1e-12) <= tolerance;
}

export function isCycleClosed(cycle: ThermoCycle): boolean {
  return Boolean(cycle && cycle.kind === 'ThermoCycle' && cycle.closed);
}

function validateNonNegative(value: unknown, field: string, operation: string): number {
  const num = validateFinite(value, field, operation);
  if (num < 0) {
    throw new FastThermodynamicsError('INVALID_INPUT', operation, `Field "${field}" must be >= 0.`, {
      field,
      received: num,
    });
  }
  return num;
}
