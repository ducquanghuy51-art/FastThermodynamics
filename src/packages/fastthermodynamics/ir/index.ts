import { VERSION } from '../core/config.js';
import { THERMO_CONSTANTS, kelvinToCelsius } from '../core/constants.js';
import { solveThermoCycle, solveThermoProcess } from '../compute/thermodynamics.js';
import { FastThermodynamicsError } from '../errors/index.js';
import { deepFreeze } from '../internal/utils/freeze.js';
import { resolveTheme } from '../themes/index.js';
import type {
  Bounds2D,
  ConnectedVesselsInput,
  ConnectedVesselsResult,
  CycleSolutionResult,
  GasState,
  HeatEngineResult,
  HitTestResult,
  LatexLabel,
  MercuryTubeInput,
  MercuryTubeResult,
  PhaseTransitionResult,
  PistonEquilibriumInput,
  PistonEquilibriumResult,
  Point2D,
  Primitive,
  ProcessSolutionResult,
  SceneBuilderOptions,
  SceneIR,
  SceneLayer,
  ThemeId,
  ThermoCycle,
  ThermoProcess,
  Viewport,
  ViewportPadding,
} from '../types/index.js';

const DEFAULT_PADDING: ViewportPadding = { top: 38, right: 32, bottom: 48, left: 62 };

/**
 * Compute clean human-readable axis ticks between min and max.
 */
export function niceTicks(min: number, max: number, count = 5): readonly number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || count < 2) {
    return deepFreeze([0, 1]);
  }
  if (Math.abs(max - min) < 1e-12) {
    return deepFreeze([min]);
  }
  const range = max - min;
  const roughStep = range / (count - 1);
  const mag = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const norm = roughStep / mag;
  let niceStep: number;
  if (norm <= 1.5) niceStep = 1 * mag;
  else if (norm <= 3) niceStep = 2 * mag;
  else if (norm <= 7) niceStep = 5 * mag;
  else niceStep = 10 * mag;

  const start = Math.ceil(min / niceStep) * niceStep;
  const ticks: number[] = [];
  for (let v = start; v <= max + niceStep * 1e-6; v += niceStep) {
    const clean = Math.abs(v) < niceStep * 1e-9 ? 0 : Number(v.toPrecision(6));
    ticks.push(clean);
  }
  return deepFreeze(ticks);
}

/**
 * Fit world bounds into pixel viewport with padding.
 */
export function fitViewport(
  bounds: Bounds2D,
  options?: { readonly width?: number | undefined; readonly height?: number | undefined; readonly padding?: Partial<ViewportPadding> | undefined },
): Viewport {
  const width = options?.width ?? 560;
  const height = options?.height ?? 360;
  const padding: ViewportPadding = {
    top: options?.padding?.top ?? DEFAULT_PADDING.top,
    right: options?.padding?.right ?? DEFAULT_PADDING.right,
    bottom: options?.padding?.bottom ?? DEFAULT_PADDING.bottom,
    left: options?.padding?.left ?? DEFAULT_PADDING.left,
  };
  const plotW = Math.max(10, width - padding.left - padding.right);
  const plotH = Math.max(10, height - padding.top - padding.bottom);
  const dx = Math.max(1e-12, bounds.x[1] - bounds.x[0]);
  const dy = Math.max(1e-12, bounds.y[1] - bounds.y[0]);

  return deepFreeze({
    bounds,
    width,
    height,
    padding,
    scaleX: plotW / dx,
    scaleY: plotH / dy,
  });
}

/**
 * Transform a world point [x, y] into SVG/Canvas pixel coordinates [px, py].
 */
export function toViewportPoint(pt: Point2D, viewport: Viewport): Point2D {
  const px = viewport.padding.left + (pt[0] - viewport.bounds.x[0]) * viewport.scaleX;
  const py = viewport.height - viewport.padding.bottom - (pt[1] - viewport.bounds.y[0]) * viewport.scaleY;
  return [px, py] as const;
}

function formatTickLabel(v: number): string {
  const abs = Math.abs(v);
  if (abs === 0) return '0';
  if (abs >= 1e5 || abs < 1e-2) return v.toExponential(1);
  return Number(v.toFixed(2)).toString();
}

/**
 * Build standard coordinate axes + optional grid layer for a Viewport.
 */
export function axesLayer(
  viewport: Viewport,
  themeId: ThemeId = 'sgk-vietnam',
  options?: {
    readonly grid?: boolean | undefined;
    readonly xLabel?: string | undefined;
    readonly yLabel?: string | undefined;
    readonly xLatex?: string | undefined;
    readonly yLatex?: string | undefined;
  },
): SceneLayer {
  const theme = resolveTheme(themeId);
  const primitives: Primitive[] = [];
  const xTicks = niceTicks(viewport.bounds.x[0], viewport.bounds.x[1], 5);
  const yTicks = niceTicks(viewport.bounds.y[0], viewport.bounds.y[1], 5);
  const showGrid = options?.grid ?? true;

  if (showGrid) {
    for (const xt of xTicks) {
      primitives.push({
        kind: 'line',
        id: `grid_x_${xt}`,
        from: [xt, viewport.bounds.y[0]],
        to: [xt, viewport.bounds.y[1]],
        stroke: { color: theme.slots.grid, width: 1, dash: [3, 3] },
      });
    }
    for (const yt of yTicks) {
      primitives.push({
        kind: 'line',
        id: `grid_y_${yt}`,
        from: [viewport.bounds.x[0], yt],
        to: [viewport.bounds.x[1], yt],
        stroke: { color: theme.slots.grid, width: 1, dash: [3, 3] },
      });
    }
  }

  // X and Y axes with arrows
  primitives.push({
    kind: 'line',
    id: 'axis_x',
    from: [viewport.bounds.x[0], viewport.bounds.y[0]],
    to: [viewport.bounds.x[1], viewport.bounds.y[0]],
    stroke: { color: theme.slots.axis, width: 1.6 },
    arrowEnd: true,
  });
  primitives.push({
    kind: 'line',
    id: 'axis_y',
    from: [viewport.bounds.x[0], viewport.bounds.y[0]],
    to: [viewport.bounds.x[0], viewport.bounds.y[1]],
    stroke: { color: theme.slots.axis, width: 1.6 },
    arrowEnd: true,
  });

  // Tick labels in screen space for exact positioning
  for (const xt of xTicks) {
    const [sx, sy] = toViewportPoint([xt, viewport.bounds.y[0]], viewport);
    primitives.push({
      kind: 'line',
      id: `tick_x_${xt}`,
      from: [sx, sy - 3],
      to: [sx, sy + 4],
      stroke: { color: theme.slots.axis, width: 1.2 },
      coordSpace: 'screen',
    });
    primitives.push({
      kind: 'text',
      id: `tick_xlbl_${xt}`,
      at: [sx, sy + 16],
      text: formatTickLabel(xt),
      color: theme.slots.muted,
      fontSize: 10.5,
      align: 'middle',
      baseline: 'middle',
      coordSpace: 'screen',
    });
  }

  for (const yt of yTicks) {
    const [sx, sy] = toViewportPoint([viewport.bounds.x[0], yt], viewport);
    primitives.push({
      kind: 'line',
      id: `tick_y_${yt}`,
      from: [sx - 4, sy],
      to: [sx + 3, sy],
      stroke: { color: theme.slots.axis, width: 1.2 },
      coordSpace: 'screen',
    });
    primitives.push({
      kind: 'text',
      id: `tick_ylbl_${yt}`,
      at: [sx - 8, sy],
      text: formatTickLabel(yt),
      color: theme.slots.muted,
      fontSize: 10.5,
      align: 'end',
      baseline: 'middle',
      coordSpace: 'screen',
    });
  }

  if (options?.xLabel) {
    primitives.push({
      kind: 'text',
      id: 'axis_x_label',
      at: [viewport.width - viewport.padding.right, viewport.height - 14],
      text: options.xLabel,
      latex: options.xLatex,
      color: theme.slots.ink,
      fontSize: 12,
      fontWeight: 'semibold',
      align: 'end',
      baseline: 'middle',
      coordSpace: 'screen',
    });
  }

  if (options?.yLabel) {
    primitives.push({
      kind: 'text',
      id: 'axis_y_label',
      at: [viewport.padding.left + 8, viewport.padding.top - 14],
      text: options.yLabel,
      latex: options.yLatex,
      color: theme.slots.ink,
      fontSize: 12,
      fontWeight: 'semibold',
      align: 'start',
      baseline: 'middle',
      coordSpace: 'screen',
    });
  }

  return deepFreeze({
    id: 'axes',
    label: 'Hệ trục & Lưới tọa độ',
    visible: true,
    primitives,
  });
}

