import type { DialogOptions } from './ConfirmDialog';

export const eraseCellDialog = (code: string, onConfirm: () => void): DialogOptions => ({
  eyebrow: 'Clear cell',
  title: `Clear cell ${code}?`,
  message: 'This removes the room and its notes from the plan and can’t be undone.',
  confirmLabel: 'Clear cell',
  danger: true,
  onConfirm,
});

const droppedCellsNote = (dropped: number) =>
  dropped
    ? ` ${dropped} ${dropped === 1 ? 'cell has' : 'cells have'} an unknown room or invalid position and will be left empty.`
    : '';

export const replacePlanDialog = (dropped: number, onConfirm: () => void): DialogOptions => ({
  eyebrow: 'Import plan',
  title: 'Replace the current plan?',
  message:
    'The imported plan replaces every room, note, lantern and wall on the sheet.' +
    droppedCellsNote(dropped),
  confirmLabel: 'Replace',
  onConfirm,
});

export const importFailedDialog = (error: unknown): DialogOptions => ({
  eyebrow: 'Import failed',
  title: 'Could not import',
  message: error instanceof Error ? error.message : String(error),
  info: true,
});

export const clearPlanDialog = (onConfirm: () => void): DialogOptions => ({
  eyebrow: 'Clear plan',
  title: 'Clear the whole plan?',
  message: 'This removes every room, note, lantern and wall from the plan and can’t be undone.',
  confirmLabel: 'Clear plan',
  danger: true,
  onConfirm,
});
