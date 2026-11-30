import type { FocusKey, SlideHotspot, SlideScreenshot, WorkSlidePayload } from '@typings/slides';
import { hotspotFocusKey } from '@typings/slides';
import { useImageFallback } from '@app/hooks/useImageFallback';
import { isOngoing, titleCase } from '@app/lib/profile/options';
import { mediaUrl } from '@app/lib/media/mediaUrl';
import { cssVars } from '@app/lib/ui/cssVars';
import { beatsFor, capped, rise, staggerSequence } from '../../lib/composition';
import {
  ArcProgress,
  DateRange,
  Eyebrow,
  GeneratedCover,
  Highlights,
  HotspotRing,
  MoreChip,
  Pills,
  Rise,
  SlideImage,
  SlideLink,
} from '../parts';

const MAX_HIGHLIGHTS = 4;
const MAX_TECHNOLOGIES = 8;
const MAX_SCREENSHOTS = 4;
/** A generated stand-in for a screenshot is quieter than a cover. */
const SCREENSHOT_MARKS = 3;
/** Zoom toward a hotspot until it fills about half the frame, never past 2×. */
const HOTSPOT_FILL = 50;
const HOTSPOT_MAX_ZOOM = 2;

interface FocusedHotspot {
  shot: SlideScreenshot & { key: string };
  hotspot: SlideHotspot;
  key: FocusKey;
}

/** The screenshot and region a `shot.hotspot` focus key names, if it names one here. */
function findHotspot(screenshots: readonly SlideScreenshot[], focusKey: FocusKey | null): FocusedHotspot | null {
  if (!focusKey) return null;
  for (const shot of screenshots) {
    if (!shot.key) continue;
    const shotKey = shot.key;
    const hotspot = shot.hotspots.find((candidate) => hotspotFocusKey(shotKey, candidate.key) === focusKey);
    if (hotspot) return { shot: { ...shot, key: shotKey }, hotspot, key: focusKey };
  }
  return null;
}

function zoomFor(hotspot: SlideHotspot): number {
  return Math.min(HOTSPOT_MAX_ZOOM, Math.max(1, HOTSPOT_FILL / Math.max(hotspot.w, hotspot.h)));
}

/**
 * One piece of work (plan Appendix C): a cover band on top, the type below.
 *
 * The cover is the owner's image when there is one, otherwise art seeded by
 * the work and as busy as its technology list; its marks settle in while the
 * eyebrow rises. Then the name, the tagline, the highlights one per beat, the
 * screenshots, the technology chips flowing in, the links, and the arc ticking
 * out how many parts the story has.
 *
 * Pointing (plan §15): each keyed screenshot tile is a focus target. When the
 * agent points at a hotspot, that screenshot takes the cover band — shown
 * whole, zoomed toward the region, with the ring on it.
 */