/**
 * Build a clean legend layer positioned in screen coordinates.
 */
export function legendLayer(
  items: readonly { readonly label: string; readonly color: string; readonly dash?: readonly number[] | undefined }[],
  viewport: Viewport,
  themeId: ThemeId = 'sgk-vietnam',
): SceneLayer {
  const theme = resolveTheme(themeId);
  const primitives: Primitive[] = [];
  const boxWidth = 172;
  const rowH = 18;
  const boxHeight = Math.max(24, items.length * rowH + 12);
  const x0 = viewport.width - viewport.padding.right - boxWidth - 6;
  const y0 = viewport.padding.top + 6;

  primitives.push({
    kind: 'rect',
    id: 'legend_bg',
    x: x0,
    y: y0,
    width: boxWidth,
    height: boxHeight,
    rx: 6,
    fill: { color: theme.slots.canvas, opacity: 0.9 },
    stroke: { color: theme.slots.grid, width: 1 },
    coordSpace: 'screen',
  });

  items.forEach((item, idx) => {
    const cy = y0 + 14 + idx * rowH;
    primitives.push({
      kind: 'line',
      id: `legend_swatch_${idx}`,
      from: [x0 + 10, cy],
      to: [x0 + 28, cy],
      stroke: { color: item.color, width: 2.4, dash: item.dash },
      coordSpace: 'screen',
    });
    primitives.push({
      kind: 'text',
      id: `legend_text_${idx}`,
      at: [x0 + 35, cy],
      text: item.label,
      color: theme.slots.ink,
      fontSize: 11,
      align: 'start',
      baseline: 'middle',
      coordSpace: 'screen',
    });
  });

  return deepFreeze({
    id: 'legend',
    label: 'Chú giải',
    visible: true,
    primitives,
  });
}

/**
 * Extract all KaTeX/LaTeX labels from a SceneIR with both world and screen coordinates.
 */
export function getSceneLatexLabels(scene: SceneIR): readonly LatexLabel[] {
  return scene.latexLabels;
}

/**
 * Hit-test a screen point [sx, sy] against scene primitives.
 */
export function hitTestScene(scene: SceneIR, screenPoint: Point2D, tolerance = 10): HitTestResult {
  const [px, py] = screenPoint;
  let bestDist = Infinity;
  let bestPrim: string | undefined;
  let bestLayer: string | undefined;

  for (const layer of scene.layers) {
    if (layer.visible === false) continue;
    for (const prim of layer.primitives) {
      let d = Infinity;
      if (prim.kind === 'circle') {
        const [cx, cy] =
          prim.coordSpace === 'screen'
            ? [prim.cx, prim.cy]
            : toViewportPoint([prim.cx, prim.cy], scene.viewport);
        d = Math.max(0, Math.hypot(px - cx, py - cy) - prim.r);
      } else if (prim.kind === 'text') {
        const [tx, ty] =
          prim.coordSpace === 'screen' ? prim.at : toViewportPoint(prim.at, scene.viewport);
        d = Math.hypot(px - tx, py - ty);
      } else if (prim.kind === 'rect') {
        const [rx, ry] =
          prim.coordSpace === 'screen'
            ? [prim.x, prim.y]
            : toViewportPoint([prim.x, prim.y], scene.viewport);
        const inside = px >= rx && px <= rx + prim.width && py >= ry && py <= ry + prim.height;
        d = inside ? 0 : Math.min(Math.abs(px - rx), Math.abs(py - ry));
      } else if (prim.kind === 'polyline') {
        for (const pt of prim.points) {
          const [sx, sy] = prim.coordSpace === 'screen' ? pt : toViewportPoint(pt, scene.viewport);
          const dist = Math.hypot(px - sx, py - sy);
          if (dist < d) d = dist;
        }
      }
      if (d < bestDist) {
        bestDist = d;
        bestPrim = prim.id;
        bestLayer = layer.id;
      }
    }
  }

  if (bestDist <= tolerance && bestPrim !== undefined && bestLayer !== undefined) {
    return deepFreeze({
      hit: true,
      primitiveId: bestPrim,
      layerId: bestLayer,
      distance: bestDist,
    });
  }
  return deepFreeze({ hit: false });
}

function collectLatexLabels(layers: readonly SceneLayer[], viewport: Viewport): readonly LatexLabel[] {
  const labels: LatexLabel[] = [];
  for (const layer of layers) {
    for (const prim of layer.primitives) {
      if (prim.kind === 'text' && prim.latex) {
        const screenAt = prim.coordSpace === 'screen' ? prim.at : toViewportPoint(prim.at, viewport);
        labels.push({
          id: prim.id,
          layerId: layer.id,
          at: prim.at,
          screenAt,
          text: prim.text,
          latex: prim.latex,
        });
      }
    }
  }
  return deepFreeze(labels);
}

/**
 * Assemble an immutable SceneIR directly from layers and options.
 */
export function buildScene(
  layers: readonly SceneLayer[],
  options?: {
    readonly width?: number | undefined;
    readonly height?: number | undefined;
    readonly theme?: ThemeId | undefined;
    readonly bounds?: Bounds2D | undefined;
    readonly padding?: Partial<ViewportPadding> | undefined;
    readonly title?: string | undefined;
  },
): SceneIR {
  const width = options?.width ?? 560;
  const height = options?.height ?? 360;
  const theme = options?.theme ?? 'sgk-vietnam';
  const bounds: Bounds2D = options?.bounds ?? { x: [0, 10], y: [0, 10] };
  const viewport = fitViewport(bounds, { width, height, padding: options?.padding });
  const frozenLayers = deepFreeze(layers);
  const latexLabels = collectLatexLabels(frozenLayers, viewport);

  return deepFreeze({
    kind: 'SceneIR' as const,
    version: VERSION,
    width,
    height,
    theme,
    viewport,
    layers: frozenLayers,
    latexLabels,
    title: options?.title,
  });
}

