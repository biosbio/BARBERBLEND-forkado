"use server";

import { endOfDay, startOfDay } from "date-fns";
import { z } from "zod";
import { db } from "@/app/_lib/prisma";

/** Horários ocupados do dia (só início/fim — sem dados de clientes). */
export const getDayBookings = async (barbershopId: string, date: Date) => {
  const parsed = z.object({ barbershopId: z.string().uuid(), date: z.coerce.date() })
    .parse({ barbershopId, date });
  return db.booking.findMany({
    where: {
      barbershopId: parsed.barbershopId,
      status: { in: ["PENDENTE", "CONFIRMADO"] },
      date: { lte: endOfDay(parsed.date), gte: startOfDay(parsed.date) },
    },
    select: { id: true, date: true, endsAt: true, status: true },
  });
};
