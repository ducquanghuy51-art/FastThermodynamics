import test from 'node:test';
import assert from 'node:assert/strict';

import {
  VERSION,
  VERSION_DATE,
  requireVersion,
  configureGlobal,
  getGlobalSetup,
  createContext,
  defaultContext,
  THERMO_CONSTANTS,
  celsiusToKelvin,
  kelvinToCelsius,
  convertPressure,
  convertVolume,
  convertEnergy,
  formatMathValue,
  createGasState,
  createGasSample,
  createThermoProcess,
  createThermoCycle,
  createThermalBody,
  createPhaseMaterial,
  WATER_MATERIAL,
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
} from '../index.js';

import {
  FASTTHERMODYNAMICS_ERROR_CODES,
  FastThermodynamicsError,
  isFastThermodynamicsError,
  isFastThermodynamicsErrorCode,
} from '../errors/index.js';

import {
  THEME_IDS,
  THEMES,
  getTheme,
  resolveTheme,
  contrastRatio,
  isWcagAA,
  listThemes,
} from '../themes/index.js';

import {
  createSceneBuilder,
  buildScene,
  fitViewport,
  toViewportPoint,
  niceTicks,
  axesLayer,
  legendLayer,
  hitTestScene,
  getSceneLatexLabels,
  buildStateDiagramScene,
  buildPVDiagramScene,
  buildPistonScene,
  buildConnectedVesselsScene,
  buildMercuryTubeScene,
  buildHeatEngineScene,
  buildPhaseDiagramScene,
} from '../ir/index.js';

import { SvgDriver, renderSvg } from '../drivers/svg/index.js';
import { CanvasDriver, renderCanvas } from '../drivers/canvas/index.js';
import {
  encodeJson,
  decodeJson,
  toCsv,
  toTable,
  formatStateTable,
  formatCycleTable,
} from '../serialization/index.js';
import type { CanvasLikeContext } from '../types/index.js';

test('config, version, context, and strict immutability', () => {
  assert.equal(VERSION, '2.0.0');
  assert.equal(VERSION_DATE, '2026-12-12');
  assert.equal(requireVersion('2.0.0'), true);
  assert.throws(() => requireVersion('3.0.0'), (err) => isFastThermodynamicsError(err) && err.code === 'LIMIT_EXCEEDED');

  const ctx = createContext({ locale: 'en', theme: 'blueprint-cad', precision: 5 });
  assert.equal(Object.isFrozen(ctx), true);
  assert.equal(ctx.theme, 'blueprint-cad');
  assert.equal(defaultContext.kind, 'FastThermodynamicsContext');

  const prev = getGlobalSetup();
  const updated = configureGlobal({ precision: 3 });
  assert.equal(updated.precision, 3);
  configureGlobal({ precision: prev.precision });
});

test('12 standard error codes and fail-fast validation', () => {
  assert.equal(FASTTHERMODYNAMICS_ERROR_CODES.length, 12);
  for (const code of FASTTHERMODYNAMICS_ERROR_CODES) {
    assert.equal(isFastThermodynamicsErrorCode(code), true);
  }
  assert.equal(isFastThermodynamicsErrorCode('UNKNOWN'), false);

  assert.throws(
    () => createGasState('123invalid', { p: 1e5, V: 0.01, T: 300 }),
    (err) => isFastThermodynamicsError(err) && err.code === 'INVALID_ID',
  );
  assert.throws(
    () => createGasState('S1', { p: 1e5, V: 0.01 }),
    (err) => isFastThermodynamicsError(err) && err.code === 'MISSING_FIELD',
  );
  assert.throws(
    () => createGasState('S1', { p: 1e5, V: 0.01, T: 300, unknownKey: 1 } as never),
    (err) => isFastThermodynamicsError(err) && err.code === 'INVALID_OPTION',
  );
  const customErr = new FastThermodynamicsError('COMPUTATION_FAILED', 'op', 'msg', { field: 'x' });
  assert.equal(Object.isFrozen(customErr.details), true);
  assert.match(customErr.message, /\[COMPUTATION_FAILED\] op: msg/);
});

