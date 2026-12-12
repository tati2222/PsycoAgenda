const COLORS: Record<string, string> = {
  PROGRAMADO: "bg-blue-50 text-blue-700",
  CONFIRMADO: "bg-indigo-50 text-indigo-700",
  COMPLETADO: "bg-green-50 text-green-700",
  CANCELADO: "bg-gray-100 text-gray-600",
  AUSENTE: "bg-orange-50 text-orange-700",
  PENDIENTE: "bg-amber-50 text-amber-700",
  EN_PROGRESO: "bg-blue-50 text-blue-700",
  COMPLETADA: "bg-green-50 text-green-700",
  PAGADO: "bg-green-50 text-green-700",
  VENCIDO: "bg-red-50 text-red-700",
  ENVIADO: "bg-green-50 text-green-700",
  FALLIDO: "bg-red-50 text-red-700",
};

const LABELS: Record<string, string> = {
  PROGRAMADO: "Programado",
  CONFIRMADO: "Confirmado",
  COMPLETADO: "Completado",
  CANCELADO: "Cancelado",
  AUSENTE: "Ausente",
  PENDIENTE: "Pendiente",
  EN_PROGRESO: "En progreso",
  COMPLETADA: "Completada",
  PAGADO: "Pagado",
  VENCIDO: "Vencido",
  ENVIADO: "Enviado",
  FALLIDO: "Fallido",
};

export default function Badge({ status }: { status: string }) {
  return (
    <span className={`badge ${COLORS[status] ?? "bg-gray-100 text-gray-600"}`}>
      {LABELS[status] ?? status}
    </span>
  );
}
