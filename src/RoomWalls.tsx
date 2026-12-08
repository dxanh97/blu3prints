export const ROOM_SIDES = ['n', 'e', 's', 'w'] as const;

export type RoomSide = (typeof ROOM_SIDES)[number];

export function RoomWalls({ doors }: { doors: string }) {
  return (
    <span className="room-walls" aria-hidden="true">
      {ROOM_SIDES.map((side) => (
        <span
          key={side}
          className={`room-side room-side-${side}${doors.includes(side) ? ' door' : ''}`}
        />
      ))}
    </span>
  );
}
