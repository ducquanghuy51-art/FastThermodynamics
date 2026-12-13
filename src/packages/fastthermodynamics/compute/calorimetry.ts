import { kelvinToCelsius, THERMO_CONSTANTS } from '../core/constants.js';
import { FastThermodynamicsError } from '../errors/index.js';
import { deepFreeze } from '../internal/utils/freeze.js';
import {
  assertPlainObject,
  validateFinite,
  validateNonNegative,
  validatePositive,
  validateRange,
} from '../internal/validation/index.js';
import type {
  BoilingPointResult,
  HeatConductionInput,
  HeatConductionResult,
  HumidityInput,
  HumidityResult,
  PhaseMaterial,
  PhaseSegment,
  PhaseTransitionInput,
  PhaseTransitionResult,
  ThermalBody,
  ThermalEquilibriumOptions,
  ThermalEquilibriumResult,
  ThermalExpansionInput,
  ThermalExpansionResult,
} from '../types/index.js';

const R = THERMO_CONSTANTS.R;

/**
 * Solve multi-body thermal equilibrium (calorimetry): Σ m_k c_k (T_eq - T_k) = -Q_loss.
 */
export function solveThermalEquilibrium(
  bodies: readonly ThermalBody[],
  options?: ThermalEquilibriumOptions,
): ThermalEquilibriumResult {
  if (!Array.isArray(bodies) || bodies.length < 2) {
    throw new FastThermodynamicsError(
      'INVALID_INPUT',
      'solveThermalEquilibrium',
      'Provide at least 2 ThermalBody entities.',
      { field: 'bodies' },
    );
  }

  let numerator = 0;
  let denominator = 0;
  for (let idx = 0; idx < bodies.length; idx++) {
    const b = bodies[idx]!;
    if (!b || b.kind !== 'ThermalBody') {
      throw new FastThermodynamicsError(
        'WRONG_KIND',
        'solveThermalEquilibrium',
        `bodies[${idx}] must be a ThermalBody.`,
      );
    }
    const C = b.mass * b.specificHeat;
    numerator += C * b.temperature;
    denominator += C;
  }

  if (options?.vesselCapacity !== undefined) {
    const Cv = validateNonNegative(options.vesselCapacity, 'vesselCapacity', 'solveThermalEquilibrium');
    const Tv = validatePositive(
      options.vesselTemperature ?? bodies[0]!.temperature,
      'vesselTemperature',
      'solveThermalEquilibrium',
    );
    numerator += Cv * Tv;
    denominator += Cv;
  }

  const heatLoss =
    options?.environmentHeatLoss !== undefined
      ? validateFinite(options.environmentHeatLoss, 'environmentHeatLoss', 'solveThermalEquilibrium')
      : 0;

  const eqK = (numerator - heatLoss) / denominator;
  if (eqK <= 0) {
    throw new FastThermodynamicsError(
      'COMPUTATION_FAILED',
      'solveThermalEquilibrium',
      'Computed equilibrium temperature is <= 0 K.',
      { equilibriumTemperatureK: eqK },
    );
  }

  let totalHeatExchanged = 0;
  const bodyHeatTransfers = bodies.map((b) => {
    const deltaQ = b.mass * b.specificHeat * (eqK - b.temperature);
    if (deltaQ > 0) totalHeatExchanged += deltaQ;
    return { id: b.id, name: b.name, deltaQ };
  });

  return deepFreeze({
    kind: 'ThermalEquilibriumResult' as const,
    equilibriumTemperatureK: eqK,
    equilibriumTemperatureC: kelvinToCelsius(eqK),
    bodyHeatTransfers,
    totalHeatExchanged,
  });
}

/**
 * Full phase transition solver (heating or cooling across solid / liquid / gas).
 * Returns final temperature, exact solid/liquid/gas mass breakdown, and step-by-step T-Q segments.
 */
