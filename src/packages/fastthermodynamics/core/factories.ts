import { FastThermodynamicsError } from '../errors/index.js';
import { deepFreeze } from '../internal/utils/freeze.js';
import {
  assertPlainObject,
  rejectUnknownKeys,
  validateFinite,
  validateIdentifier,
  validateNonNegative,
  validatePositive,
} from '../internal/validation/index.js';
import { celsiusToKelvin, THERMO_CONSTANTS } from './constants.js';
import type {
  GasAtomicity,
  GasComponent,
  GasSample,
  GasSampleInput,
  GasState,
  GasStateInput,
  Identifier,
  PhaseMaterial,
  PhaseMaterialInput,
  ThermalBody,
  ThermalBodyInput,
  ThermoCycle,
  ThermoCycleInput,
  ThermoProcess,
  ThermoProcessInput,
} from '../types/index.js';

const R = THERMO_CONSTANTS.R;

/**
 * Create an immutable GasState. Supply any 3 of {p, V, T, n} (or all 4 consistent with pV = nRT).
 */
export function createGasState(id: Identifier, input: GasStateInput): GasState {
  const validId = validateIdentifier(id, 'createGasState');
  const rawInput: unknown = input;
  assertPlainObject(rawInput, 'createGasState', 'input');
  rejectUnknownKeys(
    rawInput,
    ['p', 'V', 'T', 'n', 'i', 'label', 'meta'],
    'createGasState',
  );

  const i = input.i !== undefined ? validatePositive(input.i, 'i', 'createGasState') : 3;
  let p = input.p !== undefined ? validatePositive(input.p, 'p', 'createGasState') : undefined;
  let V = input.V !== undefined ? validatePositive(input.V, 'V', 'createGasState') : undefined;
  let T = input.T !== undefined ? validatePositive(input.T, 'T', 'createGasState') : undefined;
  let n = input.n !== undefined ? validatePositive(input.n, 'n', 'createGasState') : undefined;

  const missing: string[] = [];
  if (p === undefined) missing.push('p');
  if (V === undefined) missing.push('V');
  if (T === undefined) missing.push('T');
  if (n === undefined) missing.push('n');

  if (missing.length > 1) {
    throw new FastThermodynamicsError(
      'MISSING_FIELD',
      'createGasState',
      `Provide at least 3 of (p, V, T, n); missing: ${missing.join(', ')}.`,
      { missing },
    );
  }

  if (p === undefined && V !== undefined && T !== undefined && n !== undefined) {
    p = (n * R * T) / V;
  } else if (V === undefined && p !== undefined && T !== undefined && n !== undefined) {
    V = (n * R * T) / p;
  } else if (T === undefined && p !== undefined && V !== undefined && n !== undefined) {
    T = (p * V) / (n * R);
  } else if (n === undefined && p !== undefined && V !== undefined && T !== undefined) {
    n = (p * V) / (R * T);
  } else if (p !== undefined && V !== undefined && T !== undefined && n !== undefined) {
    const lhs = p * V;
    const rhs = n * R * T;
    const relErr = Math.abs(lhs - rhs) / Math.max(Math.abs(lhs), Math.abs(rhs), 1e-12);
    if (relErr > 1e-3) {
      throw new FastThermodynamicsError(
        'INVALID_INPUT',
        'createGasState',
        `Inconsistent gas state: p*V (${lhs.toFixed(4)}) != n*R*T (${rhs.toFixed(4)}).`,
        { lhs, rhs, relErr },
      );
    }
  }

  return deepFreeze({
    kind: 'GasState' as const,
    id: validId,
    p: p!,
    V: V!,
    T: T!,
    n: n!,
    i,
    label: input.label,
    meta: input.meta,
  });
}

function classifyAtomicity(dof: number): GasAtomicity {
  if (Math.abs(dof - 3) < 1e-9) return 'monatomic';
  if (Math.abs(dof - 5) < 1e-9) return 'diatomic';
  if (Math.abs(dof - 6) < 1e-9) return 'polyatomic';
  return 'custom';
}

