import { useEffect, useRef, useState } from "react";
import { AUTO_HIDE_MS } from "./components/styles";

// Secret values the user has revealed, by secret id. They are cleared when `resetKey` changes (another
// folder, environment or tag) and each one hides itself again after a short time, so it is never left on screen.
export function useRevealed(resetKey: string) {
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [resolved, setResolved] = useState<
    Record<string, string | null | undefined>
  >({});

  useEffect(() => {
    setRevealed({});
    setResolved({});
  }, [resetKey]);

  const hideTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const timers = hideTimers.current;
    const drop =
      (id: string) =>
      <T>(r: Record<string, T>) => {
        const n = { ...r };
        delete n[id];
        return n;
      };
    Object.keys(revealed).forEach((id) => {
      if (timers.has(id)) return;
      timers.set(
        id,
        setTimeout(() => {
          timers.delete(id);
          setRevealed(drop(id));
          setResolved(drop(id));
        }, AUTO_HIDE_MS),
      );
    });
    timers.forEach((t, id) => {
      if (!(id in revealed)) {
        clearTimeout(t);
        timers.delete(id);
      }
    });
  }, [revealed]);
  useEffect(() => () => hideTimers.current.forEach(clearTimeout), []);

  return { revealed, resolved, setRevealed, setResolved };
}
