import { useEffect, useState } from "react";
import { Pencil, Trash2, NotebookPen, PlayCircle, Plus, Tags, ClipboardList, Timer, User, Target, CalendarDays, Users, Activity, AlignLeft } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import EntitySectionShell from "@/components/admin/EntitySectionShell";
import EntityFormDialog, { Field } from "@/components/admin/EntityFormDialog";
import StatWidget from "@/components/admin/StatWidget";
import WidgetCard from "@/components/admin/WidgetCard";
import DetailField, { DetailSection } from "@/components/admin/DetailField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { programService, trainerService } from "@/services/dataService";
import { useToast } from "@/hooks/use-toast";
import type { TrainingProgram, Trainer, ServiceCategory, ProgramGoal } from "@/types/entities";
import { SERVICE_CATEGORY_LABELS, PROGRAM_GOAL_LABELS } from "@/types/entities";

const schema = z.object({
  name: z.string().min(3, "Минимум 3 символа"),
  trainerId: z.string().min(1, "Выберите тренера"),
  category: z.enum(["yoga", "martial", "dance", "gym"]),
  goal: z.enum(["slim", "mass", "fitness", "rehab"]),
  durationWeeks: z.coerce.number().min(1),
  sessionsPerWeek: z.coerce.number().min(1).max(7),
  clientsCount: z.coerce.number().min(0),
  isActive: z.boolean(),
  description: z.string(),
});
type FormValues = z.infer<typeof schema>;
const empty: FormValues = { name: "", trainerId: "", category: "gym", goal: "fitness", durationWeeks: 8, sessionsPerWeek: 3, clientsCount: 0, isActive: true, description: "" };

const GOAL_BADGE: Record<ProgramGoal, string> = {
  slim: "bg-amber-500", mass: "bg-red-500", fitness: "bg-emerald-600", rehab: "bg-sky-600",
};