export function solvePhaseTransition(input: PhaseTransitionInput): PhaseTransitionResult {
  assertPlainObject(input, 'solvePhaseTransition', 'input');
  const mat = input.material;
  if (!mat || mat.kind !== 'PhaseMaterial') {
    throw new FastThermodynamicsError('WRONG_KIND', 'solvePhaseTransition', 'material must be a PhaseMaterial.');
  }
  const m = validatePositive(input.mass, 'mass', 'solvePhaseTransition');
  const T0 = validatePositive(input.initialTemperature, 'initialTemperature', 'solvePhaseTransition');
  const Q = validateFinite(input.heatInput, 'heatInput', 'solvePhaseTransition');

  let phase: 'solid' | 'liquid' | 'gas';
  if (input.initialPhase) {
    phase = input.initialPhase;
  } else if (T0 < mat.meltingPoint) {
    phase = 'solid';
  } else if (T0 < mat.boilingPoint) {
    phase = 'liquid';
  } else {
    phase = 'gas';
  }

  const segments: PhaseSegment[] = [];
  let qUsed = 0;
  let currT = T0;
  let solidMass = phase === 'solid' ? m : 0;
  let liquidMass = phase === 'liquid' ? m : 0;
  let gasMass = phase === 'gas' ? m : 0;

  if (Q >= 0) {
    let qRem = Q;

    if (phase === 'solid' && qRem > 0) {
      if (currT < mat.meltingPoint) {
        const qNeed = m * mat.cSolid * (mat.meltingPoint - currT);
        if (qRem < qNeed) {
          const tEnd = currT + qRem / (m * mat.cSolid);
          segments.push({ stage: 'heat-solid', label: 'Đun nóng rắn', qStart: qUsed, qEnd: qUsed + qRem, tStart: currT, tEnd });
          qUsed += qRem;
          currT = tEnd;
          qRem = 0;
        } else {
          segments.push({ stage: 'heat-solid', label: 'Đun nóng rắn', qStart: qUsed, qEnd: qUsed + qNeed, tStart: currT, tEnd: mat.meltingPoint });
          qUsed += qNeed;
          qRem -= qNeed;
          currT = mat.meltingPoint;
        }
      }
      if (qRem > 0) {
        const qMelt = m * mat.latentFusion;
        if (qRem < qMelt) {
          const melted = qRem / mat.latentFusion;
          solidMass = m - melted;
          liquidMass = melted;
          segments.push({ stage: 'melt', label: 'Nóng chảy', qStart: qUsed, qEnd: qUsed + qRem, tStart: mat.meltingPoint, tEnd: mat.meltingPoint });
          qUsed += qRem;
          qRem = 0;
        } else {
          solidMass = 0;
          liquidMass = m;
          phase = 'liquid';
          segments.push({ stage: 'melt', label: 'Nóng chảy', qStart: qUsed, qEnd: qUsed + qMelt, tStart: mat.meltingPoint, tEnd: mat.meltingPoint });
          qUsed += qMelt;
          qRem -= qMelt;
        }
      }
    }

    if (phase === 'liquid' && qRem > 0) {
      if (currT < mat.boilingPoint) {
        const qNeed = m * mat.cLiquid * (mat.boilingPoint - currT);
        if (qRem < qNeed) {
          const tEnd = currT + qRem / (m * mat.cLiquid);
          segments.push({ stage: 'heat-liquid', label: 'Đun nóng lỏng', qStart: qUsed, qEnd: qUsed + qRem, tStart: currT, tEnd });
          qUsed += qRem;
          currT = tEnd;
          qRem = 0;
        } else {
          segments.push({ stage: 'heat-liquid', label: 'Đun nóng lỏng', qStart: qUsed, qEnd: qUsed + qNeed, tStart: currT, tEnd: mat.boilingPoint });
          qUsed += qNeed;
          qRem -= qNeed;
          currT = mat.boilingPoint;
        }
      }
      if (qRem > 0) {
        const qBoil = m * mat.latentVapor;
        if (qRem < qBoil) {
          const vaporized = qRem / mat.latentVapor;
          liquidMass = m - vaporized;
          gasMass = vaporized;
          segments.push({ stage: 'boil', label: 'Hóa hơi', qStart: qUsed, qEnd: qUsed + qRem, tStart: mat.boilingPoint, tEnd: mat.boilingPoint });
          qUsed += qRem;
          qRem = 0;
        } else {
          liquidMass = 0;
          gasMass = m;
          phase = 'gas';
          segments.push({ stage: 'boil', label: 'Hóa hơi', qStart: qUsed, qEnd: qUsed + qBoil, tStart: mat.boilingPoint, tEnd: mat.boilingPoint });
          qUsed += qBoil;
          qRem -= qBoil;
        }
      }
    }

    if (phase === 'gas' && qRem > 0) {
      const tEnd = currT + qRem / (m * mat.cGas);
      segments.push({ stage: 'heat-gas', label: 'Đun nóng hơi', qStart: qUsed, qEnd: qUsed + qRem, tStart: currT, tEnd });
      qUsed += qRem;
      currT = tEnd;
      qRem = 0;
    }
  } else {
    // Cooling (Q < 0)
    let qRem = -Q;

    if (phase === 'gas' && qRem > 0) {
      if (currT > mat.boilingPoint) {
        const qNeed = m * mat.cGas * (currT - mat.boilingPoint);
        if (qRem < qNeed) {
          const tEnd = currT - qRem / (m * mat.cGas);
          segments.push({ stage: 'cool-gas', label: 'Làm lạnh hơi', qStart: qUsed, qEnd: qUsed - qRem, tStart: currT, tEnd });
          qUsed -= qRem;
          currT = tEnd;
          qRem = 0;
        } else {
          segments.push({ stage: 'cool-gas', label: 'Làm lạnh hơi', qStart: qUsed, qEnd: qUsed - qNeed, tStart: currT, tEnd: mat.boilingPoint });
          qUsed -= qNeed;
          qRem -= qNeed;
          currT = mat.boilingPoint;
        }
      }
      if (qRem > 0) {
        const qCond = m * mat.latentVapor;
        if (qRem < qCond) {
          const condensed = qRem / mat.latentVapor;
          gasMass = m - condensed;
          liquidMass = condensed;
          segments.push({ stage: 'condense', label: 'Ngưng tụ', qStart: qUsed, qEnd: qUsed - qRem, tStart: mat.boilingPoint, tEnd: mat.boilingPoint });
          qUsed -= qRem;
          qRem = 0;
        } else {
          gasMass = 0;
          liquidMass = m;
          phase = 'liquid';
          segments.push({ stage: 'condense', label: 'Ngưng tụ', qStart: qUsed, qEnd: qUsed - qCond, tStart: mat.boilingPoint, tEnd: mat.boilingPoint });
          qUsed -= qCond;
          qRem -= qCond;
        }
      }
    }

    if (phase === 'liquid' && qRem > 0) {
      if (currT > mat.meltingPoint) {
        const qNeed = m * mat.cLiquid * (currT - mat.meltingPoint);
        if (qRem < qNeed) {
          const tEnd = currT - qRem / (m * mat.cLiquid);
          segments.push({ stage: 'cool-liquid', label: 'Làm lạnh lỏng', qStart: qUsed, qEnd: qUsed - qRem, tStart: currT, tEnd });
          qUsed -= qRem;
          currT = tEnd;
          qRem = 0;
        } else {
          segments.push({ stage: 'cool-liquid', label: 'Làm lạnh lỏng', qStart: qUsed, qEnd: qUsed - qNeed, tStart: currT, tEnd: mat.meltingPoint });
          qUsed -= qNeed;
          qRem -= qNeed;
          currT = mat.meltingPoint;
        }
      }
      if (qRem > 0) {
        const qFreeze = m * mat.latentFusion;
        if (qRem < qFreeze) {
          const frozen = qRem / mat.latentFusion;
          liquidMass = m - frozen;
          solidMass = frozen;
          segments.push({ stage: 'freeze', label: 'Đông đặc', qStart: qUsed, qEnd: qUsed - qRem, tStart: mat.meltingPoint, tEnd: mat.meltingPoint });
          qUsed -= qRem;
          qRem = 0;
        } else {
          liquidMass = 0;
          solidMass = m;
          phase = 'solid';
          segments.push({ stage: 'freeze', label: 'Đông đặc', qStart: qUsed, qEnd: qUsed - qFreeze, tStart: mat.meltingPoint, tEnd: mat.meltingPoint });
          qUsed -= qFreeze;
          qRem -= qFreeze;
        }
      }
    }

    if (phase === 'solid' && qRem > 0) {
      const tEnd = Math.max(0.01, currT - qRem / (m * mat.cSolid));
      segments.push({ stage: 'cool-solid', label: 'Làm lạnh rắn', qStart: qUsed, qEnd: qUsed - qRem, tStart: currT, tEnd });
      qUsed -= qRem;
      currT = tEnd;
      qRem = 0;
    }
  }

  let finalPhase: PhaseTransitionResult['finalPhase'];
  if (solidMass > 1e-12 && liquidMass > 1e-12) finalPhase = 'solid-liquid';
  else if (liquidMass > 1e-12 && gasMass > 1e-12) finalPhase = 'liquid-gas';
  else if (solidMass > 0) finalPhase = 'solid';
  else if (liquidMass > 0) finalPhase = 'liquid';
  else finalPhase = 'gas';

  return deepFreeze({
    kind: 'PhaseTransitionResult' as const,
    finalTemperatureK: currT,
    finalTemperatureC: kelvinToCelsius(currT),
    solidMass,
    liquidMass,
    gasMass,
    finalPhase,
    segments,
    totalHeatUsed: qUsed,
  });
}

