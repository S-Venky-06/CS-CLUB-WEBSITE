const RADII = [62, 108, 154];
const WIDTH = 27;

/** A clockwise arc around the centre of a 400 x 400 drawing. 0 degrees points right. */
function arc(radius: number, from: number, to: number) {
  const point = (degrees: number) => {
    const angle = (degrees * Math.PI) / 180;
    return `${(200 + radius * Math.cos(angle)).toFixed(2)} ${(200 + radius * Math.sin(angle)).toFixed(2)}`;
  };
  return `M${point(from)}A${radius} ${radius} 0 ${to - from > 180 ? 1 : 0} 1 ${point(to)}`;
}

/**
 * The keyhole and signal from the club's logo. With `taken`, the orange signal becomes a
 * meter that fills from the inside out as places go. Without it, it is simply the mark.
 */
export default function SignalArcs({ taken, className = "" }: { taken?: number; className?: string }) {
  return (
    <svg viewBox="20 20 360 360" fill="none" aria-hidden="true" className={`signal ${className}`}>
      <circle cx="200" cy="200" r="21" className="fill-orange" />
      {RADII.map((radius, index) => (
        <path key={radius} d={arc(radius, 47, 313)} pathLength={1} strokeWidth={WIDTH} className={`signal-ring signal-${index} stroke-paper`} />
      ))}
      {RADII.map((radius, index) => {
        const filled = taken === undefined ? 1 : Math.min(1, Math.max(0, taken * RADII.length - index));
        return (
          <g key={radius}>
            <path d={arc(radius, -33, 33)} strokeWidth={WIDTH} className="stroke-violet" />
            {filled > 0 && (
              <path
                d={arc(radius, -33, 33)}
                pathLength={1}
                strokeWidth={WIDTH}
                strokeDasharray={`${filled} 1`}
                className={`signal-live signal-${index} stroke-orange`}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
