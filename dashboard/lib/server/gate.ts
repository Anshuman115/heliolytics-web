import { ServerError } from './api';

export type Reader = <T>(path: string, signal: AbortSignal) => Promise<T>;

/** After a `limited` answer no read leaves the page until the server's wait is over. */
export function gated(read: Reader): Reader {
  let openAt = 0;
  return async <T,>(path: string, signal: AbortSignal) => {
    const left = openAt - Date.now();
    if (left > 0) throw new ServerError('limited', Math.ceil(left / 1000));
    try {
      return await read<T>(path, signal);
    } catch (error) {
      if (error instanceof ServerError && error.kind === 'limited') openAt = Date.now() + error.retryAfter! * 1000;
      throw error;
    }
  };
}
