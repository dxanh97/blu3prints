import { LANTERN_COLORS } from '../model/lanterns';
import type { Lantern, LanternColor } from '../model/lanterns';
import { titleCase } from '../model/text';

interface LanternPickerProps {
  lantern: Lantern;
  color: LanternColor | undefined;
  onChoose: (color: LanternColor | null) => void;
}

export function LanternPicker({ lantern, color, onChoose }: LanternPickerProps) {
  const { label, left, top, start, end } = lantern;
  return (
    <div
      className={`lantern-pop${start ? ' start' : ''}${end ? ' end' : ''}`}
      role="group"
      aria-label={`Lantern colour between ${label}`}
      style={{ left, top }}
    >
      {LANTERN_COLORS.map((option) => (
        <button
          key={option}
          className="swatch"
          style={{ '--lantern-color': `var(--lantern-${option})` }}
          onClick={() => onChoose(option)}
          aria-label={titleCase(option)}
          aria-pressed={color === option}
          title={titleCase(option)}
        />
      ))}
      <button
        className="swatch none"
        onClick={() => onChoose(null)}
        aria-label="No lantern"
        aria-pressed={!color}
        title="None"
      />
    </div>
  );
}
