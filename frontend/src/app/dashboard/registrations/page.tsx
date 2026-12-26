import type { Metadata } from "next";
import { Suspense } from "react";
import Registrations from "@/components/admin/Registrations";

export const metadata: Metadata = { title: "Registrations" };

export default function Page() {
  return <Suspense><Registrations /></Suspense>;
}
