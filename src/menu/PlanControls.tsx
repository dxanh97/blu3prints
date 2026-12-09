import type { ZoomControls } from '../hooks/useZoom';
import type { View } from '../model/view';
import { zoomPercent } from '../model/zoom';
import { Icon } from '../ui/Icon';
import type { IconName } from '../ui/Icon';

const VIEW_OPTIONS: { view: View; label: string; icon: IconName }[] = [
  { view: 'rooms', label: 'Rooms', icon: 'image' },
  { view: 'notes', label: 'Notes', icon: 'note' },
];

interface PlanControlsProps {
  view: View;
  onView: (view: View) => void;
  zoom: ZoomControls;
}

export function PlanControls({ view, onView, zoom }: PlanControlsProps) {
  const percent = zoomPercent(zoom.level);
  return (
    <div className="plan-controls">
      <div className="seg view-switch" role="group" aria-label="Plan shows">
        {VIEW_OPTIONS.map((option) => (
          <button
            key={option.view}
            className="btn"
            onClick={() => onView(option.view)}
            aria-pressed={view === option.view}
          >
            <Icon name={option.icon} /> {option.label}
          </button>
        ))}
      </div>
      <div className="zoom" role="group" aria-label="Zoom">
        <button
          className="btn btn-icon"
          onClick={() => zoom.step(-1)}
          disabled={!zoom.canZoomOut}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <Icon name="minus" />
        </button>
        <button
          className="btn zoom-value"
          onClick={zoom.fit}
          aria-label={`Zoom ${percent}%. Click to fit the whole plan.`}
          title="Fit the whole plan"
        >
          {percent}%
        </button>
        <button
          className="btn btn-icon"
          onClick={() => zoom.step(1)}
          disabled={!zoom.canZoomIn}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <Icon name="plus" />
        </button>
      </div>
    </div>
  );
}