test('all 12 themes exist, are frozen, and pass WCAG AA (>= 4.5)', () => {
  assert.equal(THEME_IDS.length, 12);
  assert.equal(listThemes().length, 12);
  for (const id of THEME_IDS) {
    const t = getTheme(id);
    assert.equal(t, THEMES[id]);
    assert.equal(Object.isFrozen(t), true);
    assert.equal(Object.isFrozen(t.slots), true);
    const ratio = contrastRatio(t.slots.ink, t.slots.canvas);
    assert.ok(ratio >= 4.5, `Theme ${id} ink/canvas contrast ${ratio.toFixed(2)} < 4.5`);
    assert.equal(isWcagAA(t.slots.ink, t.slots.canvas), true);
  }
  assert.equal(resolveTheme().id, 'sgk-vietnam');
});

test('unit conversions and SI constants', () => {
  assert.ok(Math.abs(celsiusToKelvin(27) - 300.15) < 1e-9);
  assert.ok(Math.abs(kelvinToCelsius(373.15) - 100) < 1e-9);
  assert.ok(Math.abs(convertPressure(1, 'atm', 'Pa') - 101325) < 1e-6);
  assert.ok(Math.abs(convertPressure(760, 'mmHg', 'atm') - 1) < 1e-6);
  assert.ok(Math.abs(convertVolume(22.4, 'L', 'm3') - 0.0224) < 1e-9);
  assert.ok(Math.abs(convertEnergy(100, 'cal', 'J') - 418.4) < 1e-6);
  const mv = formatMathValue(THERMO_CONSTANTS.R, 'J/(mol·K)', 3);
  assert.equal(mv.display, '8.314 J/(mol·K)');
});

test('ideal gas laws, Dalton, connected vessels, mercury tube, piston, kinetic theory', () => {
  const res = solveIdealGas({ V: 0.024943, T: 300, n: 1, i: 3 });
  assert.equal(res.solvedVariable, 'p');
  assert.ok(Math.abs(res.state.p - 1e5) < 50);
  assert.equal(Object.isFrozen(res.state), true);
  assert.equal(isValidGasState(res.state), true);

  const boyle = solveBoyle(res.state, { V: res.state.V * 2 });
  assert.ok(Math.abs(boyle.final.p - res.state.p / 2) < 1);
  assert.equal(isIsothermal(boyle.initial, boyle.final), true);

  const charles = solveCharles(res.state, { T: 600 });
  assert.ok(Math.abs(charles.final.p - res.state.p * 2) < 1);

  const gay = solveGayLussac(res.state, { T: 600 });
  assert.ok(Math.abs(gay.final.V - res.state.V * 2) < 1e-6);

  const mix = createGasSample('air_mix', {
    name: 'Hỗn hợp N2 + O2',
    components: [
      { name: 'N2', moles: 0.8, molarMass: 0.028, dof: 5 },
      { name: 'O2', moles: 0.2, molarMass: 0.032, dof: 5 },
    ],
  });
  const dalton = solveDaltonMixture(mix, 0.025, 300);
  assert.ok(Math.abs(dalton.averageMolarMass - 0.0288) < 1e-6);
  assert.ok(Math.abs(dalton.partials[0]!.partialPressure / dalton.totalPressure - 0.8) < 1e-9);

  const conn = solveConnectedVessels({
    vessels: [
      { p: 2e5, V: 0.004, T: 300 },
      { p: 1e5, V: 0.006, T: 300 },
    ],
    finalTemperature: 300,
  });
  assert.ok(Math.abs(conn.finalPressure - 1.4e5) < 1);

  const tube = solveMercuryTube({
    pAtm: 101325,
    mercuryLength: 0.1,
    initialGasLength: 0.2,
    initialOrientation: 'horizontal',
    finalOrientation: 'upward',
  });
  assert.ok(tube.finalGasLength < tube.initialGasLength);

  const piston = solvePistonEquilibrium({
    pAtm: 1e5,
    area: 0.01,
    pistonMass: 10,
    orientation: 'vertical-up',
    frictionForce: 20,
    frictionDirection: 'oppose-expansion',
    g: 10,
  });
  // p = 100000 + (10*10)/0.01 + 20/0.01 = 100000 + 10000 + 2000 = 112000 Pa
  assert.ok(Math.abs(piston.gasPressure - 112000) < 1e-6);

  const kin = computeKineticTheory(res.state, 0.004);
  assert.ok(kin.vRms > 1300 && kin.vRms < 1400); // He at 300 K ~ 1368 m/s
});

