import { FastThermodynamicsError } from '../errors/index.js';
import { deepFreeze } from '../internal/utils/freeze.js';
import { assertPlainObject, rejectUnknownKeys, validatePositive, validateRange } from '../internal/validation/index.js';
import type { GlobalSetup, GlobalSetupOptions, ThemeId } from '../types/index.js';

export const VERSION = '2.0.0' as const;
export const VERSION_DATE = '2026-12-12' as const;

const VALID_THEMES: ReadonlySet<string> = new Set<ThemeId>([
  'sgk-vietnam',
  'nordic-textbook',
  'ams-classic',
  'swiss-editorial',
  'architect-sketch',
  'manuscript-parchment',
  'exam-universal',
  'blueprint-cad',
  'chalkboard-atelier',
  'cinema-dark',
  'obsidian-glass',
  'risograph-studio',
]);

let globalSetup: GlobalSetup = deepFreeze({
  locale: 'vi',
  theme: 'sgk-vietnam',
  tolerance: 1e-9,
  seed: null,
  angleUnit: 'deg',
  precision: 4,
  signConvention: 'iupac',
});

function parseSemver(ver: string, operation: string): readonly [number, number, number] {
  const parts = ver.trim().split('.');
  if (parts.length !== 3) {
    throw new FastThermodynamicsError('INVALID_INPUT', operation, `Invalid semver "${ver}".`, {
      field: 'minVersion',
      expected: 'MAJOR.MINOR.PATCH',
      received: ver,
    });
  }
  const nums = parts.map((p) => Number(p));
  const [maj, min, pat] = nums;
  if (
    maj === undefined ||
    min === undefined ||
    pat === undefined ||
    !Number.isInteger(maj) ||
    !Number.isInteger(min) ||
    !Number.isInteger(pat) ||
    maj < 0 ||
    min < 0 ||
    pat < 0
  ) {
    throw new FastThermodynamicsError('INVALID_INPUT', operation, `Invalid semver "${ver}".`, {
      field: 'minVersion',
      received: ver,
    });
  }
  return [maj, min, pat];
}

export function requireVersion(minVersion: string): true {
  const [reqMaj, reqMin, reqPat] = parseSemver(minVersion, 'requireVersion');
  const [curMaj, curMin, curPat] = parseSemver(VERSION, 'requireVersion');
  const ok =
    curMaj > reqMaj ||
    (curMaj === reqMaj && curMin > reqMin) ||
    (curMaj === reqMaj && curMin === reqMin && curPat >= reqPat);
  if (!ok) {
    throw new FastThermodynamicsError(
      'LIMIT_EXCEEDED',
      'requireVersion',
      `Package version ${VERSION} does not satisfy minimum required ${minVersion}.`,
      { current: VERSION, required: minVersion },
    );
  }
  return true;
}

export function validateGlobalOptions(
  options: GlobalSetupOptions,
  operation: string,
): GlobalSetup {
  const rawOptions: unknown = options;
  assertPlainObject(rawOptions, operation, 'options');
  rejectUnknownKeys(
    rawOptions,
    ['locale', 'theme', 'tolerance', 'seed', 'angleUnit', 'precision', 'signConvention'],
    operation,
  );

  const locale = options.locale ?? globalSetup.locale;
  if (locale !== 'vi' && locale !== 'en') {
    throw new FastThermodynamicsError('INVALID_OPTION', operation, `Invalid locale "${String(locale)}".`, {
      field: 'locale',
      expected: "'vi' | 'en'",
      received: locale,
    });
  }

  const theme: ThemeId = options.theme ?? globalSetup.theme;
  if (!VALID_THEMES.has(theme)) {
    throw new FastThermodynamicsError('INVALID_OPTION', operation, `Unknown theme "${String(theme)}".`, {
      field: 'theme',
      received: theme,
    });
  }

  const tolerance =
    options.tolerance !== undefined
      ? validatePositive(options.tolerance, 'tolerance', operation)
      : globalSetup.tolerance;

  const seed = options.seed !== undefined ? options.seed : globalSetup.seed;
  if (seed !== null && (typeof seed !== 'number' || !Number.isFinite(seed))) {
    throw new FastThermodynamicsError('INVALID_OPTION', operation, 'seed must be finite number or null.', {
      field: 'seed',
      received: seed,
    });
  }

  const angleUnit = options.angleUnit ?? globalSetup.angleUnit;
  if (angleUnit !== 'rad' && angleUnit !== 'deg') {
    throw new FastThermodynamicsError('INVALID_OPTION', operation, `Invalid angleUnit "${String(angleUnit)}".`, {
      field: 'angleUnit',
      expected: "'rad' | 'deg'",
      received: angleUnit,
    });
  }

  const precision =
    options.precision !== undefined
      ? Math.round(validateRange(options.precision, 0, 12, 'precision', operation))
      : globalSetup.precision;

  const signConvention = options.signConvention ?? globalSetup.signConvention;
  if (signConvention !== 'iupac' && signConvention !== 'engineering') {
    throw new FastThermodynamicsError(
      'INVALID_OPTION',
      operation,
      `Invalid signConvention "${String(signConvention)}".`,
      { field: 'signConvention', expected: "'iupac' | 'engineering'", received: signConvention },
    );
  }

  return deepFreeze({
    locale,
    theme,
    tolerance,
    seed,
    angleUnit,
    precision,
    signConvention,
  });
}

export function configureGlobal(options: GlobalSetupOptions): GlobalSetup {
  globalSetup = validateGlobalOptions(options, 'configureGlobal');
  return globalSetup;
}

export function getGlobalSetup(): GlobalSetup {
  return globalSetup;
}
