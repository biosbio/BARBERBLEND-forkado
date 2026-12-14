"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "../_lib/admin";
import { db } from "../_lib/prisma";
import { checkRateLimit } from "../_lib/rate-limit";

const text = (max: number) => z.string().trim().min(1).max(max);
const url = z.string().trim().url().max(2048);

const barbershopSchema = z.object({
  name: text(120),
  address: text(200),
  description: text(1000),
  imageUrl: url,
  stars: z.string().trim().max(10).default("5.0"),
  ratings: z.string().trim().max(10).default("0"),
});

const serviceSchema = z.object({
  name: text(120),
  description: text(1000),
  imageUrl: url,
  price: z.coerce.number().min(0).max(100000),
  durationMinutes: z.coerce.number().int().min(5).max(480),
  barbershopId: z.string().uuid(),
});

function form(formData: FormData) {
  return Object.fromEntries(formData.entries());
}
async function guard() {
  const session = await requireAdmin();
  checkRateLimit(`admin:${session.user?.email}`, 60, 60_000);
}
function refresh() {
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/barbershops");
}

export async function createBarbershop(formData: FormData) {
  await guard();
  await db.barbershop.create({ data: barbershopSchema.parse(form(formData)) });
  refresh();
}

export async function updateBarbershop(formData: FormData) {
  await guard();
  const id = z.string().uuid().parse(formData.get("id"));
  await db.barbershop.update({ where: { id }, data: barbershopSchema.parse(form(formData)) });
  refresh();
}

export async function deleteBarbershop(formData: FormData) {
  await guard();
  const id = z.string().uuid().parse(formData.get("id"));
  const bookings = await db.booking.count({ where: { barbershopId: id } });
  if (bookings > 0) throw new Error("Barbearia com agendamentos não pode ser apagada.");
  await db.service.deleteMany({ where: { barbershopId: id } });
  await db.barbershop.delete({ where: { id } });
  refresh();
}

export async function createService(formData: FormData) {
  await guard();
  await db.service.create({ data: serviceSchema.parse(form(formData)) });
  refresh();
}

export async function updateService(formData: FormData) {
  await guard();
  const id = z.string().uuid().parse(formData.get("id"));
  await db.service.update({ where: { id }, data: serviceSchema.parse(form(formData)) });
  refresh();
}

export async function deleteService(formData: FormData) {
  await guard();
  const id = z.string().uuid().parse(formData.get("id"));
  const bookings = await db.booking.count({ where: { serviceId: id } });
  if (bookings > 0) throw new Error("Serviço com agendamentos não pode ser apagado.");
  await db.service.delete({ where: { id } });
  refresh();
}

export async function setBookingStatus(formData: FormData) {
  await guard();
  const id = z.string().uuid().parse(formData.get("id"));
  const status = z.enum(["PENDENTE", "CONFIRMADO", "REALIZADO", "CANCELADO"])
    .parse(formData.get("status"));
  await db.booking.update({ where: { id }, data: { status } });
  refresh();
  revalidatePath("/bookings");
}
