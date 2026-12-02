import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface DetailFieldProps {
  icon?: LucideIcon;
  label: string;
  value: ReactNode;
  iconClassName?: string;
}

export default function DetailField({ icon: Icon, label, value, iconClassName }: DetailFieldProps) {
  return (
    <div className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
      {Icon && <Icon className={cn("h-4 w-4 mt-0.5 shrink-0 text-orange-500 dark:text-orange-400", iconClassName)} />}
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{label}</p>
        <div className="break-words">{value}</div>
      </div>
    </div>
  );
}

export function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 space-y-2.5">
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{title}</p>
      {children}
    </div>
  );
}
