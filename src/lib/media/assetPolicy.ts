import type { AssetKind } from '@typings/assetApi';

/**
 * The client-side half of the backend's `assetPolicies`
 * (`portvilla-BE/src/asset/domain/asset.interface.ts`). The server decides —
 * it sniffs the real bytes at commit — so this only spares the owner a round
 * trip for a file that could never pass. If a limit changes there, change it
 * here; a stale value here fails safe, because the server still says no.
 */
const MB = 1024 * 1024;

/** Raster only: SVG is an active document, GIF multiplies decode cost. */
export const IMAGE_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];
export const IMAGE_ACCEPT = IMAGE_TYPES.join(',');

export const MAX_UPLOAD_BYTES: Readonly<Record<AssetKind, number>> = {
  profileImage: 5 * MB,
  coverImage: 10 * MB,
  workImage: 15 * MB,
  galleryImage: 20 * MB,
  featureImage: 25 * MB,
  logo: 5 * MB,
};

/** "JPEG, PNG or WebP · up to 5 MB" — the hint under every image field. */
export function uploadHint(kind: AssetKind): string {
  return `JPEG, PNG or WebP · up to ${MAX_UPLOAD_BYTES[kind] / MB} MB`;
}

/** Why this file cannot be uploaded as `kind`, or null when it may be tried. */
export function fileProblem(kind: AssetKind, file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return 'That file isn’t a JPEG, PNG or WebP image.';
  if (file.size > MAX_UPLOAD_BYTES[kind]) return `That image is over ${MAX_UPLOAD_BYTES[kind] / MB} MB.`;
  if (file.size === 0) return 'That file is empty.';
  return null;
}
