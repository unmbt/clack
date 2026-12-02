declare const __CLACK_VERSION__: string | undefined;

/**
 * Current unmbt/clack package version, automatically synced from the repository's
 * root `moon.mod` at build/dev time via Vite `define`.
 */
export const CLACK_VERSION: string =
  typeof __CLACK_VERSION__ === 'string' && __CLACK_VERSION__.length > 0
    ? __CLACK_VERSION__
    : '0.2.0';
