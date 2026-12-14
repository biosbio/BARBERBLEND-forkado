import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import Header from "../_components/header";
import { authOptions } from "../_lib/auth";
import { isAdminEmail } from "../_lib/admin";
import { db } from "../_lib/prisma";
import {
  createBarbershop, updateBarbershop, deleteBarbershop,
  createService, updateService, deleteService, setBookingStatus,
} from "./_actions";

export const dynamic = "force-dynamic";

const input = "w-full rounded-md border border-secondary bg-transparent px-3 py-2 text-sm";
const btn = "rounded-md bg-primary px-4 py-2 text-sm font-bold text-black";
const btnDanger = "rounded-md bg-destructive px-3 py-2 text-sm font-bold text-white";

const STATUS = ["PENDENTE", "CONFIRMADO", "REALIZADO", "CANCELADO"] as const;

export default async function AdminPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user || !isAdminEmail(session.user.email)) redirect("/");

  const [barbershops, bookings] = await Promise.all([
    db.barbershop.findMany({ include: { services: true }, orderBy: { name: "asc" } }),
    db.booking.findMany({
      include: { Service: true, barbershop: true, user: true },
      orderBy: { date: "desc" },
      take: 100,
    }),
  ]);

  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-5 py-8">
        <h1 className="mb-8 text-2xl font-bold lg:text-3xl">Gestão — Admin</h1>

        <section className="mb-12">
          <h2 className="mb-4 text-lg font-bold">Nova barbearia</h2>
          <form action={createBarbershop} className="grid gap-3 md:grid-cols-2">
            <input name="name" required placeholder="Nome" className={input} />
            <input name="address" required placeholder="Endereço" className={input} />
            <input name="imageUrl" required type="url" placeholder="URL da foto" className={input} />
            <div className="flex gap-3">
              <input name="stars" placeholder="Estrelas (5.0)" className={input} />
              <input name="ratings" placeholder="Avaliações (0)" className={input} />
            </div>
            <textarea name="description" required placeholder="Descrição" className={`${input} md:col-span-2`} />
            <button className={`${btn} w-fit`}>Adicionar barbearia</button>
          </form>
        </section>

        <section className="mb-12">
          <h2 className="mb-4 text-lg font-bold">Novo serviço</h2>
          <form action={createService} className="grid gap-3 md:grid-cols-2">
            <input name="name" required placeholder="Nome do serviço" className={input} />
            <select name="barbershopId" required className={input}>
              {barbershops.map((b) => (
                <option key={b.id} value={b.id} className="text-black">{b.name}</option>
              ))}
            </select>
            <input name="price" required type="number" step="0.01" min="0" placeholder="Preço" className={input} />
            <input name="durationMinutes" required type="number" min="5" max="480" defaultValue={30} placeholder="Duração (min)" className={input} />
            <input name="imageUrl" required type="url" placeholder="URL da foto" className={input} />
            <input name="description" required placeholder="Descrição" className={input} />
            <button className={`${btn} w-fit`}>Adicionar serviço</button>
          </form>
        </section>

        <section className="mb-12">
          <h2 className="mb-4 text-lg font-bold">Barbearias e serviços</h2>
          <div className="flex flex-col gap-6">
            {barbershops.map((b) => (
              <div key={b.id} className="rounded-xl border border-secondary p-4">
                <form action={updateBarbershop} className="grid gap-3 md:grid-cols-2">
                  <input type="hidden" name="id" value={b.id} />
                  <input name="name" required defaultValue={b.name} className={input} />
                  <input name="address" required defaultValue={b.address} className={input} />
                  <input name="imageUrl" required type="url" defaultValue={b.imageUrl} className={input} />
                  <div className="flex gap-3">
                    <input name="stars" defaultValue={b.stars} className={input} />
                    <input name="ratings" defaultValue={b.ratings} className={input} />
                  </div>
                  <textarea name="description" required defaultValue={b.description} className={`${input} md:col-span-2`} />
                  <button className={`${btn} w-fit`}>Guardar barbearia</button>
                </form>
                <form action={deleteBarbershop} className="mt-2">
                  <input type="hidden" name="id" value={b.id} />
                  <button className={btnDanger}>Apagar barbearia</button>
                </form>

                <div className="mt-4 flex flex-col gap-3">
                  {b.services.map((s) => (
                    <div key={s.id} className="rounded-lg border border-secondary p-3">
                      <form action={updateService} className="grid gap-2 md:grid-cols-3">
                        <input type="hidden" name="id" value={s.id} />
                        <input type="hidden" name="barbershopId" value={b.id} />
                        <input name="name" required defaultValue={s.name} className={input} />
                        <input name="price" required type="number" step="0.01" min="0" defaultValue={Number(s.price)} className={input} />
                        <input name="durationMinutes" required type="number" min="5" max="480" defaultValue={s.durationMinutes} className={input} />
                        <input name="imageUrl" required type="url" defaultValue={s.imageUrl} className={input} />
                        <input name="description" required defaultValue={s.description} className={input} />
                        <button className={btn}>Guardar serviço</button>
                      </form>
                      <form action={deleteService} className="mt-2">
                        <input type="hidden" name="id" value={s.id} />
                        <button className={btnDanger}>Apagar serviço</button>
                      </form>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-4 text-lg font-bold">Agendamentos recentes</h2>
          <div className="flex flex-col gap-2">
            {bookings.map((bk) => (
              <div key={bk.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-secondary p-3 text-sm">
                <span className="font-bold">{bk.Service.name}</span>
                <span>{bk.barbershop.name}</span>
                <span>{bk.user.name ?? bk.user.email}</span>
                <span>{format(bk.date, "dd/MM/yyyy HH:mm", { locale: ptBR })}</span>
                <span className="rounded bg-secondary px-2 py-1 text-xs font-bold">{bk.status}</span>
                <form action={setBookingStatus} className="ml-auto flex gap-2">
                  <input type="hidden" name="id" value={bk.id} />
                  <select name="status" defaultValue={bk.status} className={input}>
                    {STATUS.map((s) => (
                      <option key={s} value={s} className="text-black">{s}</option>
                    ))}
                  </select>
                  <button className={btn}>Atualizar</button>
                </form>
              </div>
            ))}
            {bookings.length === 0 && <p className="text-gray-400">Sem agendamentos.</p>}
          </div>
        </section>
      </main>
    </>
  );
}
