import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { getSession } from "@/lib/auth";
import { getPaymentById } from "@/lib/payments";
import { getDb } from "@/lib/db";
import { getUserById } from "@/lib/data";
import { parseObraSocialDatos } from "@/lib/obraSocial";
import type { AppointmentRow } from "@/lib/types";

export default async function ComprobantePage({
  params,
}: {
  params: { id: string };
}) {
  const session = await getSession();
  const payment = getPaymentById(params.id);

  if (!payment || payment.patient_id !== session!.userId) {
    notFound();
  }
  if (payment.status !== "PAGADO") {
    redirect(`/pagar/${payment.id}`);
  }

  const appointment = payment.appointment_id
    ? (getDb()
        .prepare(`SELECT * FROM appointments WHERE id = ?`)
        .get(payment.appointment_id) as AppointmentRow | undefined)
    : undefined;

  const qrDataUrl = await QRCode.toDataURL(payment.verification_code ?? payment.id, {
    width: 240,
    margin: 1,
    color: { dark: "#1f3b38", light: "#ffffff" },
  });

  const paciente = getUserById(session!.userId);
  const psicologo = paciente?.psicologo_id ? getUserById(paciente.psicologo_id) : undefined;
  const datosObraSocial = parseObraSocialDatos(payment.obra_social_datos);
  const tieneDatosReintegro =
    psicologo?.matricula || psicologo?.cuit || paciente?.obra_social_numero_afiliado;

  return (
    <div className="space-y-6 max-w-md">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Comprobante de pago</h1>
        <p className="text-sm text-gray-500">
          Mostrá este código en recepción para ingresar a tu sesión.
        </p>
      </div>

      <div className="card text-center">
        <img
          src={qrDataUrl}
          alt={`Código QR ${payment.verification_code}`}
          className="mx-auto mb-4 rounded-lg border border-gray-100"
          width={240}
          height={240}
        />
        <p className="text-2xl font-mono font-bold tracking-widest text-gray-900">
          {payment.verification_code}
        </p>

        <dl className="text-sm text-left mt-5 space-y-1">
          <div className="flex justify-between border-t border-gray-50 pt-2">
            <dt className="text-gray-500">Monto</dt>
            <dd className="font-medium">
              {payment.amount.toLocaleString("es-AR", {
                style: "currency",
                currency: "ARS",
              })}
            </dd>
          </div>
          <div className="flex justify-between border-t border-gray-50 pt-2">
            <dt className="text-gray-500">Pagado el</dt>
            <dd>
              {payment.paid_at
                ? new Date(payment.paid_at).toLocaleString("es-AR")
                : "—"}
            </dd>
          </div>
          {appointment && (
            <div className="flex justify-between border-t border-gray-50 pt-2">
              <dt className="text-gray-500">Turno</dt>
              <dd>
                {new Date(appointment.start_time).toLocaleString("es-AR", {
                  day: "2-digit",
                  month: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </dd>
            </div>
          )}
          <div className="flex justify-between border-t border-gray-50 pt-2">
            <dt className="text-gray-500">Ingreso</dt>
            <dd>
              {payment.checked_in ? (
                <span className="badge bg-green-50 text-green-700">
                  Registrado{" "}
                  {payment.checked_in_at &&
                    new Date(payment.checked_in_at).toLocaleTimeString("es-AR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                </span>
              ) : (
                <span className="badge bg-gray-100 text-gray-600">
                  Todavía no ingresó
                </span>
              )}
            </dd>
          </div>
        </dl>
      </div>

      {tieneDatosReintegro && (
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-3">
            Datos para pedir el reintegro
          </h2>
          <dl className="text-sm space-y-1">
            {psicologo?.name && (
              <div className="flex justify-between border-t border-gray-50 pt-2">
                <dt className="text-gray-500">Profesional</dt>
                <dd className="font-medium">{psicologo.name}</dd>
              </div>
            )}
            {psicologo?.matricula && (
              <div className="flex justify-between border-t border-gray-50 pt-2">
                <dt className="text-gray-500">Matrícula</dt>
                <dd>{psicologo.matricula}</dd>
              </div>
            )}
            {psicologo?.cuit && (
              <div className="flex justify-between border-t border-gray-50 pt-2">
                <dt className="text-gray-500">CUIT</dt>
                <dd>{psicologo.cuit}</dd>
              </div>
            )}
            {paciente?.obra_social_numero_afiliado && (
              <div className="flex justify-between border-t border-gray-50 pt-2">
                <dt className="text-gray-500">N° de afiliado</dt>
                <dd>{paciente.obra_social_numero_afiliado}</dd>
              </div>
            )}
            {Object.entries(datosObraSocial).map(([key, value]) => (
              <div key={key} className="flex justify-between border-t border-gray-50 pt-2">
                <dt className="text-gray-500">{key}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-xs text-gray-400 mt-3">
            Presentá este comprobante junto con estos datos ante tu obra social
            para pedir el reintegro.
          </p>
        </div>
      )}
    </div>
  );
}
