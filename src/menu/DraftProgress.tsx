import { DRAFTABLE_CELLS } from '../model/grid';

export function DraftProgress({ drafted }: { drafted: number }) {
  const complete = drafted >= DRAFTABLE_CELLS;
  const completeClass = complete ? ' complete' : '';
  return (
    <div className="tb-row">
      <div className={`tb-progress-head${completeClass}`}>
        <span className="eyebrow">Rooms drafted</span>
        <span className="tb-count">
          <strong>{drafted}</strong>/{DRAFTABLE_CELLS}
        </span>
      </div>
      <div
        className={`ruler${completeClass}`}
        role="progressbar"
        aria-label="Rooms drafted"
        aria-valuemin={0}
        aria-valuemax={DRAFTABLE_CELLS}
        aria-valuenow={drafted}
      >
        <div className="ruler-fill" style={{ width: `${(drafted / DRAFTABLE_CELLS) * 100}%` }} />
      </div>
    </div>
  );
}
