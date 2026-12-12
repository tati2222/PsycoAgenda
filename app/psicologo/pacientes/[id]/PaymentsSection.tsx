"use client";

import { useState, useTransition } from "react";
import Badge from "@/components/Badge";
import type { AppointmentRow, PaymentRow } from "@/lib/types";
import { parseCampos } from "@/lib/obraSocial";

type ActionResult = { error?: string; success?: boolean } | void;

export default function PaymentsSection({
  patientId,
  payments,
  appointments,
  createAction,
  markPaidAction,
  camposObraSocial,
}: {
  patientId: string;
  payments: PaymentRow[];
  appointments: AppointmentRow[];
  createAction: (formData: FormData) => Promise<ActionResult>;
  markPaidAction: (paymentId: string) => Promise<void>;
  /** JSON de los campos que pide la obra social de este paciente, o null si es particular. */
  camposObraSocial?: string | null;
}) {
  const campos = camposObraSocial ? parseCampos(camposObraSocial) : [];
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleCreate(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await createAction(formData);
      if (result && "error" in result && result.error) {
        setError(result.error);
      } else {
        setOpen(false);
      }
    });
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-gray-900">Pagos</h2>
        <button className="btn-secondary text-sm" onClick={() => setOpen((o) => !o)}>
          {open ? "Cancelar" : "+ Registrar pago"}
        </button>
      </div>

      {open && (
        <form
          action={handleCreate}
          className="grid md:grid-cols-3 gap-3 mb-4 border-b border-gray-100 pb-4"
        >
          <input type="hidden" name="patientId" value={patientId} />
          <div>
            <label className="label">Monto</label>
            <input name="amount" type="number" step="0.01" required className="input" />
          </div>
          <div>
            <label className="label">Vencimiento</label>
            <input name="dueDate" type="date" required className="input" />
          </div>
          <div>
            <label className="label">Turno asociado (opcional)</label>
            <select name="appointmentId" className="input">
              <option value="">—</option>
              {appointments.map((a) => (
                <option key={a.id} value={a.id}>
                  {new Date(a.start_time).toLocaleDateString("es-AR")}
                </option>
              ))}
            </select>
          </div>
          {campos.length > 0 &&
            campos.map((campo) => (
              <div key={campo.key}>
                <label className="label">{campo.label}</label>
                <input name={`campo_${campo.key}`} className="input" />
              </div>
            ))}
          {error && (
            <p className="md:col-span-3 text-sm text-red-600">{error}</p>
          )}
          <div className="md:col-span-3">
            <button type="submit" disabled={isPending} className="btn-primary">
              {isPending ? "Guardando..." : "Registrar pago pendiente"}
            </button>
          </div>
        </form>
      )}

      {payments.length === 0 ? (
        <p className="text-sm text-gray-500">Sin pagos registrados.</p>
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
                <td className="py-2">{new Date(p.due_date).toLocaleDateString("es-AR")}</td>
                <td className="py-2">
                  {p.amount.toLocaleString("es-AR", { style: "currency", currency: "ARS" })}
                </td>
                <td className="py-2">
                  <Badge status={p.status} />
                </td>
                <td className="py-2">
                  {p.status === "PENDIENTE" && (
                    <button
                      className="text-xs text-green-700 hover:underline"
                      onClick={() => startTransition(() => markPaidAction(p.id))}
                    >
                      Marcar pagado
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
