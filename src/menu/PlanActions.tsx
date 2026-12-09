import { useRef } from 'react';
import type { ChangeEvent } from 'react';
import { Icon } from '../ui/Icon';

interface PlanActionsProps {
  canClear: boolean;
  onExport: () => void;
  onImport: (file: File) => void;
  onClear: () => void;
}

export function PlanActions({ canClear, onExport, onImport, onClear }: PlanActionsProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  const onFileChosen = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) onImport(file);
  };

  return (
    <div className="tb-row tb-actions">
      <button className="btn" onClick={onExport}>
        <Icon name="download" /> Export
      </button>
      <button className="btn" onClick={() => fileRef.current?.click()}>
        <Icon name="upload" /> Import
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        onChange={onFileChosen}
        hidden
      />
      <button className="btn btn-redline" onClick={onClear} disabled={!canClear}>
        <Icon name="erase" /> Clear
      </button>
    </div>
  );
}