/**
 * Create an immutable GasSample (single ideal gas or multi-component mixture).
 */
export function createGasSample(id: Identifier, input: GasSampleInput): GasSample {
  const validId = validateIdentifier(id, 'createGasSample');
  const rawInput: unknown = input;
  assertPlainObject(rawInput, 'createGasSample', 'input');
  rejectUnknownKeys(
    rawInput,
    ['name', 'moles', 'mass', 'molarMass', 'dof', 'components', 'meta'],
    'createGasSample',
  );

  let components: GasComponent[];
  if (input.components !== undefined) {
    if (!Array.isArray(input.components) || input.components.length === 0) {
      throw new FastThermodynamicsError(
        'INVALID_INPUT',
        'createGasSample',
        'components must be a non-empty array.',
        { field: 'components' },
      );
    }
    components = input.components.map((c, idx) => {
      const rawComp: unknown = c;
      assertPlainObject(rawComp, 'createGasSample', `components[${idx}]`);
      const moles = validatePositive(c.moles, `components[${idx}].moles`, 'createGasSample');
      const molarMass = validatePositive(c.molarMass, `components[${idx}].molarMass`, 'createGasSample');
      const dof = validatePositive(c.dof, `components[${idx}].dof`, 'createGasSample');
      return {
        name: typeof c.name === 'string' && c.name.trim() ? c.name : `Gas ${idx + 1}`,
        formula: c.formula,
        moles,
        molarMass,
        dof,
      };
    });
  } else {
    const molarMass =
      input.molarMass !== undefined
        ? validatePositive(input.molarMass, 'molarMass', 'createGasSample')
        : 0.02897; // Dry air default
    const dof = input.dof !== undefined ? validatePositive(input.dof, 'dof', 'createGasSample') : 5;
    let moles: number;
    if (input.moles !== undefined) {
      moles = validatePositive(input.moles, 'moles', 'createGasSample');
    } else if (input.mass !== undefined) {
      const mass = validatePositive(input.mass, 'mass', 'createGasSample');
      moles = mass / molarMass;
    } else {
      throw new FastThermodynamicsError(
        'MISSING_FIELD',
        'createGasSample',
        'Provide either moles, mass, or components.',
        { field: 'moles' },
      );
    }
    components = [
      {
        name: input.name ?? 'Ideal Gas',
        moles,
        molarMass,
        dof,
      },
    ];
  }

  let totalMoles = 0;
  let totalMass = 0;
  let weightedDof = 0;
  for (const comp of components) {
    totalMoles += comp.moles;
    totalMass += comp.moles * comp.molarMass;
    weightedDof += comp.moles * comp.dof;
  }

  const averageMolarMass = totalMass / totalMoles;
  const effectiveDof = weightedDof / totalMoles;
  const gamma = (effectiveDof + 2) / effectiveDof;

  return deepFreeze({
    kind: 'GasSample' as const,
    id: validId,
    name: input.name ?? (components.length === 1 ? components[0]!.name : 'Gas Mixture'),
    atomicity: classifyAtomicity(effectiveDof),
    components,
    totalMoles,
    totalMass,
    averageMolarMass,
    effectiveDof,
    gamma,
    meta: input.meta,
  });
}

/**
 * Create an immutable ThermoProcess between two states.
 * If `to` is omitted, derives the final state automatically from processType + targetP/targetV/targetT.
 */
