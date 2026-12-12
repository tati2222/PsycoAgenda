import Link from "next/link";
import { loginAction } from "@/lib/actions";
import LoginForm from "./LoginForm";

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-brand-600 text-white text-xl font-bold mb-3">
            P
          </div>
          <h1 className="text-2xl font-bold text-gray-900">PsicoAgenda</h1>
          <p className="text-sm text-gray-500 mt-1">
            Agenda, historia clínica y recordatorios automáticos por WhatsApp
          </p>
        </div>

        <div className="card">
          <LoginForm action={loginAction} />
        </div>

        <p className="text-center text-sm text-gray-500 mt-4">
          ¿Sos psicólogo/a y no tenés cuenta?{" "}
          <Link href="/registro" className="text-brand-700 font-medium hover:underline">
            Creá tu consultorio
          </Link>
        </p>
      </div>
    </main>
  );
}
