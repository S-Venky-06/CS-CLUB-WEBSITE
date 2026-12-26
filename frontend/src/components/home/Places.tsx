/** One mark for each place, up to 120. The bright ones are taken. */
export default function Places({ left, of, className = "max-w-[24rem]" }: { left: number; of: number; className?: string }) {
  const marks = Math.min(120, Math.max(1, of)), taken = Math.round((1 - left / Math.max(1, of)) * marks);
  // From magenta to orange around the dial.
  const colour = (i: number) => `rgb(${Math.round(178 + (66 * i) / marks)} ${Math.round(58 + (62 * i) / marks)} ${Math.round(135 - (103 * i) / marks)})`;
  return (
    <div className={`relative w-full [container-type:inline-size] ${className}`}>
      <svg viewBox="-110 -110 220 220" aria-hidden="true" className="dial moves h-auto w-full">
        {Array.from({ length: marks }, (_, i) => (
          <line key={i} x2="0" y1="-78" y2={i < taken ? "-106" : "-92"} transform={`rotate(${((i * 360) / marks).toFixed(2)})`} stroke={i < taken ? colour(i) : "#4A3763"} strokeWidth={Math.min(6, 300 / marks)} strokeLinecap="round" />
        ))}
      </svg>
      <p className="absolute inset-0 grid place-content-center text-center">
        <span className="gradient-number font-heading text-[25cqw] font-bold leading-[0.9] tracking-tight">{left}</span>
        <span className="mt-1 text-[max(0.75rem,4.8cqw)] font-semibold">of {of} places left</span>
      </p>
    </div>
  );
}
