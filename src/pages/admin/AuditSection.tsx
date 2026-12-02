import { useEffect, useState } from "react";
import { History, ShieldCheck, Filter, Clock, FileText, Hash, Activity, LogIn } from "lucide-react";
import StatWidget from "@/components/admin/StatWidget";
import WidgetCard from "@/components/admin/WidgetCard";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { subscribeAudit } from "@/services/authService";
import type { AuditEntry, Role } from "@/types/entities";
import { ROLE_LABELS } from "@/types/entities";

const ACTION_LABELS: Record<AuditEntry["action"], string> = {
  create: "Создание",
  update: "Изменение",
  delete: "Удаление",
  login: "Вход",
  logout: "Выход",
};

const ACTION_TONE: Record<AuditEntry["action"], string> = {
  create: "bg-emerald-500",
  update: "bg-sky-500",
  delete: "bg-red-500",
  login: "bg-emerald-600",
  logout: "bg-slate-400",
};

export default function AuditSection() {
  const [items, setItems] = useState<AuditEntry[]>([]);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [tab, setTab] = useState("all"); // <-- СОСТОЯНИЕ ДЛЯ ТАБА
  const [selected, setSelected] = useState<AuditEntry | null>(null);

  useEffect(() => subscribeAudit(setItems), []);

  // Сегодняшняя дата в формате, как в a.at (например, "30.11.2026")
  const todayStr = new Date().toLocaleDateString("ru-RU");

  const list = items
    .filter((a) => actionFilter === "all" || a.action === actionFilter)
    .filter((a) => roleFilter === "all" || a.role === roleFilter)
    .filter((a) => tab === "all" || a.at.startsWith(todayStr)) // <-- ФИЛЬТР ПО ТАБУ
    .filter((a) => JSON.stringify(a).toLowerCase().includes(search.toLowerCase()));

  const today = items.filter((a) => a.at.startsWith(todayStr)).length;
  const deletes = items.filter((a) => a.action === "delete").length;
  const byRole = (r: Role) => items.filter((a) => a.role === r).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-600/10 text-emerald-600 dark:bg-emerald-600/20 dark:text-emerald-400 border border-emerald-600/20 dark:border-emerald-600/30">
          <History className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Журнал операций</h1>
          <p className="text-sm text-muted-foreground dark:text-slate-400">Полная история действий сотрудников в системе</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
        <StatWidget title="Всего записей" value={items.length} icon={History} tone="info" />
        <StatWidget title="Сегодня" value={today} icon={Activity} tone="success" hint="Операций за день" />
        <StatWidget title="Удалений" value={deletes} icon={Filter} tone="danger" />
        <StatWidget title="Входов в систему" value={items.filter((a) => a.action === "login").length} icon={LogIn} tone="default" />
        <StatWidget title="Операций менеджеров" value={byRole("manager")} icon={ShieldCheck} tone="warning" hint={ROLE_LABELS.manager} />
        <StatWidget title="Операций кладовщиков" value={byRole("storekeeper")} icon={ShieldCheck} tone="success" hint={ROLE_LABELS.storekeeper} />
      </div>

      <Card className="dark:bg-slate-900/50 dark:border-slate-800">
        <CardContent className="pt-4">
          <div className="flex flex-wrap items-center gap-3 pb-4">
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Поиск по журналу..." className="max-w-xs dark:bg-slate-800/50 dark:border-slate-700" />
            <Select value={actionFilter} onValueChange={setActionFilter}>
              <SelectTrigger className="w-[170px] dark:bg-slate-800/50 dark:border-slate-700"><SelectValue placeholder="Действие" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все действия</SelectItem>
                {Object.keys(ACTION_LABELS).map((a) => (
                  <SelectItem key={a} value={a}>{ACTION_LABELS[a as AuditEntry["action"]]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-[190px] dark:bg-slate-800/50 dark:border-slate-700"><SelectValue placeholder="Роль" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все роли</SelectItem>
                {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                  <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {/* ПРИВЯЗЫВАЕМ TABS К СОСТОЯНИЮ */}
            <Tabs value={tab} onValueChange={setTab} className="ml-auto">
              <TabsList className="dark:bg-slate-800">
                <TabsTrigger value="all" className="dark:data-[state=active]:bg-slate-700">Все</TabsTrigger>
                <TabsTrigger value="today" className="dark:data-[state=active]:bg-slate-700">Сегодня: {today}</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <ScrollArea className="h-[480px] pr-3">
            <Table>
              <TableHeader>
                <TableRow className="dark:border-slate-800 hover:bg-transparent">
                  <TableHead className="dark:text-slate-300">Время</TableHead>
                  <TableHead className="dark:text-slate-300">Сотрудник</TableHead>
                  <TableHead className="dark:text-slate-300">Действие</TableHead>
                  <TableHead className="dark:text-slate-300">Объект</TableHead>
                  <TableHead className="dark:text-slate-300">Детали</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((a) => (
                  <TableRow
                    key={a.id}
                    className="dark:border-slate-800 dark:hover:bg-slate-800/50 cursor-pointer"
                    onClick={() => setSelected(a)}
                  >
                    <TableCell className="font-mono text-sm whitespace-nowrap dark:text-slate-300">{a.at}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-7 w-7">
                          <AvatarFallback className="text-[10px] bg-emerald-100 dark:bg-emerald-600/20 text-orange-700 dark:text-emerald-400 font-semibold">
                            {a.userName.split(" ").slice(0, 2).map((w) => w[0]).join("")}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium dark:text-slate-200">{a.userName}</p>
                          <p className="text-xs text-muted-foreground dark:text-slate-400">{ROLE_LABELS[a.role]}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell><Badge className={ACTION_TONE[a.action]}>{ACTION_LABELS[a.action]}</Badge></TableCell>
                    <TableCell>
                      <p className="text-sm font-medium dark:text-slate-200">{a.entity}</p>
                      <p className="text-xs text-muted-foreground dark:text-slate-400 font-mono">{a.entityId}</p>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground dark:text-slate-400 max-w-[320px]">{a.details}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      <WidgetCard title="Активность по действиям" icon={<Activity className="h-4 w-4 text-sky-500" />} description="Распределение операций по типам">
        <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {(Object.keys(ACTION_LABELS) as AuditEntry["action"][]).map((act) => (
            <div key={act} className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-700 p-3">
              <Badge className={ACTION_TONE[act]}>{ACTION_LABELS[act]}</Badge>
              <Badge variant="secondary" className="dark:bg-slate-800 dark:text-slate-300">
                {items.filter((a) => a.action === act).length}
              </Badge>
            </div>
          ))}
        </div>
      </WidgetCard>

      <WidgetCard title="Последние операции" icon={<Clock className="h-4 w-4 text-amber-500" />} description="Самые свежие записи журнала">
        <div className="grid gap-3 md:grid-cols-2">
          {items.slice(0, 6).map((a) => (
            <div key={a.id} className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 p-3">
              <Badge className={ACTION_TONE[a.action]}>{ACTION_LABELS[a.action]}</Badge>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium dark:text-slate-200">{a.entity} · {a.userName}</p>
                <p className="text-xs text-muted-foreground dark:text-slate-400">{a.at}</p>
              </div>
            </div>
          ))}
        </div>
      </WidgetCard>

      <WidgetCard title="Активность по сотрудникам" icon={<History className="h-4 w-4 text-emerald-600" />} description="Кто чаще всего работает с системой">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Object.values(
            items.reduce<Record<string, { name: string; role: Role; count: number }>>((acc, a) => {
              if (!acc[a.userName]) acc[a.userName] = { name: a.userName, role: a.role, count: 0 };
              acc[a.userName].count++;
              return acc;
            }, {})
          ).sort((a, b) => b.count - a.count).map((u) => (
            <div key={u.name} className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 p-3">
              <Avatar className="h-9 w-9">
                <AvatarFallback className="bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-400 text-xs font-semibold">
                  {u.name.split(" ").slice(0, 2).map((w) => w[0]).join("")}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium dark:text-slate-200">{u.name}</p>
                <p className="text-xs text-muted-foreground dark:text-slate-400">{ROLE_LABELS[u.role]}</p>
              </div>
              <Badge variant="secondary" className="dark:bg-slate-800 dark:text-slate-300">{u.count}</Badge>
            </div>
          ))}
        </div>
      </WidgetCard>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-lg dark:bg-slate-900 dark:border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-slate-900 dark:text-white">Детали операции</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-5">
              <div className="flex items-center gap-4">
                <Avatar className="h-14 w-14 border-2 border-emerald-600/30">
                  <AvatarFallback className="bg-emerald-600/10 text-orange-600 dark:text-emerald-400 text-lg font-bold">
                    {selected.userName.split(" ").slice(0, 2).map((w) => w[0]).join("")}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-bold text-slate-900 dark:text-white truncate">{selected.userName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{ROLE_LABELS[selected.role]}</p>
                </div>
                <Badge className={ACTION_TONE[selected.action]}>{ACTION_LABELS[selected.action]}</Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 space-y-2">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Время</p>
                  <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                    <Clock className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>{selected.at}</span>
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 space-y-2">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Объект</p>
                  <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                    <FileText className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span className="truncate">{selected.entity}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                    <Hash className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span className="font-mono truncate">{selected.entityId}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-3">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Детали</p>
                <p className="text-sm text-slate-700 dark:text-slate-300">{selected.details}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}