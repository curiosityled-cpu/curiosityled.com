import { useCallback, useState } from "react";

/** Step position for a run: forward, back, restart, and a clean end state. */
export default function useDemoRun(total) {
  const [index, setIndex] = useState(0);

  const next = useCallback(() => {
    setIndex((i) => Math.min(total, i + 1));
  }, [total]);

  const back = useCallback(() => {
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  const reset = useCallback(() => setIndex(0), []);

  return { index, next, back, reset, total, atEnd: index >= total };
}