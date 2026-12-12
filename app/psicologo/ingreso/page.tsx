import { lookupPaymentByCodeAction, checkInPaymentAction } from "@/lib/actions";
import IngresoClient from "./IngresoClient";

export default function IngresoPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Control de ingreso</h1>
        <p className="text-sm text-gray-500">
          Escaneá el código QR del comprobante del paciente (o escribilo a
          mano) para confirmar que la sesión está pagada antes de dejarlo
          pasar.
        </p>
      </div>

      <IngresoClient
        lookupAction={lookupPaymentByCodeAction}
        checkInAction={checkInPaymentAction}
      />
    </div>
  );
}
