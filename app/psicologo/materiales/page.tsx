import { getSession } from "@/lib/auth";
import { listMaterialsOf } from "@/lib/data";
import { createMaterialAction } from "@/lib/actions";
import MaterialsClient from "./MaterialsClient";

export default async function MaterialesPage() {
  const session = await getSession();
  const materials = listMaterialsOf(session!.userId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Material educativo</h1>
        <p className="text-sm text-gray-500">
          Creá artículos, ejercicios o enlaces para asignar a tus pacientes como
          actividades para hacer en casa.
        </p>
      </div>

      <MaterialsClient materials={materials} action={createMaterialAction} />
    </div>
  );
}
