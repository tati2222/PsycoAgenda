import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PsicoAgenda — Agenda para psicólogos",
  description:
    "Agenda, historia clínica, pagos y automatizaciones de WhatsApp para consultorios de psicología.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
