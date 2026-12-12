import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import {
  getUserById,
  getMedicalFormOfPatient,
  listClinicalRecordsOfPatient,
  listAppointmentsOfPatient,
  listPaymentsOfPatient,
  listActivitiesOfPatient,
  listMaterialsOf,
  listObrasSocialesOf,
  getObraSocialById,
} from "@/lib/data";
import {
  upsertMedicalFormAction,
  addClinicalRecordAction,
  createPaymentAction,
  markPaymentPaidAction,
  assignActivityAction,
  updatePatientObraSocialAction,
} from "@/lib/actions";
import Badge from "@/components/Badge";
import MedicalFormSection from "./MedicalFormSection";
import ClinicalRecordsSection from "./ClinicalRecordsSection";
import PaymentsSection from "./PaymentsSection";
import ActivitiesSection from "./ActivitiesSection";
import ObraSocialSection from "./ObraSocialSection";

export default async function PatientDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const session = await getSession();
  const patient = getUserById(params.id);

  if (!patient || patient.role !== "PACIENTE" || patient.psicologo_id !== session!.userId) {
    notFound();
  }

  const medicalForm = getMedicalFormOfPatient(patient.id);
  const records = listClinicalRecordsOfPatient(patient.id);
  const appointments = listAppointmentsOfPatient(patient.id);
  const payments = listPaymentsOfPatient(patient.id);
  const activities = listActivitiesOfPatient(patient.id);
  const materials = listMaterialsOf(session!.userId);
  const obrasSociales = listObrasSocialesOf(session!.userId);
  const obraSocialDelPaciente = patient.obra_social_id
    ? getObraSocialById(patient.obra_social_id)
    : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">{patient.name}</h1>
        <p className="text-sm text-gray-500">
          {patient.email} {patient.phone ? `· ${patient.phone}` : "· sin WhatsApp cargado"}
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-3">Turnos</h2>
          {appointments.length === 0 ? (
            <p className="text-sm text-gray-500">Sin turnos todavía.</p>
          ) : (
            <ul className="space-y-2 max-h-56 overflow-y-auto">
              {appointments.map((a) => (
                <li key={a.id} className="flex items-center justify-between text-sm">
                  <span>
                    {new Date(a.start_time).toLocaleString("es-AR", {
                      day: "2-digit",
                      month: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  <Badge status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <MedicalFormSection
          patientId={patient.id}
          medicalForm={medicalForm}
          action={upsertMedicalFormAction}
        />
      </div>

      <ObraSocialSection
        patient={patient}
        obrasSociales={obrasSociales}
        action={updatePatientObraSocialAction}
      />

      <ClinicalRecordsSection
        patientId={patient.id}
        records={records}
        action={addClinicalRecordAction}
      />

      <PaymentsSection
        patientId={patient.id}
        payments={payments}
        appointments={appointments}
        createAction={createPaymentAction}
        markPaidAction={markPaymentPaidAction}
        camposObraSocial={
          patient.modalidad_cobro === "OBRA_SOCIAL_DIRECTO" && obraSocialDelPaciente
            ? obraSocialDelPaciente.campos
            : null
        }
      />

      <ActivitiesSection
        patientId={patient.id}
        activities={activities}
        materials={materials}
        action={assignActivityAction}
      />
    </div>
  );
}
