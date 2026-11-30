import { useState } from 'react';
import type { ScreenshotDto } from '@typings/profileApi';
import { Button, InputField, Modal } from '@shared-components/ui';
import { RepeatableList } from '@shared-components/forms/RepeatableList';
import { ImageField } from '@shared-components/forms/ImageField';
import { emptyScreenshot } from '@app/lib/profile/entryFactories';
import { HotspotEditor } from '../components/HotspotEditor';

const MAX_SCREENSHOTS = 8;

interface PendingImage {
  index: number;
  url: string | null;
}

/**
 * A work's screenshots: the image, its caption, and the regions drawn on it.
 *
 * Hotspots are drawn on one particular image, so replacing or removing that
 * image drops them — after a confirm that says how many, because the owner
 * wrote a note for each and a silent clear would lose them (plan §15).
 */
export function ScreenshotsEditor({ screenshots, onChange }: {
  screenshots: ScreenshotDto[];
  onChange: (screenshots: ScreenshotDto[]) => void;
}) {
  const [pending, setPending] = useState<PendingImage | null>(null);

  const setImage = (index: number, url: string | null) =>
    onChange(screenshots.map((shot, current) => (current === index ? { ...shot, url: url ?? '', hotspots: [] } : shot)));

  const requestImage = (index: number, url: string | null) => {
    if ((screenshots[index].hotspots?.length ?? 0) > 0) setPending({ index, url });
    else setImage(index, url);
  };

  const pendingCount = pending ? screenshots[pending.index]?.hotspots?.length ?? 0 : 0;

  return (
    <>
      <RepeatableList
        items={screenshots}
        onChange={onChange}
        makeEmpty={emptyScreenshot}
        addLabel="Add a screenshot"
        itemNoun="screenshot"
        maxItems={MAX_SCREENSHOTS}
        renderItem={(shot, updateShot, index) => (
          <>
            <div className="pv-form-row">
              <ImageField
                label={`Screenshot ${index + 1}`}
                kind="workImage"
                shape="wide"
                value={shot.url || null}
                onChange={(url) => requestImage(index, url)}
              />
              <InputField label="Caption" optional value={shot.caption ?? ''} onChange={(event) => updateShot({ caption: event.target.value || null })} />
            </div>
            {shot.url ? (
              <HotspotEditor
                src={shot.url}
                hotspots={shot.hotspots ?? []}
                onChange={(hotspots) => updateShot({ hotspots })}
                label={shot.caption ?? `Screenshot ${index + 1}`}
              />
            ) : null}
          </>
        )}
      />

      <Modal
        open={pending !== null}
        onClose={() => setPending(null)}
        role="alertdialog"
        title={pending?.url ? 'Replace this screenshot?' : 'Remove this screenshot?'}
        footer={
          <>
            <Button onClick={() => setPending(null)}>Keep it</Button>
            <Button
              variant="danger"
              onClick={() => {
                if (pending) setImage(pending.index, pending.url);
                setPending(null);
              }}
            >
              {pending?.url ? 'Replace' : 'Remove'} and clear {pendingCount === 1 ? 'the hotspot' : `${pendingCount} hotspots`}
            </Button>
          </>
        }
      >
        <p className="pv-body">
          {pendingCount === 1 ? 'Its hotspot was' : `Its ${pendingCount} hotspots were`} drawn on this image, so{' '}
          {pendingCount === 1 ? 'it goes' : 'they go'} with it. Nothing is saved until you save the section.
        </p>
      </Modal>
    </>
  );
}