test('First & Second Law, linear p-V heat reversal, Carnot/Otto/Diesel cycles, entropy', () => {
  const mh = computeMolarHeats(5);
  assert.ok(Math.abs(mh.gamma - 1.4) < 1e-9);

  // Linear p-V process with negative slope exhibiting heat-sign reversal:
  // Monatomic gas (i=3): p from 4e5 to 1e5, V from 1 L to 4 L -> p(V) = -1e8*V + 5e5
  // V* = -(5 * 5e5) / (2 * 4 * -1e8) = 2.5e6 / 8e8 = 3.125 L (strictly between 1 L and 4 L!)
  const sA = createGasState('sA', { p: 4e5, V: 0.001, n: 0.1, i: 3 });
  const sB = createGasState('sB', { p: 1e5, V: 0.004, n: 0.1, i: 3 });
  const linProc = createThermoProcess('linAB', { processType: 'linear', from: sA, to: sB });
  const linSol = solveThermoProcess(linProc);
  assert.ok(linSol.heatReversalPoint !== undefined);
  assert.ok(Math.abs(linSol.heatReversalPoint!.V - 0.003125) < 1e-7);
  assert.ok(linSol.heatAbsorbed > 0 && linSol.heatReleased > 0);
  assert.ok(Math.abs(linSol.heatAbsorbed - linSol.heatReleased - linSol.heat) < 1e-6);

  // Reversible Carnot cycle: η must equal 1 - Tc/Th exactly!
  const carnot = createCarnotCycle('carnot1', { Th: 600, Tc: 300, V1: 0.005, V2: 0.01, n: 1, i: 5 });
  assert.equal(isCycleClosed(carnot), true);
  assert.equal(isAdiabatic(carnot.processes[1]!.from, carnot.processes[1]!.to), true);
  const carnotSol = solveThermoCycle(carnot);
  assert.ok(Math.abs(carnotSol.efficiency - 0.5) < 1e-6);
  assert.ok(Math.abs(carnotSol.netDeltaU) < 1e-6);
  assert.ok(Math.abs(carnotSol.netDeltaS) < 1e-6);

  // Ideal Otto cycle: η = 1 - 1 / r^(gamma - 1)
  const otto = createOttoCycle('otto1', { p1: 1e5, V1: 0.002, T1: 300, compressionRatio: 8, peakTemperature: 1800, i: 5 });
  const ottoSol = solveThermoCycle(otto);
  const expectedOttoEta = 1 - 1 / Math.pow(8, 0.4);
  assert.ok(Math.abs(ottoSol.efficiency - expectedOttoEta) < 1e-5);

  // Ideal Diesel cycle
  const diesel = createDieselCycle('diesel1', { p1: 1e5, V1: 0.002, T1: 300, compressionRatio: 16, cutoffRatio: 2, i: 5 });
  const dieselSol = solveThermoCycle(diesel);
  assert.ok(dieselSol.efficiency > 0.5 && dieselSol.efficiency < dieselSol.carnotEfficiencyBound);

  const carnotThm = solveCarnotCycle(600, 300, { Qh: 2000 });
  assert.equal(carnotThm.efficiency, 0.5);
  assert.equal(carnotThm.W, 1000);

  const eng = solveHeatEngine({ Qh: 1000, Qc: 600, Th: 600, Tc: 300 });
  assert.equal(eng.efficiency, 0.4);
  assert.equal(eng.secondLawValid, true);

  const fridge = solveRefrigerator({ mode: 'refrigerator', Qc: 900, W: 300, Th: 300, Tc: 270 });
  assert.equal(fridge.cop, 3);

  const uRes = computeInternalEnergy(sA);
  assert.ok(Math.abs(uRes.U - 1.5 * 4e5 * 0.001) < 1e-6);
  const ent = computeEntropyChange(sA, sB);
  assert.ok(Number.isFinite(ent.deltaS));
});

