import type { ReactNode } from "react";

interface Props {
  /** The small orange title above. */
  label: string;
  title: string;
  /** The end of the title, in the moving magenta and orange. */
  accent: string;
  children?: ReactNode;
  as?: "h1" | "h2";
  className?: string;
}

export default function SectionHeading({ label, title, accent, children, as: Tag = "h2", className = "" }: Props) {
  return (
    <div className={`mx-auto max-w-3xl text-center ${className}`}>
      <p className="kicker">{label}</p>
      <Tag className="mt-4 text-[clamp(2.1rem,1.3rem+3.2vw,3.75rem)] leading-[1.08] tracking-tight">
        {title} <span className="gradient-text">{accent}</span>
      </Tag>
      {children && <p className="mx-auto mt-5 max-w-2xl text-lg text-haze sm:text-xl">{children}</p>}
    </div>
  );
}