export default function ProgramsSection() {
  const { toast } = useToast();
  const [items, setItems] = useState<TrainingProgram[] | null>(null);
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<TrainingProgram | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TrainingProgram | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: empty });

  useEffect(() => {
    const u1 = programService.subscribe(setItems);
    const u2 = trainerService.subscribe(setTrainers);
    return () => { u1(); u2(); };
  }, []);

  const openCreate = () => { setEditing(null); setFormOpen(true); form.reset(empty); };
  const openEdit = (p: TrainingProgram) => {
    setEditing(p); setFormOpen(true);
    form.reset({ name: p.name, trainerId: p.trainerId, category: p.category, goal: p.goal, durationWeeks: p.durationWeeks, sessionsPerWeek: p.sessionsPerWeek, clientsCount: p.clientsCount, isActive: p.isActive, description: p.description });
  };

  const onSubmit = async (v: FormValues) => {
    if (editing) {
      await programService.update(editing.id, v);
      toast({ title: "Программа обновлена", description: v.name });
    } else {
      await programService.create({ ...v, createdAt: new Date().toISOString().slice(0, 10) });
      toast({ title: "Программа создана", description: v.name });
    }
    setFormOpen(false);
  };

  const onDelete = async () => {
    if (!deleteTarget) return;
    await programService.remove(deleteTarget.id);
    toast({ title: "Программа удалена", description: deleteTarget.name });
    setDeleteTarget(null);
  };

  const list = items ?? [];
  const trainerName = (id: string) => trainers.find((t) => t.id === id)?.fullName ?? "—";
  const active = list.filter((p) => p.isActive).length;
  const newThisMonth = list.filter((p) => p.createdAt.startsWith("2026-11")).length;
  const avgDuration = list.length ? Math.round(list.reduce((s, p) => s + p.durationWeeks, 0) / list.length) : 0;

  const byCategory = Object.entries(
    list.reduce<Record<string, number>>((acc, p) => {
      acc[p.category] = (acc[p.category] ?? 0) + 1;
      return acc;
    }, {})
  ).map(([cat, count]) => ({ name: SERVICE_CATEGORY_LABELS[cat as ServiceCategory] ?? cat, count }));

  const byTrainer = Object.entries(
    list.reduce<Record<string, number>>((acc, p) => {
      acc[p.trainerId] = (acc[p.trainerId] ?? 0) + p.clientsCount;
      return acc;
    }, {})
  ).map(([id, clients]) => ({ name: trainerName(id), clients }));

  return (
    <EntitySectionShell<TrainingProgram>
      title="Программы тренировок"
      description="Тренировочные программы клуба по направлениям и целям"
      icon={NotebookPen}
      items={items}
      searchValue={search}
      onSearch={setSearch}
      searchPlaceholder="Поиск по названию или тренеру..."
      onAdd={openCreate}
      addLabel="Добавить программу"
      renderDetails={(p) => (
        <div className="space-y-4">
          {/* Шапка с иконкой */}
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <NotebookPen className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold text-slate-900 dark:text-white">{p.name}</p>
              <div className="flex gap-1.5 mt-1">
                <Badge variant="secondary">{SERVICE_CATEGORY_LABELS[p.category]}</Badge>
                <Badge className={GOAL_BADGE[p.goal]}>{PROGRAM_GOAL_LABELS[p.goal]}</Badge>
              </div>
            </div>
            <Badge className={p.isActive ? "bg-emerald-600" : "bg-slate-500"}>{p.isActive ? "Активна" : "Завершена"}</Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DetailSection title="Программа">
              <DetailField icon={User} label="Тренер" value={trainerName(p.trainerId)} />
              <DetailField icon={Target} label="Цель" value={PROGRAM_GOAL_LABELS[p.goal]} />
              <DetailField icon={Tags} label="Направление" value={SERVICE_CATEGORY_LABELS[p.category]} />
            </DetailSection>
            <DetailSection title="Формат">
              <DetailField icon={CalendarDays} label="Длительность" value={`${p.durationWeeks} недель`} />
              <DetailField icon={Activity} label="Занятий в неделю" value={p.sessionsPerWeek} />
              <DetailField icon={Users} label="Клиентов" value={p.clientsCount} />
            </DetailSection>
          </div>
          {p.description && (
            <DetailSection title="Описание">
              <DetailField icon={AlignLeft} label="Описание" value={p.description} />
            </DetailSection>
          )}
        </div>
      )}
      formDialog={
        <EntityFormDialog open={formOpen} onOpenChange={setFormOpen} editing={!!editing} title={editing ? "Редактирование программы" : "Новая программа"} onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Название" error={form.formState.errors.name?.message} className="sm:col-span-2">
              <Input {...form.register("name")} placeholder="«Стройность за 8 недель»" />
            </Field>
            <Field label="Тренер" error={form.formState.errors.trainerId?.message}>
              <Select value={form.watch("trainerId")} onValueChange={(v) => form.setValue("trainerId", v)}>
                <SelectTrigger><SelectValue placeholder="Выберите тренера" /></SelectTrigger>
                <SelectContent>
                  {trainers.map((t) => <SelectItem key={t.id} value={t.id}>{t.fullName}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Направление">
              <Select onValueChange={(v) => form.setValue("category", v as FormValues["category"])} defaultValue={form.getValues("category")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(SERVICE_CATEGORY_LABELS) as ServiceCategory[]).map((k) => (
                    <SelectItem key={k} value={k}>{SERVICE_CATEGORY_LABELS[k]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Цель">
              <Select onValueChange={(v) => form.setValue("goal", v as FormValues["goal"])} defaultValue={form.getValues("goal")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(PROGRAM_GOAL_LABELS) as ProgramGoal[]).map((k) => (
                    <SelectItem key={k} value={k}>{PROGRAM_GOAL_LABELS[k]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Длительность, недель"><Input type="number" {...form.register("durationWeeks")} /></Field>
            <Field label="Занятий в неделю"><Input type="number" {...form.register("sessionsPerWeek")} /></Field>
            <Field label="Клиентов на программе"><Input type="number" {...form.register("clientsCount")} /></Field>
            <Field label="Описание" className="sm:col-span-2">
              <Textarea rows={2} {...form.register("description")} />
            </Field>
            <div className="flex items-center justify-between rounded-lg border p-3 sm:col-span-2">
              <div>
                <p className="text-sm font-medium">Активна</p>
                <p className="text-xs text-muted-foreground">Программа ведётся в клубе</p>
              </div>
              <Switch checked={form.watch("isActive")} onCheckedChange={(v) => form.setValue("isActive", v)} />
            </div>
          </div>
        </EntityFormDialog>
      }
      widgets={
        <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
          <StatWidget title="Всего программ" value={list.length} icon={NotebookPen} tone="info" />
          <StatWidget title="Активные" value={active} icon={PlayCircle} tone="success" />
          <StatWidget title="Новые за месяц" value={newThisMonth} icon={Plus} tone="warning" />
          <StatWidget title="По направлениям" value={byCategory.length} icon={Tags} tone="default" />
          <StatWidget title="По тренерам" value={byTrainer.length} icon={ClipboardList} tone="info" />
          <StatWidget title="Средняя длительность" value={`${avgDuration} нед.`} icon={Timer} tone="success" />
        </div>
      }
      columns={[
        {
          header: "Программа", render: (p) => (
            <div>
              <p className="font-medium">{p.name}</p>
              <p className="text-xs text-muted-foreground truncate max-w-[240px]">{p.description}</p>
            </div>
          )
        },
        { header: "Тренер", render: (p) => <span className="text-sm">{trainerName(p.trainerId)}</span> },
        { header: "Направление", render: (p) => <Badge variant="secondary">{SERVICE_CATEGORY_LABELS[p.category]}</Badge> },
        { header: "Цель", render: (p) => <Badge className={GOAL_BADGE[p.goal]}>{PROGRAM_GOAL_LABELS[p.goal]}</Badge> },
        { header: "Длительность", render: (p) => <span>{p.durationWeeks} нед. × {p.sessionsPerWeek}/нед</span> },
        { header: "Клиентов", render: (p) => <span className="font-medium">{p.clientsCount}</span> },
        { header: "Статус", render: (p) => <Badge className={p.isActive ? "bg-emerald-600" : "bg-slate-500"}>{p.isActive ? "Активна" : "Завершена"}</Badge> },
      ]}
      renderActions={(p) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(p)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteTarget(p)}><Trash2 className="h-4 w-4" /></Button>
        </div>
      )}
      deleteTarget={deleteTarget}
      onDeleteConfirm={onDelete}
      onDeleteDialogOpenChange={(o) => !o && setDeleteTarget(null)}
      deleteLabel={(p) => `Программа: ${p.name}.`}
      bottomPanels={
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
          <WidgetCard title="Программы по направлениям" icon={<Tags className="h-4 w-4 text-emerald-500" />}>
            <div className="space-y-3">
              {byCategory.map((c) => (
                <div key={c.name} className="flex items-center justify-between rounded-lg border p-3">
                  <span className="text-sm font-medium">{c.name}</span>
                  <Badge variant="secondary">{c.count} прогр.</Badge>
                </div>
              ))}
            </div>
          </WidgetCard>
          <WidgetCard title="Клиенты по тренерам" icon={<ClipboardList className="h-4 w-4 text-emerald-500" />} description="Сколько клиентов на программах каждого тренера">
            <div className="space-y-3">
              {byTrainer.map((t) => (
                <div key={t.name} className="flex items-center justify-between rounded-lg border p-3">
                  <span className="text-sm font-medium">{t.name}</span>
                  <Badge className="bg-emerald-600">{t.clients} клиентов</Badge>
                </div>
              ))}
            </div>
          </WidgetCard>
          <WidgetCard title="Новые за месяц" icon={<Plus className="h-4 w-4 text-sky-500" />} description="Программы, запущенные в этом месяце">
            {list.filter((p) => p.createdAt.startsWith("2026-11")).length === 0 ? (
              <p className="text-sm text-muted-foreground">Новых программ в этом месяце нет</p>
            ) : (
              <div className="space-y-3">
                {list.filter((p) => p.createdAt.startsWith("2026-11")).slice(0, 5).map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-lg border p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.createdAt} · {trainerName(p.trainerId)}</p>
                    </div>
                    <Badge className={GOAL_BADGE[p.goal]}>{PROGRAM_GOAL_LABELS[p.goal]}</Badge>
                  </div>
                ))}
              </div>
            )}
          </WidgetCard>
          <WidgetCard title="Топ по числу клиентов" icon={<Users className="h-4 w-4 text-emerald-500" />} description="Самые популярные программы">
            <div className="space-y-3">
              {[...list].sort((a, b) => b.clientsCount - a.clientsCount).slice(0, 5).map((p, i) => (
                <div key={p.id} className="flex items-center gap-3">
                  <span className="w-5 text-sm font-bold text-muted-foreground">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{trainerName(p.trainerId)}</p>
                  </div>
                  <Badge className="bg-emerald-600">{p.clientsCount}</Badge>
                </div>
              ))}
            </div>
          </WidgetCard>
        </div>
      }
    />
  );
}
