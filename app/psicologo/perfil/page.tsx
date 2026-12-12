import { getSession } from "@/lib/auth";
import { getUserById } from "@/lib/data";
import { updateProfesionalProfileAction } from "@/lib/actions";
import PerfilClient from "./PerfilClient";

export default async function PerfilProfesionalPage() {
  const session = await getSession();
  const me = getUserById(session!.userId)!;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Mi perfil profesional</h1>
        <p className="text-sm text-gray-500">
          Estos datos aparecen automáticamente en los recibos que tus pacientes
          usan para pedir el reintegro a su obra social.
        </p>
      </div>

      <PerfilClient me={me} action={updateProfesionalProfileAction} />
    </div>
  );
}
