import { useEffect, useState } from "react";
import { Pencil, Trash2, CreditCard, CheckCircle2, CalendarClock, TrendingUp, Wallet, Layers, CalendarDays, Ticket, User, Activity } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  ResponsiveContainer, PieChart, Pie, Cell, Legend, Tooltip as ChartTooltip,
} from "recharts";
import { clientService, subscriptionService, serviceService } from "@/services/dataService";
import { useToast } from "@/hooks/use-toast";
import type { Client, Service, Subscription, SubscriptionType, MembershipStatus } from "@/types/entities";
import { MEMBERSHIP_STATUS_LABELS, SUBSCRIPTION_TYPE_LABELS } from "@/types/entities";

const schema = z.object({
  number: z.string().min(3, "Укажите номер"),
  clientId: z.string().min(1, "Выберите клиента"),
  serviceId: z.string().min(1, "Выберите услугу"),
  type: z.enum(["single", "month", "quarter", "halfyear", "year"]),
  startDate: z.string().min(8),
  endDate: z.string().min(8),
  visitsLimit: z.coerce.number().min(0),
  visitsUsed: z.coerce.number().min(0),
  price: z.coerce.number().min(0),
  status: z.enum(["active", "expiring", "expired", "frozen"]),
});
type FormValues = z.infer<typeof schema>;
const empty: FormValues = { number: "", clientId: "", serviceId: "", type: "month", startDate: "", endDate: "", visitsLimit: 0, visitsUsed: 0, price: 0, status: "active" };

const PIE_COLORS = ["#10b981", "#0ea5e9", "#f59e0b", "#8b5cf6", "#64748b"];
const STATUS_BADGE: Record<MembershipStatus, string> = {
  active: "bg-emerald-600", expiring: "bg-amber-500", expired: "bg-slate-500", frozen: "bg-sky-600",
};

