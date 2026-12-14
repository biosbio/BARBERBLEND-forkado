import { getServerSession } from "next-auth";
import { authOptions } from "./auth";

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email?: string | null): boolean {
  return !!email && adminEmails().includes(email.toLowerCase());
}

/** Devolve a sessão se o utilizador for admin; caso contrário lança erro. */
export async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user || !isAdminEmail(session.user.email)) {
    throw new Error("Acesso restrito ao administrador.");
  }
  return session;
}
