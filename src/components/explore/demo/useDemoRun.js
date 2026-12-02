import { useCallback, useState } from "react";

/** Step position for a run: forward, back, jump, restart, and a clean end state. */
export default function useDemoRun(total) {
  const [index, setIndex] = useState(0);

  const next = useCallback(() => {
    setIndex((i) => Math.min(total, i + 1));
  }, [total]);

  const back = useCallback(() => {
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  const jump = useCallback(
    (to) => setIndex(Math.max(0, Math.min(total, to))),
    [total]
  );

  const reset = useCallback(() => setIndex(0), []);

  return { index, next, back, jump, reset, total, atEnd: index >= total };
}