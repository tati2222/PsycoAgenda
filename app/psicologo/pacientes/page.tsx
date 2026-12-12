import Link from "next/link";
import { getSession } from "@/lib/auth";
import { listPatientsOf } from "@/lib/data";
import { createPatientAction } from "@/lib/actions";
import NewPatientForm from "./NewPatientForm";

export default async function PacientesPage() {
  const session = await getSession();
  const patients = listPatientsOf(session!.userId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Pacientes</h1>
        <p className="text-sm text-gray-500">
          Cada paciente tiene su propio perfil con historia clínica, ficha médica,
          turnos, pagos y actividades.
        </p>
      </div>

      <NewPatientForm action={createPatientAction} />

      <div className="card">
        {patients.length === 0 ? (
          <p className="text-sm text-gray-500">Todavía no cargaste pacientes.</p>
        ) : (
          <ul className="divide-y divide-gray-50">
            {patients.map((p) => (
              <li key={p.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">{p.name}</p>
                  <p className="text-xs text-gray-500">
                    {p.email} {p.phone ? `· ${p.phone}` : ""}
                  </p>
                </div>
                <Link
                  href={`/psicologo/pacientes/${p.id}`}
                  className="btn-secondary text-sm"
                >
                  Ver perfil
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
