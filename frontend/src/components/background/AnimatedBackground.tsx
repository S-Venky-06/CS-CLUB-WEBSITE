/** Static on purpose: an always-running canvas drained batteries and slowed scrolling on phones. */
export default function AnimatedBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-[#0A0710]" aria-hidden="true">
      {/* Base grid */}
      <div className="absolute inset-0 bg-grid opacity-100" />

      {/* Primary Violet Orb */}
      <div
        className="absolute top-0 left-1/4 -translate-x-1/2 w-[800px] h-[800px] rounded-full opacity-20 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at center, rgba(84,39,106,0.4) 0%, transparent 60%)",
        }}
      />

      {/* Magenta Glow Accent Orb */}
      <div
        className="absolute top-1/2 right-0 translate-x-1/4 w-[600px] h-[600px] rounded-full opacity-15 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at center, rgba(178,58,135,0.3) 0%, transparent 60%)",
        }}
      />

      {/* Deep Magenta Orb */}
      <div
        className="absolute bottom-0 left-0 -translate-x-1/4 translate-y-1/4 w-[700px] h-[700px] rounded-full opacity-15 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at center, rgba(122,29,92,0.3) 0%, transparent 60%)",
        }}
      />
    </div>
  );
}
