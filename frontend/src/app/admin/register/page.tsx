import React from "react";
import { redirect } from "next/navigation";
import { fetchCurrentUser } from "@/lib/api/data-provider";
import { AdminAuthScreen } from "@/components/admin/AdminAuthScreen";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Register Admin | Pishori Prestige",
};

export default async function AdminRegisterPage() {
  const user = await fetchCurrentUser();
  if (user?.role === "admin") {
    redirect("/admin");
  }
  return <AdminAuthScreen initialMode="register" />;
}
