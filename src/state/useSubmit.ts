import { useCallback, useState } from 'react';

import { errorMessage } from './session';

/**
 * Busy and error state for a screen's main action: `submit(fn)` runs it once
 * at a time and shows its failure as `error`.
 */
export function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }, []);

  return { busy, error, setError, submit };
}
