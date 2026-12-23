import { Desk } from "@/components/admin/Desk";
import { Login } from "@/components/admin/Login";
import { adminPassword, isAdmin } from "@/lib/server/auth";

export const dynamic = "force-dynamic";
export default async function Page() {
  if (await isAdmin()) return <Desk />;
  return <Login off={!adminPassword()} dev={process.env.NODE_ENV !== "production" && !process.env.ADMIN_PASSWORD} />;
}
