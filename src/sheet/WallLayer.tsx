import { WALLS } from '../model/walls';
import type { WallKey, Walls } from '../model/walls';

interface WallLayerProps {
  walls: Walls;
  onToggle: (key: WallKey) => void;
}

export function WallLayer({ walls, onToggle }: WallLayerProps) {
  return WALLS.map(({ key, dir, label, left, top }) => {
    const on = !!walls[key];
    const state = on ? 'solid' : 'invisible';
    return (
      <button
        key={key}
        className={`wall wall-${dir}${on ? ' on' : ''}`}
        style={{ left, top }}
        onClick={() => onToggle(key)}
        aria-label={`${label}: ${state}. Click to toggle.`}
        aria-pressed={on}
        title={`${label} · ${state}`}
      />
    );
  });
}
