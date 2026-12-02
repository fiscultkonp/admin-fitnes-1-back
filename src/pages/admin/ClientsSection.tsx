import { useEffect, useState } from "react";
import {
  Pencil, Trash2, Users, UserCheck, UserX, Star, Wallet, AlertTriangle, UserPlus,
  Phone, Mail, Cake, Calendar, CreditCard, Ticket, TrendingUp, Percent, Ban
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
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { clientService, subscriptionService } from "@/services/dataService";
import { useToast } from "@/hooks/use-toast";
import type { Client, MembershipStatus, Subscription } from "@/types/entities";
import { MEMBERSHIP_STATUS_LABELS, SUBSCRIPTION_TYPE_LABELS } from "@/types/entities";

const schema = z.object({
  fullName: z.string().min(3, "Минимум 3 символа"),
  phone: z.string().min(6, "Укажите телефон"),
  email: z.string().email("Некорректный e-mail"),
  gender: z.enum(["male", "female"]),
  membershipId: z.string(),
  status: z.enum(["active", "expiring", "expired", "frozen"]),
  debt: z.coerce.number().min(0),
  notes: z.string(),
  isBlocked: z.boolean(),
});
type FormValues = z.infer<typeof schema>;
const empty: FormValues = { fullName: "", phone: "", email: "", gender: "male", membershipId: "", status: "active", debt: 0, notes: "", isBlocked: false };

const STATUS_BADGE: Record<MembershipStatus, string> = {
  active: "bg-emerald-600", expiring: "bg-amber-500", expired: "bg-slate-500", frozen: "bg-sky-600",
};

export default function ClientsSection() {
  const { toast } = useToast();
  const [items, setItems] = useState<Client[] | null>(null);
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Client | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: empty });

  useEffect(() => {
    const u1 = clientService.subscribe(setItems);
    const u2 = subscriptionService.subscribe(setSubs);
    return () => { u1(); u2(); };
  }, []);

  const openCreate = () => { setEditing(null); setFormOpen(true); form.reset(empty); };
  const openEdit = (c: Client) => {
    setEditing(c); setFormOpen(true);
    form.reset({ fullName: c.fullName, phone: c.phone, email: c.email, gender: c.gender, membershipId: c.membershipId, status: c.status, debt: c.debt, notes: c.notes, isBlocked: c.isBlocked });
  };

  const onSubmit = async (v: FormValues) => {
    if (editing) {
      await clientService.update(editing.id, v);
      toast({ title: "Клиент обновлён", description: v.fullName });
    } else {
      await clientService.create({ ...v, birthDate: "", joinedAt: new Date().toISOString().slice(0, 10), totalSpent: 0, visitsCount: 0 });
      toast({ title: "Клиент добавлен", description: v.fullName });
    }
    setFormOpen(false);
  };

  const onDelete = async () => {
    if (!deleteTarget) return;
    await clientService.remove(deleteTarget.id);
    toast({ title: "Клиент удалён", description: deleteTarget.fullName });
    setDeleteTarget(null);
  };

  const list = items ?? [];
  const now = new Date();
  const newThisMonth = list.filter((c) => {
    const d = new Date(c.joinedAt);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;
  const withDebt = list.filter((c) => c.debt > 0);
  const avgCheck = list.length ? Math.round(list.reduce((s, c) => s + c.totalSpent, 0) / Math.max(1, list.reduce((s, c) => s + c.visitsCount, 0))) : 0;
  const loyal = list.filter((c) => c.visitsCount >= 50).length;
  const top = [...list].sort((a, b) => b.totalSpent - a.totalSpent).slice(0, 5);
  const blocked = list.filter((c) => c.isBlocked);

  const byStatus = (Object.keys(MEMBERSHIP_STATUS_LABELS) as MembershipStatus[]).map((s) => ({
    status: s,
    count: list.filter((c) => c.status === s).length,
  }));

  const subNumber = (id: string) => subs.find((s) => s.id === id)?.number ?? "—";

  return (
    <EntitySectionShell<Client>
      title="Клиенты"
      description="Карточки клиентов клуба, абонементы, статусы и задолженности"
      icon={Users}
      items={items}
      searchValue={search}
      onSearch={setSearch}
      searchPlaceholder="Поиск по имени, телефону, e-mail..."
      onAdd={openCreate}
      addLabel="Добавить клиента"

      renderDetails={(c) => (
        <div className="space-y-5">
          {/* Шапка с аватаром в стиле иконки */}
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <span className="text-lg font-bold">{c.fullName.slice(0, 2).toUpperCase()}</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold text-slate-900 dark:text-white truncate">{c.fullName}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">С нами с {c.joinedAt}</p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <Badge className={STATUS_BADGE[c.status]}>{MEMBERSHIP_STATUS_LABELS[c.status]}</Badge>
              {c.isBlocked && <Badge variant="destructive">Заблокирован</Badge>}
            </div>
          </div>

          {/* Контакты + личные данные */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 space-y-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Контакты</p>
              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <Phone className="h-4 w-4 text-emerald-500 shrink-0" />
                <a href={`tel:${c.phone}`} className="hover:text-emerald-500 transition-colors">{c.phone}</a>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <Mail className="h-4 w-4 text-emerald-500 shrink-0" />
                <a href={`mailto:${c.email}`} className="hover:text-emerald-500 transition-colors truncate">{c.email}</a>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 space-y-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Личные данные</p>
              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <Cake className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>Дата рождения: {c.birthDate || "—"}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <UserCheck className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>Пол: {c.gender === "male" ? "Мужской" : "Женский"}</span>
              </div>
            </div>
          </div>

          {/* Абонемент + деньги */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 space-y-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Абонемент</p>
              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <CreditCard className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>{subNumber(c.membershipId)}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <Calendar className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>В клубе с {c.joinedAt}</span>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 space-y-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Финансы</p>
              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <Wallet className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>Потратил: {c.totalSpent.toLocaleString("ru-RU")} ₽</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <Ticket className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>Визитов: {c.visitsCount}</span>
              </div>
              {c.debt > 0 && (
                <div className="flex items-center gap-2 text-sm text-red-500">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>Долг: {c.debt.toLocaleString("ru-RU")} ₽</span>
                </div>
              )}
            </div>
          </div>

          {/* Активность */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Активность</p>
              <span className="text-sm font-bold text-slate-900 dark:text-white">{c.visitsCount} визитов</span>
            </div>
            <Progress value={Math.min(100, (c.visitsCount / 100) * 100)} className="h-2" />
            <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">Шкала до 100 визитов</p>
          </div>

          {/* Заметки */}
          {c.notes && (
            <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-3">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Заметки</p>
              <p className="text-sm text-slate-700 dark:text-slate-300">{c.notes}</p>
            </div>
          )}
        </div>
      )}

      formDialog={
        <EntityFormDialog open={formOpen} onOpenChange={setFormOpen} editing={!!editing} title={editing ? "Редактирование клиента" : "Новый клиент"} onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="ФИО" error={form.formState.errors.fullName?.message} className="sm:col-span-2">
              <Input {...form.register("fullName")} placeholder="Иванов Иван Иванович" />
            </Field>
            <Field label="Телефон" error={form.formState.errors.phone?.message}>
              <Input {...form.register("phone")} placeholder="+7 (___) ___-__-__" />
            </Field>
            <Field label="E-mail" error={form.formState.errors.email?.message}>
              <Input {...form.register("email")} placeholder="client@mail.ru" />
            </Field>
            <Field label="Пол">
              <Select value={form.watch("gender")} onValueChange={(v) => form.setValue("gender", v as FormValues["gender"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Мужской</SelectItem>
                  <SelectItem value="female">Женский</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Абонемент">
              <Select value={form.watch("membershipId")} onValueChange={(v) => form.setValue("membershipId", v)}>
                <SelectTrigger><SelectValue placeholder="Не выбран" /></SelectTrigger>
                <SelectContent>
                  {subs.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.number} · {SUBSCRIPTION_TYPE_LABELS[s.type]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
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
            <Field label="Задолженность, ₽">
              <Input type="number" {...form.register("debt")} />
            </Field>
            <Field label="Заметки" className="sm:col-span-2">
              <Textarea rows={2} {...form.register("notes")} />
            </Field>
            <div className="flex items-center justify-between rounded-lg border p-3 sm:col-span-2">
              <div>
                <p className="text-sm font-medium">Блокировка клиента</p>
                <p className="text-xs text-muted-foreground">Заблокированный клиент не может посещать клуб</p>
              </div>
              <Switch checked={form.watch("isBlocked")} onCheckedChange={(v) => form.setValue("isBlocked", v)} />
            </div>
          </div>
        </EntityFormDialog>
      }
      widgets={
        <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
          <StatWidget title="Всего клиентов" value={list.length} icon={Users} tone="info" />
          <StatWidget title="Новые за месяц" value={newThisMonth} icon={UserPlus} tone="success" />
          <StatWidget title="Постоянные" value={loyal} icon={UserCheck} tone="default" hint="50+ визитов" />
          <StatWidget title="Средний чек" value={`${avgCheck.toLocaleString("ru-RU")} ₽`} icon={Wallet} tone="warning" />
          <StatWidget title="С задолженностью" value={withDebt.length} icon={AlertTriangle} tone="danger" hint={`${withDebt.reduce((s, c) => s + c.debt, 0).toLocaleString("ru-RU")} ₽`} />
          <StatWidget title="Заблокировано" value={blocked.length} icon={UserX} tone="danger" />
        </div>
      }
      columns={[
        {
          header: "Клиент", render: (c) => (
            <div className="flex items-center gap-3">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-sky-100 text-sky-700 text-xs font-semibold">{c.fullName.slice(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div><p className="font-medium">{c.fullName}</p><p className="text-xs text-muted-foreground">{c.email}</p></div>
            </div>
          )
        },
        { header: "Телефон", render: (c) => <span className="font-mono text-sm">{c.phone}</span> },
        { header: "Абонемент", render: (c) => <span className="text-sm">{subNumber(c.membershipId)}</span> },
        { header: "Визитов", render: (c) => <span className="font-medium">{c.visitsCount}</span> },
        { header: "Потратил", render: (c) => <span className="font-medium">{c.totalSpent.toLocaleString("ru-RU")} ₽</span> },
        {
          header: "Статус", render: (c) => (
            <Badge className={STATUS_BADGE[c.status]}>{MEMBERSHIP_STATUS_LABELS[c.status]}</Badge>
          )
        },
        {
          header: "Долг", render: (c) => c.debt > 0
            ? <Badge variant="destructive">{c.debt.toLocaleString("ru-RU")} ₽</Badge>
            : <span className="text-muted-foreground">—</span>
        },
      ]}
      renderActions={(c) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(c)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteTarget(c)}><Trash2 className="h-4 w-4" /></Button>
        </div>
      )}
      deleteTarget={deleteTarget}
      onDeleteConfirm={onDelete}
      onDeleteDialogOpenChange={(o) => !o && setDeleteTarget(null)}
      deleteLabel={(c) => `Клиент: ${c.fullName}.`}
      bottomPanels={
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
          {/* 1. Топ-5 клиентов по сумме покупок (было) */}
          <WidgetCard title="Топ-5 по сумме покупок" icon={<Star className="h-4 w-4 text-emerald-500" />} description="За всё время">
            <div className="space-y-4">
              {top.map((c, i) => (
                <div key={c.id} className="flex items-center gap-3">
                  <span className="w-5 text-sm font-bold text-muted-foreground">{i + 1}</span>
                  <Avatar className="h-9 w-9">
                    <AvatarFallback className="bg-emerald-100 text-emerald-700 text-xs font-semibold">{c.fullName.slice(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{c.fullName}</p>
                    <Progress value={(c.totalSpent / (top[0]?.totalSpent || 1)) * 100} className="h-1.5 mt-1" />
                  </div>
                  <Badge variant="secondary">{c.totalSpent.toLocaleString("ru-RU")} ₽</Badge>
                </div>
              ))}
            </div>
          </WidgetCard>

          {/* 2. Распределение по статусам абонементов (новое) */}
          <WidgetCard title="Статусы абонементов" icon={<CreditCard className="h-4 w-4 text-emerald-500" />} description="Распределение клиентов">
            <div className="space-y-3">
              {byStatus.map((s) => {
                const pct = list.length ? Math.round((s.count / list.length) * 100) : 0;
                return (
                  <div key={s.status}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <Badge className={STATUS_BADGE[s.status]}>{MEMBERSHIP_STATUS_LABELS[s.status]}</Badge>
                      </span>
                      <span className="text-muted-foreground">{s.count} · {pct}%</span>
                    </div>
                    <Progress value={pct} className="h-1.5" />
                  </div>
                );
              })}
            </div>
          </WidgetCard>

          {/* 3. Клиенты с задолженностью (новое) */}
          <WidgetCard title="Клиенты с долгом" icon={<AlertTriangle className="h-4 w-4 text-red-500" />} description="Требуют внимания">
            {withDebt.length === 0 ? (
              <p className="text-sm text-muted-foreground">Задолженностей нет</p>
            ) : (
              <div className="space-y-3">
                {withDebt.slice(0, 4).map((c) => (
                  <div key={c.id} className="rounded-lg border border-red-200 bg-red-50/50 dark:bg-red-500/10 dark:border-red-500/30 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium truncate dark:text-slate-200">{c.fullName}</p>
                      <Badge variant="destructive">{c.debt.toLocaleString("ru-RU")} ₽</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{c.phone}</p>
                  </div>
                ))}
                {withDebt.length > 4 && (
                  <p className="text-xs text-muted-foreground text-center">и ещё {withDebt.length - 4}…</p>
                )}
              </div>
            )}
          </WidgetCard>

          {/* 4. Активность по визитам (новое) */}
          <WidgetCard title="Активность клиентов" icon={<TrendingUp className="h-4 w-4 text-emerald-500" />} description="Визиты и средний чек">
            <div className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-muted-foreground"><Ticket className="h-4 w-4" /> Всего визитов</span>
                <span className="font-bold text-slate-900 dark:text-white">{list.reduce((s, c) => s + c.visitsCount, 0)}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-muted-foreground"><Wallet className="h-4 w-4" /> Общая сумма</span>
                <span className="font-bold text-slate-900 dark:text-white">{list.reduce((s, c) => s + c.totalSpent, 0).toLocaleString("ru-RU")} ₽</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-muted-foreground"><Percent className="h-4 w-4" /> Постоянные (50+)</span>
                <Badge className="bg-emerald-600">{loyal}</Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-muted-foreground"><Ban className="h-4 w-4" /> Заблокировано</span>
                <Badge variant="destructive">{blocked.length}</Badge>
              </div>
            </div>
          </WidgetCard>
        </div>
      }
    />
  );
}