/**
 * Clausius–Clapeyron boiling point shift at pressure `pressurePa`.
 */
export function computeBoilingPoint(
  material: PhaseMaterial,
  pressurePa: number,
  referencePressurePa = THERMO_CONSTANTS.p0,
): BoilingPointResult {
  if (!material || material.kind !== 'PhaseMaterial') {
    throw new FastThermodynamicsError('WRONG_KIND', 'computeBoilingPoint', 'material must be a PhaseMaterial.');
  }
  const p = validatePositive(pressurePa, 'pressurePa', 'computeBoilingPoint');
  const pRef = validatePositive(referencePressurePa, 'referencePressurePa', 'computeBoilingPoint');
  const M = material.molarMass ?? 0.018015;
  const deltaHvap = material.latentVapor * M; // J/mol
  const invT = 1 / material.boilingPoint - (R / deltaHvap) * Math.log(p / pRef);
  if (invT <= 0) {
    throw new FastThermodynamicsError('COMPUTATION_FAILED', 'computeBoilingPoint', 'Pressure outside Clausius–Clapeyron validity.');
  }
  const boilingPointK = 1 / invT;
  return deepFreeze({
    kind: 'BoilingPointResult' as const,
    boilingPointK,
    boilingPointC: kelvinToCelsius(boilingPointK),
    pressurePa: p,
    referenceBoilingPointK: material.boilingPoint,
  });
}

