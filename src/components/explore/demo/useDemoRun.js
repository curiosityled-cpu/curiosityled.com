import { useCallback, useState } from "react";

export default function useDemoRun(total) {
  const [index, setIndex] = useState(0);

  const next = useCallback(() => {
    setIndex((i) => Math.min(total, i + 1));
  }, [total]);

  const reset = useCallback(() => setIndex(0), []);

  return { index, next, reset, total, atEnd: index >= total };
}