export interface SceneBuilder {
  setViewport(bounds: Bounds2D): SceneBuilder;
  addLayer(layer: SceneLayer): SceneBuilder;
  addLine(spec: Omit<Extract<Primitive, { kind: 'line' }>, 'kind'>): SceneBuilder;
  addPolyline(spec: Omit<Extract<Primitive, { kind: 'polyline' }>, 'kind'>): SceneBuilder;
  addPolygon(spec: Omit<Extract<Primitive, { kind: 'polygon' }>, 'kind'>): SceneBuilder;
  addRect(spec: Omit<Extract<Primitive, { kind: 'rect' }>, 'kind'>): SceneBuilder;
  addCircle(spec: Omit<Extract<Primitive, { kind: 'circle' }>, 'kind'>): SceneBuilder;
  addText(spec: Omit<Extract<Primitive, { kind: 'text' }>, 'kind'>): SceneBuilder;
  build(): SceneIR;
}

/**
 * Fluent SceneIR builder matching guide-003 §5.2 & §7.1.
 */
export function createSceneBuilder(options?: SceneBuilderOptions): SceneBuilder {
  const width = options?.width ?? 560;
  const height = options?.height ?? 360;
  const theme = options?.theme ?? 'sgk-vietnam';
  const showAxes = options?.showAxes ?? false;
  const showGrid = options?.grid ?? true;
  let bounds: Bounds2D = { x: [0, 10], y: [0, 10] };
  const extraLayers: SceneLayer[] = [];
  const defaultPrimitives: Primitive[] = [];

  const builder: SceneBuilder = {
    setViewport(b: Bounds2D) {
      bounds = b;
      return builder;
    },
    addLayer(layer: SceneLayer) {
      extraLayers.push(layer);
      return builder;
    },
    addLine(spec) {
      defaultPrimitives.push({ kind: 'line', ...spec });
      return builder;
    },
    addPolyline(spec) {
      defaultPrimitives.push({ kind: 'polyline', ...spec });
      return builder;
    },
    addPolygon(spec) {
      defaultPrimitives.push({ kind: 'polygon', ...spec });
      return builder;
    },
    addRect(spec) {
      defaultPrimitives.push({ kind: 'rect', ...spec });
      return builder;
    },
    addCircle(spec) {
      defaultPrimitives.push({ kind: 'circle', ...spec });
      return builder;
    },
    addText(spec) {
      defaultPrimitives.push({ kind: 'text', ...spec });
      return builder;
    },
    build(): SceneIR {
      const vp = fitViewport(bounds, { width, height, padding: options?.padding });
      const allLayers: SceneLayer[] = [];
      if (showAxes) {
        allLayers.push(
          axesLayer(vp, theme, {
            grid: showGrid,
            xLabel: options?.xLabel,
            yLabel: options?.yLabel,
          }),
        );
      }
      allLayers.push(...extraLayers);
      if (defaultPrimitives.length > 0) {
        allLayers.push({
          id: 'main',
          label: 'Đối tượng chính',
          visible: true,
          primitives: [...defaultPrimitives],
        });
      }
      return buildScene(allLayers, {
        width,
        height,
        theme,
        bounds,
        padding: options?.padding,
        title: options?.title,
      });
    },
  };

  return builder;
}

// ---------------------------------------------------------------------------
// Domain-Specific Multi-Layer SceneIR Builders
// ---------------------------------------------------------------------------

function sampleProcessCurve(
  proc: ThermoProcess,
  plane: 'pV' | 'pT' | 'VT',
  samples = 48,
): Point2D[] {
  const { from, to, processType } = proc;
  const gamma = (from.i + 2) / from.i;
  const pts: Point2D[] = [];

  for (let k = 0; k <= samples; k++) {
    const t = k / samples;
    let p: number;
    let V: number;
    let T: number;

    if (processType === 'isochoric') {
      V = from.V;
      T = from.T + t * (to.T - from.T);
      p = from.p + t * (to.p - from.p);
    } else if (processType === 'isobaric') {
      p = from.p;
      V = from.V + t * (to.V - from.V);
      T = from.T + t * (to.T - from.T);
    } else if (processType === 'isothermal') {
      T = from.T;
      V = from.V + t * (to.V - from.V);
      p = (from.p * from.V) / V;
    } else if (processType === 'adiabatic' || processType === 'polytropic') {
      const idx = processType === 'adiabatic' ? gamma : (proc.polytropicIndex ?? gamma);
      V = from.V + t * (to.V - from.V);
      p = from.p * Math.pow(from.V / V, idx);
      T = (p * V) / (from.n * THERMO_CONSTANTS.R);
    } else {
      // linear on p-V
      V = from.V + t * (to.V - from.V);
      p = from.p + t * (to.p - from.p);
      T = (p * V) / (from.n * THERMO_CONSTANTS.R);
    }

    if (plane === 'pV') {
      pts.push([V * 1000, p / 1000]); // L, kPa
    } else if (plane === 'pT') {
      pts.push([T, p / 1000]); // K, kPa
    } else {
      pts.push([T, V * 1000]); // K, L
    }
  }
  return pts;
}

/**
 * Build a multi-layer thermodynamic state diagram (p-V, p-T, or V-T) for a process or cycle.
 */
