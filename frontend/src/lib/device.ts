interface Hints {
  connection?: { saveData?: boolean; effectiveType?: string };
  deviceMemory?: number;
}

/** False for reduced motion, data saver, very slow connections and very small phones. */
export function canAnimate() {
  const { connection, deviceMemory } = navigator as Navigator & Hints;
  return (
    !matchMedia("(prefers-reduced-motion: reduce)").matches &&
    !connection?.saveData &&
    !connection?.effectiveType?.includes("2g") &&
    (deviceMemory ?? 4) >= 2
  );
}
