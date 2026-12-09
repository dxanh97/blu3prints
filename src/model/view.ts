export const VIEWS = ['rooms', 'notes'] as const;

export type View = (typeof VIEWS)[number];

export const DEFAULT_VIEW: View = 'rooms';

export const isView = (value: unknown): value is View => VIEWS.some((view) => view === value);
