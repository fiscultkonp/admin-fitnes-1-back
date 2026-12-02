import { useEffect, useState } from "react";
import { Pencil, Trash2, Wallet, CreditCard, RotateCcw, AlertTriangle, TrendingUp, Receipt, User, Layers, Banknote, CalendarDays, MessageSquare, Hash } from "lucide-react";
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
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  ResponsiveContainer, PieChart, Pie, Cell, Legend, Tooltip as ChartTooltip, AreaChart, Area, XAxis, YAxis, CartesianGrid,
} from "recharts";
import { paymentService, clientService, subscriptionService } from "@/services/dataService";
import { useToast } from "@/hooks/use-toast";
import type { Payment, PaymentType, PaymentMethod, Client, Subscription } from "@/types/entities";
import { PAYMENT_TYPE_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/types/entities";

const schema = z.object({
  clientId: z.string().min(1, "Выберите клиента"),
  subscriptionId: z.string(),
  type: z.enum(["subscription", "service", "personal", "refund", "penalty"]),
  amount: z.coerce.number().min(1, "Сумма больше 0"),
  method: z.enum(["cash", "card", "transfer", "online"]),
  status: z.enum(["paid", "pending", "refunded"]),
  note: z.string(),
});
type FormValues = z.infer<typeof schema>;
const empty: FormValues = { clientId: "", subscriptionId: "", type: "subscription", amount: 0, method: "card", status: "paid", note: "" };

const PIE_COLORS = ["#10b981", "#0ea5e9", "#f59e0b", "#ef4444", "#8b5cf6"];
const STATUS_BADGE = { paid: "bg-emerald-600", pending: "bg-amber-500", refunded: "bg-slate-500" } as const;

export default function PaymentsSection() {
  const { toast } = useToast();
  const [items, setItems] = useState<Payment[] | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Payment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Payment | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: empty });

  useEffect(() => {
    const u1 = paymentService.subscribe(setItems);
    const u2 = clientService.subscribe(setClients);
    const u3 = subscriptionService.subscribe(setSubs);
    return () => { u1(); u2(); u3(); };
  }, []);

  const openCreate = () => { setEditing(null); setFormOpen(true); form.reset(empty); };
  const openEdit = (p: Payment) => {
    setEditing(p); setFormOpen(true);
    form.reset({ clientId: p.clientId, subscriptionId: p.subscriptionId, type: p.type, amount: p.amount, method: p.method, status: p.status, note: p.note });
  };

  const onSubmit = async (v: FormValues) => {
    const number = editing?.number ?? `ПЛ-1${190 + Math.floor(Math.random() * 40)}`;
    if (editing) {
      await paymentService.update(editing.id, v);
      toast({ title: "Платёж обновлён", description: number });
    } else {
      await paymentService.create({ ...v, number, createdAt: new Date().toLocaleString("ru-RU") } as Omit<Payment, "id">);
      toast({ title: "Платёж создан", description: number });
    }
    setFormOpen(false);
  };

  const onDelete = async () => {
    if (!deleteTarget) return;
    await paymentService.remove(deleteTarget.id);
    toast({ title: "Платёж удалён", description: deleteTarget.number });
    setDeleteTarget(null);
  };

  const list = items ?? [];
  const clientName = (id: string) => clients.find((c) => c.id === id)?.fullName ?? "—";
  const revenue = list.filter((p) => p.status === "paid" && p.type !== "refund").reduce((s, p) => s + p.amount, 0);
  const refunds = list.filter((p) => p.type === "refund").reduce((s, p) => s + p.amount, 0);
  const unpaid = list.filter((p) => p.status === "pending");
  const paidCount = list.filter((p) => p.status === "paid").length;
  const avgCheck = paidCount ? Math.round(revenue / paidCount) : 0;

  const byMethod = Object.entries(
    list.filter((p) => p.status === "paid").reduce<Record<string, number>>((acc, p) => {
      acc[p.method] = (acc[p.method] ?? 0) + p.amount;
      return acc;
    }, {})
  ).map(([method, amount]) => ({ name: PAYMENT_METHOD_LABELS[method as PaymentMethod], value: amount }));

  const dynamics = ["07", "08", "09", "10", "11"].map((m) => ({
    month: `${m}.26`,
    revenue: 40000 + Number(m) * 6000,
  }));

  return (
    <EntitySectionShell<Payment>
      title="Платежи"
      description="Оплаты абонементов и услуг, возвраты и задолженности"
      icon={Wallet}
      items={items}
      searchValue={search}
      onSearch={setSearch}
      searchPlaceholder="Поиск по номеру или клиенту..."
      onAdd={openCreate}
      addLabel="Добавить платёж"
      renderDetails={(p) => (
        <div className="space-y-4">
          {/* Шапка с иконкой */}
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <Wallet className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold text-slate-900 dark:text-white">{p.number}</p>
              <p className="text-xs text-muted-foreground">{clientName(p.clientId)} · {p.createdAt}</p>
            </div>
            <Badge className={STATUS_BADGE[p.status]}>{PAYMENT_STATUS_LABELS[p.status]}</Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DetailSection title="Платёж">
              <DetailField icon={User} label="Клиент" value={clientName(p.clientId)} />
              <DetailField icon={Layers} label="Тип" value={PAYMENT_TYPE_LABELS[p.type]} />
              <DetailField icon={Hash} label="Абонемент" value={subs.find((s) => s.id === p.subscriptionId)?.number ?? "Не привязан"} />
            </DetailSection>
            <DetailSection title="Сумма и способ">
              <DetailField icon={Wallet} label="Сумма" value={`${p.amount.toLocaleString("ru-RU")} ₽`} />
              <DetailField icon={Banknote} label="Способ оплаты" value={PAYMENT_METHOD_LABELS[p.method]} />
              <DetailField icon={CalendarDays} label="Дата" value={p.createdAt} />
            </DetailSection>
          </div>
          {p.note && (
            <DetailSection title="Заметка">
              <DetailField icon={MessageSquare} label="Заметка" value={p.note} />
            </DetailSection>
          )}
        </div>
      )}
      formDialog={
        <EntityFormDialog open={formOpen} onOpenChange={setFormOpen} editing={!!editing} title={editing ? "Редактирование платежа" : "Новый платёж"} onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Клиент" error={form.formState.errors.clientId?.message} className="sm:col-span-2">
              <Select value={form.watch("clientId")} onValueChange={(v) => form.setValue("clientId", v)}>
                <SelectTrigger><SelectValue placeholder="Выберите клиента" /></SelectTrigger>
                <SelectContent>
                  {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.fullName}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Абонемент">
              <Select value={form.watch("subscriptionId")} onValueChange={(v) => form.setValue("subscriptionId", v)}>
                <SelectTrigger><SelectValue placeholder="Не привязан" /></SelectTrigger>
                <SelectContent>
                  {subs.map((s) => <SelectItem key={s.id} value={s.id}>{s.number}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Тип">
              <Select value={form.watch("type")} onValueChange={(v) => form.setValue("type", v as FormValues["type"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(PAYMENT_TYPE_LABELS) as PaymentType[]).map((k) => (
                    <SelectItem key={k} value={k}>{PAYMENT_TYPE_LABELS[k]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Сумма, ₽" error={form.formState.errors.amount?.message}>
              <Input type="number" {...form.register("amount")} />
            </Field>
            <Field label="Способ оплаты">
              <Select value={form.watch("method")} onValueChange={(v) => form.setValue("method", v as FormValues["method"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((k) => (
                    <SelectItem key={k} value={k}>{PAYMENT_METHOD_LABELS[k]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Статус">
              <Select value={form.watch("status")} onValueChange={(v) => form.setValue("status", v as FormValues["status"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="paid">Оплачено</SelectItem>
                  <SelectItem value="pending">Ожидает</SelectItem>
                  <SelectItem value="refunded">Возвращено</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Заметка" className="sm:col-span-2">
              <Input {...form.register("note")} />
            </Field>
          </div>
        </EntityFormDialog>
      }
      widgets={
        <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
          <StatWidget title="Выручка" value={`${revenue.toLocaleString("ru-RU")} ₽`} icon={TrendingUp} tone="success" />
          <StatWidget title="По способам" value={byMethod.length} icon={CreditCard} tone="info" hint="Способов оплаты" />
          <StatWidget title="Возвраты" value={`${refunds.toLocaleString("ru-RU")} ₽`} icon={RotateCcw} tone="warning" />
          <StatWidget title="Неоплаченные" value={unpaid.length} icon={AlertTriangle} tone="danger" hint={`${unpaid.reduce((s, p) => s + p.amount, 0).toLocaleString("ru-RU")} ₽`} />
          <StatWidget title="Динамика" value="+12%" icon={TrendingUp} tone="success" hint="К прошлому месяцу" />
          <StatWidget title="Средний чек" value={`${avgCheck.toLocaleString("ru-RU")} ₽`} icon={Receipt} tone="default" />
        </div>
      }
      columns={[
        { header: "Номер", render: (p) => <span className="font-mono text-sm font-medium">{p.number}</span> },
        { header: "Клиент", render: (p) => <span>{clientName(p.clientId)}</span> },
        { header: "Тип", render: (p) => <Badge variant="secondary">{PAYMENT_TYPE_LABELS[p.type]}</Badge> },
        { header: "Сумма", render: (p) => <span className="font-medium">{p.amount.toLocaleString("ru-RU")} ₽</span> },
        { header: "Способ", render: (p) => <span className="text-sm">{PAYMENT_METHOD_LABELS[p.method]}</span> },
        { header: "Статус", render: (p) => <Badge className={STATUS_BADGE[p.status]}>{PAYMENT_STATUS_LABELS[p.status]}</Badge> },
        { header: "Дата", render: (p) => <span className="text-sm text-muted-foreground">{p.createdAt}</span> },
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
      deleteLabel={(p) => `Платёж: ${p.number}.`}
      bottomPanels={
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
          <WidgetCard title="Оплаты по способам" icon={<CreditCard className="h-4 w-4 text-emerald-500" />}>
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={byMethod} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={3}>
                  {byMethod.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <ChartTooltip formatter={(v: number) => `${v.toLocaleString("ru-RU")} ₽`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </WidgetCard>
          <WidgetCard title="Динамика выручки" icon={<TrendingUp className="h-4 w-4 text-emerald-500" />} description="Последние 5 месяцев">
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={dynamics}>
                <defs>
                  <linearGradient id="payrev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted dark:stroke-slate-700" />
                <XAxis dataKey="month" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis fontSize={11} tickLine={false} axisLine={false} width={60} />
                <ChartTooltip formatter={(v: number) => `${v.toLocaleString("ru-RU")} ₽`} />
                <Area type="monotone" dataKey="revenue" name="Выручка" stroke="#10b981" fill="url(#payrev)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </WidgetCard>
          <WidgetCard title="Неоплаченные платежи" icon={<AlertTriangle className="h-4 w-4 text-red-500" />} description="Ожидают оплаты">
            {unpaid.length === 0 ? (
              <p className="text-sm text-muted-foreground">Задолженностей нет</p>
            ) : (
              <div className="space-y-3">
                {unpaid.slice(0, 5).map((p) => (
                  <div key={p.id} className="rounded-lg border border-amber-200 bg-amber-50/50 dark:bg-amber-500/10 dark:border-amber-500/30 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium truncate">{p.number} · {clientName(p.clientId)}</p>
                      <Badge variant="destructive">{p.amount.toLocaleString("ru-RU")} ₽</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{PAYMENT_TYPE_LABELS[p.type]} · {p.createdAt}</p>
                  </div>
                ))}
              </div>
            )}
          </WidgetCard>
          <WidgetCard title="Последние платежи" icon={<Receipt className="h-4 w-4 text-sky-500" />} description="Новейшие операции">
            <div className="space-y-3">
              {list.slice(0, 5).map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{p.number} · {clientName(p.clientId)}</p>
                    <p className="text-xs text-muted-foreground">{PAYMENT_TYPE_LABELS[p.type]} · {PAYMENT_METHOD_LABELS[p.method]}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge className={STATUS_BADGE[p.status]}>{PAYMENT_STATUS_LABELS[p.status]}</Badge>
                    <Badge variant="secondary">{p.amount.toLocaleString("ru-RU")} ₽</Badge>
                  </div>
                </div>
              ))}
            </div>
          </WidgetCard>
        </div>
      }
    />
  );
}
