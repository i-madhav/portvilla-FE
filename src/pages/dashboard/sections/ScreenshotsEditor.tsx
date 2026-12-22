import { useState } from 'react';
import type { ScreenshotDto } from '@typings/profileApi';
import { Button, InputField } from '@shared-components/ui';
import { RepeatableList } from '@shared-components/forms/RepeatableList';
import { ImageField } from '@shared-components/forms/ImageField';
import { emptyScreenshot } from '@app/lib/profile/entryFactories';
import { isHotspotComplete } from '../lib/hotspots';
import { HotspotEditor } from './HotspotEditor';

const MAX_SCREENSHOTS = 8;

function problemOf(shot: ScreenshotDto): string | null {
  if (!shot.url) return 'Upload an image, or remove this screenshot.';
  return (shot.hotspots ?? []).every(isHotspotComplete) ? null : 'A hotspot needs a name and a line for your agent.';
}

/** A work's screenshots: the image, its caption, and the hotspots on it. */
export function ScreenshotsEditor({ screenshots, onChange, showProblems }: {
  screenshots: ScreenshotDto[];
  onChange: (screenshots: ScreenshotDto[]) => void;
  showProblems: boolean;
}) {
  // The list keys its rows by position. After a removal or an undo the rows
  // are rebuilt, so an upload still running cannot land on a neighbour.
  const [shifts, setShifts] = useState(0);

  const change = (next: ScreenshotDto[]) => {
    const moved = next.length !== screenshots.length && !screenshots.every((shot, index) => next[index] === shot);
    if (moved) setShifts((count) => count + 1);
    onChange(next);
  };

  return (
    <RepeatableList
      items={screenshots}
      onChange={change}
      makeEmpty={emptyScreenshot}
      addLabel="Add a screenshot"
      itemNoun="screenshot"
      maxItems={MAX_SCREENSHOTS}
      problemOf={problemOf}
      showProblems={showProblems}
      renderItem={(shot, update, index) => (
        <ScreenshotCard key={`${shifts}-${index}`} shot={shot} update={update} name={`Screenshot ${index + 1}`} showProblem={showProblems} />
      )}
    />
  );
}

function ScreenshotCard({ shot, update, name, showProblem }: {
  shot: ScreenshotDto;
  update: (patch: Partial<ScreenshotDto>) => void;
  name: string;
  showProblem: boolean;
}) {
  // Hotspots are drawn on one image, so a new image clears them. The owner
  // wrote a line for each: keep them until the next one, for Undo.
  const [before, setBefore] = useState<ScreenshotDto | null>(null);
  const hotspots = shot.hotspots ?? [];

  const setImage = (url: string | null) => {
    setBefore(hotspots.length ? shot : null);
    update({ url: url ?? '', hotspots: [] });
  };

  return (
    <>
      <ImageField label={name} stopOnClose kind="workImage" shape="wide" value={shot.url || null} onChange={setImage} />
      {before ? (
        <div className="pv-repeat-removed" role="status">
          <span>Image changed, hotspots cleared</span>
          <Button size="sm" onClick={() => { update({ url: before.url, hotspots: before.hotspots }); setBefore(null); }}>Undo</Button>
        </div>
      ) : null}
      {showProblem && problemOf(shot) ? <p className="pv-field-error" role="alert">{problemOf(shot)}</p> : null}
      <InputField label="Caption" optional value={shot.caption ?? ''} onChange={(event) => update({ caption: event.target.value || null })} />
      {shot.url ? <HotspotEditor src={shot.url} hotspots={hotspots} onChange={(next) => update({ hotspots: next })} label={name} /> : null}
    </>
  );
}
