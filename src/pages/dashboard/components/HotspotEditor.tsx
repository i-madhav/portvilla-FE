import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Button, IconButton, InputField, Notice, TextareaField } from '@shared-components/ui';
import type { HotspotDto } from '@typings/profileApi';
import { HOTSPOT_LABEL_MAX_LENGTH, HOTSPOT_NOTE_MAX_LENGTH, MAX_HOTSPOTS_PER_SCREENSHOT } from '@typings/profileApi';
import { useImageFallback } from '@app/hooks/useImageFallback';
import { mediaUrl } from '@app/lib/media/mediaUrl';
import { cssVars } from '@app/lib/ui/cssVars';
import {
  DEFAULT_REGION,
  isDrawn,
  moveRegion,
  pointIn,
  regionBetween,
  resizeRegion,
  type Point,
  type Region,
} from '../lib/hotspots';

interface HotspotEditorProps {
  /** The screenshot's stored URL. */
  src: string;
  hotspots: HotspotDto[];
  onChange: (hotspots: HotspotDto[]) => void;
  /** Names the screenshot for assistive tech: "Screenshot 2". */
  label: string;
}

/** Arrow keys nudge a selected region by one percent. */
const ARROW_STEPS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const regionVars = (region: Region) =>
  cssVars({ '--pv-hs-x': region.x, '--pv-hs-y': region.y, '--pv-hs-w': region.w, '--pv-hs-h': region.h });

/**
 * Owner-drawn regions on one screenshot (plan §15): drag on the image to mark
 * something the agent may point at, then say what it is and the one line the
 * agent may say about it.
 *
 * The canvas shrinks to the image's rendered box, so a drag is measured in
 * percentages of the image itself — the same box the slide draws the ring
 * on — whatever size the preview happens to be.
 *
 * Dragging is not the only way in: "Add a region" drops one in the middle,
 * and a selected region moves with the arrow keys (Shift resizes, Delete
 * removes), so the editor works without a pointer.
 */