/**
 * Air humidity calculator using Magnus–Tetens saturation curve.
 * Computes saturation vapor pressure, max absolute humidity A (g/m³), absolute humidity a (g/m³),
 * relative humidity f (%), and dew point (°C).
 */
export function computeHumidity(input: HumidityInput): HumidityResult {
  assertPlainObject(input, 'computeHumidity', 'input');
  const tC = validateRange(input.temperatureC, -40, 100, 'temperatureC', 'computeHumidity');
  const TK = tC + THERMO_CONSTANTS.T0;

  // Magnus-Tetens saturation vapor pressure (Pa)
  const pSatPa = 610.94 * Math.exp((17.625 * tC) / (tC + 243.04));
  // Max absolute humidity A (g/m^3) via ideal gas law for water vapor (M = 18.015 g/mol)
  const maxAbsoluteHumidity = (pSatPa * 18.015) / (R * TK);

  let absoluteHumidity: number;
  let relativeHumidity: number;

  if (input.relativeHumidity !== undefined) {
    relativeHumidity = validateRange(input.relativeHumidity, 0.1, 100, 'relativeHumidity', 'computeHumidity');
    absoluteHumidity = (relativeHumidity / 100) * maxAbsoluteHumidity;
  } else if (input.absoluteHumidity !== undefined) {
    absoluteHumidity = validatePositive(input.absoluteHumidity, 'absoluteHumidity', 'computeHumidity');
    relativeHumidity = Math.min(100, (absoluteHumidity / maxAbsoluteHumidity) * 100);
  } else {
    throw new FastThermodynamicsError('MISSING_FIELD', 'computeHumidity', 'Provide relativeHumidity or absoluteHumidity.');
  }

  const gammaVal = Math.log(relativeHumidity / 100) + (17.625 * tC) / (tC + 243.04);
  const dewPointC = (243.04 * gammaVal) / (17.625 - gammaVal);

  return deepFreeze({
    kind: 'HumidityResult' as const,
    temperatureC: tC,
    saturationVaporPressurePa: pSatPa,
    maxAbsoluteHumidity,
    absoluteHumidity,
    relativeHumidity,
    dewPointC,
  });
}

