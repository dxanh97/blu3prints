import { useRef, useState } from 'react';
import { cardOf } from './cards';
import { ConfirmDialog } from './dialogs/ConfirmDialog';
import type { DialogOptions } from './dialogs/ConfirmDialog';
import { RoomDialog } from './dialogs/RoomDialog';
import {
  clearPlanDialog,
  eraseCellDialog,
  importFailedDialog,
  replacePlanDialog,
} from './dialogs/planDialogs';
import { RoomDirectory } from './directory/RoomDirectory';
import { usePersistentState } from './hooks/usePersistentState';
import { usePlan } from './hooks/usePlan';
import { useZoom } from './hooks/useZoom';
import { OpenMenuButton } from './menu/OpenMenuButton';
import { PlanControls } from './menu/PlanControls';
import { TitleBlock } from './menu/TitleBlock';
import { codeAt } from './model/grid';
import { PLAN_FILE_NAME, parsePlanFile, planFileJson } from './model/planFile';
import { loadMenuOpen, loadView, saveMenuOpen, saveView } from './model/storage';
import { noteIsBlank } from './notes/noteFormat';
import { Sheet } from './sheet/Sheet';
import { downloadFile } from './ui/downloadFile';

export function App() {
  const { plan, setCell, setNote, eraseCell, toggleWall, setLantern, replacePlan, clearPlan } =
    usePlan();
  const [menuOpen, setMenuOpen] = usePersistentState(loadMenuOpen, saveMenuOpen);
  const [view, setView] = usePersistentState(loadView, saveView);
  const sheetRef = useRef<HTMLElement>(null);
  const zoom = useZoom(sheetRef);

  const [drafting, setDrafting] = useState<number | null>(null);
  const [inspecting, setInspecting] = useState<number | null>(null);
  const [dialog, setDialog] = useState<DialogOptions | null>(null);

  const drafted = plan.grid.filter(cardOf).length;
  const hasMarks = Object.keys(plan.lanterns).length > 0 || Object.keys(plan.walls).length > 0;
  const inspectedCard = inspecting === null ? undefined : cardOf(plan.grid[inspecting]);

  const confirmEraseCell = (index: number) => {
    if (noteIsBlank(plan.notes[index])) eraseCell(index);
    else setDialog(eraseCellDialog(codeAt(index), () => eraseCell(index)));
  };

  const importPlan = async (file: File) => {
    try {
      const imported = parsePlanFile(await file.text());
      setDialog(replacePlanDialog(imported.dropped, () => replacePlan(imported.plan)));
    } catch (error) {
      setDialog(importFailedDialog(error));
    }
  };

  const exportPlan = () => downloadFile(PLAN_FILE_NAME, planFileJson(plan));

  const confirmClearPlan = () => setDialog(clearPlanDialog(clearPlan));

  return (
    <div className={`app${menuOpen ? '' : ' collapsed'}`}>
      {!menuOpen && <OpenMenuButton onOpen={() => setMenuOpen(true)} />}

      <PlanControls view={view} onView={setView} zoom={zoom} />

      <TitleBlock
        drafted={drafted}
        canClear={drafted > 0 || hasMarks}
        onCollapse={() => setMenuOpen(false)}
        onExport={exportPlan}
        onImport={importPlan}
        onClear={confirmClearPlan}
      />

      <Sheet
        ref={sheetRef}
        zoom={zoom.level}
        plan={plan}
        view={view}
        onDraft={setDrafting}
        onInspect={setInspecting}
        onErase={confirmEraseCell}
        onToggleWall={toggleWall}
        onSetLantern={setLantern}
      />

      <div className="caption">
        <span className="caption-title">The Atelier</span>
        <span className="caption-sub">The Grounds</span>
      </div>

      {dialog && <ConfirmDialog {...dialog} onClose={() => setDialog(null)} />}

      {inspecting !== null && inspectedCard && (
        <RoomDialog
          code={codeAt(inspecting)}
          card={inspectedCard}
          note={plan.notes[inspecting] ?? ''}
          onNote={(text) => setNote(inspecting, text)}
          onClear={() => {
            setInspecting(null);
            confirmEraseCell(inspecting);
          }}
          onReselect={() => {
            setInspecting(null);
            setDrafting(inspecting);
          }}
          onClose={() => setInspecting(null)}
        />
      )}

      {drafting !== null && (
        <RoomDirectory
          code={codeAt(drafting)}
          current={plan.grid[drafting]}
          onPick={(id) => {
            setCell(drafting, id);
            setDrafting(null);
          }}
          onClear={() => {
            confirmEraseCell(drafting);
            setDrafting(null);
          }}
          onClose={() => setDrafting(null)}
        />
      )}
    </div>
  );
}
