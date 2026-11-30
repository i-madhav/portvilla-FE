/**
 * The setup card's artwork: rays radiating from a small square mark over a
 * halftone dot field, both fading out before they reach the copy column.
 * Generated rather than imported, so it costs one element and no request.
 */
export function Starburst({ id = 'pv-burst' }: { id?: string }) {
  const rays = Array.from({ length: 44 }, (_, index) => (index * 360) / 44);

  return (
    <svg className="pv-setup-art" viewBox="0 0 400 400" fill="none" aria-hidden="true" focusable="false">
      <defs>
        {/* `userSpaceOnUse` is load-bearing: the default `objectBoundingBox`
            resolves the gradient against each element's own box, and a straight
            line has a zero-width box — every ray would paint with a degenerate
            gradient and disappear. */}
        <radialGradient id={`${id}-fade`} gradientUnits="userSpaceOnUse" cx="200" cy="200" r="190">
          <stop offset="0%" stopColor="var(--pv-fg-on-ink)" stopOpacity="0.55" />
          <stop offset="45%" stopColor="var(--pv-fg-on-ink)" stopOpacity="0.18" />
          <stop offset="100%" stopColor="var(--pv-fg-on-ink)" stopOpacity="0" />
        </radialGradient>

        {/* Luminance mask, not a colour: white means "keep". */}
        <radialGradient id={`${id}-dots`} gradientUnits="userSpaceOnUse" cx="200" cy="200" r="200">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="70%" stopColor="#FFFFFF" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>

        <pattern id={`${id}-halftone`} width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.1" fill="var(--pv-fg-on-ink)" />
        </pattern>

        <mask id={`${id}-mask`}>
          <rect width="400" height="400" fill={`url(#${id}-dots)`} />
        </mask>
      </defs>

      <rect width="400" height="400" fill={`url(#${id}-halftone)`} mask={`url(#${id}-mask)`} opacity="0.22" />

      <g stroke={`url(#${id}-fade)`} strokeWidth="1">
        {rays.map((angle) => (
          <line key={angle} x1="200" y1="200" x2="200" y2="10" transform={`rotate(${angle} 200 200)`} />
        ))}
      </g>

      <rect x="180" y="180" width="40" height="40" rx="4" fill="var(--pv-fg-on-ink)" />
      <path
        d="M191 210v-20h9a5.5 5.5 0 0 1 0 11h-9"
        stroke="var(--pv-surface-ink)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
