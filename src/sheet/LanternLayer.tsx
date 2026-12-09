import { useState } from 'react';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { useOutsideMouseDown } from '../hooks/useOutsideMouseDown';
import { LANTERNS, LANTERN_BY_KEY } from '../model/lanterns';
import type { LanternColor, LanternKey, Lanterns } from '../model/lanterns';
import { LanternPicker } from './LanternPicker';

interface LanternLayerProps {
  lanterns: Lanterns;
  onChange: (key: LanternKey, color: LanternColor | null) => void;
}

export function LanternLayer({ lanterns, onChange }: LanternLayerProps) {
  const [openKey, setOpenKey] = useState<LanternKey | null>(null);
  const openLantern = openKey ? LANTERN_BY_KEY[openKey] : undefined;
  const close = () => setOpenKey(null);

  useEscapeKey(close, !!openKey);
  useOutsideMouseDown('.lantern, .lantern-pop', close, !!openKey);

  const choose = (key: LanternKey, color: LanternColor | null) => {
    onChange(key, color);
    close();
  };

  return (
    <>
      {LANTERNS.map(({ key, label, left, top }) => {
        const color = lanterns[key];
        return (
          <button
            key={key}
            className={`lantern${color ? ' set' : ''}`}
            style={{ left, top, '--lantern-color': color && `var(--lantern-${color})` }}
            onClick={() => setOpenKey(openKey === key ? null : key)}
            aria-label={`Lantern between ${label}: ${color ?? 'none'}. Click to choose a colour.`}
            aria-expanded={openKey === key}
            title={`${label} · ${color ?? 'no lantern'}`}
          />
        );
      })}
      {openLantern && (
        <LanternPicker
          lantern={openLantern}
          color={lanterns[openLantern.key]}
          onChoose={(color) => choose(openLantern.key, color)}
        />
      )}
    </>
  );
}
