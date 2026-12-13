/// <reference lib="webworker" />
import type { SceneIR, ThemeSpec, ThermoTable } from 'fastthermodynamics/types';
import type { MetricEntry, MweExecutionResult, SwatchThemePreview } from '../types/atlas';

const MODULE_LOADERS: Record<string, () => Promise<Record<string, unknown>>> = {
  'fastthermodynamics': () => import('fastthermodynamics') as Promise<Record<string, unknown>>,
  'fastthermodynamics/ir': () => import('fastthermodynamics/ir') as Promise<Record<string, unknown>>,
  'fastthermodynamics/svg': () => import('fastthermodynamics/svg') as Promise<Record<string, unknown>>,
  'fastthermodynamics/canvas': () => import('fastthermodynamics/canvas') as Promise<Record<string, unknown>>,
  'fastthermodynamics/themes': () => import('fastthermodynamics/themes') as Promise<Record<string, unknown>>,
  'fastthermodynamics/errors': () => import('fastthermodynamics/errors') as Promise<Record<string, unknown>>,
  'fastthermodynamics/serialization': () => import('fastthermodynamics/serialization') as Promise<Record<string, unknown>>,
  'fastthermodynamics/types': async () => ({}),
};

const loadedCache = new Map<string, Record<string, unknown>>();

async function loadModule(specifier: string): Promise<Record<string, unknown>> {
  const cached = loadedCache.get(specifier);
  if (cached) return cached;
  const loader = MODULE_LOADERS[specifier];
  if (!loader) {
    throw new Error(`Module "${specifier}" is not registered in JSAtlas sandbox.`);
  }
  const mod = await loader();
  loadedCache.set(specifier, mod);
  return mod;
}

function safeJsonStringify(value: unknown): string {
  const seen = new WeakSet<object>();
  return JSON.stringify(
    value,
    (_key, val) => {
      if (typeof val === 'bigint') {
        return `${val.toString()}n`;
      }
      if (typeof val === 'number') {
        if (Number.isNaN(val)) return 'NaN';
        if (val === Number.POSITIVE_INFINITY) return 'Infinity';
        if (val === Number.NEGATIVE_INFINITY) return '-Infinity';
      }
      if (val !== null && typeof val === 'object') {
        if (seen.has(val)) return '[Circular]';
        seen.add(val);
      }
      return val;
    },
    2,
  );
}

/**
 * Rewrites ESM import statements in MWE code into __modules lookups so it can execute in Worker Function scope.
 */
function transformImports(rawCode: string): { code: string; specifiers: string[] } {
  const specifiers = new Set<string>();

  // Strip `import type ...;`
  let code = rawCode.replace(/^\s*import\s+type\s+[\s\S]*?from\s+['"]([^'"]+)['"]\s*;?\s*$/gm, '');

  // Transform `import * as ns from 'spec';`
  code = code.replace(
    /^\s*import\s+\*\s+as\s+([A-Za-z_$][A-Za-z0-9_$]*)\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/gm,
    (_m, ns: string, spec: string) => {
      specifiers.add(spec);
      return `const ${ns} = __modules[${JSON.stringify(spec)}];`;
    },
  );

  // Transform `import { a, b as c } from 'spec';`
  code = code.replace(
    /^\s*import\s+\{([\s\S]*?)\}\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/gm,
    (_m, names: string, spec: string) => {
      specifiers.add(spec);
      const destructured = names
        .split(',')
        .map((part) => part.trim())
        .filter((part) => part.length > 0 && !part.startsWith('type '))
        .map((part) => {
          const asMatch = part.match(/^([A-Za-z_$][A-Za-z0-9_$]*)\s+as\s+([A-Za-z_$][A-Za-z0-9_$]*)$/);
          return asMatch ? `${asMatch[1]}: ${asMatch[2]}` : part;
        })
        .join(', ');
      return `const { ${destructured} } = __modules[${JSON.stringify(spec)}];`;
    },
  );

  return { code, specifiers: Array.from(specifiers) };
}

function isSceneIR(v: unknown): v is SceneIR {
  return v !== null && typeof v === 'object' && (v as Record<string, unknown>).kind === 'SceneIR';
}

function isThermoTable(v: unknown): v is ThermoTable {
  return v !== null && typeof v === 'object' && (v as Record<string, unknown>).kind === 'ThermoTable';
}

function isThemeSpec(v: unknown): v is ThemeSpec {
  return (
    v !== null &&
    typeof v === 'object' &&
    typeof (v as Record<string, unknown>).id === 'string' &&
    typeof (v as Record<string, unknown>).slots === 'object' &&
    typeof (v as Record<string, unknown>).meta === 'object'
  );
}

