import { useEffect, useState } from "react";
import { Pencil, Trash2, Activity, CalendarCheck, UserX, Users, TrendingUp, CalendarDays,
  User, DoorOpen, Clock, FileText, CalendarX, CheckCircle2
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import EntitySectionShell from "@/components/admin/EntitySectionShell";
import EntityFormDialog, { Field } from "@/components/admin/EntityFormDialog";
import StatWidget from "@/components/admin/StatWidget";
import WidgetCard from "@/components/admin/WidgetCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip,
  BarChart, Bar,
} from "recharts";
import { visitService, scheduleService, clientService } from "@/services/dataService";
import { useToast } from "@/hooks/use-toast";
import type { Visit, ScheduleLesson, Client } from "@/types/entities";

const schema = z.object({
  clientId: z.string().min(1, "Выберите клиента"),
  lessonId: z.string().min(1, "Выберите занятие"),
  date: z.string().min(8),
  time: z.string().min(4),
  group: z.string().min(2, "Укажите группу"),
  checkedIn: z.boolean(),
});
type FormValues = z.infer<typeof schema>;
const empty: FormValues = { clientId: "", lessonId: "", date: "", time: "", group: "", checkedIn: true };

const TODAY = "2026-11-29";

export default function VisitsSection() {
  const { toast } = useToast();
  const [items, setItems] = useState<Visit[] | null>(null);
  const [lessons, setLessons] = useState<ScheduleLesson[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Visit | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Visit | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: empty });

  useEffect(() => {
    const u1 = visitService.subscribe(setItems);
    const u2 = scheduleService.subscribe(setLessons);
    const u3 = clientService.subscribe(setClients);
    return () => { u1(); u2(); u3(); };
  }, []);

  const openCreate = () => { setEditing(null); setFormOpen(true); form.reset(empty); };
  const openEdit = (v: Visit) => {
    setEditing(v); setFormOpen(true);
    form.reset({ clientId: v.clientId, lessonId: v.lessonId, date: v.date, time: v.time, group: v.group, checkedIn: v.checkedIn });
  };

  const onSubmit = async (v: FormValues) => {
    if (editing) {
      await visitService.update(editing.id, v);
      toast({ title: "Посещение обновлено" });
    } else {
      await visitService.create(v);
      toast({ title: "Посещение отмечено" });
    }
    setFormOpen(false);
  };

  const onDelete = async () => {
    if (!deleteTarget) return;
    await visitService.remove(deleteTarget.id);
    toast({ title: "Посещение удалено" });
    setDeleteTarget(null);
  };

  const list = items ?? [];
  const clientName = (id: string) => clients.find((c) => c.id === id)?.fullName ?? "—";
  const lessonObj = (id: string) => lessons.find((x) => x.id === id);
  const lessonLabel = (id: string) => {
    const l = lessonObj(id);
    return l ? `${l.date} ${l.startTime}–${l.endTime} · ${l.hall}` : "—";
  };
  const today = list.filter((v) => v.date === TODAY);
  const month = list.filter((v) => v.date.startsWith("2026-11"));
  const missed = list.filter((v) => !v.checkedIn).length;

  const byGroup = Object.entries(
    list.reduce<Record<string, { total: number; missed: number }>>((acc, v) => {
      if (!acc[v.group]) acc[v.group] = { total: 0, missed: 0 };
      acc[v.group].total++;
      if (!v.checkedIn) acc[v.group].missed++;
      return acc;
    }, {})
  ).map(([group, v]) => ({ name: group, visits: v.total, missed: v.missed }));

  const byClient = Object.entries(
    list.reduce<Record<string, number>>((acc, v) => {
      acc[v.clientId] = (acc[v.clientId] ?? 0) + 1;
      return acc;
    }, {})
  ).map(([id, count]) => ({ name: clientName(id), count }))
    .sort((a, b) => b.count - a.count).slice(0, 6);

  const dynamics = ["2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29"].map((d) => ({
    date: d.slice(5),
    visits: list.filter((v) => v.date === d && v.checkedIn).length,
    missed: list.filter((v) => v.date === d && !v.checkedIn).length,
  }));

  const checkInRate = list.length ? Math.round((list.filter((v) => v.checkedIn).length / list.length) * 100) : 0;

  return (
    <EntitySectionShell<Visit>
      title="Посещаемость"
      description="Отметки посещений занятий, пропуски и активность клиентов"
      icon={Activity}
      items={items}
      searchValue={search}
      onSearch={setSearch}
      searchPlaceholder="Поиск по клиенту или группе..."
      onAdd={openCreate}
      addLabel="Отметить посещение"

      renderDetails={(v) => (
        <div className="space-y-5">
          {/* Шапка */}
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <Activity className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold text-slate-900 dark:text-white truncate">{clientName(v.clientId)}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{v.date === TODAY ? "Сегодня" : v.date} · {v.time}</p>
            </div>
            <Badge className={v.checkedIn ? "bg-emerald-600" : "bg-red-500"}>
              {v.checkedIn ? "Пришёл" : "Пропуск"}
            </Badge>
          </div>

          {/* Клиент + группа */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 space-y-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Клиент</p>
              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <User className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>{clientName(v.clientId)}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <Users className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>Группа: {v.group}</span>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 space-y-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Когда</p>
              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <CalendarDays className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>{v.date}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <Clock className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>{v.time}</span>
              </div>
            </div>
          </div>

          {/* Занятие */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 space-y-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Занятие</p>
            <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              <DoorOpen className="h-4 w-4 text-emerald-500 shrink-0" />
              <span>{lessonLabel(v.lessonId)}</span>
            </div>
          </div>
        </div>
      )}

      formDialog={
        <EntityFormDialog open={formOpen} onOpenChange={setFormOpen} editing={!!editing} title={editing ? "Редактирование посещения" : "Отметка посещения"} onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Клиент" error={form.formState.errors.clientId?.message} className="sm:col-span-2">
              <Select value={form.watch("clientId")} onValueChange={(v) => form.setValue("clientId", v)}>
                <SelectTrigger><SelectValue placeholder="Выберите клиента" /></SelectTrigger>
                <SelectContent>
                  {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.fullName}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Занятие" error={form.formState.errors.lessonId?.message} className="sm:col-span-2">
              <Select value={form.watch("lessonId")} onValueChange={(v) => form.setValue("lessonId", v)}>
                <SelectTrigger><SelectValue placeholder="Выберите занятие" /></SelectTrigger>
                <SelectContent>
                  {lessons.map((l) => (
                    <SelectItem key={l.id} value={l.id}>{l.date} {l.startTime} — {l.hall}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Дата"><Input type="date" {...form.register("date")} /></Field>
            <Field label="Время"><Input type="time" {...form.register("time")} /></Field>
            <Field label="Группа" error={form.formState.errors.group?.message} className="sm:col-span-2">
              <Input {...form.register("group")} placeholder="Хатха-йога" />
            </Field>
            <div className="flex items-center justify-between rounded-lg border p-3 sm:col-span-2">
              <div>
                <p className="text-sm font-medium">Клиент пришёл</p>
                <p className="text-xs text-muted-foreground">Отметка о фактическом посещении</p>
              </div>
              <Switch checked={form.watch("checkedIn")} onCheckedChange={(v) => form.setValue("checkedIn", v)} />
            </div>
          </div>
        </EntityFormDialog>
      }
      widgets={
        <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
          <StatWidget title="За сегодня" value={today.filter((v) => v.checkedIn).length} icon={CalendarCheck} tone="success" />
          <StatWidget title="За месяц" value={month.length} icon={CalendarDays} tone="info" />
          <StatWidget title="Пропуски" value={missed} icon={UserX} tone="danger" />
          <StatWidget title="Групп" value={byGroup.length} icon={Users} tone="default" />
          <StatWidget title="Активных клиентов" value={byClient.length} icon={Activity} tone="info" />
          <StatWidget title="Посещаемость" value={`${checkInRate}%`} icon={TrendingUp} tone="warning" hint="Доля «пришёл»" />
        </div>
      }
      columns={[
        { header: "Дата", render: (v) => <span className="font-mono text-sm">{v.date === TODAY ? "Сегодня" : v.date}</span> },
        { header: "Время", render: (v) => <span>{v.time}</span> },
        { header: "Клиент", render: (v) => <span className="font-medium">{clientName(v.clientId)}</span> },
        { header: "Группа", render: (v) => <Badge variant="secondary">{v.group}</Badge> },
        {
          header: "Отметка", render: (v) => (
            <Badge className={v.checkedIn ? "bg-emerald-600" : "bg-red-500"}>
              {v.checkedIn ? "Пришёл" : "Пропуск"}
            </Badge>
          )
        },
      ]}
      renderActions={(v) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(v)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteTarget(v)}><Trash2 className="h-4 w-4" /></Button>
        </div>
      )}
      deleteTarget={deleteTarget}
      onDeleteConfirm={onDelete}
      onDeleteDialogOpenChange={(o) => !o && setDeleteTarget(null)}
      deleteLabel={(v) => `Посещение: ${clientName(v.clientId)}, ${v.date} ${v.time}.`}
      bottomPanels={
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
          {/* 1. Посещения по группам (было) */}
          <WidgetCard title="Посещения по группам" icon={<Users className="h-4 w-4 text-emerald-500" />}>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={byGroup} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted dark:stroke-slate-700" />
                <XAxis type="number" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="name" width={120} fontSize={11} tickLine={false} axisLine={false} />
                <ChartTooltip />
                <Bar dataKey="visits" name="Визиты" fill="#10b981" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </WidgetCard>

          {/* 2. Самые активные клиенты (было) */}
          <WidgetCard title="Самые активные клиенты" icon={<Activity className="h-4 w-4 text-emerald-500" />}>
            <div className="space-y-3">
              {byClient.map((c) => (
                <div key={c.name} className="flex items-center justify-between rounded-lg border p-3">
                  <span className="text-sm font-medium truncate">{c.name}</span>
                  <Badge className="bg-emerald-600">{c.count} визитов</Badge>
                </div>
              ))}
            </div>
          </WidgetCard>

          {/* 3. Динамика за 5 дней (было, дополнено пропусками) */}
          <WidgetCard title="Динамика за 5 дней" icon={<TrendingUp className="h-4 w-4 text-emerald-500" />} description="Визиты и пропуски">
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={dynamics}>
                <defs>
                  <linearGradient id="vis" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted dark:stroke-slate-700" />
                <XAxis dataKey="date" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis fontSize={11} tickLine={false} axisLine={false} width={25} allowDecimals={false} />
                <ChartTooltip />
                <Area type="monotone" dataKey="visits" name="Визиты" stroke="#10b981" fill="url(#vis)" strokeWidth={2} />
                <Area type="monotone" dataKey="missed" name="Пропуски" stroke="#ef4444" fill="transparent" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </WidgetCard>

          {/* 4. Пропуски по группам (новое) */}
          <WidgetCard title="Пропуски по группам" icon={<CalendarX className="h-4 w-4 text-red-500" />} description="Доля пропусков">
            {byGroup.filter((g) => g.missed > 0).length === 0 ? (
              <div className="flex flex-col items-center justify-center py-6 text-muted-foreground">
                <CheckCircle2 className="h-8 w-8 text-emerald-500 mb-2" />
                <p className="text-sm">Пропусков нет</p>
              </div>
            ) : (
              <div className="space-y-3">
                {byGroup.filter((g) => g.missed > 0).map((g) => {
                  const pct = g.visits ? Math.round((g.missed / g.visits) * 100) : 0;
                  return (
                    <div key={g.name}>
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="truncate">{g.name}</span>
                        <span className="text-muted-foreground">{g.missed}/{g.visits} · {pct}%</span>
                      </div>
                      <Progress value={pct} className="h-1.5" />
                    </div>
                  );
                })}
              </div>
            )}
          </WidgetCard>
        </div>
      }
    />
  );
}