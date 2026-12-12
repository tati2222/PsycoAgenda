import { getSession } from "@/lib/auth";
import { listAppointmentsOf, listPatientsOf } from "@/lib/data";
import { createAppointmentAction } from "@/lib/actions";
import AgendaClient from "./AgendaClient";

export default async function AgendaPage() {
  const session = await getSession();
  const psicologoId = session!.userId;

  const patients = listPatientsOf(psicologoId);
  const appointments = listAppointmentsOf(psicologoId, {
    from: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30).toISOString(),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Agenda</h1>
          <p className="text-sm text-gray-500">
            Al crear un turno se programan automáticamente los recordatorios por WhatsApp.
          </p>
        </div>
      </div>

      <AgendaClient
        patients={patients}
        appointments={appointments}
        createAppointmentAction={createAppointmentAction}
      />
    </div>
  );
}
