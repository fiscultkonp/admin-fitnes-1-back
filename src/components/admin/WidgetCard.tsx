import type { ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface WidgetCardProps {
  title: string;
  icon?: ReactNode;
  description?: string;
  className?: string;
  contentClassName?: string;
  children: ReactNode;
}

export default function WidgetCard({ title, icon, description, className, contentClassName, children }: WidgetCardProps) {
  return (
    <Card className={cn("dark:bg-slate-900/50 dark:border-slate-800 transition-colors duration-300", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base text-slate-900 dark:text-white">
          {icon}
          {title}
        </CardTitle>
        {description && <CardDescription className="text-xs text-slate-500 dark:text-slate-400">{description}</CardDescription>}
      </CardHeader>
      <CardContent className={contentClassName}>{children}</CardContent>
    </Card>
  );
}