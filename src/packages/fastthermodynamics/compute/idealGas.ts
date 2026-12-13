import { THERMO_CONSTANTS } from '../core/constants.js';
import { createGasState } from '../core/factories.js';
import { FastThermodynamicsError } from '../errors/index.js';
import { deepFreeze } from '../internal/utils/freeze.js';
import {
  assertPlainObject,
  validateFinite,
  validateNonNegative,
  validatePositive,
} from '../internal/validation/index.js';
import type {
  ConnectedVesselsInput,
  ConnectedVesselsResult,
  DaltonMixtureResult,
  DaltonPartialPressure,
  GasSample,
  GasState,
  GasStateInput,
  IdealGasResult,
  IsoProcessResult,
  KineticTheoryResult,
  MercuryTubeInput,
  MercuryTubeResult,
  PistonEquilibriumInput,
  PistonEquilibriumResult,
  TubeOrientation,
} from '../types/index.js';

const R = THERMO_CONSTANTS.R;
const N_A = THERMO_CONSTANTS.N_A;
const k_B = THERMO_CONSTANTS.k_B;

/**
 * Clapeyron–Mendeleev equation of state: p * V = n * R * T.
 * Solves for whichever single variable is omitted, or verifies consistency if all 4 are provided.
 */
export function solveIdealGas(input: GasStateInput, id = 'gas_state'): IdealGasResult {
  assertPlainObject(input, 'solveIdealGas', 'input');
  let solvedVariable: IdealGasResult['solvedVariable'] = 'verified';
  if (input.p === undefined) solvedVariable = 'p';
  else if (input.V === undefined) solvedVariable = 'V';
  else if (input.T === undefined) solvedVariable = 'T';
  else if (input.n === undefined) solvedVariable = 'n';

  const state = createGasState(id, input);
  const pV = state.p * state.V;
  const nRT = state.n * R * state.T;
  return deepFreeze({
    kind: 'IdealGasResult' as const,
    state,
    solvedVariable,
    pV,
    nRT,
    residual: Math.abs(pV - nRT),
  });
}

/**
 * Boyle–Mariotte isothermal law (T = const): p1 * V1 = p2 * V2.
 */
export function solveBoyle(
  initial: GasState,
  target: { readonly p?: number | undefined; readonly V?: number | undefined },
): IsoProcessResult {
  if (!initial || initial.kind !== 'GasState') {
    throw new FastThermodynamicsError('WRONG_KIND', 'solveBoyle', 'initial must be a GasState.');
  }
  assertPlainObject(target, 'solveBoyle', 'target');
  const invariantValue = initial.p * initial.V;
  let final: GasState;
  if (target.V !== undefined) {
    const V2 = validatePositive(target.V, 'target.V', 'solveBoyle');
    final = createGasState(`${initial.id}_boyle`, {
      p: invariantValue / V2,
      V: V2,
      T: initial.T,
      n: initial.n,
      i: initial.i,
    });
  } else if (target.p !== undefined) {
    const p2 = validatePositive(target.p, 'target.p', 'solveBoyle');
    final = createGasState(`${initial.id}_boyle`, {
      p: p2,
      V: invariantValue / p2,
      T: initial.T,
      n: initial.n,
      i: initial.i,
    });
  } else {
    throw new FastThermodynamicsError('MISSING_FIELD', 'solveBoyle', 'Provide target.p or target.V.');
  }

  return deepFreeze({
    kind: 'IsoProcessResult' as const,
    law: 'boyle-mariotte' as const,
    initial,
    final,
    invariantName: 'p·V',
    invariantValue,
  });
}

/**
 * Charles isochoric law (V = const, Vietnamese SGK convention): p1 / T1 = p2 / T2.
 */
