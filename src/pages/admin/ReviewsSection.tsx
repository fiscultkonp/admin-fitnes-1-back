import { useEffect, useState } from "react";
import { Pencil, Trash2, Star, Gauge, Plus, Smile, ClipboardList, Tags, Eye, EyeOff, User, Dumbbell, CalendarDays, MessageSquare, Hash } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import EntitySectionShell from "@/components/admin/EntitySectionShell";
import EntityFormDialog, { Field } from "@/components/admin/EntityFormDialog";
import StatWidget from "@/components/admin/StatWidget";
import WidgetCard from "@/components/admin/WidgetCard";
import DetailField, { DetailSection } from "@/components/admin/DetailField";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  ResponsiveContainer, PieChart, Pie, Cell, Legend, Tooltip as ChartTooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts";
import { reviewService, clientService, trainerService, serviceService } from "@/services/dataService";import { useToast } from "@/hooks/use-toast";
import type { Review, Client, Trainer, Service, ServiceCategory } from "@/types/entities";
import { SERVICE_CATEGORY_LABELS } from "@/types/entities";

const schema = z.object({
  clientId: z.string().min(1, "Выберите клиента"),
  trainerId: z.string().min(1, "Выберите тренера"),
  serviceId: z.string().min(1, "Выберите услугу"),
  rating: z.coerce.number().min(1).max(5),
  text: z.string().min(5, "Минимум 5 символов"),
  isPublished: z.boolean(),
});
type FormValues = z.infer<typeof schema>;
const empty: FormValues = { clientId: "", trainerId: "", serviceId: "", rating: 5, text: "", isPublished: false };

const PIE_COLORS = ["#10b981", "#22c55e", "#f59e0b", "#f97316", "#ef4444"];