test('calorimetry, phase transitions, boiling point, humidity, expansion, conduction', () => {
  const b1 = createThermalBody('water_cold', { name: 'Nước lạnh', mass: 1, specificHeat: 4200, temperature: 20, temperatureUnit: 'C' });
  const b2 = createThermalBody('water_hot', { name: 'Nước nóng', mass: 1, specificHeat: 4200, temperature: 80, temperatureUnit: 'C' });
  const eq = solveThermalEquilibrium([b1, b2]);
  assert.ok(Math.abs(eq.equilibriumTemperatureC - 50) < 1e-6);

  // Melt 1 kg ice from -10°C with 500 kJ -> partially heated water
  const phase = solvePhaseTransition({
    material: WATER_MATERIAL,
    mass: 1,
    initialTemperature: 263.15,
    heatInput: 500_000,
  });
  assert.equal(phase.finalPhase, 'liquid');
  assert.ok(phase.finalTemperatureC > 30 && phase.finalTemperatureC < 40);
  assert.equal(phase.segments.length, 3);

  const customMat = createPhaseMaterial('ethanol', {
    name: 'Ethanol',
    cSolid: 1400,
    cLiquid: 2440,
    cGas: 1430,
    meltingPoint: 159,
    boilingPoint: 351.5,
    latentFusion: 1.09e5,
    latentVapor: 8.41e5,
    molarMass: 0.04607,
  });
  const bp = computeBoilingPoint(customMat, 50000);
  assert.ok(bp.boilingPointK < customMat.boilingPoint);

  const hum = computeHumidity({ temperatureC: 30, relativeHumidity: 60 });
  assert.ok(hum.dewPointC > 20 && hum.dewPointC < 23);
  assert.ok(hum.absoluteHumidity < hum.maxAbsoluteHumidity);

  const exp = computeThermalExpansion({ mode: 'volumetric', initialMeasure: 1, coefficient: 1.2e-5, deltaT: 100, coefficientIsLinear: true });
  assert.ok(Math.abs(exp.deltaMeasure - 0.0036) < 1e-9);

  const cond = computeHeatConduction({
    layers: [
      { name: 'Gạch', thickness: 0.2, conductivity: 0.8 },
      { name: 'Xốp', thickness: 0.05, conductivity: 0.04 },
    ],
    area: 10,
    tHot: 35,
    tCold: 15,
    duration: 3600,
  });
  assert.ok(cond.heatFluxRate > 0);
  assert.equal(cond.interfaceTemperatures.length, 3);
});