export function solveCharles(
  initial: GasState,
  target: { readonly p?: number | undefined; readonly T?: number | undefined },
): IsoProcessResult {
  if (!initial || initial.kind !== 'GasState') {
    throw new FastThermodynamicsError('WRONG_KIND', 'solveCharles', 'initial must be a GasState.');
  }
  assertPlainObject(target, 'solveCharles', 'target');
  const invariantValue = initial.p / initial.T;
  let final: GasState;
  if (target.T !== undefined) {
    const T2 = validatePositive(target.T, 'target.T', 'solveCharles');
    final = createGasState(`${initial.id}_charles`, {
      p: invariantValue * T2,
      V: initial.V,
      T: T2,
      n: initial.n,
      i: initial.i,
    });
  } else if (target.p !== undefined) {
    const p2 = validatePositive(target.p, 'target.p', 'solveCharles');
    final = createGasState(`${initial.id}_charles`, {
      p: p2,
      V: initial.V,
      T: p2 / invariantValue,
      n: initial.n,
      i: initial.i,
    });
  } else {
    throw new FastThermodynamicsError('MISSING_FIELD', 'solveCharles', 'Provide target.p or target.T.');
  }

  return deepFreeze({
    kind: 'IsoProcessResult' as const,
    law: 'charles' as const,
    initial,
    final,
    invariantName: 'p/T',
    invariantValue,
  });
}

/**
 * Gay-Lussac isobaric law (p = const): V1 / T1 = V2 / T2.
 */
export function solveGayLussac(
  initial: GasState,
  target: { readonly V?: number | undefined; readonly T?: number | undefined },
): IsoProcessResult {
  if (!initial || initial.kind !== 'GasState') {
    throw new FastThermodynamicsError('WRONG_KIND', 'solveGayLussac', 'initial must be a GasState.');
  }
  assertPlainObject(target, 'solveGayLussac', 'target');
  const invariantValue = initial.V / initial.T;
  let final: GasState;
  if (target.T !== undefined) {
    const T2 = validatePositive(target.T, 'target.T', 'solveGayLussac');
    final = createGasState(`${initial.id}_gaylussac`, {
      p: initial.p,
      V: invariantValue * T2,
      T: T2,
      n: initial.n,
      i: initial.i,
    });
  } else if (target.V !== undefined) {
    const V2 = validatePositive(target.V, 'target.V', 'solveGayLussac');
    final = createGasState(`${initial.id}_gaylussac`, {
      p: initial.p,
      V: V2,
      T: V2 / invariantValue,
      n: initial.n,
      i: initial.i,
    });
  } else {
    throw new FastThermodynamicsError('MISSING_FIELD', 'solveGayLussac', 'Provide target.V or target.T.');
  }

  return deepFreeze({
    kind: 'IsoProcessResult' as const,
    law: 'gay-lussac' as const,
    initial,
    final,
    invariantName: 'V/T',
    invariantValue,
  });
}

/**
 * Dalton's law of partial pressures for a GasSample in container (V, T).
 */
export function solveDaltonMixture(
  sample: GasSample,
  volume: number,
  temperature: number,
): DaltonMixtureResult {
  if (!sample || sample.kind !== 'GasSample') {
    throw new FastThermodynamicsError('WRONG_KIND', 'solveDaltonMixture', 'sample must be a GasSample.');
  }
  const V = validatePositive(volume, 'volume', 'solveDaltonMixture');
  const T = validatePositive(temperature, 'temperature', 'solveDaltonMixture');

  const totalPressure = (sample.totalMoles * R * T) / V;
  const partials: DaltonPartialPressure[] = sample.components.map((comp) => {
    const moleFraction = comp.moles / sample.totalMoles;
    return {
      name: comp.name,
      moles: comp.moles,
      moleFraction,
      partialPressure: moleFraction * totalPressure,
    };
  });

  return deepFreeze({
    kind: 'DaltonMixtureResult' as const,
    totalPressure,
    totalMoles: sample.totalMoles,
    averageMolarMass: sample.averageMolarMass,
    effectiveDof: sample.effectiveDof,
    partials,
  });
}

/**
 * Solve connected gas vessels when valve K is opened.
 * Supports isothermal/fixed final temperature OR adiabatic insulated mixing (conservation of U).
 */
