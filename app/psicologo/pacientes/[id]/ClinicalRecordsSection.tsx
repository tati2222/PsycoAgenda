"use client";

import { useState, useTransition } from "react";
import type { ClinicalRecordRow } from "@/lib/types";

type ActionResult = { error?: string; success?: boolean } | void;

export default function ClinicalRecordsSection({
  patientId,
  records,
  action,
}: {
  patientId: string;
  records: ClinicalRecordRow[];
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
        <h2 className="font-semibold text-gray-900">Historia clínica</h2>
        <button className="btn-secondary text-sm" onClick={() => setOpen((o) => !o)}>
          {open ? "Cancelar" : "+ Nueva nota"}
        </button>
      </div>

      {open && (
        <form action={handleSubmit} className="space-y-3 mb-4 border-b border-gray-100 pb-4">
          <input type="hidden" name="patientId" value={patientId} />
          <div>
            <label className="label">Título</label>
            <input name="title" required className="input" placeholder="Ej: Sesión 12/12" />
          </div>
          <div>
            <label className="label">Contenido</label>
            <textarea name="content" required rows={4} className="input" />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" disabled={isPending} className="btn-primary">
            {isPending ? "Guardando..." : "Guardar nota"}
          </button>
        </form>
      )}

      {records.length === 0 ? (
        <p className="text-sm text-gray-500">Sin notas clínicas cargadas.</p>
      ) : (
        <ul className="space-y-3 max-h-80 overflow-y-auto">
          {records.map((r) => (
            <li key={r.id} className="border-b border-gray-50 pb-3 last:border-0">
              <div className="flex items-center justify-between">
                <p className="font-medium text-sm text-gray-900">{r.title}</p>
                <p className="text-xs text-gray-400">
                  {new Date(r.created_at).toLocaleDateString("es-AR")}
                </p>
              </div>
              <p className="text-sm text-gray-600 whitespace-pre-wrap mt-1">{r.content}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