export function createThermoProcess(
  id: Identifier,
  input: ThermoProcessInput,
): ThermoProcess {
  const validId = validateIdentifier(id, 'createThermoProcess');
  assertPlainObject(input, 'createThermoProcess', 'input');
  rejectUnknownKeys(
    input as Record<string, unknown>,
    ['processType', 'from', 'to', 'targetP', 'targetV', 'targetT', 'polytropicIndex', 'label', 'meta'],
    'createThermoProcess',
  );

  const { processType, from } = input;
  if (!from || from.kind !== 'GasState') {
    throw new FastThermodynamicsError('WRONG_KIND', 'createThermoProcess', 'from must be a GasState.', {
      field: 'from',
      expected: 'GasState',
    });
  }

  const gamma = (from.i + 2) / from.i;
  let toState: GasState;
  let polyIndex = input.polytropicIndex;

  if (input.to !== undefined) {
    if (input.to.kind !== 'GasState') {
      throw new FastThermodynamicsError('WRONG_KIND', 'createThermoProcess', 'to must be a GasState.', {
        field: 'to',
        expected: 'GasState',
      });
    }
    toState = input.to;
    if (processType === 'adiabatic') {
      polyIndex = gamma;
    } else if (processType === 'polytropic' && polyIndex === undefined) {
      if (Math.abs(toState.V - from.V) > 1e-15 && toState.p > 0 && from.p > 0) {
        polyIndex = Math.log(from.p / toState.p) / Math.log(toState.V / from.V);
      } else {
        throw new FastThermodynamicsError(
          'MISSING_FIELD',
          'createThermoProcess',
          'polytropicIndex required for polytropic process.',
          { field: 'polytropicIndex' },
        );
      }
    }
  } else {
    const toId = `${validId}_end`;
    const n = from.n;
    const i = from.i;

    if (processType === 'isochoric') {
      if (input.targetT !== undefined) {
        const T2 = validatePositive(input.targetT, 'targetT', 'createThermoProcess');
        toState = createGasState(toId, { V: from.V, T: T2, n, i });
      } else if (input.targetP !== undefined) {
        const p2 = validatePositive(input.targetP, 'targetP', 'createThermoProcess');
        toState = createGasState(toId, { p: p2, V: from.V, n, i });
      } else {
        throw new FastThermodynamicsError(
          'MISSING_FIELD',
          'createThermoProcess',
          'Isochoric process requires targetT or targetP.',
          { field: 'targetT' },
        );
      }
    } else if (processType === 'isobaric') {
      if (input.targetV !== undefined) {
        const V2 = validatePositive(input.targetV, 'targetV', 'createThermoProcess');
        toState = createGasState(toId, { p: from.p, V: V2, n, i });
      } else if (input.targetT !== undefined) {
        const T2 = validatePositive(input.targetT, 'targetT', 'createThermoProcess');
        toState = createGasState(toId, { p: from.p, T: T2, n, i });
      } else {
        throw new FastThermodynamicsError(
          'MISSING_FIELD',
          'createThermoProcess',
          'Isobaric process requires targetV or targetT.',
          { field: 'targetV' },
        );
      }
    } else if (processType === 'isothermal') {
      if (input.targetV !== undefined) {
        const V2 = validatePositive(input.targetV, 'targetV', 'createThermoProcess');
        toState = createGasState(toId, { V: V2, T: from.T, n, i });
      } else if (input.targetP !== undefined) {
        const p2 = validatePositive(input.targetP, 'targetP', 'createThermoProcess');
        toState = createGasState(toId, { p: p2, T: from.T, n, i });
      } else {
        throw new FastThermodynamicsError(
          'MISSING_FIELD',
          'createThermoProcess',
          'Isothermal process requires targetV or targetP.',
          { field: 'targetV' },
        );
      }
    } else if (processType === 'adiabatic' || processType === 'polytropic') {
      const k =
        processType === 'adiabatic'
          ? gamma
          : validateFinite(input.polytropicIndex, 'polytropicIndex', 'createThermoProcess');
      polyIndex = k;
      if (input.targetV !== undefined) {
        const V2 = validatePositive(input.targetV, 'targetV', 'createThermoProcess');
        const p2 = from.p * Math.pow(from.V / V2, k);
        toState = createGasState(toId, { p: p2, V: V2, n, i });
      } else if (input.targetP !== undefined) {
        const p2 = validatePositive(input.targetP, 'targetP', 'createThermoProcess');
        const V2 = from.V * Math.pow(from.p / p2, 1 / k);
        toState = createGasState(toId, { p: p2, V: V2, n, i });
      } else if (input.targetT !== undefined) {
        if (Math.abs(k - 1) < 1e-12) {
          throw new FastThermodynamicsError(
            'INVALID_INPUT',
            'createThermoProcess',
            'Polytropic index k = 1 is isothermal; cannot target a different temperature.',
            { field: 'polytropicIndex', received: k },
          );
        }
        const T2 = validatePositive(input.targetT, 'targetT', 'createThermoProcess');
        const V2 = from.V * Math.pow(from.T / T2, 1 / (k - 1));
        toState = createGasState(toId, { V: V2, T: T2, n, i });
      } else {
        throw new FastThermodynamicsError(
          'MISSING_FIELD',
          'createThermoProcess',
          `${processType} process requires targetV, targetP, or targetT.`,
          { field: 'targetV' },
        );
      }
    } else if (processType === 'linear') {
      if (input.targetP !== undefined && input.targetV !== undefined) {
        toState = createGasState(toId, {
          p: validatePositive(input.targetP, 'targetP', 'createThermoProcess'),
          V: validatePositive(input.targetV, 'targetV', 'createThermoProcess'),
          n,
          i,
        });
      } else {
        throw new FastThermodynamicsError(
          'MISSING_FIELD',
          'createThermoProcess',
          'Linear p-V process requires explicit `to` state or both targetP and targetV.',
          { field: 'to' },
        );
      }
    } else {
      throw new FastThermodynamicsError(
        'INVALID_OPTION',
        'createThermoProcess',
        `Unknown processType "${String(processType)}".`,
        { field: 'processType', received: processType },
      );
    }
  }

  return deepFreeze({
    kind: 'ThermoProcess' as const,
    id: validId,
    processType,
    from,
    to: toState,
    polytropicIndex: polyIndex,
    label: input.label,
    meta: input.meta,
  });
}

