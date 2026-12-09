import { useEffect, useRef } from 'react';

export function useOutsideMouseDown(insideSelector: string, onOutside: () => void, enabled = true) {
  const handlerRef = useRef(onOutside);

  useEffect(() => {
    handlerRef.current = onOutside;
  });

  useEffect(() => {
    if (!enabled) return;
    const onDown = (e: MouseEvent) => {
      const inside = e.target instanceof Element && e.target.closest(insideSelector);
      if (!inside) handlerRef.current();
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [insideSelector, enabled]);
}
