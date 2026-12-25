import { useId } from "react";

type Filters<T extends string | number> = {
  label: string;
  choices: readonly (readonly [T, string])[];
  current: T;
  choose: (value: T) => void;
};

// One tab stop per category strip. Native radios handle arrows and screen readers.
export function WardrobeFilters<T extends string | number>({
  label,
  choices,
  current,
  choose,
}: Filters<T>) {
  const name = useId();
  return (
    <div className="dx-filters" role="radiogroup" aria-label={label}>
      {choices.map(([value, title]) => (
        <label key={value}>
          <input
            type="radio"
            name={name}
            value={value}
            checked={current === value}
            onChange={() => choose(value)}
          />
          <span>{title}</span>
        </label>
      ))}
    </div>
  );
}
