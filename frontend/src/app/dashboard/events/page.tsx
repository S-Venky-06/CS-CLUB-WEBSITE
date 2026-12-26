import type { Metadata } from "next";
import Events from "@/components/admin/Events";

export const metadata: Metadata = { title: "Manage events" };

export default function Page() {
  return <Events />;
}