export default function ReviewsSection() {
  const { toast } = useToast();
  const [items, setItems] = useState<Review[] | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Review | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Review | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: empty });

  useEffect(() => {
    const u1 = reviewService.subscribe(setItems);
    const u2 = clientService.subscribe(setClients);
    const u3 = trainerService.subscribe(setTrainers);
    const u4 = serviceService.subscribe(setServices);
    return () => { u1(); u2(); u3(); u4(); };
  }, []);

  const openCreate = () => { setEditing(null); setFormOpen(true); form.reset(empty); };
  const openEdit = (r: Review) => {
    setEditing(r); setFormOpen(true);
    form.reset({ clientId: r.clientId, trainerId: r.trainerId, serviceId: r.serviceId, rating: r.rating, text: r.text, isPublished: r.isPublished });
  };

  const onSubmit = async (v: FormValues) => {
    if (editing) {
      await reviewService.update(editing.id, v);
      toast({ title: "Отзыв обновлён" });
    } else {
      await reviewService.create({ ...v, createdAt: new Date().toISOString().slice(0, 10) });
      toast({ title: "Отзыв добавлен" });
    }
    setFormOpen(false);
  };

  const onDelete = async () => {
    if (!deleteTarget) return;
    await reviewService.remove(deleteTarget.id);
    toast({ title: "Отзыв удалён" });
    setDeleteTarget(null);
  };

  const togglePublish = async (r: Review) => {
    await reviewService.update(r.id, { isPublished: !r.isPublished });
    toast({ title: r.isPublished ? "Отзыв скрыт" : "Отзыв опубликован" });
  };

  const list = items ?? [];
  const clientName = (id: string) => clients.find((c) => c.id === id)?.fullName ?? "—";
  const trainerName = (id: string) => trainers.find((t) => t.id === id)?.fullName ?? "—";
  const serviceName = (id: string) => services.find((s) => s.id === id)?.name ?? "—";
  const avgRating = list.length ? (list.reduce((s, r) => s + r.rating, 0) / list.length).toFixed(1) : "—";
  const newThisMonth = list.filter((r) => r.createdAt.startsWith("2026-11")).length;
  const unpublished = list.filter((r) => !r.isPublished);

  const byRating = [1, 2, 3, 4, 5].map((n) => ({
    name: `${n} ★`,
    value: list.filter((r) => r.rating === n).length,
  })).filter((d) => d.value > 0);

  const byTrainer = trainers.map((t) => {
    const rs = list.filter((r) => r.trainerId === t.id);
    return {
      name: `${t.fullName.split(" ")[0]} ${t.fullName.split(" ")[1]?.[0] ?? ""}.`,
      rating: rs.length ? Number((rs.reduce((s, r) => s + r.rating, 0) / rs.length).toFixed(1)) : 0,
      count: rs.length,
    };
  });

  const byCategory = Object.entries(
    list.reduce<Record<string, number>>((acc, r) => {
      const svc = services.find((s) => s.id === r.serviceId);
      if (svc) acc[svc.category] = (acc[svc.category] ?? 0) + 1;
      return acc;
    }, {})
  ).map(([cat, count]) => ({ name: SERVICE_CATEGORY_LABELS[cat as ServiceCategory] ?? cat, count }));

  return (
    <EntitySectionShell<Review>
      title="Отзывы"
      description="Оценки клиентов, модерация и публикация отзывов"
      icon={Star}
      items={items}
      searchValue={search}
      onSearch={setSearch}
      searchPlaceholder="Поиск по тексту или клиенту..."
      onAdd={openCreate}
      addLabel="Добавить отзыв"
      renderDetails={(r) => (
        <div className="space-y-4">
          {/* Шапка с иконкой */}
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <Star className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold text-slate-900 dark:text-white">{clientName(r.clientId)}</p>
              <div className="flex items-center gap-1 mt-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className={`h-4 w-4 ${i < r.rating ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
                ))}
              </div>
            </div>
            <Badge className={r.isPublished ? "bg-emerald-600" : "bg-slate-500"}>{r.isPublished ? "Опубликован" : "Скрыт"}</Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DetailSection title="О ком отзыв">
              <DetailField icon={User} label="Клиент" value={clientName(r.clientId)} />
              <DetailField icon={ClipboardList} label="Тренер" value={trainerName(r.trainerId)} />
              <DetailField icon={Dumbbell} label="Услуга" value={serviceName(r.serviceId)} />
            </DetailSection>
            <DetailSection title="Оценка">
              <DetailField icon={Star} label="Оценка" value={`${r.rating} из 5`} />
              <DetailField icon={CalendarDays} label="Дата" value={r.createdAt} />
              <DetailField icon={Hash} label="Публикация" value={r.isPublished ? "Опубликован" : "На модерации"} />
            </DetailSection>
          </div>
          <DetailSection title="Текст отзыва">
            <DetailField icon={MessageSquare} label="Текст" value={r.text} />
          </DetailSection>
        </div>
      )}
      formDialog={
        <EntityFormDialog open={formOpen} onOpenChange={setFormOpen} editing={!!editing} title={editing ? "Редактирование отзыва" : "Новый отзыв"} onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Клиент" error={form.formState.errors.clientId?.message}>
              <Select value={form.watch("clientId")} onValueChange={(v) => form.setValue("clientId", v)}>
                <SelectTrigger><SelectValue placeholder="Выберите клиента" /></SelectTrigger>
                <SelectContent>
                  {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.fullName}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Оценка" error={form.formState.errors.rating?.message}>
              <Select value={String(form.watch("rating"))} onValueChange={(v) => form.setValue("rating", Number(v))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[5, 4, 3, 2, 1].map((n) => <SelectItem key={n} value={String(n)}>{n} ★</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Тренер" error={form.formState.errors.trainerId?.message}>
              <Select value={form.watch("trainerId")} onValueChange={(v) => form.setValue("trainerId", v)}>
                <SelectTrigger><SelectValue placeholder="Выберите тренера" /></SelectTrigger>
                <SelectContent>
                  {trainers.map((t) => <SelectItem key={t.id} value={t.id}>{t.fullName}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Услуга" error={form.formState.errors.serviceId?.message}>
              <Select value={form.watch("serviceId")} onValueChange={(v) => form.setValue("serviceId", v)}>
                <SelectTrigger><SelectValue placeholder="Выберите услугу" /></SelectTrigger>
                <SelectContent>
                  {services.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Текст отзыва" error={form.formState.errors.text?.message} className="sm:col-span-2">
              <Textarea rows={3} {...form.register("text")} />
            </Field>
            <div className="flex items-center justify-between rounded-lg border p-3 sm:col-span-2">
              <div>
                <p className="text-sm font-medium">Опубликован</p>
                <p className="text-xs text-muted-foreground">Отзыв виден клиентам клуба</p>
              </div>
              <Switch checked={form.watch("isPublished")} onCheckedChange={(v) => form.setValue("isPublished", v)} />
            </div>
          </div>
        </EntityFormDialog>
      }
      widgets={
        <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
          <StatWidget title="Всего отзывов" value={list.length} icon={Star} tone="info" />
          <StatWidget title="Средний рейтинг" value={avgRating} icon={Gauge} tone="success" />
          <StatWidget title="Новые за месяц" value={newThisMonth} icon={Plus} tone="warning" />
          <StatWidget title="По оценкам" value={byRating.length} icon={Smile} tone="default" hint="Категорий оценок" />
          <StatWidget title="По тренерам" value={byTrainer.filter((t) => t.count > 0).length} icon={ClipboardList} tone="info" />
          <StatWidget title="На модерации" value={unpublished.length} icon={EyeOff} tone="danger" />
        </div>
      }
      columns={[
        {
          header: "Отзыв", render: (r) => (
            <div className="max-w-[280px]">
              <div className="flex items-center gap-1 mb-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className={`h-3 w-3 ${i < r.rating ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
                ))}
              </div>
              <p className="text-sm truncate">{r.text}</p>
            </div>
          )
        },
        { header: "Клиент", render: (r) => <span className="text-sm">{clientName(r.clientId)}</span> },
        { header: "Тренер", render: (r) => <span className="text-sm">{trainerName(r.trainerId)}</span> },
        { header: "Услуга", render: (r) => <span className="text-sm text-muted-foreground">{serviceName(r.serviceId)}</span> },
        { header: "Дата", render: (r) => <span className="text-sm text-muted-foreground">{r.createdAt}</span> },
        {
          header: "Публикация", render: (r) => (
            <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => togglePublish(r)}>
              {r.isPublished ? <Eye className="h-3.5 w-3.5 mr-1" /> : <EyeOff className="h-3.5 w-3.5 mr-1" />}
              {r.isPublished ? "Опубликован" : "Скрыт"}
            </Button>
          )
        },
      ]}
      renderActions={(r) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(r)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteTarget(r)}><Trash2 className="h-4 w-4" /></Button>
        </div>
      )}
      deleteTarget={deleteTarget}
      onDeleteConfirm={onDelete}
      onDeleteDialogOpenChange={(o) => !o && setDeleteTarget(null)}
      deleteLabel={(r) => `Отзыв от ${clientName(r.clientId)}.`}
      bottomPanels={
        <div className="grid gap-4 lg:grid-cols-3">
          <WidgetCard title="Распределение по оценкам" icon={<Star className="h-4 w-4 text-emerald-500" />}>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={byRating} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80} paddingAngle={3}>
                  {byRating.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <ChartTooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </WidgetCard>
          <WidgetCard title="Средняя оценка по тренерам" icon={<ClipboardList className="h-4 w-4 text-emerald-500" />}>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={byTrainer} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted dark:stroke-slate-700" />
                <XAxis type="number" domain={[0, 5]} fontSize={11} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="name" width={80} fontSize={11} tickLine={false} axisLine={false} />
                <ChartTooltip />
                <Bar dataKey="rating" name="Оценка" fill="#10b981" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </WidgetCard>
          <WidgetCard title="Отзывы по направлениям" icon={<Tags className="h-4 w-4 text-emerald-500" />}>
            <div className="space-y-3">
              {byCategory.map((c) => (
                <div key={c.name} className="flex items-center justify-between rounded-lg border p-3">
                  <span className="text-sm font-medium">{c.name}</span>
                  <Badge variant="secondary">{c.count}</Badge>
                </div>
              ))}
            </div>
          </WidgetCard>
        </div>
      }
    />
  );
}
