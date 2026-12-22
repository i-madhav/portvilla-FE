import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Button, IconButton, InputField, Modal, Notice, TextareaField } from '@shared-components/ui';
import type { HotspotDto } from '@typings/profileApi';
import { HOTSPOT_LABEL_MAX_LENGTH, HOTSPOT_NOTE_MAX_LENGTH, MAX_HOTSPOTS_PER_SCREENSHOT } from '@typings/profileApi';
import { useImageFallback } from '@app/hooks/useImageFallback';
import { mediaUrl } from '@app/lib/media/mediaUrl';
import { cssVars } from '@app/lib/ui/cssVars';
import {
  isDrawn,
  isHotspotComplete,
  moveRegion,
  newRegion,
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
  /** Names the screenshot: "Screenshot 2". */
  label: string;
}

/**
 * The hotspots of one screenshot: what is marked, and a large dialog to mark
 * it in. Drawing on a thumbnail beside a list was too fiddly to do.
 */
export function HotspotEditor(props: HotspotEditorProps) {
  const [open, setOpen] = useState(false);
  const { hotspots, label } = props;
  const unfinished = hotspots.filter((hotspot) => !isHotspotComplete(hotspot)).length;

  return (
    <div className="pv-hs-summary">
      <Button size="sm" icon="edit" onClick={() => setOpen(true)} aria-label={`${hotspots.length ? 'Edit' : 'Mark'} hotspots on ${label}`}>
        {hotspots.length ? 'Edit hotspots' : 'Mark hotspots'}
      </Button>
      <span className="pv-small">
        {hotspots.length === 0
          ? 'Areas your agent can point at'
          : `${hotspots.length} marked${unfinished ? `, ${unfinished} unfinished` : ''}: ${hotspots.map((hotspot) => hotspot.label || 'unnamed').join(', ')}`}
      </span>
      <Modal
        size="wide"
        open={open}
        onClose={() => setOpen(false)}
        title={`Hotspots on ${label.toLowerCase()}`}
        footer={<Button variant="primary" onClick={() => setOpen(false)}>Done</Button>}
      >
        <HotspotCanvas {...props} />
      </Modal>
    </div>
  );
}

/** Arrow keys nudge a focused region by one percent. */
const ARROW_STEPS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const regionVars = (region: Region) =>
  cssVars({ '--pv-hs-x': region.x, '--pv-hs-y': region.y, '--pv-hs-w': region.w, '--pv-hs-h': region.h });

type Drag =
  | { kind: 'draw'; start: Point }
  | { kind: 'move' | 'resize'; start: Point; index: number; from: Region };

/**
 * Drag on the image to mark an area, drag an area to move it or its corner to
 * resize it. Without a pointer: "Add a hotspot", then arrows move, Shift with
 * arrows resizes, Delete removes.
 */
