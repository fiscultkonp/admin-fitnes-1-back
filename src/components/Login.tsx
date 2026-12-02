import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { HeartPulse, LogIn, Eye, EyeOff, ShieldCheck, Users, Dumbbell, BarChart3, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { mockUsers } from "@/data/mockData";
import { ROLE_LABELS } from "@/types/entities";

const ROLE_ICONS = { admin: ShieldCheck, manager: ClipboardList, reception: Users, trainer: Dumbbell, storekeeper: BarChart3 } as const;

const demoAccounts = mockUsers.filter((u) => u.isActive);

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/admin" replace />;

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoading(true);
    setTimeout(() => {
      const ok = login(email, password);
      setLoading(false);
      if (ok) {
        toast({ title: "Вход выполнен", description: "Добро пожаловать в АИС фитнес-клуба" });
        navigate("/admin", { replace: true });
      } else {
        setError("Неверный e-mail или пароль. Используйте одну из учётных записей ниже.");
      }
    }, 400);
  };

  const fillDemo = (u: (typeof demoAccounts)[number]) => {
    setEmail(u.email);
    setPassword(u.password);
    setError("");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 p-4">
      <div className="w-full max-w-4xl grid lg:grid-cols-2 gap-6 items-stretch">
        <div className="hidden lg:flex flex-col justify-between rounded-2xl border border-white/10 bg-white/5 backdrop-blur p-8 text-white">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 shadow-lg shadow-emerald-600/30">
                <HeartPulse className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold leading-tight">Фитнес-Профи</h1>
                <p className="text-sm text-emerald-200">АИС фитнес-клуба и спортзала</p>
              </div>
            </div>
            <p className="mt-8 text-slate-300 leading-relaxed">
              Единая система управления фитнес-клубом: абонементы, расписание занятий, записи и
              посещаемость, платежи, инвентарь и склад, программы тренировок, отзывы и отчётность.
            </p>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-3">
            {[
              { icon: CreditCardIcon, label: "Абонементы и платежи" },
              { icon: Dumbbell, label: "Расписание и тренеры" },
              { icon: BarChart3, label: "Отчёты по выручке" },
              { icon: ShieldCheck, label: "5 ролей доступа" },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-slate-200">
                <Icon className="h-4 w-4 text-emerald-400 shrink-0" />
                {label}
              </div>
            ))}
          </div>
        </div>

        <Card className="border-slate-200 shadow-2xl">
          <CardHeader>
            <div className="flex items-center gap-3 lg:hidden">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-600">
                <HeartPulse className="h-5 w-5 text-white" />
              </div>
              <CardTitle>Фитнес-Профи</CardTitle>
            </div>
            <CardTitle className="text-2xl">Вход в админ-панель</CardTitle>
            <CardDescription>Введите учётные данные сотрудника</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertTitle>Ошибка входа</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">E-mail</Label>
                <Input id="email" type="email" placeholder="admin@fit.ru" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Пароль</Label>
                <div className="relative">
                  <Input id="password" type={showPassword ? "text" : "password"} placeholder="••••••" value={password} onChange={(e) => { setPassword(e.target.value); setError(""); }} className="pr-10" required />
                  <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" tabIndex={-1}>
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700" disabled={loading}>
                <LogIn className="h-4 w-4 mr-2" />
                {loading ? "Проверяем..." : "Войти"}
              </Button>
            </form>

            <div className="mt-6">
              <Tabs defaultValue="admin">
                <TabsList className="grid grid-cols-5 h-auto">
                  {demoAccounts.map((u) => {
                    const Icon = ROLE_ICONS[u.role];
                    return (
                      <TabsTrigger key={u.id} value={u.role} className="flex flex-col gap-1 py-2 px-1">
                        <Icon className="h-4 w-4" />
                        <span className="text-[10px] leading-tight">{ROLE_LABELS[u.role]}</span>
                      </TabsTrigger>
                    );
                  })}
                </TabsList>
                {demoAccounts.map((u) => (
                  <TabsContent key={u.id} value={u.role} className="mt-3">
                    <div className="rounded-lg border bg-muted/40 p-3 space-y-2">
                      <p className="text-sm font-medium">{u.name}</p>
                      <p className="text-xs text-muted-foreground">{u.position}</p>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="font-mono">{u.email}</Badge>
                        <Badge variant="outline" className="font-mono">{u.password}</Badge>
                      </div>
                      <Button variant="outline" size="sm" className="w-full" onClick={() => fillDemo(u)}>
                        Заполнить данные
                      </Button>
                    </div>
                  </TabsContent>
                ))}
              </Tabs>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function CreditCardIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect width="20" height="14" x="2" y="5" rx="2" />
      <line x1="2" x2="22" y1="10" y2="10" />
    </svg>
  );
}
