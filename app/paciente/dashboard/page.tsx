import Link from "next/link";
import { getSession } from "@/lib/auth";
import {
  listAppointmentsOfPatient,
  listActivitiesOfPatient,
  listPaymentsOfPatient,
} from "@/lib/data";
import Badge from "@/components/Badge";

export default async function PacienteDashboard() {
  const session = await getSession();
  const patientId = session!.userId;

  const appointments = listAppointmentsOfPatient(patientId);
  const nextAppointment = appointments
    .filter((a) => new Date(a.start_time) > new Date() && a.status !== "CANCELADO")
    .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())[0];

  const activities = listActivitiesOfPatient(patientId);
  const pendingActivities = activities.filter((a) => a.status !== "COMPLETADA");

  const payments = listPaymentsOfPatient(patientId);
  const pendingPayments = payments.filter((p) => p.status === "PENDIENTE");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">
          Hola, {session!.name.split(" ")[0]} 👋
        </h1>
        <p className="text-sm text-gray-500">Este es tu espacio personal.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-2">Próximo turno</h2>
          {nextAppointment ? (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-700">
                {new Date(nextAppointment.start_time).toLocaleString("es-AR", {
                  weekday: "long",
                  day: "2-digit",
                  month: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
              <Badge status={nextAppointment.status} />
            </div>
          ) : (
            <p className="text-sm text-gray-500">No tenés turnos próximos agendados.</p>
          )}
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-2">Actividades pendientes</h2>
          {pendingActivities.length === 0 ? (
            <p className="text-sm text-gray-500">¡Estás al día! No tenés actividades pendientes.</p>
          ) : (
            <p className="text-sm text-gray-700">
              Tenés <span className="font-semibold">{pendingActivities.length}</span>{" "}
              actividad(es) para resolver.{" "}
              <Link href="/paciente/actividades" className="text-brand-700 hover:underline">
                Ver ahora →
              </Link>
            </p>
          )}
        </div>
      </div>

      {pendingPayments.length > 0 && (
        <div className="card border-amber-300 bg-amber-50">
          <p className="text-sm text-amber-900">
            Tenés {pendingPayments.length} pago(s) pendiente(s). Podés ver el
            detalle en{" "}
            <Link href="/paciente/perfil" className="underline font-medium">
              Mi perfil y pagos
            </Link>
            .
          </p>
        </div>
      )}
    </div>
  );
}