export function buildStateDiagramScene(
  input: ThermoProcess | ThermoCycle | ProcessSolutionResult | CycleSolutionResult,
  options?: {
    readonly plane?: 'pV' | 'pT' | 'VT' | undefined;
    readonly width?: number | undefined;
    readonly height?: number | undefined;
    readonly theme?: ThemeId | undefined;
    readonly showWorkArea?: boolean | undefined;
    readonly showIsotherms?: boolean | undefined;
    readonly title?: string | undefined;
  },
): SceneIR {
  const plane = options?.plane ?? 'pV';
  const width = options?.width ?? 560;
  const height = options?.height ?? 360;
  const themeId = options?.theme ?? 'sgk-vietnam';
  const theme = resolveTheme(themeId);

  let processes: readonly ThermoProcess[];
  let states: readonly GasState[];
  let workSummaryLabel = '';
  let cycleSolution: CycleSolutionResult | undefined;
  let procSolution: ProcessSolutionResult | undefined;

  if (input.kind === 'ThermoProcess') {
    processes = [input];
    states = [input.from, input.to];
    procSolution = solveThermoProcess(input);
    workSummaryLabel = `A = ${(procSolution.workByGas / 1000).toFixed(2)} kJ`;
  } else if (input.kind === 'ProcessSolutionResult') {
    processes = [input.process];
    states = [input.process.from, input.process.to];
    procSolution = input;
    workSummaryLabel = `A = ${(input.workByGas / 1000).toFixed(2)} kJ`;
  } else if (input.kind === 'ThermoCycle') {
    processes = input.processes;
    states = input.states;
    cycleSolution = solveThermoCycle(input);
    workSummaryLabel = `A = ${(cycleSolution.totalWorkByGas / 1000).toFixed(2)} kJ, η = ${(cycleSolution.efficiency * 100).toFixed(1)}%`;
  } else if (input.kind === 'CycleSolutionResult') {
    processes = input.cycle.processes;
    states = input.cycle.states;
    cycleSolution = input;
    workSummaryLabel = `A = ${(input.totalWorkByGas / 1000).toFixed(2)} kJ, η = ${(input.efficiency * 100).toFixed(1)}%`;
  } else {
    throw new FastThermodynamicsError('WRONG_KIND', 'buildStateDiagramScene', 'Expected ThermoProcess or ThermoCycle.');
  }

  const curves = processes.map((proc) => sampleProcessCurve(proc, plane, 48));
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const pts of curves) {
    for (const [x, y] of pts) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  const padX = Math.max((maxX - minX) * 0.22, maxX * 0.15, 1);
  const padY = Math.max((maxY - minY) * 0.22, maxY * 0.15, 1);
  const bounds: Bounds2D = {
    x: [Math.max(0, minX - padX * 0.6), maxX + padX],
    y: [Math.max(0, minY - padY * 0.6), maxY + padY],
  };

  const vp = fitViewport(bounds, { width, height });
  const layers: SceneLayer[] = [];

  const axisLabels =
    plane === 'pV'
      ? { xLabel: 'V (L)', yLabel: 'p (kPa)', xLatex: 'V\\,(\\text{L})', yLatex: 'p\\,(\\text{kPa})' }
      : plane === 'pT'
        ? { xLabel: 'T (K)', yLabel: 'p (kPa)', xLatex: 'T\\,(\\text{K})', yLatex: 'p\\,(\\text{kPa})' }
        : { xLabel: 'T (K)', yLabel: 'V (L)', xLatex: 'T\\,(\\text{K})', yLatex: 'V\\,(\\text{L})' };

  layers.push(axesLayer(vp, themeId, { grid: true, ...axisLabels }));

  // Optional reference isotherms on p-V plane
  if (plane === 'pV' && (options?.showIsotherms ?? true)) {
    const uniqueTemps = Array.from(new Set(states.map((s) => Math.round(s.T))))
      .sort((a, b) => b - a)
      .slice(0, 3);
    const isoPrims: Primitive[] = [];
    const nRef = states[0]!.n;
    const stateScreenPts = states.map((s) => toViewportPoint([s.V * 1000, s.p / 1000], vp));
    const placedLabelYs: number[] = [];
    const plotTop = vp.padding.top + 14;
    const plotBottom = vp.height - vp.padding.bottom - 10;

    uniqueTemps.forEach((T, idx) => {
      const isoPts: Point2D[] = [];
      const vStart = Math.max(bounds.x[0] + 0.05 * (bounds.x[1] - bounds.x[0]), 0.1);
      const vEnd = bounds.x[1] * 0.96;
      for (let k = 0; k <= 36; k++) {
        const vL = vStart + (k / 36) * (vEnd - vStart);
        const pKpa = (nRef * THERMO_CONSTANTS.R * T) / (vL * 1e-3) / 1000;
        if (pKpa >= bounds.y[0] && pKpa <= bounds.y[1]) {
          isoPts.push([vL, pKpa]);
        }
      }
      if (isoPts.length >= 2) {
        isoPrims.push({
          kind: 'polyline',
          id: `isotherm_${idx}`,
          points: isoPts,
          stroke: { color: theme.slots.muted, width: 1.1, dash: [4, 4], opacity: 0.65 },
        });
        const anchorPt = isoPts[isoPts.length - 1]!;
        const [sx, rawSy] = toViewportPoint(anchorPt, vp);
        const labelX = Math.min(vp.width - vp.padding.right - 4, sx);
        let labelY = Math.max(plotTop, Math.min(plotBottom, rawSy - 6));

        // Avoid collisions with state dots/labels near the right side
        for (const [stX, stY] of stateScreenPts) {
          if (Math.abs(labelX - stX) < 56 && Math.abs(labelY - stY) < 16) {
            labelY = stY - 18;
          }
        }
        // Guarantee vertical separation between isotherm labels
        for (const prevY of placedLabelYs) {
          if (Math.abs(labelY - prevY) < 15) {
            labelY = prevY + 15;
          }
        }
        labelY = Math.max(plotTop, Math.min(plotBottom, labelY));
        placedLabelYs.push(labelY);

        isoPrims.push({
          kind: 'text',
          id: `isotherm_lbl_${idx}`,
          at: [labelX, labelY],
          text: `T=${T}K`,
          latex: `T=${T}\\,\\text{K}`,
          color: theme.slots.muted,
          fontSize: 9.5,
          align: 'end',
          baseline: 'middle',
          coordSpace: 'screen',
        });
      }
    });
    if (isoPrims.length > 0) {
      layers.push({ id: 'reference-isotherms', label: 'Đường đẳng nhiệt tham chiếu', visible: true, primitives: isoPrims });
    }
  }

  // Work area shading on p-V
  if (plane === 'pV' && (options?.showWorkArea ?? true)) {
    const workPrims: Primitive[] = [];
    if (processes.length >= 2 && cycleSolution) {
      const polyPts: Point2D[] = [];
      for (const c of curves) {
        polyPts.push(...c);
      }
      workPrims.push({
        kind: 'polygon',
        id: 'cycle_work_area',
        points: polyPts,
        fill: { color: theme.slots.primary, opacity: 0.16 },
      });
    } else if (curves[0]) {
      const c = curves[0];
      const polyPts: Point2D[] = [
        [c[0]![0], bounds.y[0]],
        ...c,
        [c[c.length - 1]![0], bounds.y[0]],
      ];
      workPrims.push({
        kind: 'polygon',
        id: 'process_work_area',
        points: polyPts,
        fill: { color: theme.slots.primary, opacity: 0.16 },
      });
    }
    if (workPrims.length > 0) {
      layers.push({ id: 'work-area', label: 'Miền công A = ∫p·dV', visible: true, primitives: workPrims });
    }
  }

  // Process curves layer
  const curvePrims: Primitive[] = [];
  const legendItems: { label: string; color: string }[] = [];
  processes.forEach((proc, idx) => {
    const color = theme.slots.series[idx % theme.slots.series.length] ?? theme.slots.primary;
    const pts = curves[idx]!;
    curvePrims.push({
      kind: 'polyline',
      id: `proc_${proc.id}`,
      points: pts,
      stroke: { color, width: 2.5 },
      arrowMid: true,
    });
    legendItems.push({
      label: proc.label ?? `${idx + 1}→${idx + 2} (${proc.processType})`,
      color,
    });
  });

  // Heat reversal marker if linear process has one
  if (procSolution?.heatReversalPoint && plane === 'pV') {
    const rev = procSolution.heatReversalPoint;
    curvePrims.push({
      kind: 'circle',
      id: 'heat_reversal_pt',
      cx: rev.V * 1000,
      cy: rev.p / 1000,
      r: 5,
      fill: { color: theme.slots.highlight },
      stroke: { color: theme.slots.canvas, width: 1.5 },
    });
    curvePrims.push({
      kind: 'text',
      id: 'heat_reversal_lbl',
      at: [rev.V * 1000, rev.p / 1000],
      text: 'Đổi dấu Q',
      latex: 'dQ=0',
      color: theme.slots.highlight,
      fontSize: 10.5,
      fontWeight: 'semibold',
      align: 'start',
      baseline: 'bottom',
    });
  }

  layers.push({ id: 'curves', label: 'Đường biểu diễn quá trình', visible: true, primitives: curvePrims });

  // State markers layer
  const statePrims: Primitive[] = [];
  states.forEach((st, idx) => {
    const coord: Point2D =
      plane === 'pV'
        ? [st.V * 1000, st.p / 1000]
        : plane === 'pT'
          ? [st.T, st.p / 1000]
          : [st.T, st.V * 1000];
    statePrims.push({
      kind: 'circle',
      id: `state_${st.id}`,
      cx: coord[0],
      cy: coord[1],
      r: 4.5,
      fill: { color: theme.slots.canvas },
      stroke: { color: theme.slots.ink, width: 2 },
    });
    const [sx, sy] = toViewportPoint(coord, vp);
    const lbl = st.label ?? `${idx + 1}`;
    statePrims.push({
      kind: 'text',
      id: `state_lbl_${st.id}`,
      at: [sx + 8, sy - 9],
      text: `(${lbl})`,
      latex: `(${lbl})`,
      color: theme.slots.ink,
      fontSize: 11.5,
      fontWeight: 'bold',
      align: 'start',
      baseline: 'middle',
      coordSpace: 'screen',
    });
  });

  if (workSummaryLabel) {
    statePrims.push({
      kind: 'text',
      id: 'summary_badge',
      at: [vp.padding.left + 10, vp.padding.top + 14],
      text: workSummaryLabel,
      latex: cycleSolution
        ? `A = ${(cycleSolution.totalWorkByGas / 1000).toFixed(2)}\\,\\text{kJ},\\; \\eta = ${(cycleSolution.efficiency * 100).toFixed(1)}\\%`
        : `A = ${((procSolution?.workByGas ?? 0) / 1000).toFixed(2)}\\,\\text{kJ}`,
      color: theme.slots.primary,
      fontSize: 11.5,
      fontWeight: 'semibold',
      align: 'start',
      baseline: 'middle',
      coordSpace: 'screen',
    });
  }

  layers.push({ id: 'states', label: 'Trạng thái & Nhãn KaTeX', visible: true, primitives: statePrims });
  layers.push(legendLayer(legendItems.slice(0, 4), vp, themeId));

  return buildScene(layers, {
    width,
    height,
    theme: themeId,
    bounds,
    title: options?.title ?? `Giản đồ trạng thái ${plane}`,
  });
}

