import * as React from "react";
import { requestWinProbability } from "../wasm/boon";
import type { GraphModelRelease, ModelSelection, ReplayProbability } from "./types";
export type { ReplayProbability } from "./types";

/** Start with the loading result. Run inference on model changes and explicit retries. */
export function useReplayProbability(file: File, initial: ReplayProbability) {
  const releases = __WIN_PROBABILITY_MODEL_RELEASES__;
  const [selected, setSelected] = React.useState<GraphModelRelease>();
  const [attempt, setAttempt] = React.useState(0);
  const [state, setState] = React.useState<ReplayProbability>(initial);
  const retry = React.useCallback(() => setAttempt((n) => n + 1), []);
  React.useEffect(() => {
    if ((!selected && attempt === 0) || initial.enabled === false) {
      setState(initial);
      return;
    }
    const controller = new AbortController();
    setState({
      enabled: true,
      points: [],
      progress: {
        phase: "Loading win probability model",
        completed: 0,
        total: 0,
      },
    });
    void requestWinProbability(
      file,
      (progress) => {
        if (!controller.signal.aborted)
          setState((previous) => ({
            ...previous,
            progress,
            modelVersion: progress.modelVersion ?? previous.modelVersion,
            backend: progress.backend ?? previous.backend,
            points: progress.points?.length
              ? [...previous.points, ...progress.points]
              : previous.points,
          }));
      },
      controller.signal,
      selected,
    )
      .then((result) => {
        if (!controller.signal.aborted)
          setState({ ...result, enabled: true, progress: null });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState((previous) => ({
            ...previous,
            progress: null,
            error: error instanceof Error ? error.message : String(error),
          }));
      });
    return () => controller.abort();
  }, [file, initial, selected, attempt]);
  const version = selected?.version ?? releases[0].version;
  const modelSelection: ModelSelection = {
    releases,
    version,
    onChange(next) {
      if (next === version) return;
      const release = releases.find((entry) => entry.version === next);
      if (release) setSelected(release);
    },
  };
  return { ...state, retry, modelSelection };
}
