/**
 * The delivery Worker's fixed widths (media decision doc §8). A committed
 * asset's `resolvedUrl` is the `l` variant; every other size is the same URL
 * with a different last segment.
 */
export type MediaVariant = 't' | 's' | 'm' | 'l';

/** `https://cdn…/i/{26-char ULID}/{variant}` — the only shape that has variants. */
const CDN_ASSET = /^(https?:\/\/[^/]+\/i\/[0-9A-HJKMNP-TV-Z]{26}\/)(?:t|s|m|l|o)$/;

/**
 * Asks for the size a slot actually needs, so a 48px avatar never downloads
 * the 1600px hero. Any URL that is not a CDN asset — local development's
 * `/assets/local/objects/…`, a link the owner pasted — passes through as is,
 * because it has no variants to choose from.
 */
export function mediaUrl(url: string, variant: MediaVariant): string {
  const match = CDN_ASSET.exec(url);
  return match ? `${match[1]}${variant}` : url;
}