/**
 * Shorthand builder for p-V state diagram with shaded work area.
 */
export function buildPVDiagramScene(
  input: ThermoProcess | ThermoCycle | ProcessSolutionResult | CycleSolutionResult,
  options?: {
    readonly width?: number | undefined;
    readonly height?: number | undefined;
    readonly theme?: ThemeId | undefined;
    readonly showWorkArea?: boolean | undefined;
    readonly showIsotherms?: boolean | undefined;
    readonly title?: string | undefined;
  },
): SceneIR {
  return buildStateDiagramScene(input, { ...options, plane: 'pV' });
}

/**
 * Schematic cylinder + movable piston diagram comparing initial and final states.
 */
export function buildPistonScene(
  params: {
    readonly initial: GasState;
    readonly final?: GasState | undefined;
    readonly equilibrium?: PistonEquilibriumResult | undefined;
    readonly input?: PistonEquilibriumInput | undefined;
  },
  options?: { readonly width?: number | undefined; readonly height?: number | undefined; readonly theme?: ThemeId | undefined },
): SceneIR {
  const width = options?.width ?? 560;
  const height = options?.height ?? 320;
  const themeId = options?.theme ?? 'sgk-vietnam';
  const theme = resolveTheme(themeId);

  const statesToDraw = params.final ? [params.initial, params.final] : [params.initial];
  const maxV = Math.max(...statesToDraw.map((s) => s.V));
  const layers: SceneLayer[] = [];

  const cylPrims: Primitive[] = [];
  const labelPrims: Primitive[] = [];

  statesToDraw.forEach((st, idx) => {
    const cx = statesToDraw.length === 1 ? width / 2 : idx === 0 ? width * 0.28 : width * 0.72;
    const cylW = 136;
    const cylH = 190;
    const x0 = cx - cylW / 2;
    const yBottom = height - 48;
    const yTop = yBottom - cylH;
    const fillRatio = 0.28 + 0.56 * (st.V / maxV);
    const gasH = cylH * fillRatio;
    const pistonY = yBottom - gasH;

    // Gas fill
    cylPrims.push({
      kind: 'rect',
      id: `gas_chamber_${idx}`,
      x: x0 + 4,
      y: pistonY,
      width: cylW - 8,
      height: gasH - 2,
      fill: { color: idx === 0 ? theme.slots.primary : theme.slots.secondary, opacity: 0.2 },
      coordSpace: 'screen',
    });

    // Cylinder U-walls (open top)
    cylPrims.push({
      kind: 'polyline',
      id: `cyl_wall_${idx}`,
      points: [
        [x0, yTop],
        [x0, yBottom],
        [x0 + cylW, yBottom],
        [x0 + cylW, yTop],
      ],
      stroke: { color: theme.slots.ink, width: 3 },
      coordSpace: 'screen',
    });

    // Piston block
    cylPrims.push({
      kind: 'rect',
      id: `piston_block_${idx}`,
      x: x0 + 3,
      y: pistonY - 14,
      width: cylW - 6,
      height: 14,
      fill: { color: theme.slots.muted, opacity: 0.85 },
      stroke: { color: theme.slots.ink, width: 1.5 },
      coordSpace: 'screen',
    });

    // Atmospheric pressure arrow downward onto piston
    cylPrims.push({
      kind: 'line',
      id: `patm_arrow_${idx}`,
      from: [cx, yTop - 16],
      to: [cx, pistonY - 18],
      stroke: { color: theme.slots.accent, width: 2 },
      arrowEnd: true,
      coordSpace: 'screen',
    });

    labelPrims.push({
      kind: 'text',
      id: `piston_title_${idx}`,
      at: [cx, yTop - 26],
      text: idx === 0 ? 'Trạng thái (1)' : 'Trạng thái (2)',
      latex: idx === 0 ? '\\text{Trạng thái }(1)' : '\\text{Trạng thái }(2)',
      color: theme.slots.ink,
      fontSize: 12.5,
      fontWeight: 'bold',
      align: 'middle',
      baseline: 'middle',
      coordSpace: 'screen',
    });

    labelPrims.push({
      kind: 'text',
      id: `piston_info_${idx}`,
      at: [cx, yBottom + 18],
      text: `p=${(st.p / 1000).toFixed(1)} kPa · V=${(st.V * 1000).toFixed(1)} L · T=${st.T.toFixed(0)} K`,
      latex: `p_${idx + 1}=${(st.p / 1000).toFixed(1)}\\,\\text{kPa},\\; V_${idx + 1}=${(st.V * 1000).toFixed(1)}\\,\\text{L}`,
      color: theme.slots.muted,
      fontSize: 10.5,
      align: 'middle',
      baseline: 'middle',
      coordSpace: 'screen',
    });
  });

  if (statesToDraw.length === 2) {
    cylPrims.push({
      kind: 'line',
      id: 'transition_arrow',
      from: [width * 0.43, height / 2],
      to: [width * 0.57, height / 2],
      stroke: { color: theme.slots.primary, width: 2.2 },
      arrowEnd: true,
      coordSpace: 'screen',
    });
  }

  layers.push({ id: 'cylinder', label: 'Xi-lanh & Pít-tông', visible: true, primitives: cylPrims });
  layers.push({ id: 'annotations', label: 'Thông số trạng thái', visible: true, primitives: labelPrims });

  return buildScene(layers, {
    width,
    height,
    theme: themeId,
    bounds: { x: [0, width], y: [0, height] },
    title: 'Sơ đồ Xi-lanh Pít-tông',
  });
}

