import { useLocale } from "../i18n/useLocale";
import { useState } from "react";

/** Runs a save, tracking whether it is under way and why it failed. */
export const useAction = () => {
  const { errorText } = useLocale();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const run = async (action: () => Promise<void>, onDone?: () => void) => {
    setPending(true);
    setError(null);
    try {
      await action();
      onDone?.();
    } catch (reason) {
      setError(reason);
    } finally {
      setPending(false);
    }
  };

  // Translated here, so an error on screen follows a language change.
  return { pending, error: error ? errorText(error) : null, run };
};
