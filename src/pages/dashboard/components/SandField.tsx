/**
 * The animated ground: on pure black, three gradient fields drift on long
 * unsynchronised periods and two turbulence layers crawl across them. The
 * gradient supplies the colour; the two grains moving against each other
 * supply the sand. Purely decorative, so `prefers-reduced-motion` freezes it.
 */
export function SandField() {
  return (
    <div className="pv-sand" aria-hidden="true">
      <div className="pv-sand-drift pv-sand-a" />
      <div className="pv-sand-drift pv-sand-b" />
      <div className="pv-sand-drift pv-sand-c" />
      <div className="pv-sand-grain" />
      <div className="pv-sand-grain pv-sand-grain-slow" />
      <div className="pv-sand-vignette" />
    </div>
  );
}
