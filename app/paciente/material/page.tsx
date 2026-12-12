import { getSession } from "@/lib/auth";
import { listMaterialsAssignedToPatient } from "@/lib/data";

const TYPE_LABELS: Record<string, string> = {
  ARTICULO: "Artículo",
  VIDEO: "Video",
  AUDIO: "Audio",
  EJERCICIO: "Ejercicio",
  PDF: "PDF",
  ENLACE: "Enlace",
};

export default async function MaterialPage() {
  const session = await getSession();
  const materials = listMaterialsAssignedToPatient(session!.userId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Material educativo</h1>
        <p className="text-sm text-gray-500">
          Recursos que tu psicólogo/a compartió con vos para acompañar tu proceso.
        </p>
      </div>

      {materials.length === 0 ? (
        <div className="card">
          <p className="text-sm text-gray-500">
            Todavía no te compartieron material educativo.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {materials.map((m) => (
            <div key={`${m.id}-${m.activity_id}`} className="card">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">{m.title}</h3>
                <span className="badge bg-brand-50 text-brand-700">
                  {TYPE_LABELS[m.type]}
                </span>
              </div>
              {m.description && (
                <p className="text-sm text-gray-500 mt-1">{m.description}</p>
              )}
              <p className="text-sm text-gray-700 mt-2 whitespace-pre-wrap">
                {m.content}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
