import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { forgetZoom, loadZoom, saveZoom } from '../model/storage';
import { ZOOM_MAX, ZOOM_MIN, clampZoom, stepZoom } from '../model/zoom';
import type { ZoomStep } from '../model/zoom';

interface Point {
  x: number;
  y: number;
}

interface ZoomAnchor extends Point {
  fx: number;
  fy: number;
}

export interface ZoomControls {
  level: number;
  canZoomIn: boolean;
  canZoomOut: boolean;
  step: (dir: ZoomStep) => void;
  fit: () => void;
}

const PHONE_QUERY = '(max-width: 600px)';
const WHEEL_DELTA_LIMIT = 25;
const WHEEL_SENSITIVITY = 0.01;

const planOf = (sheet: HTMLElement) => sheet.querySelector<HTMLElement>('.plan')!;

function fitZoom(sheet: HTMLElement): number {
  if (window.matchMedia(PHONE_QUERY).matches) return 1;
  const px = (value: string) => parseFloat(value) || 0;
  const style = getComputedStyle(sheet);
  const label = px(style.getPropertyValue('--label'));
  const drawn = Number(sheet.style.getPropertyValue('--zoom')) || 1;
  const scaled = (px(style.paddingTop) + planOf(sheet).offsetHeight - label) / drawn;
  const fixed =
    sheet.getBoundingClientRect().top +
    window.scrollY +
    label +
    px(style.getPropertyValue('--foot')) +
    px(getComputedStyle(sheet.parentElement!).paddingBottom);
  const fit = Math.floor(((window.innerHeight - fixed) / scaled) * 100) / 100;
  return clampZoom(Math.min(1, fit));
}

function visibleCenter(sheet: HTMLElement): Point {
  const box = sheet.getBoundingClientRect();
  return {
    x: (Math.max(box.left, 0) + Math.min(box.right, window.innerWidth)) / 2,
    y: (Math.max(box.top, 0) + Math.min(box.bottom, window.innerHeight)) / 2,
  };
}

function scrollToAnchor(sheet: HTMLElement, anchor: ZoomAnchor) {
  const plan = planOf(sheet).getBoundingClientRect();
  sheet.scrollLeft += plan.left + anchor.fx * plan.width - anchor.x;
  const dy = plan.top + anchor.fy * plan.height - anchor.y;
  const scrollsItself =
    sheet.scrollHeight > sheet.clientHeight + 1 && sheet.classList.contains('zoomed');
  if (scrollsItself) sheet.scrollTop += dy;
  else window.scrollBy(0, dy);
}

export function useZoom(sheetRef: RefObject<HTMLElement | null>): ZoomControls {
  const [saved] = useState(loadZoom);
  const [level, setLevel] = useState(() => clampZoom(saved || 1));
  const chosenRef = useRef(saved !== null);
  const anchorRef = useRef<ZoomAnchor | null>(null);

  const zoomTo = useCallback(
    (next: (zoom: number) => number, point?: Point) => {
      const sheet = sheetRef.current;
      if (!sheet) return;
      const { x, y } = point ?? visibleCenter(sheet);
      const plan = planOf(sheet).getBoundingClientRect();
      anchorRef.current = {
        x,
        y,
        fx: (x - plan.left) / plan.width,
        fy: (y - plan.top) / plan.height,
      };
      chosenRef.current = true;
      setLevel((zoom) => clampZoom(next(zoom)));
    },
    [sheetRef],
  );

  const step = useCallback((dir: ZoomStep) => zoomTo(stepZoom(dir)), [zoomTo]);

  const fit = useCallback(() => {
    chosenRef.current = false;
    anchorRef.current = null;
    forgetZoom();
    if (sheetRef.current) setLevel(fitZoom(sheetRef.current));
    window.scrollTo(0, 0);
  }, [sheetRef]);

  useLayoutEffect(() => {
    const refit = () => {
      if (!chosenRef.current && sheetRef.current) setLevel(fitZoom(sheetRef.current));
    };
    refit();
    window.addEventListener('resize', refit);
    return () => window.removeEventListener('resize', refit);
  }, [sheetRef]);

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    if (!anchor) return;
    anchorRef.current = null;
    saveZoom(level);
    if (sheetRef.current) scrollToAnchor(sheetRef.current, anchor);
  }, [level, sheetRef]);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const delta = Math.max(-WHEEL_DELTA_LIMIT, Math.min(WHEEL_DELTA_LIMIT, e.deltaY));
      zoomTo((zoom) => zoom * Math.exp(-delta * WHEEL_SENSITIVITY), { x: e.clientX, y: e.clientY });
    };
    sheet.addEventListener('wheel', onWheel, { passive: false });
    return () => sheet.removeEventListener('wheel', onWheel);
  }, [sheetRef, zoomTo]);

  return {
    level,
    canZoomIn: level < ZOOM_MAX,
    canZoomOut: level > ZOOM_MIN,
    step,
    fit,
  };
}
