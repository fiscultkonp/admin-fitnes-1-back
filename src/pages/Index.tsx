import { useNavigate } from "react-router-dom";
import { HeartPulse, ArrowRight, ShieldCheck, CalendarDays, Wallet, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

const FEATURES = [
  { icon: CreditCard, title: "Абонементы", text: "Продажа, продление, заморозка и контроль сроков действия" },
  { icon: CalendarDays, title: "Расписание и записи", text: "Занятия, тренеры, свободные места и запись клиентов" },
  { icon: Wallet, title: "Платежи и выручка", text: "Оплата картой, онлайн и наличными, возвраты, задолженности" },
  { icon: ShieldCheck, title: "5 ролей доступа", text: "Администратор, управляющий, ресепшн, тренер и кладовщик" },
];

export default function Index() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 text-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600">
            <HeartPulse className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold">Фитнес-Профи</span>
        </div>
        <Button onClick={() => navigate("/login")} className="bg-emerald-600 hover:bg-emerald-700">
          Войти в систему <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-24 pt-16 text-center">
        <Badge variant="secondary" className="mb-6 bg-emerald-500/15 text-emerald-300 border-emerald-500/30">
          АИС фитнес-клуба и спортзала
        </Badge>
        <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-tight md:text-6xl">
          Фитнес-клуб под полным контролем
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-300">
          Абонементы, расписание занятий, клиенты и тренеры, посещаемость, платежи,
          инвентарь и отчётность — в единой административной панели.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Button size="lg" onClick={() => navigate("/login")} className="bg-emerald-600 hover:bg-emerald-700">
            Открыть админ-панель <ArrowRight className="h-5 w-5 ml-2" />
          </Button>
        </div>

        <div className="mt-20 grid gap-4 text-left sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <Card key={title} className="border-white/10 bg-white/5 text-white backdrop-blur transition-transform hover:-translate-y-1">
              <CardContent className="p-6">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400">
                  <Icon className="h-5 w-5" />
                </div>
                <p className="font-semibold">{title}</p>
                <p className="mt-1 text-sm text-slate-400">{text}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
}
