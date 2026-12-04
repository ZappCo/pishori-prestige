import React from "react";
import { AdminClient } from "@/components/admin/AdminClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Dashboard | Pishori Prestige",
};

export default function AdminPage() {
  return <AdminClient />;
}
