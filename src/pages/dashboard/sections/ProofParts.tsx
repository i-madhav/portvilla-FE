import { Icon, SelectField } from '@shared-components/ui';
import { useImageFallback } from '@app/hooks/useImageFallback';
import { mediaUrl } from '@app/lib/media/mediaUrl';
import { titleCase, toOptions } from '@app/lib/profile/options';

// What the six proof sections (offerings to gallery) share.

/** A cell of free text: one line, cut short. */
export function ClipText({ text }: { text: string | null | undefined }) {
  return text ? <span className="pv-proof-clip pv-truncate" title={text}>{text}</span> : '—';
}

export function Thumbnail({ src, label }: { src: string; label: string }) {
  const { showImage, onError } = useImageFallback(src);
  return showImage
    ? <img className="pv-proof-thumb" src={mediaUrl(src, 't')} alt="" loading="lazy" onError={onError} />
    : <span className="pv-proof-thumb" role="img" aria-label={label}><Icon name="image" size="sm" /></span>;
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
