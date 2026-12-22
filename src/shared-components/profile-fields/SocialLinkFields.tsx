import { SelectField } from '@shared-components/ui';
import { UrlField } from '@shared-components/forms/UrlField';
import type { SocialLink } from '@app/lib/profile/entryFactories';
import { SOCIAL_PLATFORMS, platformLabel } from '@app/lib/profile/options';
import type { EntryFields } from './TimelineFields';

const PLATFORM_OPTIONS = SOCIAL_PLATFORMS.map((platform) => ({ value: platform as string, label: platformLabel(platform) }));

export function SocialLinkFields({ value, update, problems }: EntryFields<SocialLink>) {
  return (
    <div className="pv-form-row">
      <SelectField label="Platform" options={PLATFORM_OPTIONS} value={value.platform} onChange={(platform) => update({ platform })} />
      <UrlField label="Link" value={value.url} error={problems.url} onChange={(url) => update({ url: url ?? '' })} />
    </div>
  );
}