export function WorkSlide({ payload, focusKey = null }: { payload: WorkSlidePayload; focusKey?: FocusKey | null }) {
  const next = staggerSequence();
  // A work with no tagline still gets its one-line pitch, from the description.
  const pitch = payload.tagline ?? payload.description;
  const hasLinks = Boolean(payload.date || payload.url || payload.repoUrl);
  const focused = findHotspot(payload.screenshots, focusKey);

  return (
    <div className="pv-slide pv-work">
      <Rise i={0}>
        {focused ? (
          <HotspotView focused={focused} />
        ) : (
          <SlideImage
            src={payload.coverImage}
            alt=""
            size="lg"
            fallback={<GeneratedCover seed={payload.key} marks={payload.technologies.length} />}
          />
        )}
      </Rise>

      <div className="pv-slide-copy">
        <Rise i={next()}><Eyebrow>{titleCase(payload.type)}</Eyebrow></Rise>
        <Rise i={next()}><h2 className="pv-display">{payload.name}</h2></Rise>
        {pitch ? <Rise i={next()}><p className="pv-lede pv-clamp-2">{pitch}</p></Rise> : null}
      </div>

      <Highlights
        items={payload.highlights}
        max={MAX_HIGHLIGHTS}
        i={next(beatsFor(payload.highlights.length, MAX_HIGHLIGHTS))}
      />

      <ScreenshotStrip
        screenshots={payload.screenshots}
        workName={payload.name}
        i={next(beatsFor(payload.screenshots.length, MAX_SCREENSHOTS))}
      />

      {/* Neutral chips: eight violet ones would spend the slide's accent budget
          on a list, when the one focal accent belongs to the cover. */}
      <Pills
        items={payload.technologies}
        max={MAX_TECHNOLOGIES}
        i={next(beatsFor(payload.technologies.length, MAX_TECHNOLOGIES))}
      />

      {hasLinks ? (
        <Rise i={next()} className="pv-slide-links">
          <DateRange date={payload.date} endDate={null} ongoing={isOngoing(payload.status)} />
          {payload.url ? <SlideLink href={payload.url}>Visit</SlideLink> : null}
          {payload.repoUrl ? <SlideLink href={payload.repoUrl}>Source</SlideLink> : null}
        </Rise>
      ) : null}

      {/* The arc is announced, not walked: the visitor is told a story exists so
          they can ask for it, and the agent reveals it one stage at a time. */}
      {payload.stageCount > 0 ? (
        <Rise i={next()} className="pv-work-arc">
          <ArcProgress position={0} total={payload.stageCount} />
          <span className="pv-small">{payload.stageCount}-part story · ask to hear it</span>
        </Rise>
      ) : null}
    </div>
  );
}

/**
 * Up to four screenshots as tiles, one beat each, then "+N more". A tile
 * whose image fails shows art seeded by the screenshot, like every slot.
 */
function ScreenshotStrip({ screenshots, workName, i }: { screenshots: SlideScreenshot[]; workName: string; i: number }) {
  if (screenshots.length === 0) return null;
  const { shown, more } = capped(screenshots, MAX_SCREENSHOTS);

  return (
    <ul className="pv-shots" aria-label={`Screenshots of ${workName}`}>
      {shown.map((shot, index) => (
        <li key={shot.key ?? shot.url} data-focus-key={shot.key ?? undefined} {...rise(i + index, 'pv-shot')}>
          <SlideImage
            src={shot.url}
            alt={shot.caption ?? `Screenshot ${index + 1} of ${workName}`}
            size="tile"
            fallback={<GeneratedCover seed={shot.key ?? shot.url} marks={SCREENSHOT_MARKS} />}
          />
          {shot.caption ? <span className="pv-small pv-truncate">{shot.caption}</span> : null}
        </li>
      ))}
      {more > 0 ? <li {...rise(i + shown.length, 'pv-shot pv-shot-more')}><MoreChip count={more} /></li> : null}
    </ul>
  );
}

/**
 * A screenshot shown whole — sized to fit, never cropped, because the ring's
 * coordinates are fractions of the entire image — zoomed toward the region.
 * The canvas shrinks to the image's rendered box, so the ring's percentages
 * are measured against exactly the pixels on screen.
 *
 * If the image fails, the fallback art shows and no ring is drawn: a ring
 * over generated art would point at nothing. The agent still has the note.
 */
function HotspotView({ focused }: { focused: FocusedHotspot }) {
  const { shot, hotspot, key } = focused;
  const { showImage, onError } = useImageFallback(shot.url);

  return (
    <figure className="pv-shot-focus" data-focus-key={key}>
      <div className="pv-shot-frame">
        {showImage ? (
          <div
            className="pv-shot-canvas"
            style={cssVars({
              '--pv-hs-x': hotspot.x,
              '--pv-hs-y': hotspot.y,
              '--pv-hs-w': hotspot.w,
              '--pv-hs-h': hotspot.h,
              '--pv-hs-scale': zoomFor(hotspot),
            })}
          >
            <img src={mediaUrl(shot.url, 'l')} alt={shot.caption ?? ''} onError={onError} />
            <HotspotRing />
          </div>
        ) : (
          <GeneratedCover seed={shot.key} marks={SCREENSHOT_MARKS} />
        )}
      </div>
      <figcaption className="pv-small">{hotspot.label}</figcaption>
    </figure>
  );
}
