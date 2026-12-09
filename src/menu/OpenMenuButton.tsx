import { Icon } from '../ui/Icon';

export function OpenMenuButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      className="btn btn-icon menu-open"
      onClick={onOpen}
      aria-label="Open menu"
      aria-expanded="false"
      title="Open menu"
    >
      <Icon name="menu" />
    </button>
  );
}
