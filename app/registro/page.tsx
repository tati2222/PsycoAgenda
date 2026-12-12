import Link from "next/link";
import { registerPsicologoAction } from "@/lib/actions";
import RegisterForm from "./RegisterForm";

export default function RegistroPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">
            Creá tu consultorio
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Vas a poder cargar pacientes, agenda, historia clínica y material
          </p>
        </div>

        <div className="card">
          <RegisterForm action={registerPsicologoAction} />
        </div>

        <p className="text-center text-sm text-gray-500 mt-4">
          ¿Ya tenés cuenta?{" "}
          <Link href="/login" className="text-brand-700 font-medium hover:underline">
            Iniciar sesión
          </Link>
        </p>
      </div>
    </main>
  );
}
