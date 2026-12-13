import { deepFreeze } from '../internal/utils/freeze.js';
import { getGlobalSetup, validateGlobalOptions } from './config.js';
import type { FastThermodynamicsContext, GlobalSetupOptions } from '../types/index.js';

export function createContext(options?: GlobalSetupOptions): FastThermodynamicsContext {
  const setup =
    options !== undefined
      ? validateGlobalOptions(options, 'createContext')
      : getGlobalSetup();
  return deepFreeze({
    kind: 'FastThermodynamicsContext' as const,
    locale: setup.locale,
    theme: setup.theme,
    tolerance: setup.tolerance,
    seed: setup.seed,
    angleUnit: setup.angleUnit,
    precision: setup.precision,
    signConvention: setup.signConvention,
  });
}

export const defaultContext: FastThermodynamicsContext = createContext();
