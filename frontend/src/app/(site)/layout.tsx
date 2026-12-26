import type { ReactNode } from "react";
import SiteShell from "@/components/site/SiteShell";

// Pages are served ready-made and rebuilt in the background at most once a minute.
export const revalidate = 60;

export default function SiteLayout({ children }: { children: ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
