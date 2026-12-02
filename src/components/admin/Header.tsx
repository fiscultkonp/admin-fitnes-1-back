import { Bell, Search, LogOut, UserCircle, Sun, Moon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList,
  BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { useAuth } from "@/contexts/AuthContext";
import { ROLE_LABELS } from "@/types/entities";
import { NAV_ITEMS } from "./Sidebar";
import { useTheme } from "@/hooks/useTheme";

interface HeaderProps {
  currentPath: string;
}

export default function Header({ currentPath }: HeaderProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const section = NAV_ITEMS.find((i) => i.path === currentPath);
  const initials = (user?.name ?? "")
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

  return (
    <header className="flex h-16 shrink-0 items-center gap-4 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-4 md:px-6 transition-colors duration-300">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <button onClick={() => navigate("/admin")} className="cursor-pointer text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400">АИС Фитнес-Профи</button>
            </BreadcrumbLink>
          </BreadcrumbItem>
          {section && section.path !== "/admin" && (
            <>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage className="text-slate-900 dark:text-white">{section.label}</BreadcrumbPage>
              </BreadcrumbItem>
            </>
          )}
        </BreadcrumbList>
      </Breadcrumb>

      <div className="ml-auto flex items-center gap-3">
        <div className="relative hidden md:block">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input 
            placeholder="Поиск по системе..." 
            className="w-56 lg:w-72 pl-9 bg-transparent dark:bg-slate-800/50 border-slate-200 dark:border-slate-700" 
          />
        </div>

        <Button
          variant="outline"
          size="icon"
          onClick={toggleTheme}
          className="relative overflow-hidden transition-all duration-300 border-slate-200 dark:border-slate-700 hover:border-emerald-600 hover:text-emerald-600 dark:hover:border-emerald-400 dark:hover:text-emerald-400"
          title={theme === "dark" ? "Включить светлую тему" : "Включить темную тему"}
        >
          {theme === "dark" ? (
            <Sun className="h-[18px] w-[18px] transition-transform duration-300 rotate-0 scale-100" />
          ) : (
            <Moon className="h-[18px] w-[18px] transition-transform duration-300 rotate-0 scale-100" />
          )}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" className="relative border-slate-200 dark:border-slate-700">
              <Bell className="h-4 w-4" />
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-[9px] font-bold text-white">3</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72 dark:bg-slate-900 dark:border-slate-800">
            <DropdownMenuLabel className="dark:text-white">Уведомления</DropdownMenuLabel>
            <DropdownMenuSeparator className="dark:bg-slate-800" />
            <DropdownMenuItem className="flex-col items-start gap-1 dark:hover:bg-slate-800">
              <span className="text-sm font-medium dark:text-slate-200">Абонемент АБ-2026-0102 истекает</span>
              <span className="text-xs text-muted-foreground dark:text-slate-400">Кузнецова А.Д., осталось 3 визита</span>
            </DropdownMenuItem>
            <DropdownMenuItem className="flex-col items-start gap-1 dark:hover:bg-slate-800">
              <span className="text-sm font-medium dark:text-slate-200">Коврики для йоги — ниже минимума</span>
              <span className="text-xs text-muted-foreground dark:text-slate-400">Остаток 8 при норме 15</span>
            </DropdownMenuItem>
            <DropdownMenuItem className="flex-col items-start gap-1 dark:hover:bg-slate-800">
              <span className="text-sm font-medium dark:text-slate-200">Новые записи ЗП-0453, ЗП-0450</span>
              <span className="text-xs text-muted-foreground dark:text-slate-400">Требуется подтверждение ресепшн</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-accent dark:hover:bg-slate-800">
              <Avatar className="h-9 w-9 border border-slate-200 dark:border-slate-700">
                <AvatarFallback className="bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-semibold text-sm">{initials}</AvatarFallback>
              </Avatar>
              <div className="hidden text-left md:block">
                <p className="text-sm font-medium leading-tight text-slate-900 dark:text-white">{user?.name}</p>
                <Badge variant="secondary" className="mt-0.5 text-[10px] dark:bg-slate-800 dark:text-slate-300">{user ? ROLE_LABELS[user.role] : ""}</Badge>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 dark:bg-slate-900 dark:border-slate-800">
            <DropdownMenuLabel className="flex items-center gap-2 dark:text-white">
              <UserCircle className="h-4 w-4" />
              {user?.email}
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="dark:bg-slate-800" />
            <DropdownMenuItem className="text-destructive dark:text-red-400 dark:hover:bg-slate-800" onClick={() => { logout(); navigate("/login", { replace: true }); }}>
              <LogOut className="h-4 w-4 mr-2" />
              Выйти из системы
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}