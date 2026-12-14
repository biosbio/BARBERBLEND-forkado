"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "../_lib/auth";
import { db } from "../_lib/prisma";
import { checkRateLimit } from "../_lib/rate-limit";

/** Cancela agendamento do próprio utilizador; mantém registo CANCELADO. */
export const cancelBooking = async (bookingId: string) => {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) throw new Error("Utilizador não autenticado.");
  const id = z.string().uuid().parse(bookingId);
  checkRateLimit(`cancel:${userId}`, 20, 60_000);
  const result = await db.booking.updateMany({
    where: { id, userId, status: { in: ["PENDENTE", "CONFIRMADO"] } },
    data: { status: "CANCELADO" },
  });
  if (result.count === 0)
    throw new Error("Agendamento não encontrado ou já não pode ser cancelado.");
  revalidatePath("/");
  revalidatePath("/bookings");
};
