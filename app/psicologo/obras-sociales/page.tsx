import { getSession } from "@/lib/auth";
import { listObrasSocialesOf } from "@/lib/data";
import { createObraSocialAction, deleteObraSocialAction } from "@/lib/actions";
import ObrasSocialesClient from "./ObrasSocialesClient";

export default async function ObrasSocialesPage() {
  const session = await getSession();
  const obrasSociales = listObrasSocialesOf(session!.userId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Obras sociales</h1>
        <p className="text-sm text-gray-500">
          Cargá las obras sociales con las que trabajás y qué dato extra te pide
          cada una para facturar (por ejemplo, un código o token por sesión).
          Cada una puede pedir cosas distintas — vos decidís qué campos
          agregarle.
        </p>
      </div>

      <ObrasSocialesClient
        obrasSociales={obrasSociales}
        createAction={createObraSocialAction}
        deleteAction={deleteObraSocialAction}
      />
    </div>
  );
}
