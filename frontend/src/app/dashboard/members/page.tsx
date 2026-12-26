import type { Metadata } from "next";
import Members from "@/components/admin/Members";

export const metadata: Metadata = { title: "Manage members" };

export default function Page() {
  return <Members />;
}
