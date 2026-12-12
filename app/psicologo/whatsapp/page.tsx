import { getSession } from "@/lib/auth";
import { listWhatsAppMessagesOfPsicologo } from "@/lib/data";
import { processWhatsAppQueueAction } from "@/lib/actions";
import WhatsAppClient from "./WhatsAppClient";

export default async function WhatsAppPage() {
  const session = await getSession();
  const messages = listWhatsAppMessagesOfPsicologo(session!.userId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Automatización de WhatsApp</h1>
        <p className="text-sm text-gray-500">
          Acá ves todos los mensajes automáticos: recordatorios de turno, avisos de
          pago y envío de actividades/material. En esta demo los envíos están{" "}
          <span className="font-medium">simulados</span> (no sale un WhatsApp real),
          pero la lógica de programación y envío es la real.
        </p>
      </div>

      <WhatsAppClient messages={messages} processAction={processWhatsAppQueueAction} />
    </div>
  );
}
