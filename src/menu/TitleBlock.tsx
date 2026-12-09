import type { ComponentProps } from 'react';
import { Icon } from '../ui/Icon';
import { DraftProgress } from './DraftProgress';
import { GeneralNotes } from './GeneralNotes';
import { PlanActions } from './PlanActions';

interface TitleBlockProps extends ComponentProps<typeof PlanActions> {
  drafted: number;
  onCollapse: () => void;
}

export function TitleBlock({ drafted, onCollapse, ...actions }: TitleBlockProps) {
  return (
    <aside className="titleblock" aria-label="Drawing details">
      <div className="tb-row tb-brand">
        <h1>blu3prints</h1>
        <button
          className="btn btn-icon"
          onClick={onCollapse}
          aria-label="Collapse menu"
          aria-expanded="true"
          title="Collapse menu"
        >
          <Icon name="collapse" />
        </button>
      </div>
      <DraftProgress drafted={drafted} />
      <PlanActions {...actions} />
      <GeneralNotes />
    </aside>
  );
}
