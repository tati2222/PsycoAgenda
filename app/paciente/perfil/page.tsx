import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getUserById, listPaymentsOfPatient, listAppointmentsOfPatient } from "@/lib/data";
import Badge from "@/components/Badge";

export default async function PerfilPage() {
  const session = await getSession();
  const user = getUserById(session!.userId)!;
  const payments = listPaymentsOfPatient(user.id);
  const appointments = listAppointmentsOfPatient(user.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Mi perfil y pagos</h1>
      </div>

      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-2">Mis datos</h2>
        <dl className="text-sm space-y-1">
          <div className="flex gap-2">
            <dt className="text-gray-500 min-w-[120px]">Nombre:</dt>
            <dd className="text-gray-800">{user.name}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-gray-500 min-w-[120px]">Email:</dt>
            <dd className="text-gray-800">{user.email}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-gray-500 min-w-[120px]">WhatsApp:</dt>
            <dd className="text-gray-800">{user.phone ?? "No cargado"}</dd>
          </div>
        </dl>
      </div>

      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-3">Pagos</h2>
        {payments.length === 0 ? (
          <p className="text-sm text-gray-500">No tenés pagos registrados.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500">
                <th className="pb-2 font-medium">Vencimiento</th>
                <th className="pb-2 font-medium">Monto</th>
                <th className="pb-2 font-medium">Estado</th>
                <th className="pb-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-t border-gray-50">
                  <td className="py-2">
                    {new Date(p.due_date).toLocaleDateString("es-AR")}
                  </td>
                  <td className="py-2">
                    {p.amount.toLocaleString("es-AR", {
                      style: "currency",
                      currency: "ARS",
                    })}
                  </td>
                  <td className="py-2">
                    <Badge status={p.status} />
                  </td>
                  <td className="py-2 text-right">
                    {p.status === "PAGADO" ? (
                      <Link
                        href={`/paciente/comprobante/${p.id}`}
                        className="text-brand-700 hover:underline"
                      >
                        Ver comprobante
                      </Link>
                    ) : p.status === "PENDIENTE" ? (
                      <Link
                        href={`/pagar/${p.id}`}
                        className="text-brand-700 hover:underline"
                      >
                        Pagar ahora
                      </Link>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-3">Historial de turnos</h2>
        {appointments.length === 0 ? (
          <p className="text-sm text-gray-500">Todavía no tuviste turnos.</p>
        ) : (
          <ul className="space-y-2 max-h-72 overflow-y-auto">
            {appointments.map((a) => (
              <li key={a.id} className="flex items-center justify-between text-sm">
                <span>
                  {new Date(a.start_time).toLocaleString("es-AR", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
                <Badge status={a.status} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
