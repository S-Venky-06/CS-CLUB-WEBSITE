import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

interface Shared {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
}

const control =
  "w-full min-h-12 rounded-lg border bg-ink px-3.5 text-base text-paper placeholder:text-haze/70 read-only:text-haze";

function describe({ id, hint, error }: Shared) {
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined,
  };
}

function Wrap({ id, label, hint, error, children }: Shared & { children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium">{label}</label>
      {children}
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-haze">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-bad">{error}</p>}
    </div>
  );
}

export function TextField({ id, label, hint, error, className = "", ...rest }: Shared & InputHTMLAttributes<HTMLInputElement>) {
  const shared = { id, label, hint, error };
  return (
    <Wrap {...shared}>
      <input type="text" {...rest} {...describe(shared)} className={`${control} ${error ? "border-bad" : "border-line"} ${className}`} />
    </Wrap>
  );
}

export function TextArea({ id, label, hint, error, className = "", ...rest }: Shared & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const shared = { id, label, hint, error };
  return (
    <Wrap {...shared}>
      <textarea rows={4} {...rest} {...describe(shared)} className={`${control} py-3 ${error ? "border-bad" : "border-line"} ${className}`} />
    </Wrap>
  );
}

export function SelectField({ id, label, hint, error, children, ...rest }: Shared & SelectHTMLAttributes<HTMLSelectElement>) {
  const shared = { id, label, hint, error };
  return (
    <Wrap {...shared}>
      <select {...rest} {...describe(shared)} className={`${control} ${error ? "border-bad" : "border-line"}`}>
        {children}
      </select>
    </Wrap>
  );
}
