"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authOptions } from "@/app/_lib/auth";
import { db } from "@/app/_lib/prisma";
import { checkRateLimit } from "@/app/_lib/rate-limit";

const schema = z.object({
  barbershopId: z.string().uuid(),
  serviceId: z.string().uuid(),
  date: z.coerce.date()
    .refine((d) => d.getTime() > Date.now(), "Escolha um horário futuro.")
    .refine((d) => d.getTime() < Date.now() + 90 * 864e5, "Máximo 90 dias."),
});

interface SaveBookingParams {
  barbershopId: string;
  serviceId: string;
  /** Ignorado: utilizador vem da sessão no servidor. */
  userId?: string;
  date: Date;
}

export const saveBooking = async (params: SaveBookingParams) => {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) throw new Error("Utilizador não autenticado.");
  checkRateLimit(`booking:${userId}`, 10, 60_000);
  const { barbershopId, serviceId, date } = schema.parse(params);

  const booking = await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${barbershopId}))`;
    const service = await tx.service.findFirst({
      where: { id: serviceId, barbershopId },
      select: { durationMinutes: true },
    });
    if (!service) throw new Error("Serviço não encontrado nesta barbearia.");
    const endsAt = new Date(date.getTime() + service.durationMinutes * 60_000);
    const conflict = await tx.booking.findFirst({
      where: {
        barbershopId,
        status: { in: ["PENDENTE", "CONFIRMADO"] },
        date: { lt: endsAt },
        OR: [{ endsAt: { gt: date } }, { endsAt: null, date: { gte: date } }],
      },
      select: { id: true },
    });
    if (conflict) throw new Error("Este horário já está ocupado. Escolha outro.");
    return tx.booking.create({
      data: { serviceId, userId, date, endsAt, barbershopId, status: "PENDENTE" },
    });
  });

  revalidatePath("/");
  revalidatePath("/bookings");
  revalidatePath(`/barbershops/${barbershopId}`);
  return booking;
};