function autoExtractMetrics(obj: unknown): MetricEntry[] | undefined {
  if (obj === null || typeof obj !== 'object') return undefined;
  const rec = obj as Record<string, unknown>;
  if (Array.isArray(rec.metrics)) {
    return rec.metrics as MetricEntry[];
  }
  const entries: MetricEntry[] = [];
  for (const [k, v] of Object.entries(rec)) {
    if (k === 'svg' || k === 'scene' || k === 'table' || k === 'swatches' || k === 'themes' || k === 'theme' || k === 'kind') {
      continue;
    }
    if (typeof v === 'number' && Number.isFinite(v)) {
      const abs = Math.abs(v);
      const formatted = abs !== 0 && (abs >= 1e6 || abs < 1e-3) ? v.toExponential(3) : Number(v.toFixed(4)).toString();
      entries.push({ label: k, value: formatted });
    } else if (typeof v === 'boolean' || typeof v === 'string') {
      if (String(v).length <= 48) {
        entries.push({ label: k, value: String(v) });
      }
    }
  }
  return entries.length > 0 ? entries.slice(0, 12) : undefined;
}

async function executeCode(rawCode: string): Promise<MweExecutionResult> {
  const start = performance.now();
  const logs: string[] = [];

  try {
    const { code, specifiers } = transformImports(rawCode);
    const modules: Record<string, Record<string, unknown>> = {};
    for (const spec of specifiers) {
      modules[spec] = await loadModule(spec);
    }
    const svgMod = await loadModule('fastthermodynamics/svg');
    const themesMod = await loadModule('fastthermodynamics/themes');
    const renderSvgFn = svgMod.renderSvg as (scene: SceneIR) => string;
    const contrastRatioFn = themesMod.contrastRatio as (a: string, b: string) => number;
    const isWcagAAFn = themesMod.isWcagAA as (a: string, b: string) => boolean;

    const sandboxConsole = {
      log: (...args: unknown[]) => logs.push(args.map((a) => (typeof a === 'string' ? a : safeJsonStringify(a))).join(' ')),
      warn: (...args: unknown[]) => logs.push(`[warn] ${args.map(String).join(' ')}`),
      error: (...args: unknown[]) => logs.push(`[error] ${args.map(String).join(' ')}`),
    };

    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor as new (
      ...args: string[]
    ) => (__modules: Record<string, Record<string, unknown>>, console: typeof sandboxConsole) => Promise<unknown>;

    const runner = new AsyncFunction('__modules', 'console', code);
    const rawOutput = await runner(modules, sandboxConsole);

    let svg: string | undefined;
    let scene: SceneIR | undefined;
    let table: ThermoTable | undefined;
    let swatches: SwatchThemePreview[] | undefined;
    let metrics: MetricEntry[] | undefined;

    if (typeof rawOutput === 'string' && rawOutput.trim().startsWith('<svg')) {
      svg = rawOutput;
    } else if (isSceneIR(rawOutput)) {
      scene = rawOutput;
      svg = renderSvgFn(scene);
    } else if (isThermoTable(rawOutput)) {
      table = rawOutput;
    } else if (isThemeSpec(rawOutput)) {
      swatches = [
        {
          theme: rawOutput,
          contrast: contrastRatioFn(rawOutput.slots.ink, rawOutput.slots.canvas),
          wcagAA: isWcagAAFn(rawOutput.slots.ink, rawOutput.slots.canvas),
        },
      ];
    } else if (rawOutput !== null && typeof rawOutput === 'object') {
      const rec = rawOutput as Record<string, unknown>;
      if (typeof rec.svg === 'string') svg = rec.svg;
      if (isSceneIR(rec.scene)) {
        scene = rec.scene;
        if (!svg) svg = renderSvgFn(scene);
      }
      if (isThermoTable(rec.table)) table = rec.table;
      if (isThemeSpec(rec.theme)) {
        swatches = [
          {
            theme: rec.theme,
            contrast: contrastRatioFn(rec.theme.slots.ink, rec.theme.slots.canvas),
            wcagAA: isWcagAAFn(rec.theme.slots.ink, rec.theme.slots.canvas),
          },
        ];
      } else if (Array.isArray(rec.themes)) {
        const valid = rec.themes.filter(isThemeSpec);
        if (valid.length > 0) {
          swatches = valid.map((t) => ({
            theme: t,
            contrast: contrastRatioFn(t.slots.ink, t.slots.canvas),
            wcagAA: isWcagAAFn(t.slots.ink, t.slots.canvas),
          }));
        }
      }
      metrics = autoExtractMetrics(rec);
    }

    const durationMs = performance.now() - start;
    const jsonPayload =
      rawOutput !== null && typeof rawOutput === 'object' && 'svg' in (rawOutput as Record<string, unknown>)
        ? {
            ...(rawOutput as Record<string, unknown>),
            svg: `[SVG string: ${((rawOutput as Record<string, unknown>).svg as string).length} chars]`,
          }
        : rawOutput;

    return {
      ok: true,
      durationMs,
      ...(svg !== undefined ? { svg } : {}),
      ...(scene !== undefined ? { scene } : {}),
      ...(metrics !== undefined ? { metrics } : {}),
      ...(table !== undefined ? { table } : {}),
      ...(swatches !== undefined ? { swatches } : {}),
      json: safeJsonStringify(jsonPayload),
      logs,
    };
  } catch (err) {
    return {
      ok: false,
      durationMs: performance.now() - start,
      json: safeJsonStringify({ error: err instanceof Error ? err.message : String(err) }),
      logs,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

self.onmessage = async (event: MessageEvent<{ id: number; code: string }>) => {
  const { id, code } = event.data;
  const result = await executeCode(code);
  self.postMessage({ id, result });
};