export function HotspotEditor({ src, hotspots, onChange, label }: HotspotEditorProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [draft, setDraft] = useState<{ start: Point; region: Region } | null>(null);
  const { showImage, onError } = useImageFallback(src);
  const full = hotspots.length >= MAX_HOTSPOTS_PER_SCREENSHOT;

  const add = (region: Region) => {
    onChange([...hotspots, { label: '', note: '', ...region }]);
    setSelected(hotspots.length);
  };
  const updateAt = (index: number, patch: Partial<HotspotDto>) =>
    onChange(hotspots.map((hotspot, current) => (current === index ? { ...hotspot, ...patch } : hotspot)));
  const removeAt = (index: number) => {
    onChange(hotspots.filter((_, current) => current !== index));
    setSelected(null);
  };

  const pointOf = (event: PointerEvent<HTMLDivElement>) =>
    pointIn(canvasRef.current!.getBoundingClientRect(), event.clientX, event.clientY);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // Regions handle their own presses; only the bare image starts a drag.
    if (full || event.button !== 0 || event.target !== event.currentTarget.querySelector('img')) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const start = pointOf(event);
    setDraft({ start, region: regionBetween(start, start) });
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!draft) return;
    setDraft({ start: draft.start, region: regionBetween(draft.start, pointOf(event)) });
  };

  const onPointerUp = () => {
    if (draft && isDrawn(draft.region)) add(draft.region);
    setDraft(null);
  };

  const onRegionKey = (index: number) => (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = ARROW_STEPS[event.key];
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      removeAt(index);
      return;
    }
    if (!step) return;
    event.preventDefault();
    const [dx, dy] = step;
    const region = hotspots[index];
    updateAt(index, event.shiftKey ? resizeRegion(region, dx, dy) : moveRegion(region, dx, dy));
  };

  if (!showImage) {
    return <Notice>This screenshot didn’t load, so regions can’t be drawn on it. Upload it again to add hotspots.</Notice>;
  }

  return (
    <div className="pv-hs-editor">
      <div className="pv-hs-editor-head">
        <span className="pv-label">
          Hotspots <span className="pv-label-optional">{hotspots.length}/{MAX_HOTSPOTS_PER_SCREENSHOT}</span>
        </span>
        <p className="pv-small">
          {full
            ? 'That’s the most one screenshot can hold. Remove one to draw another.'
            : 'Drag on the screenshot to mark something your agent can point at when a visitor asks about it.'}
        </p>
      </div>

      <div className="pv-hs-frame">
        <div
          ref={canvasRef}
          className="pv-hs-canvas"
          data-drawing={draft ? 'true' : undefined}
          data-full={full ? 'true' : undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => setDraft(null)}
        >
          <img src={mediaUrl(src, 'l')} alt={label} draggable={false} onError={onError} />
          {hotspots.map((hotspot, index) => (
            <button
              key={hotspot.key ?? `new-${index}`}
              type="button"
              className="pv-hs-region pv-focusable"
              data-selected={selected === index ? 'true' : undefined}
              style={regionVars(hotspot)}
              aria-label={`Region ${index + 1}${hotspot.label ? `: ${hotspot.label}` : ''}. Arrow keys move it, Shift with an arrow resizes it, Delete removes it.`}
              aria-pressed={selected === index}
              onClick={() => setSelected(index)}
              onKeyDown={onRegionKey(index)}
            >
              <span className="pv-hs-badge pv-tabular" aria-hidden="true">{index + 1}</span>
            </button>
          ))}
          {draft ? <span className="pv-hs-region" data-draft="true" style={regionVars(draft.region)} aria-hidden="true" /> : null}
        </div>
      </div>

      {!full ? (
        <Button variant="tertiary" icon="plus" onClick={() => add(DEFAULT_REGION)}>Add a region</Button>
      ) : null}

      {hotspots.length > 0 ? (
        <ol className="pv-hs-list">
          {hotspots.map((hotspot, index) => {
            // A region the owner has moved on from, still empty, says so; the
            // one being written doesn't nag while it is being written.
            const settled = selected !== index;
            return (
              <li key={hotspot.key ?? `new-${index}`} className="pv-hs-item" data-selected={selected === index ? 'true' : undefined}>
                <div className="pv-hs-item-head">
                  <span className="pv-hs-badge pv-tabular" aria-hidden="true">{index + 1}</span>
                  <span className="pv-h3">Region {index + 1}</span>
                  <span className="pv-spacer" />
                  <IconButton label={`Remove region ${index + 1}`} name="trash" onClick={() => removeAt(index)} />
                </div>
                <InputField
                  label="What it is"
                  placeholder="Export button"
                  maxLength={HOTSPOT_LABEL_MAX_LENGTH}
                  autoFocus={selected === index && !hotspot.label}
                  value={hotspot.label}
                  error={settled && !hotspot.label.trim() ? 'Name the region so your agent can refer to it.' : undefined}
                  onFocus={() => setSelected(index)}
                  onChange={(event) => updateAt(index, { label: event.target.value })}
                />
                <TextareaField
                  label="What your agent says about it"
                  rows={2}
                  maxLength={HOTSPOT_NOTE_MAX_LENGTH}
                  placeholder="Exports the current view as a CSV, with the filters you applied."
                  hint={`Your agent says only this about the region — ${hotspot.note.length}/${HOTSPOT_NOTE_MAX_LENGTH}. Visitors never see it written.`}
                  value={hotspot.note}
                  error={settled && !hotspot.note.trim() ? 'Write the line your agent may say about it.' : undefined}
                  onFocus={() => setSelected(index)}
                  onChange={(event) => updateAt(index, { note: event.target.value })}
                />
              </li>
            );
          })}
        </ol>
      ) : null}
    </div>
  );
}
