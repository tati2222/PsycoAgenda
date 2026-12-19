"use client";

import { useRef, useState, useTransition } from "react";

type ActionResult = { error?: string } | void;

export default function LoginForm({
  action,
}: {
  action: (formData: FormData) => Promise<ActionResult>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await action(formData);
      if (result && "error" in result && result.error) {
        setError(result.error);
      }
    });
  }

  // Completa solo el email de la cuenta de demostración; la contraseña la
  // escribe la persona (no se publica en el código).
  function fillDemo(email: string) {
    if (emailRef.current) emailRef.current.value = email;
    if (passwordRef.current) {
      passwordRef.current.value = "";
      passwordRef.current.focus();
    }
  }

  return (
    <div>
      <form action={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Email</label>
          <input
            ref={emailRef}
            name="email"
            type="email"
            autoCapitalize="none"
            autoCorrect="off"
            required
            className="input"
            placeholder="vos@consultorio.com"
          />
        </div>
        <div>
          <label className="label">Contraseña</label>
          <input
            ref={passwordRef}
            name="password"
            type="password"
            required
            className="input"
            placeholder="••••••••"
          />
        </div>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <button type="submit" disabled={isPending} className="btn-primary w-full">
          {isPending ? "Ingresando..." : "Ingresar"}
        </button>
      </form>

      <div className="mt-5 pt-4 border-t border-gray-100">
        <p className="text-xs text-gray-500 mb-2 text-center">
          Demostración: elegí un perfil y escribí la contraseña de demo
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => fillDemo("psicologa@demo.com")}
            className="btn-secondary text-xs"
          >
            Soy psicóloga/o
          </button>
          <button
            type="button"
            onClick={() => fillDemo("paciente@demo.com")}
            className="btn-secondary text-xs"
          >
            Soy paciente
          </button>
        </div>
      </div>
    </div>
  );
}
