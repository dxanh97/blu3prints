import { useState } from 'react';
import type { Ref } from 'react';
import { COL_LETTERS, ROWS } from '../model/grid';
import type { CellPos } from '../model/grid';
import type { LanternColor, LanternKey } from '../model/lanterns';
import type { Plan } from '../model/plan';
import type { View } from '../model/view';
import type { WallKey } from '../model/walls';
import { LanternLayer } from './LanternLayer';
import { PlanRow } from './PlanRow';
import { WallLayer } from './WallLayer';

interface SheetProps {
  ref: Ref<HTMLElement>;
  zoom: number;
  plan: Plan;
  view: View;
  onDraft: (index: number) => void;
  onInspect: (index: number) => void;
  onErase: (index: number) => void;
  onToggleWall: (key: WallKey) => void;
  onSetLantern: (key: LanternKey, color: LanternColor | null) => void;
}

export function Sheet({
  ref,
  zoom,
  plan,
  view,
  onDraft,
  onInspect,
  onErase,
  onToggleWall,
  onSetLantern,
}: SheetProps) {
  const [hover, setHover] = useState<CellPos | null>(null);

  return (
    <main className={`sheet${zoom > 1 ? ' zoomed' : ''}`} ref={ref} style={{ '--zoom': zoom }}>
      <div className="plan" onMouseLeave={() => setHover(null)}>
        {Array.from(COL_LETTERS).map((letter, col) => (
          <div
            key={letter}
            className={`axis axis-col${hover?.col === col ? ' active' : ''}`}
            style={{ gridRow: ROWS + 1, gridColumn: col + 2 }}
            aria-hidden="true"
          >
            {letter}
          </div>
        ))}

        {Array.from({ length: ROWS }, (_, row) => (
          <PlanRow
            key={row}
            row={row}
            grid={plan.grid}
            notes={plan.notes}
            view={view}
            active={hover?.row === row}
            onHover={setHover}
            onDraft={onDraft}
            onInspect={onInspect}
            onErase={onErase}
          />
        ))}

        <div className="house-frame" aria-hidden="true" />
        <div className="house-frame house-frame-top" aria-hidden="true" />

        <WallLayer walls={plan.walls} onToggle={onToggleWall} />
        <LanternLayer lanterns={plan.lanterns} onChange={onSetLantern} />
      </div>
    </main>
  );
}
