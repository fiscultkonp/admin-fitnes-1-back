import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Users, Dumbbell, CreditCard, CalendarDays, ClipboardList,
  CalendarCheck, BarChart3, Wallet, Boxes, Warehouse, NotebookPen, Star, Clock,
  History, PanelLeftClose, PanelLeftOpen, HeartPulse,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { hasAccess } from "@/components/ProtectedRoute";
import type { Role } from "@/types/entities";

export interface NavItem {
  path: string;
  label: string;
  icon: React.ElementType;
  badge?: string;
}

export const NAV_ITEMS: NavItem[] = [
  { path: "/admin", label: "Дашборд", icon: LayoutDashboard },
  { path: "/admin/clients", label: "Клиенты", icon: Users },
  { path: "/admin/subscriptions", label: "Абонементы", icon: CreditCard, badge: "2" },
  { path: "/admin/services", label: "Услуги и направления", icon: Dumbbell },
  { path: "/admin/schedule", label: "Расписание занятий", icon: CalendarDays },
  { path: "/admin/trainers", label: "Тренеры", icon: ClipboardList },
  { path: "/admin/bookings", label: "Записи на занятия", icon: CalendarCheck, badge: "2" },
  { path: "/admin/visits", label: "Посещаемость", icon: BarChart3 },
  { path: "/admin/payments", label: "Платежи", icon: Wallet },
  { path: "/admin/inventory", label: "Инвентарь", icon: Boxes, badge: "2" },
  { path: "/admin/stock", label: "Склад", icon: Warehouse },
  { path: "/admin/programs", label: "Программы тренировок", icon: NotebookPen },
  { path: "/admin/reviews", label: "Отзывы", icon: Star },
  { path: "/admin/shifts", label: "Смены", icon: Clock },
  { path: "/admin/reports", label: "Отчёты", icon: BarChart3 },
  { path: "/admin/audit", label: "Журнал операций", icon: History },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  role: Role;
}

export default function Sidebar({ collapsed, onToggle, role }: SidebarProps) {
  const location = useLocation();

  const items = NAV_ITEMS.filter((i) =>
    hasAccess(role, i.path.replace("/admin", "").replace("/", "") || "dashboard")
  );

  return (
    <aside
      className={cn(
        "flex h-full flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-all duration-300 ease-in-out shadow-sm z-10",
        collapsed ? "w-[72px]" : "w-64"
      )}
    >
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-slate-100 dark:border-slate-800 px-4",
          collapsed ? "justify-center px-0" : "gap-3"
        )}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 shadow-sm shadow-emerald-600/30 text-white">
          <HeartPulse className="h-5 w-5" />
        </div>
        {!collapsed && (
          <div className="flex flex-col overflow-hidden">
            <span className="truncate text-sm font-bold text-slate-900 dark:text-white leading-tight">Фитнес-Профи</span>
            <span className="truncate text-[11px] text-slate-500 dark:text-slate-400 font-medium">АИС фитнес-клуба</span>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden p-3 scrollbar-thin">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path ||
            (item.path !== "/admin" && location.pathname.startsWith(item.path));

          const linkClasses = cn(
            "group flex items-center rounded-lg text-sm font-medium transition-all duration-200",
            collapsed ? "justify-center h-10 w-10 mx-auto" : "gap-3 px-3 py-2.5",
            isActive
              ? "bg-emerald-600 text-white shadow-sm"
              : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
          );

          return (
            <Tooltip key={item.path} delayDuration={collapsed ? 100 : 999999}>
              <TooltipTrigger asChild>
                <NavLink to={item.path} className={linkClasses}>
                  <Icon className={cn("shrink-0", collapsed ? "h-5 w-5" : "h-[18px] w-[18px]")} />
                  {!collapsed && (
                    <>
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.badge && (
                        <Badge
                          variant="secondary"
                          className={cn(
                            "h-5 px-1.5 text-[10px] font-bold",
                            isActive
                              ? "bg-white/20 text-white"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                          )}
                        >
                          {item.badge}
                        </Badge>
                      )}
                    </>
                  )}
                </NavLink>
              </TooltipTrigger>
              {collapsed && (
                <TooltipContent side="right" className="font-medium ml-1">
                  {item.label}
                </TooltipContent>
              )}
            </Tooltip>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-100 dark:border-slate-800">
        <Tooltip delayDuration={collapsed ? 100 : 999999}>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              onClick={onToggle}
              className={cn(
                "w-full text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors",
                collapsed ? "h-10 w-10 p-0 mx-auto" : "justify-start gap-3 px-3"
              )}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-5 w-5" />
              ) : (
                <>
                  <PanelLeftClose className="h-[18px] w-[18px]" />
                  <span>Свернуть меню</span>
                </>
              )}
            </Button>
          </TooltipTrigger>
          {collapsed && <TooltipContent side="right">Развернуть</TooltipContent>}
        </Tooltip>
      </div>
    </aside>
  );
}
