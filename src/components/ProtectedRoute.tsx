import type { Role } from "@/types/entities";
import { useAuth } from "@/contexts/AuthContext";
import { Navigate, Outlet, useLocation } from "react-router-dom";

const ROLE_ROUTES: Partial<Record<Role, string[]>> = {
  admin: ["*"],
  manager: ["dashboard", "clients", "services", "subscriptions", "schedule", "trainers", "bookings", "visits", "payments", "inventory", "stock", "programs", "reviews", "shifts", "reports", "audit"],
  reception: ["dashboard", "clients", "subscriptions", "schedule", "bookings", "visits", "payments", "reviews", "shifts", "audit"],
  trainer: ["dashboard", "schedule", "bookings", "visits", "programs", "clients", "audit"],
  storekeeper: ["dashboard", "inventory", "stock", "audit"],
};

export function hasAccess(role: Role, section: string): boolean {
  const allowed = ROLE_ROUTES[role] ?? [];
  return allowed.includes("*") || allowed.includes(section);
}

export default function ProtectedRoute() {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  const section = location.pathname.replace(/^\/admin\/?/, "").split("/")[0] || "dashboard";
  if (!hasAccess(user.role, section)) return <Navigate to="/admin" replace />;

  return <Outlet />;
}
