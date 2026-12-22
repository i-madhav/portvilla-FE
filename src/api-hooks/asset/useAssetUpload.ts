import { useCallback, useEffect, useRef, useState } from 'react';
import { isApiError, isCanceled } from '@app/lib/api';
import { fileProblem } from '@app/lib/media/assetPolicy';
import type { AssetKind } from '@typings/assetApi';
import { commitUpload, putToStorage, requestUploadIntent } from './assetApiFns';

export type UploadState =
  | { status: 'idle' }
  | { status: 'uploading'; progress: number }
  | { status: 'error'; message: string };

type Stage = 'intent' | 'put' | 'commit';

/** A 5xx or a dropped connection on the PUT is worth another go; anything else is an answer. */
const PUT_RETRY_DELAYS_MS = [600, 1800];
/** 409 at commit means storage has not caught up with the PUT yet. */
const COMMIT_RETRY_DELAYS_MS = [800, 1600, 3200];

/**
 * One image, uploaded the asset module's way: hash → intent → direct PUT →
 * commit (media decision doc §14). Resolves to the committed asset's public
 * URL — what a profile field stores — or `null` when it failed or was
 * cancelled, with the reason in `state`.
 *
 * One upload per hook. Every image field on the profile takes a single file,
 * so batching with a concurrency pool is cut until a gallery multi-select
 * asks for it (plan §14). A form closed mid-upload does not stop it: the owner
 * chose the image, so the caller still gets the URL and decides where it goes.
 * `stopOnClose` is for a caller that only knows its place by position, where a
 * late URL could land on a neighbour.
 */
export function useAssetUpload(kind: AssetKind, { stopOnClose = false } = {}) {
  const [state, setState] = useState<UploadState>({ status: 'idle' });
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => { if (stopOnClose) controllerRef.current?.abort(); }, [stopOnClose]);

  const upload = useCallback(async (file: File): Promise<string | null> => {
    const problem = fileProblem(kind, file);
    if (problem) {
      setState({ status: 'error', message: problem });
      return null;
    }
    if (!window.crypto?.subtle) {
      setState({ status: 'error', message: 'Uploads need a secure connection — open Portvilla over https or on localhost.' });
      return null;
    }

    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setState({ status: 'uploading', progress: 0 });

    let stage: Stage = 'intent';
    try {
      const sha256 = await sha256Hex(file);
      const ticket = await requestUploadIntent({
        kind,
        filename: file.name,
        contentType: file.type,
        byteSize: file.size,
        sha256,
      });

      stage = 'put';
      await withRetries(PUT_RETRY_DELAYS_MS, controller.signal, (error) => isApiError(error) && error.isTransient, () =>
        putToStorage(ticket, file, (progress) => setState({ status: 'uploading', progress }), controller.signal),
      );

      stage = 'commit';
      const asset = await withRetries(COMMIT_RETRY_DELAYS_MS, controller.signal, (error) => isApiError(error) && error.status === 409, () =>
        commitUpload(ticket.assetId),
      );
      if (!asset.resolvedUrl) throw new Error('Committed asset has no URL.');

      setState({ status: 'idle' });
      return asset.resolvedUrl;
    } catch (error) {
      if (isCanceled(error) || controller.signal.aborted) {
        setState({ status: 'idle' });
        return null;
      }
      setState({ status: 'error', message: messageFor(error, stage) });
      return null;
    }
  }, [kind]);

  const reset = useCallback(() => setState({ status: 'idle' }), []);

  return { state, upload, reset };
}

async function sha256Hex(file: Blob): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function withRetries<T>(
  delaysMs: number[],
  signal: AbortSignal,
  shouldRetry: (error: unknown) => boolean,
  attempt: () => Promise<T>,
): Promise<T> {
  for (let i = 0; ; i += 1) {
    try {
      return await attempt();
    } catch (error) {
      if (i >= delaysMs.length || signal.aborted || !shouldRetry(error)) throw error;
      await new Promise((resolve) => window.setTimeout(resolve, delaysMs[i]));
    }
  }
}

/**
 * The asset README's response table, in words an owner can act on. The
 * server's own message is used only where it names the actual problem (a
 * rejected file type or size, a file that is not really an image).
 */
function messageFor(error: unknown, stage: Stage): string {
  if (!isApiError(error)) return 'Something went wrong uploading that image. Try again.';
  if (error.kind === 'network' || error.kind === 'timeout') return 'Couldn’t reach the server. Check your connection and try again.';

  switch (error.status) {
    case 503:
      return 'Uploads aren’t available on this server yet.';
    case 429:
      return 'You’ve reached the upload limit for now. Try again in a minute, or remove images you no longer use.';
    case 400:
      return stage === 'intent' ? error.message : 'Storage rejected the upload. Try again.';
    case 403:
      return 'The upload link expired or didn’t match the file. Try again.';
    case 410:
      return 'The upload took too long to finish. Try again.';
    case 422:
      return error.message || 'That file isn’t a valid image.';
    default:
      return 'Something went wrong uploading that image. Try again.';
  }
}
