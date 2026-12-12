"use client";

import { useState, useTransition } from "react";
import type { MaterialRow } from "@/lib/types";

type ActionResult = { error?: string; success?: boolean } | void;

const TYPE_LABELS: Record<string, string> = {
  ARTICULO: "Artículo",
  VIDEO: "Video",
  AUDIO: "Audio",
  EJERCICIO: "Ejercicio",
  PDF: "PDF",
  ENLACE: "Enlace",
};

export default function MaterialsClient({
  materials,
  action,
}: {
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
    <div className="space-y-4">
      <div className="flex justify-end">
        <button className="btn-primary" onClick={() => setOpen((o) => !o)}>
          {open ? "Cancelar" : "+ Nuevo material"}
        </button>
      </div>

      {open && (
        <div className="card">
          <form action={handleSubmit} className="space-y-3">
            <div>
              <label className="label">Título</label>
              <input name="title" required className="input" />
            </div>
            <div>
              <label className="label">Descripción breve</label>
              <input name="description" className="input" />
            </div>
            <div>
              <label className="label">Tipo</label>
              <select name="type" className="input">
                {Object.entries(TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Contenido (texto, instrucciones o URL)</label>
              <textarea name="content" required rows={4} className="input" />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button type="submit" disabled={isPending} className="btn-primary">
              {isPending ? "Guardando..." : "Guardar material"}
            </button>
          </form>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {materials.length === 0 && (
          <p className="text-sm text-gray-500">Todavía no cargaste material educativo.</p>
        )}
        {materials.map((m) => (
          <div key={m.id} className="card">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">{m.title}</h3>
              <span className="badge bg-brand-50 text-brand-700">
                {TYPE_LABELS[m.type]}
              </span>
            </div>
            {m.description && (
              <p className="text-sm text-gray-500 mt-1">{m.description}</p>
            )}
            <p className="text-sm text-gray-700 mt-2 whitespace-pre-wrap line-clamp-4">
              {m.content}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
