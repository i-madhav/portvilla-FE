import type { ReactNode } from 'react';
import { SelectField } from '@shared-components/ui';
import { useImageFallback } from '@app/hooks/useImageFallback';
import { mediaUrl } from '@app/lib/media/mediaUrl';
import { titleCase, toOptions } from '@app/lib/profile/options';

// What the list sections share.

/** An entry's picture, or what stands in for it: an initial, an icon. */
export function EntryImage({ src, shape, fallback }: { src: string | null; shape: 'cover' | 'thumb' | 'face'; fallback: ReactNode }) {
  const { showImage, onError } = useImageFallback(src);
  return (
    <span className="pv-entry-image" data-shape={shape} aria-hidden="true">
      {showImage && src ? <img src={mediaUrl(src, shape === 'cover' ? 'm' : 't')} alt="" loading="lazy" onError={onError} /> : fallback}
    </span>
  );
}

/** A select that still reads when the saved value is one this build does not know. */
export function EnumField<T extends string>({ label, labels, value, onChange }: {
  label: string;
  labels: Record<T, string>;
  value: T;
  onChange: (next: NoInfer<T>) => void;
}) {
  const options = toOptions(labels);
  if (!Object.hasOwn(labels, value)) options.push({ value, label: value ? titleCase(value) : 'Not set' });
  return <SelectField label={label} options={options} value={value} onChange={onChange} />;
}
