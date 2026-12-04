import React from "react";
import { redirect } from "next/navigation";
import { fetchCurrentUser } from "@/lib/api/data-provider";
import { AdminAuthScreen } from "@/components/admin/AdminAuthScreen";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Sign In | Pishori Prestige",
};

export default async function AdminLoginPage() {
  const user = await fetchCurrentUser();
  if (user?.role === "admin") {
    redirect("/admin");
  }
  return <AdminAuthScreen initialMode="login" />;
}
