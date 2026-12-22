import { Brand, ButtonLink, Chip } from '@app/shared-components/ui';
import { AgentOrb } from '../components/AgentOrb';
import { useOrbMode } from '../hooks/useOrbMode';
import { FOOTER, NAV, SECTIONS } from '../lib/copy';
import { LAYERS } from '@app/lib/valley/layers';

/* The orb rising between the hills, speaking for a sample owner. */
const ORB_SIZE = 454;

/* Two of the valley's hill layers, each mirrored into a V round the orb. */
const HILLS = [LAYERS[1], LAYERS[2]];

/** The closing call to action and the stack's last card: the wordmark behind the hills, the orb between them. */
export function Footer() {
  const orb = useOrbMode('speaking');
  return (
    <footer className="pv-stack-card pv-footer" data-card>
      <div className="pv-footer-art" aria-hidden="true">
        <span className="pv-footer-wordmark">portvilla</span>
        <span className="pv-landing-orb pv-footer-orb">
          <AgentOrb size={ORB_SIZE} handle={orb} />
        </span>
        {HILLS.map((src, i) => (
          <span key={src} className="pv-footer-hills" data-depth={i}>
            <img src={src} alt="" decoding="async" loading="lazy" draggable={false} />
            <img src={src} alt="" decoding="async" loading="lazy" draggable={false} />
          </span>
        ))}
      </div>

      <div className="pv-footer-cta">
        <Brand />
        <h2 className="pv-landing-title">{FOOTER.title[0]}{' '}<br />{FOOTER.title[1]}</h2>
        <p className="pv-footer-note">{FOOTER.note}</p>
        <div className="pv-footer-buttons">
          <ButtonLink to="/signup" variant="primary" size="lg">{NAV.create}</ButtonLink>
          <ButtonLink to="/login" size="lg">{NAV.signIn}</ButtonLink>
        </div>
      </div>

      <nav className="pv-footer-nav" aria-label={FOOTER.onPage}>
        <b>{FOOTER.onPage}</b>
        {SECTIONS.map((s) => <a key={s.id} href={`#${s.id}`} className="pv-focusable">{s.label}</a>)}
      </nav>

      <p className="pv-footer-speaking">
        <Chip tone="live">{FOOTER.speaking}</Chip>
        <span>“{FOOTER.line}”</span>
      </p>

      <p className="pv-footer-legal">{FOOTER.copyright}</p>
    </footer>
  );
}
