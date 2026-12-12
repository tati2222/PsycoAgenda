"use client";

import { useState, useTransition } from "react";
import Badge from "@/components/Badge";
import type { WhatsAppMessageRow } from "@/lib/types";

const TYPE_LABELS: Record<string, string> = {
  RECORDATORIO_TURNO: "Recordatorio de turno",
  RECORDATORIO_PAGO: "Recordatorio de pago",
  CONFIRMACION_TURNO: "Confirmación de turno",
  ENVIO_MATERIAL: "Envío de material",
  ENVIO_ACTIVIDAD: "Envío de actividad",
  BIENVENIDA: "Bienvenida",
  OTRO: "Otro",
};

type Msg = WhatsAppMessageRow & { patient_name: string };

export default function WhatsAppClient({
  messages,
  processAction,
}: {
  messages: Msg[];
  processAction: () => Promise<{ processed: number; sent: number; failed: number }>;
}) {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<string | null>(null);

  function handleProcess() {
    setResult(null);
    startTransition(async () => {
      const r = await processAction();
      setResult(
        r.processed === 0
          ? "No había mensajes programados pendientes de enviar."
          : `Se procesaron ${r.processed} mensaje(s): ${r.sent} enviados, ${r.failed} fallidos.`
      );
    });
  }

  const pending = messages.filter((m) => m.status === "PROGRAMADO");
  const sent = messages.filter((m) => m.status !== "PROGRAMADO");

  return (
    <div className="space-y-6">
      <div className="card bg-brand-50 border-brand-100 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-brand-900">
            {pending.length} mensaje(s) programado(s) esperando su horario de envío
          </p>
          <p className="text-xs text-brand-700">
            En producción esto lo procesa un cron automático cada 5-15 min.
          </p>
        </div>
        <button onClick={handleProcess} disabled={isPending} className="btn-primary whitespace-nowrap">
          {isPending ? "Procesando..." : "Procesar envíos pendientes ahora"}
        </button>
      </div>

      {result && (
        <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
          {result}
        </p>
      )}

      <Section title="Programados" items={pending} />
      <Section title="Historial de envíos" items={sent} />
    </div>
  );
}

function Section({ title, items }: { title: string; items: Msg[] }) {
  return (
    <div className="card">
      <h2 className="font-semibold text-gray-900 mb-3">{title}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-gray-500">Nada para mostrar.</p>
      ) : (
        <ul className="space-y-3 max-h-96 overflow-y-auto">
          {items.map((m) => (
            <li key={m.id} className="border-b border-gray-50 pb-3 last:border-0">
              <div className="flex items-center justify-between flex-wrap gap-1">
                <span className="text-sm font-medium text-gray-900">
                  {m.patient_name} · {TYPE_LABELS[m.type] ?? m.type}
                </span>
                <Badge status={m.status} />
              </div>
              <p className="text-sm text-gray-600 mt-1">{m.content}</p>
              <p className="text-xs text-gray-400 mt-1">
                {m.status === "PROGRAMADO"
                  ? `Programado para ${new Date(m.scheduled_for).toLocaleString("es-AR")}`
                  : `Enviado ${new Date(m.sent_at ?? m.scheduled_for).toLocaleString("es-AR")}`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
