import { REGION_OPTIONS, type RegionId } from "../../lib/studio/regions";

export default function RegionSelector({
  selected,
  onChange,
}: {
  selected: RegionId[];
  onChange: (next: RegionId[]) => void;
}) {
  return (
    <fieldset className="st-regions">
      <legend>¿Qué zonas te gustaría mejorar?</legend>
      {REGION_OPTIONS.map(({ id, label }) => (
        <label key={id} className="st-chip">
          <input
            type="checkbox"
            checked={selected.includes(id)}
            onChange={(e) =>
              onChange(e.target.checked ? [...selected, id] : selected.filter((x) => x !== id))
            }
          />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  );
}