/**
 * Linear (Δl = l0 α ΔT) or volumetric (ΔV = V0 β ΔT, with β = 3α if coefficientIsLinear) expansion.
 */
export function computeThermalExpansion(input: ThermalExpansionInput): ThermalExpansionResult {
  assertPlainObject(input, 'computeThermalExpansion', 'input');
  if (input.mode !== 'linear' && input.mode !== 'volumetric') {
    throw new FastThermodynamicsError('INVALID_OPTION', 'computeThermalExpansion', `Invalid mode "${String(input.mode)}".`);
  }
  const initialMeasure = validatePositive(input.initialMeasure, 'initialMeasure', 'computeThermalExpansion');
  const coeff = validatePositive(input.coefficient, 'coefficient', 'computeThermalExpansion');
  const deltaT = validateFinite(input.deltaT, 'deltaT', 'computeThermalExpansion');

  const effectiveCoefficient =
    input.mode === 'volumetric' && input.coefficientIsLinear ? 3 * coeff : coeff;
  const deltaMeasure = initialMeasure * effectiveCoefficient * deltaT;
  const finalMeasure = initialMeasure + deltaMeasure;

  return deepFreeze({
    kind: 'ThermalExpansionResult' as const,
    mode: input.mode,
    initialMeasure,
    deltaMeasure,
    finalMeasure,
    effectiveCoefficient,
  });
}

/**
 * Steady-state 1D heat conduction through a multi-layer flat wall.
 */
export function computeHeatConduction(input: HeatConductionInput): HeatConductionResult {
  assertPlainObject(input, 'computeHeatConduction', 'input');
  if (!Array.isArray(input.layers) || input.layers.length === 0) {
    throw new FastThermodynamicsError('INVALID_INPUT', 'computeHeatConduction', 'At least 1 wall layer is required.');
  }
  const area = validatePositive(input.area, 'area', 'computeHeatConduction');
  const tHot = validateFinite(input.tHot, 'tHot', 'computeHeatConduction');
  const tCold = validateFinite(input.tCold, 'tCold', 'computeHeatConduction');

  const resistances: number[] = [];
  let totalThermalResistance = 0;
  for (let idx = 0; idx < input.layers.length; idx++) {
    const layer = input.layers[idx]!;
    const d = validatePositive(layer.thickness, `layers[${idx}].thickness`, 'computeHeatConduction');
    const k = validatePositive(layer.conductivity, `layers[${idx}].conductivity`, 'computeHeatConduction');
    const rLayer = d / (k * area);
    resistances.push(rLayer);
    totalThermalResistance += rLayer;
  }

  const heatFluxRate = (tHot - tCold) / totalThermalResistance;
  const interfaceTemperatures: number[] = [tHot];
  let currT = tHot;
  for (const rLayer of resistances) {
    currT -= heatFluxRate * rLayer;
    interfaceTemperatures.push(currT);
  }

  let totalHeat: number | undefined;
  if (input.duration !== undefined) {
    const dt = validatePositive(input.duration, 'duration', 'computeHeatConduction');
    totalHeat = heatFluxRate * dt;
  }

  return deepFreeze({
    kind: 'HeatConductionResult' as const,
    totalThermalResistance,
    heatFluxRate,
    totalHeat,
    interfaceTemperatures,
  });
}