/**
 * Connected vessels with valve K schematic (before & after opening K).
 */
export function buildConnectedVesselsScene(
  input: ConnectedVesselsInput,
  result: ConnectedVesselsResult,
  options?: { readonly width?: number | undefined; readonly height?: number | undefined; readonly theme?: ThemeId | undefined },
): SceneIR {
  const width = options?.width ?? 560;
  const height = options?.height ?? 300;
  const themeId = options?.theme ?? 'sgk-vietnam';
  const theme = resolveTheme(themeId);

  const v1 = input.vessels[0]!;
  const v2 = input.vessels[1]!;

  const vesselPrims: Primitive[] = [
    // Vessel 1
    {
      kind: 'rect',
      id: 'vessel_1',
      x: 56,
      y: 78,
      width: 164,
      height: 132,
      rx: 12,
      fill: { color: theme.slots.primary, opacity: 0.16 },
      stroke: { color: theme.slots.primary, width: 2.2 },
      coordSpace: 'screen',
    },
    // Vessel 2
    {
      kind: 'rect',
      id: 'vessel_2',
      x: 340,
      y: 78,
      width: 164,
      height: 132,
      rx: 12,
      fill: { color: theme.slots.secondary, opacity: 0.16 },
      stroke: { color: theme.slots.secondary, width: 2.2 },
      coordSpace: 'screen',
    },
    // Connecting pipe
    {
      kind: 'rect',
      id: 'pipe',
      x: 220,
      y: 134,
      width: 120,
      height: 20,
      fill: { color: theme.slots.grid, opacity: 0.6 },
      stroke: { color: theme.slots.ink, width: 1.8 },
      coordSpace: 'screen',
    },
    // Valve K circle
    {
      kind: 'circle',
      id: 'valve_k',
      cx: 280,
      cy: 144,
      r: 15,
      fill: { color: theme.slots.canvas },
      stroke: { color: theme.slots.highlight, width: 2.5 },
      coordSpace: 'screen',
    },
  ];

  const labelPrims: Primitive[] = [
    {
      kind: 'text',
      id: 'valve_label',
      at: [280, 144],
      text: 'K',
      latex: 'K',
      color: theme.slots.highlight,
      fontSize: 13,
      fontWeight: 'bold',
      align: 'middle',
      baseline: 'middle',
      coordSpace: 'screen',
    },
    {
      kind: 'text',
      id: 'v1_title',
      at: [138, 114],
      text: 'Bình 1',
      color: theme.slots.ink,
      fontSize: 13,
      fontWeight: 'bold',
      align: 'middle',
      baseline: 'middle',
      coordSpace: 'screen',
    },
    {
      kind: 'text',
      id: 'v1_data',
      at: [138, 148],
      text: `p₁=${(v1.p / 1000).toFixed(0)} kPa · V₁=${(v1.V * 1000).toFixed(1)} L`,
      latex: `p_1=${(v1.p / 1000).toFixed(0)}\\,\\text{kPa},\\; V_1=${(v1.V * 1000).toFixed(1)}\\,\\text{L}`,
      color: theme.slots.ink,
      fontSize: 10.5,
      align: 'middle',
      baseline: 'middle',
      coordSpace: 'screen',
    },
    {
      kind: 'text',
      id: 'v1_temp',
      at: [138, 170],
      text: `T₁=${v1.T.toFixed(0)} K`,
      color: theme.slots.muted,
      fontSize: 10.5,
      align: 'middle',
      baseline: 'middle',
      coordSpace: 'screen',
    },
    {
      kind: 'text',
      id: 'v2_title',
      at: [422, 114],
      text: 'Bình 2',
      color: theme.slots.ink,
      fontSize: 13,
      fontWeight: 'bold',
      align: 'middle',
      baseline: 'middle',
      coordSpace: 'screen',
    },
    {
      kind: 'text',
      id: 'v2_data',
      at: [422, 148],
      text: `p₂=${(v2.p / 1000).toFixed(0)} kPa · V₂=${(v2.V * 1000).toFixed(1)} L`,
      latex: `p_2=${(v2.p / 1000).toFixed(0)}\\,\\text{kPa},\\; V_2=${(v2.V * 1000).toFixed(1)}\\,\\text{L}`,
      color: theme.slots.ink,
      fontSize: 10.5,
      align: 'middle',
      baseline: 'middle',
      coordSpace: 'screen',
    },
    {
      kind: 'text',
      id: 'v2_temp',
      at: [422, 170],
      text: `T₂=${v2.T.toFixed(0)} K`,
      color: theme.slots.muted,
      fontSize: 10.5,
      align: 'middle',
      baseline: 'middle',
      coordSpace: 'screen',
    },
    {
      kind: 'text',
      id: 'eq_result',
      at: [280, 250],
      text: `Sau khi mở khóa K: p = ${(result.finalPressure / 1000).toFixed(2)} kPa · T = ${result.finalTemperature.toFixed(1)} K · V = ${(result.totalVolume * 1000).toFixed(1)} L`,
      latex: `p_{\\text{cb}}=${(result.finalPressure / 1000).toFixed(2)}\\,\\text{kPa},\\; T_{\\text{cb}}=${result.finalTemperature.toFixed(1)}\\,\\text{K}`,
      color: theme.slots.accent,
      fontSize: 12,
      fontWeight: 'semibold',
      align: 'middle',
      baseline: 'middle',
      coordSpace: 'screen',
    },
  ];

  return buildScene(
    [
      { id: 'vessels', label: 'Bình thông nhau & Khóa K', visible: true, primitives: vesselPrims },
      { id: 'labels', label: 'Trạng thái trước & sau mở K', visible: true, primitives: labelPrims },
    ],
    { width, height, theme: themeId, bounds: { x: [0, width], y: [0, height] }, title: 'Bình thông nhau có khóa K' },
  );
}

/**
 * Capillary mercury tube diagram comparing initial and final positions.
 */
