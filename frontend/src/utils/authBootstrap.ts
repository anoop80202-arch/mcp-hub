// Authentication policy must be confirmed by the backend. A failed request is
// not a policy decision and must never cause an authentication bypass or a login redirect.
export async function waitForAuthPolicy<T>(
  read: () => Promise<T>,
  signal: AbortSignal,
  onUnavailable: () => void,
  retryDelay = 1500,
): Promise<T | undefined> {
  while (!signal.aborted) {
    try {
      const result = await read();
      return signal.aborted ? undefined : result;
    } catch {
      if (signal.aborted) return undefined;
      onUnavailable();
      await new Promise<void>((resolve) => {
        const finish = () => {
          clearTimeout(timer);
          signal.removeEventListener('abort', finish);
          resolve();
        };
        const timer = setTimeout(finish, retryDelay);
        signal.addEventListener('abort', finish, { once: true });
        if (signal.aborted) finish();
      });
    }
  }
  return undefined;
}
