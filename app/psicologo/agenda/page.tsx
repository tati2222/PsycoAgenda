import { getSession } from "@/lib/auth";
import { listAppointmentsOf, listPatientsOf } from "@/lib/data";
import { createAppointmentAction } from "@/lib/actions";
import AgendaClient from "./AgendaClient";

export default async function AgendaPage() {
  const session = await getSession();
  const psicologoId = session!.userId;

  const patients = listPatientsOf(psicologoId);
  // Seis meses para atrás, así se pueden recorrer los meses anteriores en el
  // calendario; para adelante no hay límite.
  const appointments = listAppointmentsOf(psicologoId, {
    from: new Date(Date.now() - 1000 * 60 * 60 * 24 * 183).toISOString(),
    limit: 2000,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-violet-700 to-fuchsia-600 bg-clip-text text-transparent">
            Agenda
          </h1>
          <p className="text-sm text-gray-500">
            Tocá un día para ver tus pacientes. Al crear un turno se programan solos los recordatorios por WhatsApp.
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