export function solveConnectedVessels(input: ConnectedVesselsInput): ConnectedVesselsResult {
  assertPlainObject(input, 'solveConnectedVessels', 'input');
  if (!Array.isArray(input.vessels) || input.vessels.length < 2) {
    throw new FastThermodynamicsError(
      'INVALID_INPUT',
      'solveConnectedVessels',
      'At least 2 vessels are required.',
      { field: 'vessels' },
    );
  }

  let totalVolume = 0;
  let totalMoles = 0;
  let totalEnergyFactor = 0; // sum(n_k * i_k * T_k)
  let totalDofMoles = 0;     // sum(n_k * i_k)

  for (let idx = 0; idx < input.vessels.length; idx++) {
    const v = input.vessels[idx]!;
    const p = validatePositive(v.p, `vessels[${idx}].p`, 'solveConnectedVessels');
    const V = validatePositive(v.V, `vessels[${idx}].V`, 'solveConnectedVessels');
    const T = validatePositive(v.T, `vessels[${idx}].T`, 'solveConnectedVessels');
    const dof = v.i !== undefined ? validatePositive(v.i, `vessels[${idx}].i`, 'solveConnectedVessels') : 3;
    const n = (p * V) / (R * T);
    totalVolume += V;
    totalMoles += n;
    totalEnergyFactor += n * dof * T;
    totalDofMoles += n * dof;
  }

  const effectiveDof = totalDofMoles / totalMoles;
  let finalTemperature: number;
  if (input.finalTemperature !== undefined) {
    finalTemperature = validatePositive(input.finalTemperature, 'finalTemperature', 'solveConnectedVessels');
  } else {
    // Adiabatic conservation of internal energy (also equals common T if all T equal)
    finalTemperature = totalEnergyFactor / totalDofMoles;
  }

  const finalPressure = (totalMoles * R * finalTemperature) / totalVolume;
  const finalState = createGasState('connected_final', {
    p: finalPressure,
    V: totalVolume,
    T: finalTemperature,
    n: totalMoles,
    i: effectiveDof,
  });

  return deepFreeze({
    kind: 'ConnectedVesselsResult' as const,
    totalVolume,
    totalMoles,
    finalPressure,
    finalTemperature,
    finalState,
  });
}

function orientationSinFactor(orientation: TubeOrientation, angleDeg?: number): number {
  switch (orientation) {
    case 'horizontal':
      return 0;
    case 'upward':
      return 1;
    case 'downward':
      return -1;
    case 'inclined': {
      const deg = validateFinite(angleDeg ?? 30, 'angleDeg', 'solveMercuryTube');
      return Math.sin((deg * Math.PI) / 180);
    }
    default:
      throw new FastThermodynamicsError('INVALID_OPTION', 'solveMercuryTube', `Invalid orientation "${String(orientation)}".`);
  }
}

/**
 * Solve capillary mercury tube (Torricelli / trapped air column) when rotated or heated.
 */
export function solveMercuryTube(input: MercuryTubeInput): MercuryTubeResult {
  assertPlainObject(input, 'solveMercuryTube', 'input');
  const pAtm = validatePositive(input.pAtm, 'pAtm', 'solveMercuryTube');
  const h = validatePositive(input.mercuryLength, 'mercuryLength', 'solveMercuryTube');
  const l1 = validatePositive(input.initialGasLength, 'initialGasLength', 'solveMercuryTube');
  const rho = input.rhoMercury !== undefined ? validatePositive(input.rhoMercury, 'rhoMercury', 'solveMercuryTube') : THERMO_CONSTANTS.rhoHg;
  const g = input.g !== undefined ? validatePositive(input.g, 'g', 'solveMercuryTube') : THERMO_CONSTANTS.g;
  const T1 = input.initialTemperature !== undefined ? validatePositive(input.initialTemperature, 'initialTemperature', 'solveMercuryTube') : 300;
  const T2 = input.finalTemperature !== undefined ? validatePositive(input.finalTemperature, 'finalTemperature', 'solveMercuryTube') : T1;

  const mercuryHead = rho * g * h;
  const p1 = pAtm + mercuryHead * orientationSinFactor(input.initialOrientation, input.initialAngleDeg);
  const p2 = pAtm + mercuryHead * orientationSinFactor(input.finalOrientation, input.finalAngleDeg);

  if (p1 <= 0 || p2 <= 0) {
    throw new FastThermodynamicsError(
      'COMPUTATION_FAILED',
      'solveMercuryTube',
      'Resulting trapped gas pressure is non-positive (mercury column would spill out).',
      { p1, p2 },
    );
  }

  const l2 = l1 * (p1 / p2) * (T2 / T1);

  return deepFreeze({
    kind: 'MercuryTubeResult' as const,
    initialPressure: p1,
    finalPressure: p2,
    initialGasLength: l1,
    finalGasLength: l2,
    deltaLength: l2 - l1,
    mercuryPressureHead: mercuryHead,
  });
}

/**
 * Equilibrium pressure of gas trapped by a movable piston (vertical/horizontal/inclined, spring, friction).
 */
