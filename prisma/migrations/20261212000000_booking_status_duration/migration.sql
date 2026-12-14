-- Estado do agendamento, duração do serviço e fim do agendamento.
CREATE TYPE "BookingStatus" AS ENUM ('PENDENTE', 'CONFIRMADO', 'REALIZADO', 'CANCELADO');

ALTER TABLE "Service" ADD COLUMN "durationMinutes" INTEGER NOT NULL DEFAULT 30;

ALTER TABLE "Booking" ADD COLUMN "status" "BookingStatus" NOT NULL DEFAULT 'PENDENTE';
ALTER TABLE "Booking" ADD COLUMN "endsAt" TIMESTAMP(3);
ALTER TABLE "Booking" ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Booking" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Agendamentos antigos: futuros ficam confirmados, passados realizados.
UPDATE "Booking" SET "status" = 'CONFIRMADO' WHERE "date" >= NOW();
UPDATE "Booking" SET "status" = 'REALIZADO' WHERE "date" < NOW();
UPDATE "Booking" b SET "endsAt" = b."date" + (s."durationMinutes" || ' minutes')::interval
FROM "Service" s WHERE s."id" = b."serviceId";

CREATE INDEX "Booking_barbershopId_date_idx" ON "Booking"("barbershopId", "date");
CREATE INDEX "Booking_userId_date_idx" ON "Booking"("userId", "date");
