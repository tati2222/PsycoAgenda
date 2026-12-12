import { getSession } from "@/lib/auth";
import { listPagosObraSocialOf } from "@/lib/data";
import { updatePaymentObraSocialDatosAction } from "@/lib/actions";
import FacturacionClient from "./FacturacionClient";

export default async function FacturacionPage() {
  const session = await getSession();
  const pagos = listPagosObraSocialOf(session!.userId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Facturación a obras sociales</h1>
        <p className="text-sm text-gray-500">
          Pacientes a los que les facturás directo a su obra social, agrupados
          por obra social y mes — con los datos que cada una pide (como el
          token) para armar la planilla.
        </p>
      </div>

      <FacturacionClient pagos={pagos} saveAction={updatePaymentObraSocialDatosAction} />
    </div>
  );
}