function statesClose(a: GasState, b: GasState, tol = 1e-3): boolean {
  const dp = Math.abs(a.p - b.p) / Math.max(a.p, b.p, 1);
  const dV = Math.abs(a.V - b.V) / Math.max(a.V, b.V, 1e-12);
  const dT = Math.abs(a.T - b.T) / Math.max(a.T, b.T, 1);
  return dp <= tol && dV <= tol && dT <= tol;
}

/**
 * Create an immutable ThermoCycle from ordered ThermoProcesses.
 */
export function createThermoCycle(id: Identifier, input: ThermoCycleInput): ThermoCycle {
  const validId = validateIdentifier(id, 'createThermoCycle');
  assertPlainObject(input, 'createThermoCycle', 'input');
  rejectUnknownKeys(
    input as Record<string, unknown>,
    ['cycleType', 'processes', 'label', 'meta'],
    'createThermoCycle',
  );

  if (!Array.isArray(input.processes) || input.processes.length < 2) {
    throw new FastThermodynamicsError(
      'INVALID_INPUT',
      'createThermoCycle',
      'A cycle must contain at least 2 processes.',
      { field: 'processes', received: input.processes?.length },
    );
  }

  const seenIds = new Set<string>();
  const states: GasState[] = [];
  for (let idx = 0; idx < input.processes.length; idx++) {
    const proc = input.processes[idx]!;
    if (!proc || proc.kind !== 'ThermoProcess') {
      throw new FastThermodynamicsError(
        'WRONG_KIND',
        'createThermoCycle',
        `processes[${idx}] must be a ThermoProcess.`,
        { index: idx },
      );
    }
    if (seenIds.has(proc.id)) {
      throw new FastThermodynamicsError(
        'DUPLICATE_ID',
        'createThermoCycle',
        `Duplicate process id "${proc.id}" in cycle.`,
        { id: proc.id },
      );
    }
    seenIds.add(proc.id);
    states.push(proc.from);
  }

  const first = input.processes[0]!;
  const last = input.processes[input.processes.length - 1]!;
  const closed = statesClose(last.to, first.from);

  return deepFreeze({
    kind: 'ThermoCycle' as const,
    id: validId,
    cycleType: input.cycleType ?? 'custom',
    processes: [...input.processes],
    states,
    closed,
    label: input.label,
    meta: input.meta,
  });
}

