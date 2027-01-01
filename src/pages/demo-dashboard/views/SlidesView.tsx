import { useEffect, useState } from 'react';
import { Avatar, Brand, Button, SectionHead } from '@shared-components/ui';
import { SlideStage } from '@pages/public-profile/slides/SlideStage';
import { GeneratedCover, Monogram } from '@pages/public-profile/slides/parts';
import { FOCUS_FIXTURES, SLIDE_FIXTURES } from '../lib/slideFixtures';
import '../demo.css';

/**
 * `/demo/slides` — every slide template on the real stage, at the width of the
 * public page's reading column, so a composition is reviewed where it lives.
 * Walk it with the buttons or ← → to see the slide change; turn on reduced
 * motion in the OS to check the static state.
 *
 * The pointing section (plan §15) puts one slide on a second stage with a
 * focus key, one button per kind of target: stepping between two targets on
 * the same slide changes the focus without a crossfade.
 */
export function SlidesView() {
  const [index, setIndex] = useState(0);
  const [focusIndex, setFocusIndex] = useState(0);
  const slide = SLIDE_FIXTURES[index];
  const focus = FOCUS_FIXTURES[focusIndex];
  const focusSlide = SLIDE_FIXTURES.find((fixture) => fixture.slideId === focus.slideId) ?? SLIDE_FIXTURES[0];
  const step = (by: number) => setIndex((current) => (current + by + SLIDE_FIXTURES.length) % SLIDE_FIXTURES.length);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') setIndex((current) => (current + 1) % SLIDE_FIXTURES.length);
      if (event.key === 'ArrowLeft') setIndex((current) => (current - 1 + SLIDE_FIXTURES.length) % SLIDE_FIXTURES.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <main className="dx-specimen">
      <div className="dx-specimen-col">
        <Brand />
        <header className="pv-slide-copy">
          <p className="pv-eyebrow">Specimen</p>
          <h1 className="pv-display">Slide templates</h1>
          <p className="pv-lede">One fixture per template on the real stage. Use ← → to walk the deck.</p>
        </header>

        <SlideStage slide={slide} />

        <div className="pv-slide-links">
          <Button icon="chevron-left" onClick={() => step(-1)}>Previous</Button>
          <span className="pv-small pv-mono pv-tabular">{index + 1} / {SLIDE_FIXTURES.length} · {slide.template}</span>
          <Button iconEnd="chevron-right" onClick={() => step(1)}>Next</Button>
        </div>

        <div className="pv-chips" role="group" aria-label="Jump to a template">
          {SLIDE_FIXTURES.map((fixture, i) => (
            <Button key={fixture.slideId} variant="tertiary" aria-pressed={i === index} onClick={() => setIndex(i)}>
              {fixture.template}
            </Button>
          ))}
        </div>

        <SectionHead level="h2" eyebrow="Pointing" title="Focus inside a slide" description="What the agent lights when it names one thing on screen." />
        <div className="pv-chips" role="group" aria-label="Focus target">
          {FOCUS_FIXTURES.map((fixture, i) => (
            <Button key={fixture.label} variant="tertiary" aria-pressed={i === focusIndex} onClick={() => setFocusIndex(i)}>
              {fixture.label}
            </Button>
          ))}
        </div>
        <SlideStage slide={focusSlide} focusKey={focus.focusKey} />
        <p className="pv-small pv-mono">focusKey: {focus.focusKey ?? 'null'}</p>

        <SectionHead level="h2" eyebrow="Parts" title="Generated art" description="What a slide draws when there is no media." />
        <div className="pv-slide-row">
          <Monogram name="Portvilla" />
          <Avatar name="Ada Lovelace" seed="team0001" />
          <Avatar name="Grace Hopper" seed="team0002" />
          <Avatar name="Sam Rivera" seed="tst00001" size="sm" />
        </div>
        <div className="pv-slide-image" data-size="lg"><GeneratedCover seed="voiceag1" marks={7} /></div>
      </div>
    </main>
  );
}
