"use client";

import { useState, useTransition } from "react";
import type { MedicalFormRow } from "@/lib/types";

type ActionResult = { error?: string; success?: boolean } | void;

export default function MedicalFormSection({
  patientId,
  medicalForm,
  action,
}: {
  patientId: string;
  medicalForm: MedicalFormRow | undefined;
  action: (formData: FormData) => Promise<ActionResult>;
}) {
  const [editing, setEditing] = useState(!medicalForm);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await action(formData);
      if (result && "error" in result && result.error) {
        setError(result.error);
      } else {
        setEditing(false);
      }
    });
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-gray-900">Ficha médica</h2>
        <button className="text-xs text-brand-700 hover:underline" onClick={() => setEditing((e) => !e)}>
          {editing ? "Cancelar" : "Editar"}
        </button>
      </div>

      {!editing ? (
        medicalForm ? (
          <dl className="text-sm space-y-1">
            <Row label="Fecha de nacimiento" value={medicalForm.birth_date?.slice(0, 10)} />
            <Row label="Diagnóstico" value={medicalForm.diagnosis} />
            <Row label="Medicación" value={medicalForm.medications} />
            <Row label="Alergias" value={medicalForm.allergies} />
            <Row label="Contacto de emergencia" value={medicalForm.emergency_contact} />
            <Row label="Teléfono de emergencia" value={medicalForm.emergency_phone} />
            <Row label="Notas" value={medicalForm.notes} />
          </dl>
        ) : (
          <p className="text-sm text-gray-500">Todavía no se cargó la ficha médica.</p>
        )
      ) : (
        <form action={handleSubmit} className="space-y-3">
          <input type="hidden" name="patientId" value={patientId} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Fecha de nacimiento</label>
              <input
                name="birthDate"
                type="date"
                defaultValue={medicalForm?.birth_date?.slice(0, 10)}
                className="input"
              />
            </div>
            <div>
              <label className="label">Contacto de emergencia</label>
              <input
                name="emergencyContact"
                defaultValue={medicalForm?.emergency_contact ?? ""}
                className="input"
              />
            </div>
          </div>
          <div>
            <label className="label">Teléfono de emergencia</label>
            <input
              name="emergencyPhone"
              defaultValue={medicalForm?.emergency_phone ?? ""}
              className="input"
            />
          </div>
          <div>
            <label className="label">Diagnóstico</label>
            <textarea
              name="diagnosis"
              defaultValue={medicalForm?.diagnosis ?? ""}
              className="input"
              rows={2}
            />
          </div>
          <div>
            <label className="label">Medicación</label>
            <textarea
              name="medications"
              defaultValue={medicalForm?.medications ?? ""}
              className="input"
              rows={2}
            />
          </div>
          <div>
            <label className="label">Alergias</label>
            <input name="allergies" defaultValue={medicalForm?.allergies ?? ""} className="input" />
          </div>
          <div>
            <label className="label">Notas</label>
            <textarea name="notes" defaultValue={medicalForm?.notes ?? ""} className="input" rows={2} />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button type="submit" disabled={isPending} className="btn-primary">
            {isPending ? "Guardando..." : "Guardar ficha médica"}
          </button>
        </form>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="flex gap-2">
      <dt className="text-gray-500 min-w-[150px]">{label}:</dt>
      <dd className="text-gray-800">{value}</dd>
    </div>
  );
}