test('SceneIR, SvgDriver, CanvasDriver, hitTest, and serialization round-trip', () => {
  const carnot = createCarnotCycle('c_vis', { Th: 600, Tc: 300, V1: 0.005, V2: 0.01 });
  const scene = buildPVDiagramScene(carnot, { theme: 'sgk-vietnam' });
  assert.equal(Object.isFrozen(scene), true);
  assert.ok(scene.layers.length >= 4);
  assert.ok(getSceneLatexLabels(scene).length > 0);

  const svg = renderSvg(scene);
  assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(svg.includes('data-layer="curves"'));
  assert.ok(!svg.includes('<script'));

  const driverSvg = new SvgDriver().render(scene);
  assert.equal(driverSvg, svg);

  // Canvas driver test with mock CanvasLikeContext
  let drawOps = 0;
  const mockCtx: CanvasLikeContext = {
    save() {},
    restore() {},
    clearRect() { drawOps++; },
    fillRect() { drawOps++; },
    strokeRect() { drawOps++; },
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    fill() { drawOps++; },
    stroke() { drawOps++; },
    setLineDash() {},
    fillText() { drawOps++; },
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'middle',
  };
  new CanvasDriver().render(scene, mockCtx);
  renderCanvas(scene, mockCtx);
  assert.ok(drawOps > 20);

  // Other domain scenes
  const ptScene = buildStateDiagramScene(carnot, { plane: 'pT', theme: 'blueprint-cad' });
  assert.ok(renderSvg(ptScene).includes('T (K)'));

  const s1 = createGasState('p1', { p: 1e5, V: 0.01, T: 300 });
  const s2 = createGasState('p2', { p: 1e5, V: 0.02, T: 600 });
  assert.ok(renderSvg(buildPistonScene({ initial: s1, final: s2 })).includes('data-layer="cylinder"'));

  const connIn = { vessels: [{ p: 2e5, V: 0.004, T: 300 }, { p: 1e5, V: 0.006, T: 300 }], finalTemperature: 300 };
  assert.ok(renderSvg(buildConnectedVesselsScene(connIn, solveConnectedVessels(connIn))).includes('data-layer="vessels"'));

  const mIn = { pAtm: 101325, mercuryLength: 0.1, initialGasLength: 0.2, initialOrientation: 'horizontal' as const, finalOrientation: 'upward' as const };
  assert.ok(renderSvg(buildMercuryTubeScene(mIn, solveMercuryTube(mIn))).includes('data-layer="tubes"'));

  assert.ok(renderSvg(buildHeatEngineScene({ Th: 600, Tc: 300, Qh: 1000, Qc: 500, W: 500 })).includes('data-layer="energy-flows"'));

  const phaseRes = solvePhaseTransition({ material: WATER_MATERIAL, mass: 1, initialTemperature: 263.15, heatInput: 3_200_000 });
  assert.ok(renderSvg(buildPhaseDiagramScene(phaseRes)).includes('data-layer="phase-curve"'));

  // Low-level IR utilities
  const vp = fitViewport({ x: [0, 10], y: [0, 20] }, { width: 400, height: 300 });
  assert.equal(niceTicks(0, 10, 5).length >= 2, true);
  const pt = toViewportPoint([5, 10], vp);
  assert.equal(pt.length, 2);
  const customScene = createSceneBuilder({ width: 400, height: 300, showAxes: true })
    .setViewport({ x: [0, 10], y: [0, 10] })
    .addLayer(axesLayer(vp))
    .addLayer(legendLayer([{ label: 'Series A', color: '#1D4ED8' }], vp))
    .addCircle({ id: 'dot', cx: 5, cy: 5, r: 6 })
    .build();
  const dotScreen = toViewportPoint([5, 5], customScene.viewport);
  const hit = hitTestScene(customScene, dotScreen, 12);
  assert.equal(hit.hit, true);
  assert.equal(hit.primitiveId, 'dot');
  assert.equal(buildScene([], { width: 200, height: 200 }).kind, 'SceneIR');

  // Serialization round-trip (BigInt + special numbers + CSV/Table)
  const payload = { ratio: { num: 3n, den: 4n }, inf: Infinity, negInf: -Infinity, nan: NaN, state: s1 };
  const encoded = encodeJson(payload);
  const decoded = decodeJson<typeof payload>(encoded);
  assert.equal(decoded.ratio.num, 3n);
  assert.equal(decoded.ratio.den, 4n);
  assert.equal(decoded.inf, Infinity);
  assert.equal(decoded.negInf, -Infinity);
  assert.equal(Number.isNaN(decoded.nan), true);
  assert.equal(Object.isFrozen(decoded), true);

  const tbl = formatStateTable([s1, s2]);
  const csv = toCsv(tbl);
  assert.ok(csv.includes('Trạng thái'));
  const cycTbl = formatCycleTable(solveThermoCycle(carnot));
  assert.equal(cycTbl.rows.length, 5);
  assert.equal(toTable('T', [{ key: 'a', label: 'A' }], [{ a: 1 }]).kind, 'ThermoTable');
});
