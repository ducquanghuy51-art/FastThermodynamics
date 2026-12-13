/**
 * fastthermodynamics (.) — Main public entrypoint.
 * Pure TypeScript ESM, zero runtime dependencies, immutable outputs.
 */

export {
  VERSION,
  VERSION_DATE,
  requireVersion,
  configureGlobal,
  getGlobalSetup,
} from './core/config.js';

export { createContext, defaultContext } from './core/context.js';

export {
  THERMO_CONSTANTS,
  celsiusToKelvin,
  kelvinToCelsius,
  convertPressure,
  convertVolume,
  convertEnergy,
  formatMathValue,
} from './core/constants.js';

export {
  createGasState,
  createGasSample,
  createThermoProcess,
  createThermoCycle,
  createThermalBody,
  createPhaseMaterial,
  WATER_MATERIAL,
} from './core/factories.js';

export {
  solveIdealGas,
  solveBoyle,
  solveCharles,
  solveGayLussac,
  solveDaltonMixture,
  solveConnectedVessels,
  solveMercuryTube,
  solvePistonEquilibrium,
  computeKineticTheory,
  computeMolarHeats,
  computeInternalEnergy,
  computeEntropyChange,
  solveThermoProcess,
  solveThermoCycle,
  createCarnotCycle,
  createOttoCycle,
  createDieselCycle,
  solveCarnotCycle,
  solveHeatEngine,
  solveRefrigerator,
  isValidGasState,
  isIsothermal,
  isAdiabatic,
  isCycleClosed,
  solveThermalEquilibrium,
  solvePhaseTransition,
  computeBoilingPoint,
  computeHumidity,
  computeThermalExpansion,
  computeHeatConduction,
} from './compute/index.js';
