import type { ModelSelection } from "@/ml/types";

export function WinProbabilityModelSelect({
  releases,
  version,
  onChange,
}: ModelSelection) {
  if (releases.length < 2) return null;
  return (
    <select
      aria-label="Win probability model"
      value={version}
      onChange={(event) => onChange(event.target.value)}
      className="max-w-full rounded-md border border-border bg-background px-2 py-1 text-xs"
    >
      {releases.map((release) => (
        <option key={release.version} value={release.version}>
          {release.version}
        </option>
      ))}
    </select>
  );
}
