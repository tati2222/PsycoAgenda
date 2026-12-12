"use client";

import { useState, useTransition } from "react";
import type { AppointmentRow, PaymentRow } from "@/lib/types";

type ConfirmResult = {
  success?: boolean;
  error?: string;
  verificationCode?: string | null;
  modality?: string | null;
  videoCallUrl?: string | null;
};

export default function PagarClient({
  payment,
  appointment,
  confirmAction,
}: {
  payment: PaymentRow;
  appointment: AppointmentRow | undefined;
  confirmAction: (paymentId: string) => Promise<ConfirmResult>;
}) {
  const [result, setResult] = useState<ConfirmResult | null>(
    payment.status === "PAGADO"
      ? {
          success: true,
          verificationCode: payment.verification_code,
          modality: appointment?.modality ?? null,
          videoCallUrl: appointment?.video_call_url ?? null,
        }
      : null
  );
  const [isPending, startTransition] = useTransition();

  const amountFormatted = payment.amount.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
  });

  function handleConfirm() {
    startTransition(async () => {
      const r = await confirmAction(payment.id);
      setResult(r);
    });
  }

  if (result?.success) {
    return (
      <div className="text-center">
        <div className="w-12 h-12 rounded-full bg-green-50 text-green-600 flex items-center justify-center text-2xl mx-auto mb-3">
          ✓
        </div>
        <h2 className="font-semibold text-gray-900 mb-1">¡Pago confirmado!</h2>
        <p className="text-sm text-gray-500 mb-4">
          Monto: {amountFormatted}
        </p>

        {result.modality === "VIRTUAL" && result.videoCallUrl ? (
          <>
            <p className="text-sm text-gray-600 mb-3">
              Tu sesión es por videollamada. Ingresá con este link a la hora del turno:
            </p>
            <a
              href={result.videoCallUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-primary w-full"
            >
              Ir a la videollamada
            </a>
          </>
        ) : (
          <>
            <p className="text-sm text-gray-600 mb-3">
              Ya tenés tu comprobante con código QR en tu perfil. Mostralo en
              recepción para ingresar a la sesión.
            </p>
            {result.verificationCode && (
              <p className="text-xs text-gray-400">
                Código: <span className="font-mono font-semibold">{result.verificationCode}</span>
              </p>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm text-gray-500 mb-1">Monto a pagar</p>
      <p className="text-2xl font-bold text-gray-900 mb-4">{amountFormatted}</p>
      <p className="text-xs text-gray-400 mb-5">
        Vencimiento: {new Date(payment.due_date).toLocaleDateString("es-AR")}
      </p>

      <div className="rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs px-3 py-2 mb-5">
        Esta es una simulación de checkout (Mercado Pago / Stripe en producción).
        No se procesa ningún cobro real.
      </div>

      <button
        onClick={handleConfirm}
        disabled={isPending}
        className="btn-primary w-full"
      >
        {isPending ? "Procesando..." : "Confirmar pago (simulado)"}
      </button>
    </div>
  );
}
