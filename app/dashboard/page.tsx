import { redirect } from "next/navigation";
import { defaultDashboardForRole, getCurrentUser } from "@/lib/session";

export default async function DashboardRedirectPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  redirect(defaultDashboardForRole(user.role));
}
