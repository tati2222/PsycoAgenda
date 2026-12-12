import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getPaymentById } from "@/lib/payments";
import { getDb } from "@/lib/db";
import type { AppointmentRow } from "@/lib/types";
import PagarClient from "./PagarClient";
import { confirmPaymentAction } from "@/lib/actions";

export default async function PagarPage({
  params,
}: {
  params: { id: string };
}) {
  const payment = getPaymentById(params.id);

  if (!payment) {
    return (
      <Centered>
        <p className="text-sm text-gray-600">Este link de pago no es válido.</p>
      </Centered>
    );
  }

  const session = await getSession();
  if (!session || session.role !== "PACIENTE" || session.userId !== payment.patient_id) {
    return (
      <Centered>
        <p className="text-sm text-gray-600 mb-4">
          Iniciá sesión con tu cuenta de paciente para ver este link de pago.
        </p>
        <Link href="/login" className="btn-primary inline-flex">
          Iniciar sesión
        </Link>
      </Centered>
    );
  }

  const appointment = payment.appointment_id
    ? (getDb()
        .prepare(`SELECT * FROM appointments WHERE id = ?`)
        .get(payment.appointment_id) as AppointmentRow | undefined)
    : undefined;

  return (
    <Centered>
      <PagarClient
        payment={payment}
        appointment={appointment}
        confirmAction={confirmPaymentAction}
      />
    </Centered>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-[#f6f4ef]">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-brand-600 text-white text-xl font-bold mb-3">
            P
          </div>
          <h1 className="text-xl font-bold text-gray-900">Pago de sesión</h1>
        </div>
        <div className="card">{children}</div>
      </div>
    </main>
  );
}
