"use client";

import { useState, useTransition } from "react";
import Badge from "@/components/Badge";
import { updateAppointmentStatusAction } from "@/lib/actions";
import type { AppointmentRow, UserRow } from "@/lib/types";

type Appt = AppointmentRow & { patient_name: string };
type ActionResult = { error?: string; success?: boolean } | void;

export default function AgendaClient({
  patients,
  appointments,
  createAppointmentAction,
}: {
  patients: UserRow[];
  appointments: Appt[];
  createAppointmentAction: (formData: FormData) => Promise<ActionResult>;
}) {
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [modality, setModality] = useState<"PRESENCIAL" | "VIRTUAL">("PRESENCIAL");

  function handleCreate(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await createAppointmentAction(formData);
      if (result && "error" in result && result.error) {
        setError(result.error);
      } else {
        setShowForm(false);
      }
    });
  }

  function handleStatusChange(id: string, status: AppointmentRow["status"]) {
    startTransition(() => updateAppointmentStatusAction(id, status));
  }

  const now = new Date();
  const futureFirst = [...appointments].sort(
    (a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime()
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button className="btn-primary" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Cancelar" : "+ Nuevo turno"}
        </button>
      </div>

      {showForm && (
        <div className="card">
          {patients.length === 0 ? (
            <p className="text-sm text-gray-600">
              Primero necesitás cargar al menos un paciente en la sección{" "}
              <span className="font-medium">Pacientes</span>.
            </p>
          ) : (
            <form action={handleCreate} className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="label">Paciente</label>
                <select name="patientId" required className="input">
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Precio de la sesión (opcional)</label>
                <input name="price" type="number" step="0.01" className="input" />
              </div>
              <div>
                <label className="label">Fecha</label>
                <input name="date" type="date" required className="input" />
              </div>
              <div>
                <label className="label">Hora</label>
                <input name="time" type="time" required className="input" />
              </div>
              <div>
                <label className="label">Duración (minutos)</label>
                <input
                  name="durationMin"
                  type="number"
                  defaultValue={50}
                  className="input"
                />
              </div>
              <div>
                <label className="label">Modalidad</label>
                <select
                  name="modality"
                  className="input"
                  value={modality}
                  onChange={(e) => setModality(e.target.value as "PRESENCIAL" | "VIRTUAL")}
                >
                  <option value="PRESENCIAL">Presencial</option>
                  <option value="VIRTUAL">Virtual (videollamada)</option>
                </select>
              </div>
              {modality === "VIRTUAL" && (
                <div>
                  <label className="label">Link de videollamada (opcional)</label>
                  <input
                    name="videoCallUrl"
                    className="input"
                    placeholder="Si lo dejás vacío, se genera uno automático"
                  />
                </div>
              )}
              <div className="md:col-span-2">
                <label className="label">Notas (opcional)</label>
                <textarea name="notes" className="input" rows={2} />
              </div>
              <p className="md:col-span-2 text-xs text-gray-500 -mt-2">
                Si cargás un precio, se crea el cobro solo y el paciente recibe
                el link de pago por WhatsApp. Recién cuando confirme el pago
                se le envía el link de videollamada (si es virtual) o queda
                habilitado su comprobante con QR (si es presencial).
              </p>

              {error && (
                <p className="md:col-span-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <div className="md:col-span-2">
                <button type="submit" disabled={isPending} className="btn-primary">
                  {isPending ? "Guardando..." : "Agendar turno"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-500 border-b border-gray-100">
              <th className="pb-2 font-medium">Fecha</th>
              <th className="pb-2 font-medium">Paciente</th>
              <th className="pb-2 font-medium">Modalidad</th>
              <th className="pb-2 font-medium">Estado</th>
              <th className="pb-2 font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {futureFirst.length === 0 && (
              <tr>
                <td colSpan={5} className="py-6 text-center text-gray-400">
                  Todavía no hay turnos cargados.
                </td>
              </tr>
            )}
            {futureFirst.map((a) => {
              const isPast = new Date(a.start_time) < now;
              return (
                <tr key={a.id} className="border-b border-gray-50 last:border-0">
                  <td className="py-2">
                    {new Date(a.start_time).toLocaleString("es-AR", {
                      weekday: "short",
                      day: "2-digit",
                      month: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  <td className="py-2">{a.patient_name}</td>
                  <td className="py-2">
                    {a.modality === "VIRTUAL" ? (
                      a.video_call_url ? (
                        <a
                          href={a.video_call_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-brand-700 hover:underline"
                        >
                          Virtual · link
                        </a>
                      ) : (
                        <span className="text-gray-500">Virtual</span>
                      )
                    ) : (
                      <span className="text-gray-500">Presencial</span>
                    )}
                  </td>
                  <td className="py-2">
                    <Badge status={a.status} />
                  </td>
                  <td className="py-2 space-x-2">
                    {a.status === "PROGRAMADO" && (
                      <button
                        className="text-xs text-brand-700 hover:underline"
                        onClick={() => handleStatusChange(a.id, "CONFIRMADO")}
                      >
                        Confirmar
                      </button>
                    )}
                    {a.status !== "COMPLETADO" && a.status !== "CANCELADO" && (
                      <button
                        className="text-xs text-green-700 hover:underline"
                        onClick={() => handleStatusChange(a.id, "COMPLETADO")}
                      >
                        Completado
                      </button>
                    )}
                    {a.status !== "CANCELADO" && (
                      <button
                        className="text-xs text-red-600 hover:underline"
                        onClick={() => handleStatusChange(a.id, "CANCELADO")}
                      >
                        Cancelar
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
