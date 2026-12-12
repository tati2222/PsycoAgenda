import Link from "next/link";
import { getSession } from "@/lib/auth";
import {
  countPendingWhatsApp,
  listAppointmentsOf,
  listPaymentsOfPsicologo,
  listPatientsOf,
} from "@/lib/data";
import Badge from "@/components/Badge";

function startOfTodayIso() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function DashboardPage() {
  const session = await getSession();
  const psicologoId = session!.userId;

  const patients = listPatientsOf(psicologoId);
  const allAppointments = listAppointmentsOf(psicologoId);
  const today = startOfTodayIso();
  const tomorrow = new Date(Date.now() + 86400000).toISOString();

  const todayAppointments = allAppointments.filter(
    (a) => a.start_time >= today && a.start_time < tomorrow
  );
  const upcoming = allAppointments
    .filter((a) => a.start_time >= tomorrow && a.status !== "CANCELADO")
    .slice(0, 5);

  const payments = listPaymentsOfPsicologo(psicologoId);
  const pendingPayments = payments.filter((p) => p.status === "PENDIENTE");
  const pendingWhatsApp = countPendingWhatsApp(psicologoId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">
          Hola, {session!.name.split(" ")[0]} 👋
        </h1>
        <p className="text-sm text-gray-500">
          Este es el resumen de tu consultorio hoy.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Pacientes" value={patients.length} href="/psicologo/pacientes" />
        <StatCard
          label="Turnos hoy"
          value={todayAppointments.length}
          href="/psicologo/agenda"
        />
        <StatCard
          label="Pagos pendientes"
          value={pendingPayments.length}
          href="/psicologo/pacientes"
          alert={pendingPayments.length > 0}
        />
        <StatCard
          label="WhatsApp en cola"
          value={pendingWhatsApp}
          href="/psicologo/whatsapp"
        />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-3">Turnos de hoy</h2>
          {todayAppointments.length === 0 ? (
            <p className="text-sm text-gray-500">No tenés turnos agendados para hoy.</p>
          ) : (
            <ul className="space-y-2">
              {todayAppointments.map((a) => (
                <li
                  key={a.id}
                  className="flex items-center justify-between text-sm border-b border-gray-50 pb-2 last:border-0 last:pb-0"
                >
                  <div>
                    <span className="font-medium text-gray-800">
                      {formatTime(a.start_time)}
                    </span>{" "}
                    — {a.patient_name}
                  </div>
                  <Badge status={a.status} />
                </li>
              ))}
            </ul>
          )}
          <Link
            href="/psicologo/agenda"
            className="text-sm text-brand-700 hover:underline mt-3 inline-block"
          >
            Ver agenda completa →
          </Link>
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-3">Próximos turnos</h2>
          {upcoming.length === 0 ? (
            <p className="text-sm text-gray-500">No hay turnos próximos agendados.</p>
          ) : (
            <ul className="space-y-2">
              {upcoming.map((a) => (
                <li
                  key={a.id}
                  className="flex items-center justify-between text-sm border-b border-gray-50 pb-2 last:border-0 last:pb-0"
                >
                  <div>
                    {new Date(a.start_time).toLocaleDateString("es-AR", {
                      weekday: "short",
                      day: "2-digit",
                      month: "2-digit",
                    })}{" "}
                    {formatTime(a.start_time)} — {a.patient_name}
                  </div>
                  <Badge status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card bg-brand-50 border-brand-100">
        <p className="text-sm text-brand-900">
          💡 Esta demo simula el envío de WhatsApp: podés ver todos los mensajes
          automáticos (recordatorios, pagos, material) en{" "}
          <Link href="/psicologo/whatsapp" className="underline font-medium">
            el panel de WhatsApp
          </Link>
          .
        </p>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  href,
  alert,
}: {
  label: string;
  value: number;
  href: string;
  alert?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`card hover:shadow-md transition-shadow ${
        alert ? "border-amber-300 bg-amber-50" : ""
      }`}
    >
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-xs text-gray-500 mt-1">{label}</p>
    </Link>
  );
}