function HotspotCanvas({ src, hotspots, onChange, label }: HotspotEditorProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [drawing, setDrawing] = useState<Region | null>(null);
  const [removed, setRemoved] = useState<{ hotspot: HotspotDto; index: number } | null>(null);
  const { showImage, onError } = useImageFallback(src);
  const full = hotspots.length >= MAX_HOTSPOTS_PER_SCREENSHOT;

  const add = (region: Region) => {
    setRemoved(null);
    setSelected(hotspots.length);
    onChange([...hotspots, { label: '', note: '', ...region }]);
  };
  const updateAt = (index: number, patch: Partial<HotspotDto>) => {
    setRemoved(null);
    onChange(hotspots.map((hotspot, current) => (current === index ? { ...hotspot, ...patch } : hotspot)));
  };
  const removeAt = (index: number) => {
    setRemoved({ hotspot: hotspots[index], index });
    setSelected(null);
    onChange(hotspots.filter((_, current) => current !== index));
    // The focused control is about to go; keep focus inside the dialog.
    requestAnimationFrame(() => addRef.current?.querySelector('button')?.focus());
  };
  const restore = () => {
    if (!removed) return;
    const next = [...hotspots];
    next.splice(removed.index, 0, removed.hotspot);
    setSelected(removed.index);
    setRemoved(null);
    onChange(next);
  };

  const pointOf = (event: PointerEvent) =>
    pointIn(canvasRef.current!.getBoundingClientRect(), event.clientX, event.clientY);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    const region = target.closest<HTMLElement>('[data-index]');
    const start = pointOf(event);
    if (region) {
      const index = Number(region.dataset.index);
      const { x, y, w, h } = hotspots[index];
      drag.current = { kind: target.dataset.handle ? 'resize' : 'move', start, index, from: { x, y, w, h } };
      setSelected(index);
      region.focus();
    } else {
      if (full) return;
      drag.current = { kind: 'draw', start };
    }
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const active = drag.current;
    if (!active) return;
    const point = pointOf(event);
    if (active.kind === 'draw') {
      setDrawing(regionBetween(active.start, point));
      return;
    }
    const change = active.kind === 'move' ? moveRegion : resizeRegion;
    updateAt(active.index, change(active.from, point.x - active.start.x, point.y - active.start.y));
  };

  const endDrag = (keep: boolean) => {
    if (keep && drawing && isDrawn(drawing)) add(drawing);
    drag.current = null;
    setDrawing(null);
  };

  const onRegionKey = (index: number) => (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      removeAt(index);
      return;
    }
    const step = ARROW_STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const change = event.shiftKey ? resizeRegion : moveRegion;
    updateAt(index, change(hotspots[index], ...step));
  };

  if (!showImage) {
    return <Notice>This screenshot didn’t load, so nothing can be marked on it. Upload it again.</Notice>;
  }

  return (
    <div className="pv-hs-dialog">
      <div className="pv-hs-stage">
        <p className="pv-small">
          {full
            ? `${MAX_HOTSPOTS_PER_SCREENSHOT} is the most one screenshot can hold. Remove one to mark another.`
            : 'Drag on the image to mark an area. Drag an area to move it, or its corner to resize it.'}
          {' '}With a keyboard: arrows move, Shift and arrows resize, Delete removes.
        </p>
        <div className="pv-hs-frame">
          <div
            ref={canvasRef}
            className="pv-hs-canvas"
            data-full={full ? 'true' : undefined}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => endDrag(true)}
            onPointerCancel={() => endDrag(false)}
          >
            <img src={mediaUrl(src, 'l')} alt={label} draggable={false} onError={onError} />
            {hotspots.map((hotspot, index) => (
              <button
                key={index}
                type="button"
                className="pv-hs-region pv-focusable"
                data-index={index}
                data-selected={selected === index ? 'true' : undefined}
                style={regionVars(hotspot)}
                aria-label={`Hotspot ${index + 1}${hotspot.label ? `: ${hotspot.label}` : ''}`}
                aria-pressed={selected === index}
                onClick={() => setSelected(index)}
                onFocus={() => setSelected(index)}
                onKeyDown={onRegionKey(index)}
              >
                <span className="pv-hs-badge pv-tabular" aria-hidden="true">{index + 1}</span>
                <span className="pv-hs-handle" data-handle="true" aria-hidden="true" />
              </button>
            ))}
            {drawing ? <span className="pv-hs-region" data-draft="true" style={regionVars(drawing)} aria-hidden="true" /> : null}
          </div>
        </div>
        <div ref={addRef}>
          <Button icon="plus" disabled={full} onClick={() => add(newRegion(hotspots.length))}>Add a hotspot</Button>
        </div>
      </div>

      <div className="pv-hs-side">
        {hotspots.length === 0 && !removed ? <p className="pv-small">Nothing marked yet.</p> : null}
        <ol className="pv-hs-list">
          {hotspots.map((hotspot, index) => {
            // Errors wait until the owner has moved on from the one being written.
            const settled = selected !== index;
            return (
              <li key={index} className="pv-hs-item" data-selected={selected === index ? 'true' : undefined}>
                <div className="pv-hs-item-head">
                  <span className="pv-hs-badge pv-tabular" aria-hidden="true">{index + 1}</span>
                  <span className="pv-h3 pv-truncate">{hotspot.label || `Hotspot ${index + 1}`}</span>
                  <span className="pv-spacer" />
                  <IconButton label={`Remove hotspot ${index + 1}`} name="trash" onClick={() => removeAt(index)} />
                </div>
                <InputField
                  label="What it is"
                  placeholder="Export button"
                  maxLength={HOTSPOT_LABEL_MAX_LENGTH}
                  autoFocus={selected === index && !hotspot.label}
                  value={hotspot.label}
                  error={settled && !hotspot.label.trim() ? 'Give it a name.' : undefined}
                  onFocus={() => setSelected(index)}
                  onChange={(event) => updateAt(index, { label: event.target.value })}
                />
                <TextareaField
                  label="What your agent says about it"
                  rows={2}
                  maxLength={HOTSPOT_NOTE_MAX_LENGTH}
                  placeholder="Exports the current view as a CSV, with your filters."
                  hint={`Visitors never see this written. ${hotspot.note.length}/${HOTSPOT_NOTE_MAX_LENGTH}`}
                  value={hotspot.note}
                  error={settled && !hotspot.note.trim() ? 'Write the line your agent may say.' : undefined}
                  onFocus={() => setSelected(index)}
                  onChange={(event) => updateAt(index, { note: event.target.value })}
                />
              </li>
            );
          })}
        </ol>
        {removed ? (
          <div className="pv-repeat-removed" role="status">
            <span className="pv-truncate">Removed {removed.hotspot.label || 'hotspot'}</span>
            <Button size="sm" onClick={restore}>Undo</Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
