import type { CSSProperties } from 'react';

/**
 * Dynamic values reach CSS as custom properties on the element — a seed, a
 * stagger index, an amplitude — never as inline layout styles. React's
 * `CSSProperties` has no index signature for `--*` names, so this is the one
 * place the cast lives.
 */
export function cssVars(vars: Record<`--pv-${string}`, string | number>): CSSProperties {
  return vars as CSSProperties;
}
