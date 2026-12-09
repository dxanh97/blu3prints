import { useCallback } from 'react';
import type { CardId } from '../model/grid';
import type { LanternColor, LanternKey } from '../model/lanterns';
import { emptyPlan } from '../model/plan';
import type { Plan } from '../model/plan';
import {
  loadGrid,
  loadLanterns,
  loadNotes,
  loadWalls,
  saveGrid,
  saveLanterns,
  saveNotes,
  saveWalls,
} from '../model/storage';
import type { WallKey } from '../model/walls';
import { usePersistentState } from './usePersistentState';

const without = <K extends PropertyKey, V>(record: Record<K, V>, key: K) => {
  const { [key]: _, ...rest } = record;
  return rest as Record<K, V>;
};

export function usePlan() {
  const [grid, setGrid] = usePersistentState(loadGrid, saveGrid);
  const [lanterns, setLanterns] = usePersistentState(loadLanterns, saveLanterns);
  const [walls, setWalls] = usePersistentState(loadWalls, saveWalls);
  const [notes, setNotes] = usePersistentState(loadNotes, saveNotes);

  const setCell = useCallback(
    (index: number, id: CardId | null) =>
      setGrid((current) => current.map((value, i) => (i === index ? id : value))),
    [setGrid],
  );

  const setNote = useCallback(
    (index: number, text: string) =>
      setNotes((current) => (text ? { ...current, [index]: text } : without(current, index))),
    [setNotes],
  );

  const eraseCell = useCallback(
    (index: number) => {
      setCell(index, null);
      setNote(index, '');
    },
    [setCell, setNote],
  );

  const toggleWall = useCallback(
    (key: WallKey) =>
      setWalls((current) =>
        current[key] ? without(current, key) : { ...current, [key]: true as const },
      ),
    [setWalls],
  );

  const setLantern = useCallback(
    (key: LanternKey, color: LanternColor | null) =>
      setLanterns((current) =>
        color ? { ...without(current, key), [key]: color } : without(current, key),
      ),
    [setLanterns],
  );

  const replacePlan = useCallback(
    (next: Plan) => {
      setGrid(next.grid);
      setLanterns(next.lanterns);
      setWalls(next.walls);
      setNotes(next.notes);
    },
    [setGrid, setLanterns, setWalls, setNotes],
  );

  const clearPlan = useCallback(() => replacePlan(emptyPlan()), [replacePlan]);

  const plan: Plan = { grid, lanterns, walls, notes };

  return { plan, setCell, setNote, eraseCell, toggleWall, setLantern, replacePlan, clearPlan };
}
