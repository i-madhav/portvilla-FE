import { Avatar, ChipAnchor } from '@shared-components/ui';
import type { TeamSlidePayload } from '@typings/slides';
import { platformLabel } from '@app/lib/profile/options';
import { capped, rise, staggerSequence } from '../../lib/composition';
import { Eyebrow, MoreChip, Rise } from '../parts';

type Member = TeamSlidePayload['items'][number];

const MAX_MEMBERS = 8;
const MAX_LINKS = 3;

/** The rows of a member's column, in the order they arrive. */
const WAVES = ['avatar', 'name', 'role', 'links'] as const;
/** How many beats each row trails the one above it. */
const WAVE_GAP = 2;

/**
 * Who is behind it (plan Appendix C): a row of avatars with names and roles
 * beneath, and each person's links as small chips.
 *
 * The entrance runs in four waves — avatars, then names, then roles, then
 * links — each two beats behind the one before. Down any column the order is
 * the spec's; across the row the waves overlap, so eight people arrive in
 * about 900ms instead of the 1.3s four strictly sequential waves would take.
 *
 * Bios are left off: under a row of eight faces they would be eight
 * paragraphs. The agent can speak to one person when asked.
 */
export function TeamSlide({ payload }: { payload: TeamSlidePayload }) {
  const { shown, more } = capped(payload.items, MAX_MEMBERS);
  const next = staggerSequence();

  const eyebrowAt = next();
  const wavesAt = next(shown.length + (WAVES.length - 1) * WAVE_GAP);
  const beat = (wave: (typeof WAVES)[number], k: number) => wavesAt + WAVES.indexOf(wave) * WAVE_GAP + k;

  return (
    <div className="pv-slide">
      <Rise i={eyebrowAt}><Eyebrow>The team</Eyebrow></Rise>

      <ul className="pv-team">
        {shown.map((member, k) => (
          <li key={member.key} className="pv-team-member">
            <span {...rise(beat('avatar', k))}>
              <Avatar name={member.name} src={member.avatarUrl} seed={member.key} />
            </span>
            <span {...rise(beat('name', k), 'pv-h3')}>{member.name}</span>
            <span {...rise(beat('role', k), 'pv-small')}>{member.role}</span>
            <MemberLinks links={member.links} i={beat('links', k)} />
          </li>
        ))}
      </ul>

      {more > 0 ? <Rise i={next()}><MoreChip count={more} /></Rise> : null}
    </div>
  );
}

function MemberLinks({ links, i }: { links: Member['links']; i: number }) {
  if (links.length === 0) return null;
  const { shown, more } = capped(links, MAX_LINKS);

  return (
    <span {...rise(i, 'pv-chips pv-team-links')}>
      {shown.map((link, index) => (
        <ChipAnchor key={`${link.platform}-${index}`} href={link.url} target="_blank" rel="noopener noreferrer">
          {platformLabel(link.platform)}
        </ChipAnchor>
      ))}
      <MoreChip count={more} />
    </span>
  );
}
