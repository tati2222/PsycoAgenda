"use client";

import { useState, useTransition } from "react";
import type { ObraSocialRow } from "@/lib/types";
import { parseCampos } from "@/lib/obraSocial";

type ActionResult = { error?: string; success?: boolean } | void;

export default function ObrasSocialesClient({
  obrasSociales,
  createAction,
  deleteAction,
}: {
  obrasSociales: ObraSocialRow[];
  createAction: (formData: FormData) => Promise<ActionResult>;
  deleteAction: (id: string) => Promise<ActionResult>;
}) {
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
    <div className="space-y-4">
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-900">
            Tus obras sociales ({obrasSociales.length})
          </h2>
          <button className="btn-secondary text-sm" onClick={() => setOpen((o) => !o)}>
            {open ? "Cancelar" : "+ Agregar obra social"}
          </button>
        </div>

        {open && (
          <form
            action={handleCreate}
            className="space-y-3 mb-4 border-b border-gray-100 pb-4"
          >
            <div>
              <label className="label">Nombre de la obra social</label>
              <input name="nombre" required className="input" placeholder="Ej: OSDE" />
            </div>
            <div>
              <label className="label">
                ¿Qué dato extra te pide por sesión para facturarle? (opcional)
              </label>
              <textarea
                name="campos"
                className="input"
                rows={3}
                placeholder={"Un dato por línea, por ejemplo:\nToken / código de autorización\nNúmero de orden"}
              />
              <p className="text-xs text-gray-500 mt-1">
                Si no pide nada extra (solo el número de afiliado del paciente),
                dejalo en blanco.
              </p>
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button type="submit" disabled={isPending} className="btn-primary">
              {isPending ? "Guardando..." : "Guardar obra social"}
            </button>
          </form>
        )}

        {obrasSociales.length === 0 ? (
          <p className="text-sm text-gray-500">Todavía no cargaste ninguna.</p>
        ) : (
          <ul className="divide-y divide-gray-50">
            {obrasSociales.map((os) => {
              const campos = parseCampos(os.campos);
              return (
                <li key={os.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-gray-900">{os.nombre}</p>
                    {campos.length === 0 ? (
                      <p className="text-xs text-gray-500">
                        Solo pide el número de afiliado del paciente.
                      </p>
                    ) : (
                      <p className="text-xs text-gray-500">
                        Pide además: {campos.map((c) => c.label).join(", ")}
                      </p>
                    )}
                  </div>
                  <button
                    className="text-xs text-red-600 hover:underline shrink-0"
                    onClick={() =>
                      startTransition(async () => {
                        await deleteAction(os.id);
                      })
                    }
                  >
                    Eliminar
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