export function buildMercuryTubeScene(
  input: MercuryTubeInput,
  result: MercuryTubeResult,
  options?: { readonly width?: number | undefined; readonly height?: number | undefined; readonly theme?: ThemeId | undefined },
): SceneIR {
  const width = options?.width ?? 560;
  const height = options?.height ?? 300;
  const themeId = options?.theme ?? 'sgk-vietnam';
  const theme = resolveTheme(themeId);

  const maxLen = Math.max(result.initialGasLength, result.finalGasLength) + input.mercuryLength * 1.4;
  const scale = 170 / maxLen;
  const tubePrims: Primitive[] = [];
  const lblPrims: Primitive[] = [];

  const drawVerticalTube = (cx: number, gasLen: number, ori: string, idx: number, pVal: number) => {
    const tubeW = 30;
    const x0 = cx - tubeW / 2;
    const totalH = 195;
    const yTop = 58;
    const yBot = yTop + totalH;
    const gPx = gasLen * scale;
    const hPx = input.mercuryLength * scale;

    if (ori === 'downward') {
      // Closed at top, open at bottom
      tubePrims.push({
        kind: 'rect',
        id: `gas_${idx}`,
        x: x0 + 2,
        y: yTop + 2,
        width: tubeW - 4,
        height: gPx,
        fill: { color: theme.slots.primary, opacity: 0.22 },
        coordSpace: 'screen',
      });
      tubePrims.push({
        kind: 'rect',
        id: `hg_${idx}`,
        x: x0 + 2,
        y: yTop + 2 + gPx,
        width: tubeW - 4,
        height: hPx,
        fill: { color: theme.slots.muted, opacity: 0.9 },
        coordSpace: 'screen',
      });
      tubePrims.push({
        kind: 'polyline',
        id: `glass_${idx}`,
        points: [
          [x0, yBot],
          [x0, yTop],
          [x0 + tubeW, yTop],
          [x0 + tubeW, yBot],
        ],
        stroke: { color: theme.slots.ink, width: 2.2 },
        coordSpace: 'screen',
      });
    } else {
      // Closed at bottom, open at top
      tubePrims.push({
        kind: 'rect',
        id: `gas_${idx}`,
        x: x0 + 2,
        y: yBot - 2 - gPx,
        width: tubeW - 4,
        height: gPx,
        fill: { color: theme.slots.primary, opacity: 0.22 },
        coordSpace: 'screen',
      });
      tubePrims.push({
        kind: 'rect',
        id: `hg_${idx}`,
        x: x0 + 2,
        y: yBot - 2 - gPx - hPx,
        width: tubeW - 4,
        height: hPx,
        fill: { color: theme.slots.muted, opacity: 0.9 },
        coordSpace: 'screen',
      });
      tubePrims.push({
        kind: 'polyline',
        id: `glass_${idx}`,
        points: [
          [x0, yTop],
          [x0, yBot],
          [x0 + tubeW, yBot],
          [x0 + tubeW, yTop],
        ],
        stroke: { color: theme.slots.ink, width: 2.2 },
        coordSpace: 'screen',
      });
    }

    lblPrims.push({
      kind: 'text',
      id: `tube_title_${idx}`,
      at: [cx, 34],
      text: idx === 0 ? `Ban đầu (${ori})` : `Lúc sau (${ori})`,
      color: theme.slots.ink,
      fontSize: 12,
      fontWeight: 'bold',
      align: 'middle',
      baseline: 'middle',
      coordSpace: 'screen',
    });
    lblPrims.push({
      kind: 'text',
      id: `tube_meta_${idx}`,
      at: [cx, yBot + 22],
      text: `l${idx + 1} = ${(gasLen * 100).toFixed(1)} cm · p${idx + 1} = ${(pVal / 1000).toFixed(1)} kPa`,
      latex: `l_${idx + 1}=${(gasLen * 100).toFixed(1)}\\,\\text{cm},\\; p_${idx + 1}=${(pVal / 1000).toFixed(1)}\\,\\text{kPa}`,
      color: theme.slots.primary,
      fontSize: 10.5,
      align: 'middle',
      baseline: 'middle',
      coordSpace: 'screen',
    });
  };

  drawVerticalTube(165, result.initialGasLength, input.initialOrientation, 0, result.initialPressure);
  drawVerticalTube(395, result.finalGasLength, input.finalOrientation, 1, result.finalPressure);

  tubePrims.push({
    kind: 'line',
    id: 'tube_arrow',
    from: [235, 155],
    to: [325, 155],
    stroke: { color: theme.slots.accent, width: 2.2 },
    arrowEnd: true,
    coordSpace: 'screen',
  });

  return buildScene(
    [
      { id: 'tubes', label: 'Ống thủy ngân Torricelli', visible: true, primitives: tubePrims },
      { id: 'labels', label: 'Chiều dài cột khí & Áp suất', visible: true, primitives: lblPrims },
    ],
    { width, height, theme: themeId, bounds: { x: [0, width], y: [0, height] }, title: 'Ống thủy ngân giam khí' },
  );
}

/**
 * Heat engine energy-flow diagram (Hot source T1 -> Working substance -> Cold sink T2, Q1, Q2, A).
 */
export function buildHeatEngineScene(
  params: {
    readonly Th: number;
    readonly Tc: number;
    readonly Qh: number;
    readonly Qc: number;
    readonly W: number;
    readonly efficiency?: number | undefined;
  } | HeatEngineResult,
  options?: { readonly width?: number | undefined; readonly height?: number | undefined; readonly theme?: ThemeId | undefined },
): SceneIR {
  const width = options?.width ?? 560;
  const height = options?.height ?? 340;
  const themeId = options?.theme ?? 'sgk-vietnam';
  const theme = resolveTheme(themeId);

  const Qh = params.Qh;
  const Qc = params.Qc;
  const W = params.W;
  const eta = params.efficiency ?? W / Qh;
  const Th = 'Th' in params ? params.Th : 600;
  const Tc = 'Tc' in params ? params.Tc : 300;

  const cx = 220;
  const reservoirs: Primitive[] = [
    // Hot reservoir
    {
      kind: 'rect',
      id: 'hot_source',
      x: cx - 105,
      y: 26,
      width: 210,
      height: 54,
      rx: 8,
      fill: { color: theme.slots.secondary, opacity: 0.18 },
      stroke: { color: theme.slots.secondary, width: 2.2 },
      coordSpace: 'screen',
    },
    // Working substance (Engine)
    {
      kind: 'circle',
      id: 'engine_core',
      cx,
      cy: 170,
      r: 42,
      fill: { color: theme.slots.primary, opacity: 0.16 },
      stroke: { color: theme.slots.primary, width: 2.4 },
      coordSpace: 'screen',
    },
    // Cold sink
    {
      kind: 'rect',
      id: 'cold_sink',
      x: cx - 105,
      y: 260,
      width: 210,
      height: 54,
      rx: 8,
      fill: { color: theme.slots.accent, opacity: 0.18 },
      stroke: { color: theme.slots.accent, width: 2.2 },
      coordSpace: 'screen',
    },
  ];

  const flows: Primitive[] = [
    // Q1 arrow down
    {
      kind: 'line',
      id: 'flow_q1',
      from: [cx, 80],
      to: [cx, 126],
      stroke: { color: theme.slots.secondary, width: 4 },
      arrowEnd: true,
      coordSpace: 'screen',
    },
    // Q2 arrow down
    {
      kind: 'line',
      id: 'flow_q2',
      from: [cx, 214],
      to: [cx, 258],
      stroke: { color: theme.slots.accent, width: 3 },
      arrowEnd: true,
      coordSpace: 'screen',
    },
    // Work A arrow right
    {
      kind: 'line',
      id: 'flow_work',
      from: [cx + 42, 170],
      to: [cx + 150, 170],
      stroke: { color: theme.slots.highlight, width: 3.5 },
      arrowEnd: true,
      coordSpace: 'screen',
    },
  ];

  const labels: Primitive[] = [
    {
      kind: 'text',
      id: 'hot_lbl',
      at: [cx, 53],
      text: `Nguồn nóng T₁ = ${Th.toFixed(0)} K`,
      latex: `T_1 = ${Th.toFixed(0)}\\,\\text{K}`,
      color: theme.slots.ink,
      fontSize: 12.5,
      fontWeight: 'bold',
      align: 'middle',
      baseline: 'middle',
      coordSpace: 'screen',
    },
    {
      kind: 'text',
      id: 'engine_lbl',
      at: [cx, 170],
      text: 'Tác nhân',
      color: theme.slots.ink,
      fontSize: 12,
      fontWeight: 'bold',
      align: 'middle',
      baseline: 'middle',
      coordSpace: 'screen',
    },
    {
      kind: 'text',
      id: 'cold_lbl',
      at: [cx, 287],
      text: `Nguồn lạnh T₂ = ${Tc.toFixed(0)} K`,
      latex: `T_2 = ${Tc.toFixed(0)}\\,\\text{K}`,
      color: theme.slots.ink,
      fontSize: 12.5,
      fontWeight: 'bold',
      align: 'middle',
      baseline: 'middle',
      coordSpace: 'screen',
    },
    {
      kind: 'text',
      id: 'q1_lbl',
      at: [cx + 14, 103],
      text: `Q₁ = ${(Qh / 1000).toFixed(2)} kJ`,
      latex: `Q_1 = ${(Qh / 1000).toFixed(2)}\\,\\text{kJ}`,
      color: theme.slots.secondary,
      fontSize: 11.5,
      fontWeight: 'semibold',
      align: 'start',
      baseline: 'middle',
      coordSpace: 'screen',
    },
    {
      kind: 'text',
      id: 'q2_lbl',
      at: [cx + 14, 236],
      text: `Q₂ = ${(Qc / 1000).toFixed(2)} kJ`,
      latex: `Q_2 = ${(Qc / 1000).toFixed(2)}\\,\\text{kJ}`,
      color: theme.slots.accent,
      fontSize: 11.5,
      fontWeight: 'semibold',
      align: 'start',
      baseline: 'middle',
      coordSpace: 'screen',
    },
    {
      kind: 'text',
      id: 'work_lbl',
      at: [cx + 160, 160],
      text: `Công cơ học A = ${(W / 1000).toFixed(2)} kJ`,
      latex: `A = Q_1 - Q_2 = ${(W / 1000).toFixed(2)}\\,\\text{kJ}`,
      color: theme.slots.highlight,
      fontSize: 12,
      fontWeight: 'bold',
      align: 'start',
      baseline: 'middle',
      coordSpace: 'screen',
    },
    {
      kind: 'text',
      id: 'eta_lbl',
      at: [cx + 160, 184],
      text: `Hiệu suất η = ${(eta * 100).toFixed(1)}%`,
      latex: `\\eta = \\frac{A}{Q_1} = ${(eta * 100).toFixed(1)}\\%`,
      color: theme.slots.primary,
      fontSize: 12,
      fontWeight: 'bold',
      align: 'start',
      baseline: 'middle',
      coordSpace: 'screen',
    },
  ];

  return buildScene(
    [
      { id: 'reservoirs', label: 'Nguồn nóng, tác nhân & nguồn lạnh', visible: true, primitives: reservoirs },
      { id: 'energy-flows', label: 'Dòng nhiệt lượng & Công', visible: true, primitives: flows },
      { id: 'labels', label: 'Nhãn đại lượng KaTeX', visible: true, primitives: labels },
    ],
    { width, height, theme: themeId, bounds: { x: [0, width], y: [0, height] }, title: 'Sơ đồ Động cơ Nhiệt' },
  );
}

