"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { updateAppointmentStatusAction } from "@/lib/actions";
import type { AppointmentRow, UserRow } from "@/lib/types";

type Appt = AppointmentRow & { patient_name: string };
type ActionResult = { error?: string; success?: boolean } | void;

// Todas las fechas se muestran en hora de Argentina, igual en el servidor
// y en el navegador (así el calendario no "salta" de día al cargar).
const TZ = "America/Argentina/Buenos_Aires";

const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];
const DIAS_SEMANA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

// Colores para el circulito con la inicial de cada paciente (siempre el
// mismo color para el mismo paciente).
const AVATAR_COLORS = [
  "bg-violet-500", "bg-fuchsia-500", "bg-sky-500", "bg-emerald-500",
  "bg-amber-500", "bg-rose-500", "bg-indigo-500", "bg-teal-500",
];

const ESTADOS: Record<
  AppointmentRow["status"],
  { label: string; chip: string; dot: string }
> = {
  PROGRAMADO: { label: "Programado", chip: "bg-amber-100 text-amber-800 ring-amber-200", dot: "bg-amber-400" },
  CONFIRMADO: { label: "Confirmado", chip: "bg-sky-100 text-sky-800 ring-sky-200", dot: "bg-sky-500" },
  COMPLETADO: { label: "Completado", chip: "bg-emerald-100 text-emerald-800 ring-emerald-200", dot: "bg-emerald-500" },
  CANCELADO: { label: "Cancelado", chip: "bg-gray-100 text-gray-500 ring-gray-200 line-through", dot: "bg-gray-300" },
  AUSENTE: { label: "Ausente", chip: "bg-orange-100 text-orange-800 ring-orange-200", dot: "bg-orange-400" },
};

