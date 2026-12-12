"use client";

import { useState, useTransition } from "react";

type ActionResult = { error?: string; success?: boolean; tempPassword?: string } | void;

export default function NewPatientForm({
  action,
}: {
  action: (formData: FormData) => Promise<ActionResult>;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError(null);
    setCreated(null);
    startTransition(async () => {
      const result = await action(formData);
      if (result && "error" in result && result.error) {
        setError(result.error);
      } else if (result && "tempPassword" in result) {
        setCreated(result.tempPassword ?? null);
        setOpen(false);
      }
    });
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-gray-900">Nuevo paciente</h2>
        <button className="btn-secondary text-sm" onClick={() => setOpen((o) => !o)}>
          {open ? "Cancelar" : "+ Agregar paciente"}
        </button>
      </div>

      {created && (
        <p className="mt-3 text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
          Paciente creado. Contraseña temporal para que inicie sesión:{" "}
          <span className="font-mono font-semibold">{created}</span>
        </p>
      )}

      {open && (
        <form action={handleSubmit} className="grid md:grid-cols-2 gap-4 mt-4">
          <div>
            <label className="label">Nombre y apellido</label>
            <input name="name" required className="input" />
          </div>
          <div>
            <label className="label">Email</label>
            <input name="email" type="email" required className="input" />
          </div>
          <div>
            <label className="label">WhatsApp (con código de país)</label>
            <input name="phone" className="input" placeholder="+5491122334455" />
          </div>
          <div>
            <label className="label">Contraseña inicial (opcional)</label>
            <input name="password" className="input" placeholder="Se genera una por defecto" />
          </div>

          {error && (
            <p className="md:col-span-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="md:col-span-2">
            <button type="submit" disabled={isPending} className="btn-primary">
              {isPending ? "Creando..." : "Crear paciente"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
