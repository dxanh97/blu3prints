export const ZOOM_MIN = 0.1;
export const ZOOM_MAX = 3;
export const ZOOM_STEP = 0.25;

export type ZoomStep = 1 | -1;

export const clampZoom = (zoom: number) =>
  Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(zoom * 100) / 100));

export const stepZoom = (dir: ZoomStep) => (zoom: number) =>
  (dir > 0
    ? Math.floor(zoom / ZOOM_STEP + 0.001) + 1
    : Math.ceil(zoom / ZOOM_STEP - 0.001) - 1) * ZOOM_STEP;

export const zoomPercent = (zoom: number) => Math.round(zoom * 100);