/** Devuelve "AAAA-MM-DD" de una fecha, en hora de Argentina. */
function dayKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function horaDe(iso: string): string {
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

function colorDe(nombre: string): string {
  let h = 0;
  for (const c of nombre) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

function inicial(nombre: string): string {
  return nombre.trim().charAt(0).toUpperCase() || "?";
}

/** Color de fondo del día según cuántos pacientes tiene. */
function fondoDelDia(cantidad: number): string {
  if (cantidad === 0) return "bg-white hover:bg-gray-50";
  if (cantidad === 1) return "bg-gradient-to-br from-violet-100 to-fuchsia-200 hover:from-violet-200 hover:to-fuchsia-300";
  if (cantidad <= 3) return "bg-gradient-to-br from-violet-200 to-fuchsia-300 hover:from-violet-300 hover:to-fuchsia-400";
  return "bg-gradient-to-br from-violet-300 to-fuchsia-400 hover:from-violet-400 hover:to-fuchsia-500";
}

export default function AgendaClient({
  patients,
  appointments,
  createAppointmentAction,
}: {
  patients: UserRow[];
  appointments: Appt[];
  createAppointmentAction: (formData: FormData) => Promise<ActionResult>;
}) {
  const hoyKey = dayKey(new Date());
  const [hoyAnio, hoyMes] = hoyKey.split("-").map(Number);

  const [anio, setAnio] = useState(hoyAnio);
  const [mes, setMes] = useState(hoyMes - 1); // 0 = enero
  const [diaSeleccionado, setDiaSeleccionado] = useState(hoyKey);

  const [showForm, setShowForm] = useState(false);
  const [fechaForm, setFechaForm] = useState(hoyKey);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [modality, setModality] = useState<"PRESENCIAL" | "VIRTUAL">("PRESENCIAL");
  const formRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Turnos agrupados por día ("AAAA-MM-DD" -> turnos ordenados por hora).
  const turnosPorDia = useMemo(() => {
    const map = new Map<string, Appt[]>();
    for (const a of appointments) {
      const k = dayKey(new Date(a.start_time));
      const lista = map.get(k) ?? [];
      lista.push(a);
      map.set(k, lista);
    }
    for (const lista of map.values()) {
      lista.sort((x, y) => x.start_time.localeCompare(y.start_time));
    }
    return map;
  }, [appointments]);

  // Celdas del mes: arranca en lunes; los huecos antes del día 1 van vacíos.
  const celdas = useMemo(() => {
    const primerDia = new Date(Date.UTC(anio, mes, 1));
    const diasEnMes = new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();
    const huecos = (primerDia.getUTCDay() + 6) % 7; // lunes = 0
    const result: (string | null)[] = Array(huecos).fill(null);
    for (let d = 1; d <= diasEnMes; d++) {
      result.push(
        `${anio}-${String(mes + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`
      );
    }
    while (result.length % 7 !== 0) result.push(null);
    return result;
  }, [anio, mes]);

  const turnosDelMes = celdas.reduce(
    (n, k) => n + (k ? (turnosPorDia.get(k)?.filter((a) => a.status !== "CANCELADO").length ?? 0) : 0),
    0
  );

  const turnosDelDia = turnosPorDia.get(diaSeleccionado) ?? [];

  function cambiarMes(delta: number) {
    const d = new Date(Date.UTC(anio, mes + delta, 1));
    setAnio(d.getUTCFullYear());
    setMes(d.getUTCMonth());
  }

  function irAHoy() {
    setAnio(hoyAnio);
    setMes(hoyMes - 1);
    setDiaSeleccionado(hoyKey);
  }

  function elegirDia(k: string) {
    setDiaSeleccionado(k);
    // En el celular, el panel del día queda abajo del calendario: lo
    // traemos a la vista para que se note que se abrió.
    if (window.innerWidth < 1024) {
      setTimeout(() => panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    }
  }

  function nuevoTurnoEl(k: string) {
    setFechaForm(k);
    setShowForm(true);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }

  function handleCreate(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await createAppointmentAction(formData);
      if (result && "error" in result && result.error) {
        setError(result.error);
      } else {
        setShowForm(false);
        const fecha = String(formData.get("date") ?? "");
        if (fecha) setDiaSeleccionado(fecha);
      }
    });
  }

  function handleStatusChange(id: string, status: AppointmentRow["status"]) {
    startTransition(() => updateAppointmentStatusAction(id, status));
  }

  const [selAnio, selMes, selDia] = diaSeleccionado.split("-").map(Number);
  const tituloDia = new Intl.DateTimeFormat("es-AR", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(Date.UTC(selAnio, selMes - 1, selDia)))
    .replace(/^./, (c) => c.toUpperCase());

  return (
    <div className="space-y-5">
      {/* ---------- Calendario + panel del día ---------- */}
      <div className="grid lg:grid-cols-[1fr_340px] gap-5 items-start">
        {/* Calendario */}
        <div className="rounded-2xl overflow-hidden shadow-lg ring-1 ring-violet-100 bg-white">
          <div className="bg-gradient-to-r from-violet-600 via-fuchsia-500 to-pink-500 px-5 py-4 text-white">
            <div className="flex items-center justify-between gap-3">
              <button
                onClick={() => cambiarMes(-1)}
                className="h-9 w-9 rounded-full bg-white/20 hover:bg-white/30 text-lg font-bold transition"
                aria-label="Mes anterior"
              >
                ‹
              </button>
              <div className="text-center">
                <h2 className="text-2xl font-bold tracking-tight">
                  {MESES[mes]} {anio}
                </h2>
                <p className="text-xs text-white/85">
                  {turnosDelMes === 0
                    ? "Sin turnos este mes"
                    : `${turnosDelMes} ${turnosDelMes === 1 ? "turno" : "turnos"} este mes`}
                </p>
              </div>
              <button
                onClick={() => cambiarMes(1)}
                className="h-9 w-9 rounded-full bg-white/20 hover:bg-white/30 text-lg font-bold transition"
                aria-label="Mes siguiente"
              >
                ›
              </button>
            </div>
            <div className="mt-3 flex justify-center">
              <button
                onClick={irAHoy}
                className="rounded-full bg-white text-violet-700 text-xs font-semibold px-4 py-1 shadow hover:bg-violet-50 transition"
              >
                Hoy
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 bg-violet-50/70 border-b border-violet-100">
            {DIAS_SEMANA.map((d) => (
              <div
                key={d}
                className="py-2 text-center text-[11px] font-semibold uppercase tracking-wide text-violet-700"
              >
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-px bg-violet-100/70">
            {celdas.map((k, i) => {
              if (!k) return <div key={`vacio-${i}`} className="bg-gray-50/80 min-h-[64px] sm:min-h-[96px]" />;
              const turnos = (turnosPorDia.get(k) ?? []).filter((a) => a.status !== "CANCELADO");
              const esHoy = k === hoyKey;
              const esSel = k === diaSeleccionado;
              const numero = Number(k.slice(8));
              return (
                <button
                  key={k}
                  onClick={() => elegirDia(k)}
                  aria-label={`${numero} de ${MESES[mes].toLowerCase()}: ${
                    turnos.length === 0
                      ? "sin pacientes"
                      : `${turnos.length} ${turnos.length === 1 ? "paciente" : "pacientes"}`
                  }`}
                  aria-pressed={esSel}
                  className={`relative min-h-[64px] sm:min-h-[96px] p-1.5 sm:p-2 text-left align-top transition ${fondoDelDia(
                    turnos.length
                  )} ${esSel ? "ring-2 ring-inset ring-violet-600 z-10" : ""}`}
                >
                  <div className="flex items-start justify-between">
                    <span
                      className={`inline-flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full text-xs sm:text-sm font-semibold ${
                        esHoy
                          ? "bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white shadow"
                          : turnos.length > 0
                          ? "text-violet-900"
                          : "text-gray-500"
                      }`}
                    >
                      {numero}
                    </span>
                    {turnos.length > 0 && (
                      <span className="hidden sm:inline rounded-full bg-violet-600 text-white text-[10px] font-bold px-1.5 py-0.5 shadow-sm">
                        {turnos.length}
                      </span>
                    )}
                  </div>

                  {/* En pantallas grandes: nombre de los primeros pacientes */}
                  <div className="mt-1 hidden sm:block space-y-0.5">
                    {turnos.slice(0, 2).map((a) => (
                      <div
                        key={a.id}
                        className="truncate rounded-md bg-white/90 px-1.5 py-0.5 text-[11px] font-medium text-violet-900 shadow-sm"
                      >
                        <span className="font-bold">{horaDe(a.start_time)}</span> {a.patient_name.split(" ")[0]}
                      </div>
                    ))}
                    {turnos.length > 2 && (
                      <div className="text-[11px] font-semibold text-violet-700 px-1">
                        +{turnos.length - 2} más
                      </div>
                    )}
                  </div>

                  {/* En el celular: puntitos de colores */}
                  <div className="mt-1 flex flex-wrap gap-0.5 sm:hidden">
                    {turnos.slice(0, 4).map((a) => (
                      <span key={a.id} className={`h-1.5 w-1.5 rounded-full ${ESTADOS[a.status].dot}`} />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-[11px] text-gray-600 border-t border-violet-100">
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-gradient-to-br from-violet-100 to-fuchsia-200 ring-1 ring-violet-200" />
              1 paciente
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-gradient-to-br from-violet-200 to-fuchsia-300 ring-1 ring-violet-300" />
              2 a 3
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-gradient-to-br from-violet-300 to-fuchsia-400 ring-1 ring-violet-400" />
              4 o más
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-500" />
              Hoy
            </span>
          </div>
        </div>

        {/* Panel del día seleccionado */}
        <div ref={panelRef} className="rounded-2xl bg-white shadow-lg ring-1 ring-violet-100 overflow-hidden lg:sticky lg:top-4 scroll-mt-4">
          <div className="bg-gradient-to-br from-violet-50 via-fuchsia-50 to-pink-50 px-5 py-4 border-b border-violet-100">
            <p className="text-xs font-semibold uppercase tracking-wide text-fuchsia-600">
              {diaSeleccionado === hoyKey ? "Hoy" : "Día seleccionado"}
            </p>
            <h3 className="text-lg font-bold text-gray-900">{tituloDia}</h3>
            <p className="text-sm text-gray-600">
              {turnosDelDia.length === 0
                ? "No tenés pacientes este día"
                : `${turnosDelDia.length} ${turnosDelDia.length === 1 ? "paciente" : "pacientes"}`}
            </p>
          </div>

          <div className="p-4 space-y-3">
            {turnosDelDia.length === 0 && (
              <div className="rounded-xl border-2 border-dashed border-violet-200 p-6 text-center">
                <p className="text-3xl">🌿</p>
                <p className="mt-1 text-sm text-gray-500">Día libre</p>
              </div>
            )}

            {turnosDelDia.map((a) => {
              const est = ESTADOS[a.status];
              return (
                <div
                  key={a.id}
                  className={`rounded-xl border border-gray-100 p-3 shadow-sm hover:shadow-md transition ${
                    a.status === "CANCELADO" ? "opacity-60" : ""
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`h-10 w-10 shrink-0 rounded-full ${colorDe(
                        a.patient_name
                      )} text-white font-bold flex items-center justify-center shadow`}
                    >
                      {inicial(a.patient_name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/psicologo/pacientes/${a.patient_id}`}
                        className="block truncate font-semibold text-gray-900 hover:text-violet-700"
                      >
                        {a.patient_name}
                      </Link>
                      <p className="text-sm text-gray-500">
                        🕐 {horaDe(a.start_time)} a {horaDe(a.end_time)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className={`badge ring-1 ${est.chip}`}>{est.label}</span>
                    {a.modality === "VIRTUAL" ? (
                      a.video_call_url ? (
                        <a
                          href={a.video_call_url}
                          target="_blank"
                          rel="noreferrer"
                          className="badge bg-indigo-100 text-indigo-800 ring-1 ring-indigo-200 hover:bg-indigo-200"
                        >
                          💻 Virtual · entrar
                        </a>
                      ) : (
                        <span className="badge bg-indigo-100 text-indigo-800 ring-1 ring-indigo-200">💻 Virtual</span>
                      )
                    ) : (
                      <span className="badge bg-teal-100 text-teal-800 ring-1 ring-teal-200">🏠 Presencial</span>
                    )}
                    {a.price != null && a.price > 0 && (
                      <span className="badge bg-gray-100 text-gray-700 ring-1 ring-gray-200">
                        ${a.price.toLocaleString("es-AR")}
                      </span>
                    )}
                  </div>

                  {a.status !== "COMPLETADO" && a.status !== "CANCELADO" && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {a.status === "PROGRAMADO" && (
                        <button
                          disabled={isPending}
                          onClick={() => handleStatusChange(a.id, "CONFIRMADO")}
                          className="rounded-lg bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold px-3 py-1.5 transition"
                        >
                          Confirmar
                        </button>
                      )}
                      <button
                        disabled={isPending}
                        onClick={() => handleStatusChange(a.id, "COMPLETADO")}
                        className="rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold px-3 py-1.5 transition"
                      >
                        Completado
                      </button>
                      <button
                        disabled={isPending}
                        onClick={() => handleStatusChange(a.id, "CANCELADO")}
                        className="rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold px-3 py-1.5 ring-1 ring-rose-200 transition"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            <button
              onClick={() => nuevoTurnoEl(diaSeleccionado)}
              className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 hover:from-violet-700 hover:to-fuchsia-600 text-white font-semibold py-2.5 shadow transition"
            >
              + Agendar turno este día
            </button>
          </div>
        </div>
      </div>

      {/* ---------- Formulario de nuevo turno ---------- */}
      {showForm && (
        <div ref={formRef} className="rounded-2xl bg-white shadow-lg ring-1 ring-violet-100 p-5 scroll-mt-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-900">Nuevo turno</h3>
            <button onClick={() => setShowForm(false)} className="text-sm text-gray-500 hover:text-gray-800">
              Cerrar ✕
            </button>
          </div>
          {patients.length === 0 ? (
            <p className="text-sm text-gray-600">
              Primero necesitás cargar al menos un paciente en la sección{" "}
              <span className="font-medium">Pacientes</span>.
            </p>
          ) : (
            <form action={handleCreate} className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="label">Paciente</label>
                <select name="patientId" required className="input">
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Precio de la sesión (opcional)</label>
                <input name="price" type="number" step="0.01" className="input" />
              </div>
              <div>
                <label className="label">Fecha</label>
                <input
                  name="date"
                  type="date"
                  required
                  className="input"
                  value={fechaForm}
                  onChange={(e) => setFechaForm(e.target.value)}
                />
              </div>
              <div>
                <label className="label">Hora</label>
                <input name="time" type="time" required className="input" />
              </div>
              <div>
                <label className="label">Duración (minutos)</label>
                <input name="durationMin" type="number" defaultValue={50} className="input" />
              </div>
              <div>
                <label className="label">Modalidad</label>
                <select
                  name="modality"
                  className="input"
                  value={modality}
                  onChange={(e) => setModality(e.target.value as "PRESENCIAL" | "VIRTUAL")}
                >
                  <option value="PRESENCIAL">Presencial</option>
                  <option value="VIRTUAL">Virtual (videollamada)</option>
                </select>
              </div>
              {modality === "VIRTUAL" && (
                <div>
                  <label className="label">Link de videollamada (opcional)</label>
                  <input
                    name="videoCallUrl"
                    className="input"
                    placeholder="Si lo dejás vacío, se genera uno automático"
                  />
                </div>
              )}
              <div className="md:col-span-2">
                <label className="label">Notas (opcional)</label>
                <textarea name="notes" className="input" rows={2} />
              </div>
              <p className="md:col-span-2 text-xs text-gray-500 -mt-2">
                Si cargás un precio, se crea el cobro solo y el paciente recibe
                el link de pago por WhatsApp. Recién cuando confirme el pago
                se le envía el link de videollamada (si es virtual) o queda
                habilitado su comprobante con QR (si es presencial).
              </p>

              {error && (
                <p className="md:col-span-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-lg bg-gradient-to-r from-violet-600 to-fuchsia-500 hover:from-violet-700 hover:to-fuchsia-600 text-white font-semibold px-5 py-2.5 shadow transition disabled:opacity-50"
                >
                  {isPending ? "Guardando..." : "Agendar turno"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
