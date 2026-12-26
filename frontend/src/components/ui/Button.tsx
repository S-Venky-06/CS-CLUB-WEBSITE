import type { ButtonHTMLAttributes } from "react";

type Variant = "main" | "quiet" | "plain" | "danger";
type Size = "normal" | "small" | "large";

const variants: Record<Variant, string> = {
  // Orange is kept for the one main action on a screen.
  main: "bg-orange text-ink hover:bg-orange-bright",
  quiet: "border border-line text-paper hover:border-paper hover:bg-violet/40",
  plain: "text-haze underline-offset-4 hover:text-paper hover:underline",
  danger: "border border-bad text-bad hover:bg-bad hover:text-ink",
};

const sizes: Record<Size, string> = {
  small: "min-h-10 px-3.5 text-sm",
  normal: "min-h-11 px-5 text-base",
  large: "min-h-13 px-7 text-lg",
};

/** Also used on links, so a link and a button that look alike share one definition. */
export function buttonClass(variant: Variant = "main", size: Size = "normal", extra = "") {
  return `inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${sizes[size]} ${extra}`;
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  /** Shows that the action is running and blocks a second press. */
  busy?: boolean;
}

export default function Button({ variant, size, busy, className, disabled, children, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={buttonClass(variant, size, className)}
    >
      {busy && <span className="spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}
