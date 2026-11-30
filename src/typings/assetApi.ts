// ─── Asset uploads ───────────────────────────────────────────────────────────
// Mirrors portvilla-BE `src/asset/dto/*`. The flow is intent → direct PUT to
// storage → commit; see `portvilla-BE/src/asset/README.md`.

/** One value per row of the backend's `assetPolicies`. */
export type AssetKind = 'profileImage' | 'coverImage' | 'workImage' | 'galleryImage' | 'featureImage' | 'logo';

export interface UploadFileSpec {
  kind: AssetKind;
  filename: string;
  contentType: string;
  byteSize: number;
  /** Hex SHA-256 of the exact bytes; storage refuses anything that does not hash to it. */
  sha256: string;
}

export interface UploadTicketDto {
  assetId: string;
  /** Presigned — the signature is the credential. Never send `Authorization` here. */
  uploadUrl: string;
  /** Send verbatim, except `Content-Length`, which browsers set themselves. */
  requiredHeaders: Record<string, string>;
  expiresAt: string;
}

export interface UploadIntentResponseDto {
  uploads: UploadTicketDto[];
}

export interface AssetDto {
  assetId: string;
  kind: AssetKind;
  status: 'pending' | 'committed' | 'rejected';
  /** The large variant's public URL; what a profile field stores. Null until committed. */
  resolvedUrl: string | null;
  contentType: string | null;
  byteSize: number | null;
  width: number | null;
  height: number | null;
  createdAt: string;
}
