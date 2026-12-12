"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import jsQR from "jsqr";

type PaymentInfo = {
  id: string;
  patientName: string;
  amount: number;
  status: string;
  checkedIn: boolean;
  checkedInAt: string | null;
  appointmentTime: string | null;
};

type LookupResult = { success?: boolean; error?: string; payment?: PaymentInfo };

export default function IngresoClient({
  lookupAction,
  checkInAction,
}: {
  lookupAction: (code: string) => Promise<LookupResult>;
  checkInAction: (paymentId: string) => Promise<{ success?: boolean; error?: string }>;
}) {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<LookupResult | null>(null);
  const [isPending, startTransition] = useTransition();
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  function runLookup(value: string) {
    setResult(null);
    startTransition(async () => {
      const r = await lookupAction(value);
      setResult(r);
    });
  }

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (code.trim()) runLookup(code.trim());
  }

  function handleCheckIn(paymentId: string) {
    startTransition(async () => {
      const r = await checkInAction(paymentId);
      if (r.success) {
        setResult((prev) =>
          prev?.payment
            ? {
                ...prev,
                payment: {
                  ...prev.payment,
                  checkedIn: true,
                  checkedInAt: new Date().toISOString(),
                },
              }
            : prev
        );
      } else if (r.error) {
        setResult({ error: r.error });
      }
    });
  }

  function stopCamera() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  }

  async function startCamera() {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setScanning(true);
      tick();
    } catch {
      setCameraError(
        "No se pudo acceder a la cámara. Podés ingresar el código a mano."
      );
    }
  }

  function tick() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA) {
      rafRef.current = requestAnimationFrame(tick);
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      rafRef.current = requestAnimationFrame(tick);
      return;
    }
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const found = jsQR(imageData.data, imageData.width, imageData.height);

    if (found && found.data) {
      setCode(found.data);
      runLookup(found.data);
      stopCamera();
      return;
    }
    rafRef.current = requestAnimationFrame(tick);
  }

  useEffect(() => {
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-4">
      <div className="card">
        <form onSubmit={handleManualSubmit} className="flex gap-2 mb-4">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Código del comprobante (ej: A3F7K2)"
            className="input flex-1 uppercase"
          />
          <button type="submit" disabled={isPending} className="btn-primary whitespace-nowrap">
            Buscar
          </button>
        </form>

        {!scanning ? (
          <button onClick={startCamera} className="btn-secondary text-sm">
            📷 Escanear con cámara
          </button>
        ) : (
          <button onClick={stopCamera} className="btn-secondary text-sm">
            Detener cámara
          </button>
        )}

        {cameraError && (
          <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-3">
            {cameraError}
          </p>
        )}

        <div className={scanning ? "mt-3" : "hidden"}>
          <video
            ref={videoRef}
            className="w-full max-w-sm rounded-lg border border-gray-200"
            muted
            playsInline
          />
        </div>
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {result?.error && (
        <div className="card border-red-300 bg-red-50">
          <p className="text-sm font-semibold text-red-700">✗ {result.error}</p>
        </div>
      )}

      {result?.payment && (
        <div
          className={`card ${
            result.payment.status === "PAGADO"
              ? "border-green-300 bg-green-50"
              : "border-red-300 bg-red-50"
          }`}
        >
          <p
            className={`font-semibold mb-2 ${
              result.payment.status === "PAGADO" ? "text-green-800" : "text-red-800"
            }`}
          >
            {result.payment.status === "PAGADO"
              ? "✓ Pago confirmado — puede ingresar"
              : "✗ Este pago no está confirmado — no debería ingresar"}
          </p>
          <dl className="text-sm space-y-1">
            <Row label="Paciente" value={result.payment.patientName} />
            <Row
              label="Monto"
              value={result.payment.amount.toLocaleString("es-AR", {
                style: "currency",
                currency: "ARS",
              })}
            />
            {result.payment.appointmentTime && (
              <Row
                label="Turno"
                value={new Date(result.payment.appointmentTime).toLocaleString("es-AR", {
                  day: "2-digit",
                  month: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              />
            )}
          </dl>

          {result.payment.status === "PAGADO" && (
            <div className="mt-3">
              {result.payment.checkedIn ? (
                <span className="badge bg-green-100 text-green-800">
                  Ingreso ya registrado
                  {result.payment.checkedInAt &&
                    ` · ${new Date(result.payment.checkedInAt).toLocaleTimeString("es-AR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}`}
                </span>
              ) : (
                <button
                  onClick={() => handleCheckIn(result.payment!.id)}
                  disabled={isPending}
                  className="btn-primary"
                >
                  Registrar ingreso
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <dt className="text-gray-500 min-w-[90px]">{label}:</dt>
      <dd className="text-gray-800 font-medium">{value}</dd>
    </div>
  );
}
