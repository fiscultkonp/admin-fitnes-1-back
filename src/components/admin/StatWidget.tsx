import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatWidgetProps {
  title: string;
  value: ReactNode;
  icon: LucideIcon;
  hint?: string;
  tone?: "default" | "success" | "warning" | "danger" | "info";
  className?: string;
}

const toneClasses = {
  default: "bg-primary/10 text-primary dark:bg-primary/20",
  success: "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400",
  warning: "bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400",
  danger: "bg-red-500/10 text-red-600 dark:bg-red-500/20 dark:text-red-400",
  info: "bg-sky-500/10 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400",
};

export default function StatWidget({ title, value, icon: Icon, hint, tone = "default", className }: StatWidgetProps) {
  return (
    <Card className={cn("py-4 transition-shadow hover:shadow-md dark:bg-slate-900/50 dark:border-slate-800", className)}>
      <CardContent className="flex items-center gap-4 px-4">
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", toneClasses[tone])}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-muted-foreground dark:text-slate-400">{title}</p>
          <p className="truncate text-xl font-bold leading-tight text-slate-900 dark:text-white">{value}</p>
          {hint && <p className="truncate text-xs text-muted-foreground dark:text-slate-400">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  );
}