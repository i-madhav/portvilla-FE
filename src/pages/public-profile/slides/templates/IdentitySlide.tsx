import { Fragment } from 'react';
import type { IdentitySlidePayload } from '@typings/slides';
import { titleCase } from '@app/lib/profile/options';
import { rise, staggerSequence } from '../../lib/composition';
import { Eyebrow, Monogram, Pills, Rise } from '../parts';

/**
 * Who this is (plan Appendix C). Type on the left, the monogram on the right:
 * the owner's initials — or picture — inside two orbiting rings.
 *
 * The name rises word by word on the display step; the entity type above it,
 * then the tagline, the fact chips and the bio, each on its own beat. The
 * spec's cap of five chips needs no code: the payload has three facts and an
 * availability at most. The bio is clamped to four lines in CSS.
 *
 * Renders only its own payload, never the profile: a slide arrives complete on
 * the data channel. No template renders the talk track — the spoken line is
 * the agent's script, and printing it invites the visitor to read ahead.
 */
export function IdentitySlide({ payload }: { payload: IdentitySlidePayload }) {
  const facts = [payload.location, payload.industry, payload.foundedOrBorn].filter((fact): fact is string => Boolean(fact));
  const words = payload.name.split(/\s+/).filter(Boolean);
  const bio = payload.bio ?? payload.about;
  const next = staggerSequence();

  return (
    <div className="pv-slide pv-identity">
      <div className="pv-identity-copy">
        <Rise i={next()}><Eyebrow>{titleCase(payload.entityType)}</Eyebrow></Rise>
        <RisingName words={words} i={next(words.length)} />
        {payload.tagline ? <Rise i={next()}><p className="pv-lede">{payload.tagline}</p></Rise> : null}
        <Pills items={facts} i={next(facts.length)} />
        {payload.availability ? <Pills items={[payload.availability]} tone="accent" i={next()} /> : null}
        {bio ? <Rise i={next()}><p className="pv-body pv-prewrap pv-identity-bio">{bio}</p></Rise> : null}
      </div>

      {/* The figure starts with the first line of type. */}
      <Rise i={0} className="pv-identity-motif">
        <Monogram name={payload.name} src={payload.primaryImage} />
      </Rise>
    </div>
  );
}

/**
 * The name on the display step, one beat per word. Real spaces sit between the
 * word spans, so it still reads — and wraps — as a single heading.
 */
function RisingName({ words, i }: { words: string[]; i: number }) {
  return (
    <h2 className="pv-display">
      {words.map((word, index) => (
        <Fragment key={`${word}-${index}`}>
          {index > 0 ? ' ' : null}
          <span {...rise(i + index, 'pv-word')}>{word}</span>
        </Fragment>
      ))}
    </h2>
  );
}
