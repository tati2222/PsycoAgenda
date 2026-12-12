"use client";

import { useState, useTransition } from "react";
import type { UserRow } from "@/lib/types";

type ActionResult = { error?: string; success?: boolean } | void;

export default function PerfilClient({
  me,
  action,
}: {
  me: UserRow;
  action: (formData: FormData) => Promise<ActionResult>;
}) {
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setSaved(false);
    startTransition(async () => {
      await action(formData);
      setSaved(true);
    });
  }

  return (
    <div className="card max-w-lg">
      <form action={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Nombre</label>
          <input value={me.name} disabled className="input bg-gray-50" />
          <p className="text-xs text-gray-500 mt-1">
            Para cambiar tu nombre o email, contactanos (no editable acá todavía).
          </p>
        </div>
        <div>
          <label className="label">WhatsApp</label>
          <input
            name="phone"
            defaultValue={me.phone ?? ""}
            className="input"
            placeholder="+5491122334455"
          />
        </div>
        <div>
          <label className="label">Matrícula profesional</label>
          <input
            name="matricula"
            defaultValue={me.matricula ?? ""}
            className="input"
            placeholder="Ej: MP 12345"
          />
        </div>
        <div>
          <label className="label">CUIT</label>
          <input
            name="cuit"
            defaultValue={me.cuit ?? ""}
            className="input"
            placeholder="20-12345678-9"
          />
        </div>

        {saved && (
          <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
            Guardado.
          </p>
        )}

        <button type="submit" disabled={isPending} className="btn-primary">
          {isPending ? "Guardando..." : "Guardar"}
        </button>
      </form>
    </div>
  );
}
