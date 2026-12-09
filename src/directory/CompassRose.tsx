const TICK_COUNT = 8;
const CARDINAL_ANGLES = [0, 90, 180, 270];
const DIAGONAL_ANGLES = [45, 135, 225, 315];

interface CompassPointProps {
  angle: number;
  length: number;
  half: number;
}

function CompassPoint({ angle, length, half }: CompassPointProps) {
  return (
    <g transform={`rotate(${angle})`}>
      <path className="compass-solid" d={`M0 0V${-length}L${-half} ${-half}Z`} />
      <path className="compass-open" d={`M0 0V${-length}L${half} ${-half}Z`} />
    </g>
  );
}

export function CompassRose() {
  return (
    <svg className="compass" viewBox="-100 -100 200 200" aria-hidden="true">
      <circle className="compass-face" r="58" />
      <circle className="compass-ring" r="58" />
      <circle className="compass-ring" r="47" />
      {Array.from({ length: TICK_COUNT }, (_, i) => (
        <path
          key={i}
          className="compass-ring"
          transform={`rotate(${22.5 + i * 45})`}
          d="M0 -47V-58"
        />
      ))}
      {DIAGONAL_ANGLES.map((angle) => (
        <CompassPoint key={angle} angle={angle} length={55} half={8} />
      ))}
      {CARDINAL_ANGLES.map((angle) => (
        <CompassPoint key={angle} angle={angle} length={74} half={11} />
      ))}
      <text y="-87">N</text>
      <text x="87">E</text>
      <text y="87">S</text>
      <text x="-87">W</text>
    </svg>
  );
}