export function solvePistonEquilibrium(input: PistonEquilibriumInput): PistonEquilibriumResult {
  assertPlainObject(input, 'solvePistonEquilibrium', 'input');
  const pAtm = validatePositive(input.pAtm, 'pAtm', 'solvePistonEquilibrium');
  const area = validatePositive(input.area, 'area', 'solvePistonEquilibrium');
  const mass = validateNonNegative(input.pistonMass, 'pistonMass', 'solvePistonEquilibrium');
  const g = input.g !== undefined ? validatePositive(input.g, 'g', 'solvePistonEquilibrium') : THERMO_CONSTANTS.g;

  let sinTheta = 0;
  if (input.orientation === 'vertical-up') sinTheta = 1;
  else if (input.orientation === 'vertical-down') sinTheta = -1;
  else if (input.orientation === 'horizontal') sinTheta = 0;
  else if (input.orientation === 'inclined') {
    const deg = validateFinite(input.angleDeg ?? 30, 'angleDeg', 'solvePistonEquilibrium');
    sinTheta = Math.sin((deg * Math.PI) / 180);
  } else {
    throw new FastThermodynamicsError('INVALID_OPTION', 'solvePistonEquilibrium', `Invalid orientation "${String(input.orientation)}".`);
  }

  const gravityTermPa = (mass * g * sinTheta) / area;
  const k = input.springConstant !== undefined ? validateNonNegative(input.springConstant, 'springConstant', 'solvePistonEquilibrium') : 0;
  const dx = input.springCompression !== undefined ? validateFinite(input.springCompression, 'springCompression', 'solvePistonEquilibrium') : 0;
  const springTermPa = (k * dx) / area;

  const fMax = input.frictionForce !== undefined ? validateNonNegative(input.frictionForce, 'frictionForce', 'solvePistonEquilibrium') : 0;
  const frictionTermPa = fMax / area;

  const baseP = pAtm + gravityTermPa + springTermPa;
  let gasPressure = baseP;
  if (input.frictionDirection === 'oppose-expansion') {
    gasPressure = baseP + frictionTermPa;
  } else if (input.frictionDirection === 'oppose-compression') {
    gasPressure = baseP - frictionTermPa;
  }

  if (gasPressure <= 0) {
    throw new FastThermodynamicsError(
      'COMPUTATION_FAILED',
      'solvePistonEquilibrium',
      'Computed gas pressure is non-positive.',
      { gasPressure },
    );
  }

  const minP = Math.max(0, baseP - frictionTermPa);
  const maxP = baseP + frictionTermPa;

  let moles: number | undefined;
  if (input.gasVolume !== undefined && input.gasTemperature !== undefined) {
    const V = validatePositive(input.gasVolume, 'gasVolume', 'solvePistonEquilibrium');
    const T = validatePositive(input.gasTemperature, 'gasTemperature', 'solvePistonEquilibrium');
    moles = (gasPressure * V) / (R * T);
  }

  return deepFreeze({
    kind: 'PistonEquilibriumResult' as const,
    gasPressure,
    pressureRange: [minP, maxP] as const,
    gravityTermPa,
    springTermPa,
    frictionTermPa,
    moles,
  });
}

/**
 * Kinetic Molecular Theory properties of an ideal gas state.
 * @param state GasState
 * @param molarMass Molar mass in kg/mol (e.g. 0.028 for N2, 0.004 for He)
 */
export function computeKineticTheory(
  state: GasState,
  molarMass = 0.02897,
): KineticTheoryResult {
  if (!state || state.kind !== 'GasState') {
    throw new FastThermodynamicsError('WRONG_KIND', 'computeKineticTheory', 'state must be a GasState.');
  }
  const M = validatePositive(molarMass, 'molarMass', 'computeKineticTheory');

  const numberDensity = (state.n * N_A) / state.V;
  const meanTranslationalKE = 1.5 * k_B * state.T;
  const pressure = (2 / 3) * numberDensity * meanTranslationalKE;
  const vRms = Math.sqrt((3 * R * state.T) / M);
  const vMean = Math.sqrt((8 * R * state.T) / (Math.PI * M));
  const vMostProbable = Math.sqrt((2 * R * state.T) / M);
  const internalEnergy = 0.5 * state.i * state.n * R * state.T;

  return deepFreeze({
    kind: 'KineticTheoryResult' as const,
    numberDensity,
    pressure,
    meanTranslationalKE,
    vRms,
    vMean,
    vMostProbable,
    internalEnergy,
    molarMass: M,
  });
}
