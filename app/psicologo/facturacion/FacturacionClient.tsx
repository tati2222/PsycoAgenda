"use client";

import { useState, useTransition } from "react";
import Badge from "@/components/Badge";
import type { PaymentRow } from "@/lib/types";
import { parseCampos, parseObraSocialDatos } from "@/lib/obraSocial";

type Pago = PaymentRow & {
  patient_name: string;
  obra_social_numero_afiliado: string | null;
  obra_social_nombre: string | null;
  obra_social_campos: string | null;
};

type ActionResult = { error?: string; success?: boolean } | void;

function mesDe(fechaIso: string) {
  const d = new Date(fechaIso);
  return d.toLocaleDateString("es-AR", { month: "long", year: "numeric" });
}

function PagoRow({
  pago,
  saveAction,
}: {
  pago: Pago;
  saveAction: (paymentId: string, datos: Record<string, string>) => Promise<ActionResult>;
}) {
  const campos = parseCampos(pago.obra_social_campos);
  const datosGuardados = parseObraSocialDatos(pago.obra_social_datos);
  const [valores, setValores] = useState<Record<string, string>>(datosGuardados);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    setSaved(false);
    startTransition(async () => {
      await saveAction(pago.id, valores);
      setSaved(true);
    });
  }

  return (
    <tr className="border-t border-gray-50 align-top">
      <td className="py-2 pr-2">{pago.patient_name}</td>
      <td className="py-2 pr-2">{pago.obra_social_numero_afiliado || "—"}</td>
      <td className="py-2 pr-2">{new Date(pago.due_date).toLocaleDateString("es-AR")}</td>
      <td className="py-2 pr-2">
        {pago.amount.toLocaleString("es-AR", { style: "currency", currency: "ARS" })}
      </td>
      <td className="py-2 pr-2">
        <Badge status={pago.status} />
      </td>
      <td className="py-2 pr-2">
        {campos.length === 0 ? (
          <span className="text-xs text-gray-400">—</span>
        ) : (
          <div className="flex flex-col gap-1">
            {campos.map((campo) => (
              <input
                key={campo.key}
                placeholder={campo.label}
                value={valores[campo.key] ?? ""}
                onChange={(e) =>
                  setValores((v) => ({ ...v, [campo.key]: e.target.value }))
                }
                className="input text-xs py-1"
              />
            ))}
          </div>
        )}
      </td>
      <td className="py-2">
        {campos.length > 0 && (
          <button
            className="text-xs text-brand-700 hover:underline"
            disabled={isPending}
            onClick={handleSave}
          >
            {isPending ? "..." : saved ? "Guardado ✓" : "Guardar"}
          </button>
        )}
      </td>
    </tr>
  );
}

export default function FacturacionClient({
  pagos,
  saveAction,
}: {
  pagos: Pago[];
  saveAction: (paymentId: string, datos: Record<string, string>) => Promise<ActionResult>;
}) {
  if (pagos.length === 0) {
    return (
      <div className="card">
        <p className="text-sm text-gray-500">
          Todavía no tenés pacientes marcados como &quot;Facturo directo a la
          obra social&quot;. Esa opción se elige desde el perfil de cada
          paciente, en la sección &quot;Obra social&quot;.
        </p>
      </div>
    );
  }

  // Agrupar por obra social y después por mes del vencimiento.
  const porObraSocial = new Map<string, Pago[]>();
  for (const p of pagos) {
    const key = p.obra_social_nombre ?? "Sin obra social definida";
    if (!porObraSocial.has(key)) porObraSocial.set(key, []);
    porObraSocial.get(key)!.push(p);
  }

  return (
    <div className="space-y-6">
      {Array.from(porObraSocial.entries()).map(([nombreOS, pagosOS]) => {
        const porMes = new Map<string, Pago[]>();
        for (const p of pagosOS) {
          const key = mesDe(p.due_date);
          if (!porMes.has(key)) porMes.set(key, []);
          porMes.get(key)!.push(p);
        }

        return (
          <div key={nombreOS} className="card">
            <h2 className="font-semibold text-gray-900 mb-3">{nombreOS}</h2>
            {Array.from(porMes.entries()).map(([mes, pagosMes]) => (
              <div key={mes} className="mb-4 last:mb-0">
                <p className="text-xs font-medium text-gray-500 mb-1 capitalize">
                  {mes}
                </p>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-gray-500">
                      <th className="pb-2 font-medium">Paciente</th>
                      <th className="pb-2 font-medium">N° afiliado</th>
                      <th className="pb-2 font-medium">Fecha</th>
                      <th className="pb-2 font-medium">Monto</th>
                      <th className="pb-2 font-medium">Estado</th>
                      <th className="pb-2 font-medium">Datos obra social</th>
                      <th className="pb-2 font-medium"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagosMes.map((p) => (
                      <PagoRow key={p.id} pago={p} saveAction={saveAction} />
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