/**
 * Temperature vs Heat (T-Q) heating/cooling phase transition diagram with KaTeX annotations.
 */
export function buildPhaseDiagramScene(
  result: PhaseTransitionResult,
  options?: { readonly width?: number | undefined; readonly height?: number | undefined; readonly theme?: ThemeId | undefined; readonly title?: string | undefined },
): SceneIR {
  const width = options?.width ?? 560;
  const height = options?.height ?? 360;
  const themeId = options?.theme ?? 'sgk-vietnam';
  const theme = resolveTheme(themeId);

  const segs = result.segments;
  if (segs.length === 0) {
    throw new FastThermodynamicsError('INVALID_INPUT', 'buildPhaseDiagramScene', 'PhaseTransitionResult has no segments.');
  }

  let minQ = Infinity;
  let maxQ = -Infinity;
  let minT = Infinity;
  let maxT = -Infinity;
  for (const s of segs) {
    const q1 = s.qStart / 1000;
    const q2 = s.qEnd / 1000;
    const t1 = kelvinToCelsius(s.tStart);
    const t2 = kelvinToCelsius(s.tEnd);
    minQ = Math.min(minQ, q1, q2);
    maxQ = Math.max(maxQ, q1, q2);
    minT = Math.min(minT, t1, t2);
    maxT = Math.max(maxT, t1, t2);
  }

  const padQ = Math.max((maxQ - minQ) * 0.14, 10);
  const padT = Math.max((maxT - minT) * 0.18, 12);
  const bounds: Bounds2D = {
    x: [minQ - padQ * 0.25, maxQ + padQ],
    y: [minT - padT, maxT + padT],
  };

  const vp = fitViewport(bounds, { width, height });
  const curvePrims: Primitive[] = [];
  const labelPrims: Primitive[] = [];
  const legendItems: { label: string; color: string }[] = [];

  segs.forEach((seg, idx) => {
    const color = theme.slots.series[idx % theme.slots.series.length] ?? theme.slots.primary;
    const p1: Point2D = [seg.qStart / 1000, kelvinToCelsius(seg.tStart)];
    const p2: Point2D = [seg.qEnd / 1000, kelvinToCelsius(seg.tEnd)];
    curvePrims.push({
      kind: 'polyline',
      id: `phase_seg_${idx}`,
      points: [p1, p2],
      stroke: { color, width: 2.8 },
    });
    curvePrims.push({
      kind: 'circle',
      id: `phase_node_${idx}`,
      cx: p2[0],
      cy: p2[1],
      r: 3.5,
      fill: { color: theme.slots.canvas },
      stroke: { color, width: 2 },
    });

    const mid: Point2D = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
    const [sx, sy] = toViewportPoint(mid, vp);
    labelPrims.push({
      kind: 'text',
      id: `phase_lbl_${idx}`,
      at: [sx, sy - 11],
      text: seg.label,
      latex: seg.stage === 'melt' ? 'Q = \\lambda m' : seg.stage === 'boil' ? 'Q = L m' : `\\Delta Q = ${((seg.qEnd - seg.qStart) / 1000).toFixed(0)}\\,\\text{kJ}`,
      color,
      fontSize: 10.5,
      fontWeight: 'semibold',
      align: 'middle',
      baseline: 'bottom',
      coordSpace: 'screen',
    });

    legendItems.push({ label: seg.label, color });
  });

  return buildScene(
    [
      axesLayer(vp, themeId, {
        grid: true,
        xLabel: 'Q (kJ)',
        yLabel: 't (°C)',
        xLatex: 'Q\\,(\\text{kJ})',
        yLatex: 't\\,(^\\circ\\text{C})',
      }),
      { id: 'phase-curve', label: 'Đường cong chuyển pha T–Q', visible: true, primitives: curvePrims },
      { id: 'annotations', label: 'Nhãn giai đoạn chuyển thể', visible: true, primitives: labelPrims },
      legendLayer(legendItems.slice(0, 5), vp, themeId),
    ],
    {
      width,
      height,
      theme: themeId,
      bounds,
      title: options?.title ?? 'Đồ thị Chuyển thể T–Q',
    },
  );
}
