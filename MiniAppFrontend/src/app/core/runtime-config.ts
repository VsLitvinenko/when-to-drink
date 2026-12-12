import { environment } from 'src/environments/environment';

interface WtdRuntimeConfig {
  apiUrl?: string;
  isTelegramMiniApp?: boolean | string;
}

declare global {
  interface Window {
    __WTD_CONFIG__?: WtdRuntimeConfig;
  }
}

const raw: WtdRuntimeConfig = (typeof window !== 'undefined' ? window.__WTD_CONFIG__ : undefined) ?? {};

const parseBoolean = (value: boolean | string | undefined, fallback: boolean): boolean => {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'string') {
    return value.toLowerCase() === 'true';
  }

  return fallback;
};

/**
 * Config is resolved at runtime: `config.js` is rewritten by docker entrypoint,
 * so the same build can point to a different API without rebuilding.
 */
export const runtimeConfig = {
  apiUrl: raw.apiUrl || environment.apiUrl,
  baseHref: environment.baseHref,
  isTelegramMiniApp: parseBoolean(raw.isTelegramMiniApp, environment.isTelegramMiniApp),
};
