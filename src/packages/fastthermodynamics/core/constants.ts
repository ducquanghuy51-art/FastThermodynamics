import { FastThermodynamicsError } from '../errors/index.js';
import { deepFreeze } from '../internal/utils/freeze.js';
import { validateFinite } from '../internal/validation/index.js';
import type {
  EnergyUnit,
  MathValue,
  PressureUnit,
  ThermoConstants,
  VolumeUnit,
} from '../types/index.js';

export const THERMO_CONSTANTS: ThermoConstants = deepFreeze({
  R: 8.314462618,         // J/(mol·K) — CODATA 2018 exact
  N_A: 6.02214076e23,     // mol^-1 — exact
  k_B: 1.380649e-23,      // J/K — exact
  p0: 101325,             // Pa (1 atm)
  T0: 273.15,             // K (0 °C)
  g: 9.81,                // m/s^2
  atmToPa: 101325,
  barToPa: 1e5,
  mmHgToPa: 101325 / 760, // ~133.3223684 Pa
  calToJ: 4.184,          // thermochemical calorie
  rhoHg: 13600,           // kg/m^3
  rhoWater: 1000,         // kg/m^3
  cWater: 4186,           // J/(kg·K)
  cIce: 2100,             // J/(kg·K)
  cSteam: 2010,           // J/(kg·K)
  lambdaIce: 3.34e5,      // J/kg
  LWater: 2.26e6,         // J/kg
});

export function celsiusToKelvin(celsius: number): number {
  const c = validateFinite(celsius, 'celsius', 'celsiusToKelvin');
  const k = c + THERMO_CONSTANTS.T0;
  if (k < 0) {
    throw new FastThermodynamicsError(
      'INVALID_INPUT',
      'celsiusToKelvin',
      `Temperature ${c} °C is below absolute zero (-273.15 °C).`,
      { field: 'celsius', received: c },
    );
  }
  return k;
}

export function kelvinToCelsius(kelvin: number): number {
  const k = validateFinite(kelvin, 'kelvin', 'kelvinToCelsius');
  if (k < 0) {
    throw new FastThermodynamicsError(
      'INVALID_INPUT',
      'kelvinToCelsius',
      `Kelvin temperature cannot be negative (${k} K).`,
      { field: 'kelvin', received: k },
    );
  }
  return k - THERMO_CONSTANTS.T0;
}

const PRESSURE_TO_PA: Readonly<Record<PressureUnit, number>> = {
  Pa: 1,
  kPa: 1e3,
  MPa: 1e6,
  atm: THERMO_CONSTANTS.atmToPa,
  bar: THERMO_CONSTANTS.barToPa,
  mmHg: THERMO_CONSTANTS.mmHgToPa,
};

export function convertPressure(
  value: number,
  from: PressureUnit,
  to: PressureUnit,
): number {
  const v = validateFinite(value, 'value', 'convertPressure');
  const factorFrom = PRESSURE_TO_PA[from];
  const factorTo = PRESSURE_TO_PA[to];
  if (factorFrom === undefined || factorTo === undefined) {
    throw new FastThermodynamicsError('INVALID_OPTION', 'convertPressure', 'Unsupported pressure unit.', {
      from,
      to,
    });
  }
  return (v * factorFrom) / factorTo;
}

const VOLUME_TO_M3: Readonly<Record<VolumeUnit, number>> = {
  m3: 1,
  L: 1e-3,
  mL: 1e-6,
  cm3: 1e-6,
};

export function convertVolume(
  value: number,
  from: VolumeUnit,
  to: VolumeUnit,
): number {
  const v = validateFinite(value, 'value', 'convertVolume');
  const factorFrom = VOLUME_TO_M3[from];
  const factorTo = VOLUME_TO_M3[to];
  if (factorFrom === undefined || factorTo === undefined) {
    throw new FastThermodynamicsError('INVALID_OPTION', 'convertVolume', 'Unsupported volume unit.', {
      from,
      to,
    });
  }
  return (v * factorFrom) / factorTo;
}

const ENERGY_TO_J: Readonly<Record<EnergyUnit, number>> = {
  J: 1,
  kJ: 1e3,
  cal: THERMO_CONSTANTS.calToJ,
  kcal: THERMO_CONSTANTS.calToJ * 1e3,
};

export function convertEnergy(
  value: number,
  from: EnergyUnit,
  to: EnergyUnit,
): number {
  const v = validateFinite(value, 'value', 'convertEnergy');
  const factorFrom = ENERGY_TO_J[from];
  const factorTo = ENERGY_TO_J[to];
  if (factorFrom === undefined || factorTo === undefined) {
    throw new FastThermodynamicsError('INVALID_OPTION', 'convertEnergy', 'Unsupported energy unit.', {
      from,
      to,
    });
  }
  return (v * factorFrom) / factorTo;
}

export function formatMathValue(
  value: number | null,
  unit?: string,
  precision = 4,
  exact?: string,
): MathValue {
  if (value === null || !Number.isFinite(value)) {
    return deepFreeze({
      value: null,
      exact,
      unit,
      display: exact ?? 'N/A',
    });
  }
  const abs = Math.abs(value);
  let numStr: string;
  if (abs !== 0 && (abs >= 1e6 || abs < 1e-3)) {
    numStr = value.toExponential(Math.max(1, precision - 1));
  } else {
    numStr = Number(value.toFixed(precision)).toString();
  }
  return deepFreeze({
    value,
    exact,
    unit,
    display: unit ? `${numStr} ${unit}` : numStr,
  });
}