export default function SubscriptionsSection() {
  const { toast } = useToast();
  const [items, setItems] = useState<Subscription[] | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Subscription | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Subscription | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: empty });

  useEffect(() => {
    const u1 = subscriptionService.subscribe(setItems);
    const u2 = clientService.subscribe(setClients);
    const u3 = serviceService.subscribe(setServices);
    return () => { u1(); u2(); u3(); };
  }, []);

  const openCreate = () => { setEditing(null); setFormOpen(true); form.reset(empty); };
  const openEdit = (s: Subscription) => {
    setEditing(s); setFormOpen(true);
    form.reset({ number: s.number, clientId: s.clientId, serviceId: s.serviceId, type: s.type, startDate: s.startDate, endDate: s.endDate, visitsLimit: s.visitsLimit, visitsUsed: s.visitsUsed, price: s.price, status: s.status });
  };

  const onSubmit = async (v: FormValues) => {
    if (editing) {
      await subscriptionService.update(editing.id, v);
      toast({ title: "Абонемент обновлён", description: v.number });
    } else {
      await subscriptionService.create(v);
      toast({ title: "Абонемент добавлен", description: v.number });
    }
    setFormOpen(false);
  };

  const onDelete = async () => {
    if (!deleteTarget) return;
    await subscriptionService.remove(deleteTarget.id);
    toast({ title: "Абонемент удалён", description: deleteTarget.number });
    setDeleteTarget(null);
  };

  const list = items ?? [];
  const clientName = (id: string) => clients.find((c) => c.id === id)?.fullName ?? "—";
  const active = list.filter((s) => s.status === "active").length;
  const expiring = list.filter((s) => s.status === "expiring").length;
  const soldThisMonth = list.filter((s) => s.startDate.startsWith("2026-11")).length;
  const totalSum = list.reduce((s, x) => s + x.price, 0);
  const usedCount = list.filter((s) => s.visitsLimit > 0 && s.visitsUsed >= s.visitsLimit).length;

  const typeData = Object.entries(
    list.reduce<Record<string, number>>((acc, s) => {
      acc[s.type] = (acc[s.type] ?? 0) + 1;
      return acc;
    }, {})
  ).map(([type, value]) => ({ name: SUBSCRIPTION_TYPE_LABELS[type as SubscriptionType], value }));

  return (
    <EntitySectionShell<Subscription>
      title="Абонементы"
      description="Продажа и продление абонементов, лимиты посещений и статусы"
      icon={CreditCard}
      items={items}
      searchValue={search}
      onSearch={setSearch}
      searchPlaceholder="Поиск по номеру или клиенту..."
      onAdd={openCreate}
      addLabel="Добавить абонемент"
      renderDetails={(s) => (
        <div className="space-y-4">
          {/* Шапка с иконкой */}
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <CreditCard className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold text-slate-900 dark:text-white">{s.number}</p>
              <p className="text-sm text-muted-foreground">{clientName(s.clientId)} · {SUBSCRIPTION_TYPE_LABELS[s.type]}</p>
            </div>
            <Badge className={STATUS_BADGE[s.status]}>{MEMBERSHIP_STATUS_LABELS[s.status]}</Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DetailSection title="Абонемент">
              <DetailField icon={User} label="Клиент" value={clientName(s.clientId)} />
              <DetailField icon={Ticket} label="Услуга" value={services.find((x) => x.id === s.serviceId)?.name ?? "—"} />
              <DetailField icon={Layers} label="Тип" value={SUBSCRIPTION_TYPE_LABELS[s.type]} />
            </DetailSection>
            <DetailSection title="Период">
              <DetailField icon={CalendarDays} label="Начало" value={s.startDate} />
              <DetailField icon={CalendarClock} label="Окончание" value={s.endDate} />
              <DetailField icon={Activity} label="Статус" value={MEMBERSHIP_STATUS_LABELS[s.status]} />
            </DetailSection>
          </div>
          <DetailSection title="Посещения и стоимость">
            {s.visitsLimit === 0 ? (
              <DetailField icon={Ticket} label="Посещения" value="Безлимит" />
            ) : (
              <div>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="text-slate-700 dark:text-slate-300">Использовано</span>
                  <span className="font-medium">{s.visitsUsed} из {s.visitsLimit}</span>
                </div>
                <Progress value={(s.visitsUsed / s.visitsLimit) * 100} className="h-2" />
              </div>
            )}
            <DetailField icon={Wallet} label="Стоимость" value={`${s.price.toLocaleString("ru-RU")} ₽`} />
          </DetailSection>
        </div>
      )}
      formDialog={
        <EntityFormDialog open={formOpen} onOpenChange={setFormOpen} editing={!!editing} title={editing ? "Редактирование абонемента" : "Новый абонемент"} onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Номер" error={form.formState.errors.number?.message}>
              <Input {...form.register("number")} placeholder="АБ-2026-0105" />
            </Field>
            <Field label="Клиент" error={form.formState.errors.clientId?.message}>
              <Select value={form.watch("clientId")} onValueChange={(v) => form.setValue("clientId", v)}>
                <SelectTrigger><SelectValue placeholder="Выберите клиента" /></SelectTrigger>
                <SelectContent>
                  {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.fullName}</SelectItem>)}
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
            <Field label="Тип">
              <Select value={form.watch("type")} onValueChange={(v) => form.setValue("type", v as FormValues["type"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(SUBSCRIPTION_TYPE_LABELS) as SubscriptionType[]).map((k) => (
                    <SelectItem key={k} value={k}>{SUBSCRIPTION_TYPE_LABELS[k]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Дата начала"><Input type="date" {...form.register("startDate")} /></Field>
            <Field label="Дата окончания"><Input type="date" {...form.register("endDate")} /></Field>
            <Field label="Лимит посещений (0 — безлимит)"><Input type="number" {...form.register("visitsLimit")} /></Field>
            <Field label="Использовано посещений"><Input type="number" {...form.register("visitsUsed")} /></Field>
            <Field label="Стоимость, ₽"><Input type="number" {...form.register("price")} /></Field>
            <Field label="Статус">
              <Select value={form.watch("status")} onValueChange={(v) => form.setValue("status", v as FormValues["status"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(MEMBERSHIP_STATUS_LABELS) as MembershipStatus[]).map((k) => (
                    <SelectItem key={k} value={k}>{MEMBERSHIP_STATUS_LABELS[k]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
        </EntityFormDialog>
      }
      widgets={
        <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
          <StatWidget title="Активные" value={active} icon={CheckCircle2} tone="success" />
          <StatWidget title="Продано за месяц" value={soldThisMonth} icon={TrendingUp} tone="info" />
          <StatWidget title="Истекают" value={expiring} icon={CalendarClock} tone="warning" />
          <StatWidget title="Использованные" value={usedCount} icon={Layers} tone="default" hint="Лимит исчерпан" />
          <StatWidget title="Всего абонементов" value={list.length} icon={CreditCard} tone="info" />
          <StatWidget title="Сумма продаж" value={`${totalSum.toLocaleString("ru-RU")} ₽`} icon={Wallet} tone="success" />
        </div>
      }
      columns={[
        { header: "Номер", render: (s) => <span className="font-mono text-sm font-medium">{s.number}</span> },
        {
          header: "Клиент", render: (s) => (
            <div className="flex items-center gap-2">
              <Avatar className="h-7 w-7">
                <AvatarFallback className="bg-sky-100 text-sky-700 text-[10px] font-semibold">{clientName(s.clientId).slice(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span>{clientName(s.clientId)}</span>
            </div>
          )
        },
        { header: "Тип", render: (s) => <Badge variant="secondary">{SUBSCRIPTION_TYPE_LABELS[s.type]}</Badge> },
        { header: "Период", render: (s) => <span className="text-sm text-muted-foreground">{s.startDate} — {s.endDate}</span> },
        {
          header: "Посещения", render: (s) => s.visitsLimit === 0
            ? <Badge variant="secondary">Безлимит</Badge>
            : (
              <div className="w-24">
                <div className="text-xs mb-1">{s.visitsUsed}/{s.visitsLimit}</div>
                <Progress value={(s.visitsUsed / s.visitsLimit) * 100} className="h-1.5" />
              </div>
            )
        },
        { header: "Цена", render: (s) => <span className="font-medium">{s.price.toLocaleString("ru-RU")} ₽</span> },
        { header: "Статус", render: (s) => <Badge className={STATUS_BADGE[s.status]}>{MEMBERSHIP_STATUS_LABELS[s.status]}</Badge> },
      ]}
      renderActions={(s) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(s)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteTarget(s)}><Trash2 className="h-4 w-4" /></Button>
        </div>
      )}
      deleteTarget={deleteTarget}
      onDeleteConfirm={onDelete}
      onDeleteDialogOpenChange={(o) => !o && setDeleteTarget(null)}
      deleteLabel={(s) => `Абонемент: ${s.number}.`}
      bottomPanels={
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
          <WidgetCard title="Абонементы по типам" icon={<Layers className="h-4 w-4 text-emerald-500" />}>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={typeData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80} paddingAngle={3}>
                  {typeData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <ChartTooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </WidgetCard>
          <WidgetCard title="Истекают в ближайшее время" icon={<CalendarClock className="h-4 w-4 text-amber-500" />} description="Требуют продления">
            {list.filter((s) => s.status === "expiring").length === 0 ? (
              <p className="text-sm text-muted-foreground">Нет абонементов, требующих продления</p>
            ) : (
              <div className="space-y-3">
                {list.filter((s) => s.status === "expiring").map((s) => (
                  <div key={s.id} className="rounded-lg border border-amber-200 bg-amber-50/50 dark:bg-amber-500/10 dark:border-amber-500/30 p-3">
                    <p className="text-sm font-medium">{s.number} · {clientName(s.clientId)}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Действует до {s.endDate}</p>
                  </div>
                ))}
              </div>
            )}
          </WidgetCard>
          <WidgetCard title="Самые дорогие абонементы" icon={<Wallet className="h-4 w-4 text-emerald-500" />} description="Топ-4 по стоимости">
            <div className="space-y-3">
              {[...list].sort((a, b) => b.price - a.price).slice(0, 4).map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <p className="text-sm font-medium">{s.number}</p>
                    <p className="text-xs text-muted-foreground">{clientName(s.clientId)}</p>
                  </div>
                  <Badge className="bg-emerald-600">{s.price.toLocaleString("ru-RU")} ₽</Badge>
                </div>
              ))}
            </div>
          </WidgetCard>
          <WidgetCard title="Близки к исчерпанию лимита" icon={<Layers className="h-4 w-4 text-sky-500" />} description="Топ-5 по использованию посещений">
            <div className="space-y-3">
              {list.filter((s) => s.visitsLimit > 0)
                .sort((a, b) => b.visitsUsed / b.visitsLimit - a.visitsUsed / a.visitsLimit)
                .slice(0, 5).map((s) => (
                  <div key={s.id}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="truncate">{s.number} · {clientName(s.clientId)}</span>
                      <span className="text-muted-foreground whitespace-nowrap">{s.visitsUsed}/{s.visitsLimit}</span>
                    </div>
                    <Progress value={(s.visitsUsed / s.visitsLimit) * 100} className="h-1.5" />
                  </div>
                ))}
            </div>
          </WidgetCard>
        </div>
      }
    />
  );
}
