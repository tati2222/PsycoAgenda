"use client";

import { useState, useTransition } from "react";
import Badge from "@/components/Badge";
import type { ActivityRow } from "@/lib/types";

export default function ActivitiesList({
  activities,
  action,
}: {
  activities: ActivityRow[];
  action: (
    id: string,
    status: ActivityRow["status"],
    response?: string
  ) => Promise<unknown>;
}) {
  const pending = activities.filter((a) => a.status !== "COMPLETADA");
  const done = activities.filter((a) => a.status === "COMPLETADA");

  if (activities.length === 0) {
    return (
      <div className="card">
        <p className="text-sm text-gray-500">
          Todavía no tenés actividades asignadas. ¡Revisá más tarde!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {pending.map((a) => (
        <ActivityCard key={a.id} activity={a} action={action} />
      ))}
      {done.length > 0 && (
        <details className="card">
          <summary className="cursor-pointer font-semibold text-gray-900">
            Actividades completadas ({done.length})
          </summary>
          <div className="mt-3 space-y-3">
            {done.map((a) => (
              <ActivityCard key={a.id} activity={a} action={action} readOnly />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

function ActivityCard({
  activity,
  action,
  readOnly,
}: {
  activity: ActivityRow;
  action: (
    id: string,
    status: ActivityRow["status"],
    response?: string
  ) => Promise<unknown>;
  readOnly?: boolean;
}) {
  const [response, setResponse] = useState(activity.patient_response ?? "");
  const [isPending, startTransition] = useTransition();

  return (
    <div className="card">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-gray-900">{activity.title}</h3>
        <Badge status={activity.status} />
      </div>
      {activity.description && (
        <p className="text-sm text-gray-600 mt-2 whitespace-pre-wrap">
          {activity.description}
        </p>
      )}
      {activity.due_date && (
        <p className="text-xs text-gray-400 mt-1">
          Fecha límite: {new Date(activity.due_date).toLocaleDateString("es-AR")}
        </p>
      )}

      {!readOnly && (
        <div className="mt-3 space-y-2">
          <label className="label">Tu respuesta / reflexión (opcional)</label>
          <textarea
            className="input"
            rows={3}
            value={response}
            onChange={(e) => setResponse(e.target.value)}
            placeholder="Escribí acá lo que quieras compartir sobre esta actividad..."
          />
          <div className="flex gap-2">
            {activity.status === "PENDIENTE" && (
              <button
                className="btn-secondary text-sm"
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    await action(activity.id, "EN_PROGRESO", response);
                  })
                }
              >
                Guardar avance
              </button>
            )}
            <button
              className="btn-primary text-sm"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  await action(activity.id, "COMPLETADA", response);
                })
              }
            >
              {isPending ? "Guardando..." : "Marcar como resuelta"}
            </button>
          </div>
        </div>
      )}

      {readOnly && activity.patient_response && (
        <p className="text-sm text-brand-800 bg-brand-50 rounded-lg px-3 py-2 mt-2">
          Tu respuesta: {activity.patient_response}
        </p>
      )}
    </div>
  );
}
