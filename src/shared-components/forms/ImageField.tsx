import { useLayoutEffect, useRef } from 'react';
import { Button, Field, Icon, Meter } from '@shared-components/ui';
import { useAssetUpload } from '@api-hooks/asset/useAssetUpload';
import { useToast } from '@app/providers/toast';
import { IMAGE_ACCEPT, uploadHint } from '@app/lib/media/assetPolicy';
import { mediaUrl } from '@app/lib/media/mediaUrl';
import type { AssetKind } from '@typings/assetApi';

interface ImageFieldProps {
  label: string;
  /** Which asset policy applies — size ceiling and, later, which variants exist. */
  kind: AssetKind;
  value: string | null;
  onChange: (url: string | null) => void;
  optional?: boolean;
  /** For rows that already show the label beside the field. */
  hideLabel?: boolean;
  /** Cancel a running upload when the field goes away: for rows in a list. */
  stopOnClose?: boolean;
  /** `wide` for covers and screenshots, `square` for avatars and logos. */
  shape?: 'square' | 'wide';
}

/**
 * One image slot on the profile: preview, upload or replace, remove.
 *
 * The upload goes through the asset module (intent → direct PUT → commit) and
 * hands the committed URL to `onChange`, by default even when the form was closed
 * while it ran. Removing clears the
 * field only — the stored object is collected later (media doc rollout 5).
 *
 * The file input is visually hidden and out of the tab order; the button is
 * the control, and the label still opens the picker when clicked.
 */
export function ImageField({ label, kind, value, onChange, optional, hideLabel, stopOnClose, shape = 'square' }: ImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { state, upload } = useAssetUpload(kind, { stopOnClose });
  const { showToast } = useToast();
  const uploading = state.status === 'uploading';
  // An upload outlives many renders. Calling the handler from the render that
  // started it would put back every other field as it was at that moment.
  const latestOnChange = useRef(onChange);
  useLayoutEffect(() => { latestOnChange.current = onChange; });

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const url = await upload(file);
    if (url) latestOnChange.current(url);
    // The message under the field is gone with the field; say it elsewhere.
    else if (!inputRef.current) showToast({ type: 'error', title: 'The image didn’t upload', message: 'Open the form again and choose it once more.' });
  };

  return (
    <Field label={label} optional={optional} hideLabel={hideLabel} error={state.status === 'error' ? state.message : null} hint={uploadHint(kind)}>
      {({ id, describedBy, invalid }) => (
        <div className="pv-image-field" data-shape={shape}>
          <div className="pv-image-field-preview">
            {value ? <img src={mediaUrl(value, shape === 'wide' ? 'm' : 's')} alt="" /> : <Icon name="image" size="lg" />}
          </div>

          <div className="pv-image-field-body">
            <div className="pv-image-field-actions">
              <Button icon="upload" loading={uploading} onClick={() => inputRef.current?.click()}>
                {uploading ? 'Uploading…' : value ? 'Replace' : 'Upload'}
              </Button>
              {value && !uploading ? <Button variant="tertiary" icon="trash" onClick={() => onChange(null)}>Remove</Button> : null}
            </div>
            {uploading ? <Meter value={state.progress} label={`Uploading ${label.toLowerCase()}`} /> : null}
          </div>

          <input
            ref={inputRef}
            id={id}
            type="file"
            accept={IMAGE_ACCEPT}
            className="pv-sr"
            tabIndex={-1}
            aria-describedby={describedBy}
            aria-invalid={invalid}
            onChange={(event) => {
              void onFile(event.target.files?.[0]);
              // Cleared so choosing the same file again still fires a change.
              event.target.value = '';
            }}
          />
        </div>
      )}
    </Field>
  );
}
