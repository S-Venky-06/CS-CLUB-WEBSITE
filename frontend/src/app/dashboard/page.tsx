import type { Metadata } from "next";
import Overview from "@/components/admin/Overview";

export const metadata: Metadata = { title: "Admin overview" };

export default function Page() {
  return <Overview />;
}
