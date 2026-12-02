import type { AuditEntry, Role, User } from "@/types/entities";
import { mockAudit, mockUsers } from "@/data/mockData";

const delay = (ms = 150) => new Promise((r) => setTimeout(r, ms));

type AuditAction = AuditEntry["action"];

interface AuditListener {
  (entries: AuditEntry[]): void;
}

let auditLog: AuditEntry[] = [...mockAudit];
const auditListeners: AuditListener[] = [];

function emitAudit() {
  auditListeners.forEach((l) => l([...auditLog]));
}

export function logAudit(action: AuditAction, entity: string, entityId: string, details: string) {
  const user = getCurrentUser();
  auditLog = [
    {
      id: `al${Date.now()}`,
      at: new Date().toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }),
      userName: user?.name ?? "Система",
      role: (user?.role ?? "admin") as Role,
      action,
      entity,
      entityId,
      details,
    },
    ...auditLog,
  ];
  emitAudit();
}

export function getCurrentUser(): User | null {
  try {
    const raw = localStorage.getItem("ais_current_user");
    if (!raw) return null;
    const id = JSON.parse(raw) as string;
    return mockUsers.find((u) => u.id === id && u.isActive) ?? null;
  } catch {
    return null;
  }
}

export function login(email: string, password: string): User | null {
  const user = mockUsers.find(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password && u.isActive
  );
  if (!user) return null;
  localStorage.setItem("ais_current_user", JSON.stringify(user.id));
  return user;
}

export function logout() {
  localStorage.removeItem("ais_current_user");
}

export function subscribeAudit(listener: AuditListener): () => void {
  auditListeners.push(listener);
  listener([...auditLog]);
  return () => {
    const i = auditListeners.indexOf(listener);
    if (i > -1) auditListeners.splice(i, 1);
  };
}

export function getAudit(): AuditEntry[] {
  return [...auditLog];
}

export { delay };
