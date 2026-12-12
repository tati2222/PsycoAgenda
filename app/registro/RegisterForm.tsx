"use client";

import { useState, useTransition } from "react";

type ActionResult = { error?: string } | void;

export default function RegisterForm({
  action,
}: {
  action: (formData: FormData) => Promise<ActionResult>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await action(formData);
      if (result && "error" in result && result.error) {
        setError(result.error);
      }
    });
  }

  return (
    <form action={handleSubmit} className="space-y-4">
      <div>
        <label className="label">Nombre y apellido</label>
        <input name="name" required className="input" placeholder="Lic. Ana Pérez" />
      </div>
      <div>
        <label className="label">Email</label>
        <input name="email" type="email" required className="input" />
      </div>
      <div>
        <label className="label">WhatsApp (opcional, con código de país)</label>
        <input name="phone" className="input" placeholder="+5491122334455" />
      </div>
      <div>
        <label className="label">Contraseña</label>
        <input
          name="password"
          type="password"
          required
          minLength={6}
          className="input"
          placeholder="Mínimo 6 caracteres"
        />
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <button type="submit" disabled={isPending} className="btn-primary w-full">
        {isPending ? "Creando..." : "Crear consultorio"}
      </button>
    </form>
  );
}
