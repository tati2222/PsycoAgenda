"use client";

import { useState, useTransition } from "react";
import type { ObraSocialRow, UserRow } from "@/lib/types";

type ActionResult = { error?: string; success?: boolean } | void;

export default function ObraSocialSection({
  patient,
  obrasSociales,
  action,
}: {
  patient: UserRow;
  obrasSociales: ObraSocialRow[];
  action: (formData: FormData) => Promise<ActionResult>;
}) {
  const [saved, setSaved] = useState(false);
  const [modalidad, setModalidad] = useState(patient.modalidad_cobro);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setSaved(false);
    startTransition(async () => {
      await action(formData);
      setSaved(true);
    });
  }

  return (
    <div className="card">
      <h2 className="font-semibold text-gray-900 mb-3">Obra social</h2>
      <form action={handleSubmit} className="space-y-3">
        <input type="hidden" name="patientId" value={patient.id} />
        <div>
          <label className="label">Obra social</label>
          <select
            name="obraSocialId"
            defaultValue={patient.obra_social_id ?? ""}
            className="input"
          >
            <option value="">Particular (sin obra social)</option>
            {obrasSociales.map((os) => (
              <option key={os.id} value={os.id}>
                {os.nombre}
              </option>
            ))}
          </select>
          {obrasSociales.length === 0 && (
            <p className="text-xs text-gray-500 mt-1">
              Todavía no cargaste ninguna obra social — hacelo desde el menú
              &quot;Obras sociales&quot;.
            </p>
          )}
        </div>
        <div>
          <label className="label">Número de afiliado</label>
          <input
            name="numeroAfiliado"
            defaultValue={patient.obra_social_numero_afiliado ?? ""}
            className="input"
          />
        </div>
        <div>
          <label className="label">¿Cómo cobrás con este paciente?</label>
          <select
            name="modalidadCobro"
            value={modalidad}
            onChange={(e) =>
              setModalidad(e.target.value as UserRow["modalidad_cobro"])
            }
            className="input"
          >
            <option value="PARTICULAR">
              Particular (el paciente paga y pide reintegro si quiere)
            </option>
            <option value="OBRA_SOCIAL_DIRECTO">
              Facturo directo a la obra social
            </option>
          </select>
        </div>

        {saved && <p className="text-xs text-green-700">Guardado.</p>}
        <button type="submit" disabled={isPending} className="btn-primary text-sm">
          {isPending ? "Guardando..." : "Guardar"}
        </button>
      </form>
    </div>
  );
}
