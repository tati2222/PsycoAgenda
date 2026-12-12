import { getSession } from "@/lib/auth";
import { listActivitiesOfPatient } from "@/lib/data";
import { updateActivityStatusAction } from "@/lib/actions";
import ActivitiesList from "./ActivitiesList";

export default async function ActividadesPage() {
  const session = await getSession();
  const activities = listActivitiesOfPatient(session!.userId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Mis actividades</h1>
        <p className="text-sm text-gray-500">
          Estas son las actividades que te asignó tu psicólogo/a para hacer en casa.
        </p>
      </div>

      <ActivitiesList activities={activities} action={updateActivityStatusAction} />
    </div>
  );
}