/**
 * Create an immutable ThermalBody for calorimetry problems.
 */
export function createThermalBody(id: Identifier, input: ThermalBodyInput): ThermalBody {
  const validId = validateIdentifier(id, 'createThermalBody');
  assertPlainObject(input, 'createThermalBody', 'input');
  rejectUnknownKeys(
    input as Record<string, unknown>,
    ['name', 'mass', 'specificHeat', 'temperature', 'temperatureUnit', 'phase', 'meta'],
    'createThermalBody',
  );

  const mass = validatePositive(input.mass, 'mass', 'createThermalBody');
  const specificHeat = validatePositive(input.specificHeat, 'specificHeat', 'createThermalBody');
  const rawTemp = validateFinite(input.temperature, 'temperature', 'createThermalBody');
  const unit = input.temperatureUnit ?? 'K';
  const temperature = unit === 'C' ? celsiusToKelvin(rawTemp) : validatePositive(rawTemp, 'temperature', 'createThermalBody');

  return deepFreeze({
    kind: 'ThermalBody' as const,
    id: validId,
    name: input.name ?? validId,
    mass,
    specificHeat,
    temperature,
    phase: input.phase,
    meta: input.meta,
  });
}

/**
 * Create an immutable PhaseMaterial (specific heats, transition points, latent heats).
 */
export function createPhaseMaterial(id: Identifier, input: PhaseMaterialInput): PhaseMaterial {
  const validId = validateIdentifier(id, 'createPhaseMaterial');
  assertPlainObject(input, 'createPhaseMaterial', 'input');
  rejectUnknownKeys(
    input as Record<string, unknown>,
    [
      'name',
      'cSolid',
      'cLiquid',
      'cGas',
      'meltingPoint',
      'boilingPoint',
      'latentFusion',
      'latentVapor',
      'molarMass',
      'meta',
    ],
    'createPhaseMaterial',
  );

  const cSolid = validatePositive(input.cSolid, 'cSolid', 'createPhaseMaterial');
  const cLiquid = validatePositive(input.cLiquid, 'cLiquid', 'createPhaseMaterial');
  const cGas = validatePositive(input.cGas, 'cGas', 'createPhaseMaterial');
  const meltingPoint = validatePositive(input.meltingPoint, 'meltingPoint', 'createPhaseMaterial');
  const boilingPoint = validatePositive(input.boilingPoint, 'boilingPoint', 'createPhaseMaterial');
  if (boilingPoint <= meltingPoint) {
    throw new FastThermodynamicsError(
      'INVALID_INPUT',
      'createPhaseMaterial',
      'boilingPoint must be greater than meltingPoint.',
      { meltingPoint, boilingPoint },
    );
  }
  const latentFusion = validateNonNegative(input.latentFusion, 'latentFusion', 'createPhaseMaterial');
  const latentVapor = validateNonNegative(input.latentVapor, 'latentVapor', 'createPhaseMaterial');
  const molarMass =
    input.molarMass !== undefined
      ? validatePositive(input.molarMass, 'molarMass', 'createPhaseMaterial')
      : undefined;

  return deepFreeze({
    kind: 'PhaseMaterial' as const,
    id: validId,
    name: input.name,
    cSolid,
    cLiquid,
    cGas,
    meltingPoint,
    boilingPoint,
    latentFusion,
    latentVapor,
    molarMass,
    meta: input.meta,
  });
}

/** Preset water phase material (SI standard). */
export const WATER_MATERIAL: PhaseMaterial = createPhaseMaterial('water', {
  name: 'Nước (H₂O)',
  cSolid: THERMO_CONSTANTS.cIce,
  cLiquid: THERMO_CONSTANTS.cWater,
  cGas: THERMO_CONSTANTS.cSteam,
  meltingPoint: 273.15,
  boilingPoint: 373.15,
  latentFusion: THERMO_CONSTANTS.lambdaIce,
  latentVapor: THERMO_CONSTANTS.LWater,
  molarMass: 0.018015,
});
