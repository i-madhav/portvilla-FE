import { ApiError, authClient } from '@app/lib/api';
import type { AssetDto, UploadFileSpec, UploadIntentResponseDto, UploadTicketDto } from '@typings/assetApi';

/**
 * Step 1 — ask the API for a presigned upload URL. No retries: a 503 here
 * means storage is not configured on this server, and asking twice more only
 * delays saying so.
 */
export async function requestUploadIntent(file: UploadFileSpec): Promise<UploadTicketDto> {
  const { uploads } = await authClient.post<UploadIntentResponseDto>('/assets/uploads', { files: [file] }, { retries: 0 });
  return uploads[0];
}

/**
 * Step 2 — PUT the bytes straight to storage (R2, or the API's local stand-in
 * in development).
 *
 * **Deliberately not `authClient`, and never an `Authorization` header.** The
 * signature in the URL is the credential; a bearer token would break R2's
 * SigV4 signature and hand the user's access token to another origin. XHR
 * rather than fetch because only XHR reports upload progress.
 */
export function putToStorage(
  ticket: UploadTicketDto,
  file: Blob,
  onProgress: (fraction: number) => void,
  signal: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', ticket.uploadUrl);
    for (const [name, value] of Object.entries(ticket.requiredHeaders)) {
      // Browsers set Content-Length from the body and refuse to let script set it.
      if (name.toLowerCase() !== 'content-length') xhr.setRequestHeader(name, value);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new ApiError(xhr.status, `Storage refused the upload (${xhr.status}).`));
    };
    xhr.onerror = () => reject(ApiError.network(null));
    xhr.onabort = () => reject(ApiError.canceled());
    signal.addEventListener('abort', () => xhr.abort(), { once: true });

    xhr.send(file);
  });
}

/**
 * Step 3 — ask the API to validate the stored bytes and promote them. Safe to
 * repeat: a committed asset is simply returned again.
 */
export function commitUpload(assetId: string): Promise<AssetDto> {
  return authClient.post<AssetDto>(`/assets/uploads/${encodeURIComponent(assetId)}/commit`, undefined, { retries: 0 });
}
