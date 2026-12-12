"use client";

import { useState, useTransition } from "react";
import Badge from "@/components/Badge";
import type { ActivityRow, MaterialRow } from "@/lib/types";

type ActionResult = { error?: string; success?: boolean } | void;

export default function ActivitiesSection({
  patientId,
  activities,
  materials,
  action,
}: {
  patientId: string;
  activities: ActivityRow[];
  materials: MaterialRow[];
  action: (formData: FormData) => Promise<ActionResult>;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await action(formData);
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
        <h2 className="font-semibold text-gray-900">
          Actividades para el paciente
        </h2>
        <button className="btn-secondary text-sm" onClick={() => setOpen((o) => !o)}>
          {open ? "Cancelar" : "+ Asignar actividad"}
        </button>
      </div>

      {open && (
        <form action={handleSubmit} className="space-y-3 mb-4 border-b border-gray-100 pb-4">
          <input type="hidden" name="patientId" value={patientId} />
          <div>
            <label className="label">Título de la actividad</label>
            <input name="title" required className="input" placeholder="Ej: Registro de pensamientos" />
          </div>
          <div>
            <label className="label">Descripción / consigna</label>
            <textarea name="description" rows={3} className="input" />
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className="label">Material educativo (opcional)</label>
              <select name="materialId" className="input">
                <option value="">— Sin material asociado —</option>
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Fecha límite (opcional)</label>
              <input name="dueDate" type="date" className="input" />
            </div>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" disabled={isPending} className="btn-primary">
            {isPending ? "Asignando..." : "Asignar y notificar por WhatsApp"}
          </button>
        </form>
      )}

      {activities.length === 0 ? (
        <p className="text-sm text-gray-500">Sin actividades asignadas todavía.</p>
      ) : (
        <ul className="space-y-3">
          {activities.map((a) => (
            <li key={a.id} className="border-b border-gray-50 pb-3 last:border-0">
              <div className="flex items-center justify-between">
                <p className="font-medium text-sm text-gray-900">{a.title}</p>
                <Badge status={a.status} />
              </div>
              {a.description && (
                <p className="text-sm text-gray-600 mt-1">{a.description}</p>
              )}
              {a.patient_response && (
                <p className="text-sm text-brand-800 bg-brand-50 rounded-lg px-3 py-2 mt-2">
                  Respuesta del paciente: {a.patient_response}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
