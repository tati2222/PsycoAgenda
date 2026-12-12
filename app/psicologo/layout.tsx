import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { logoutAction } from "@/lib/actions";
import LogoutButton from "@/components/LogoutButton";
import NavLinks from "./NavLinks";

export default async function PsicologoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session || session.role !== "PSICOLOGO") redirect("/login");

  return (
    <div className="min-h-screen md:flex">
      <aside className="md:w-60 bg-white border-b md:border-b-0 md:border-r border-gray-200 md:min-h-screen">
        <div className="p-4 flex items-center gap-2 border-b border-gray-100">
          <div className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center font-bold text-sm">
            P
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900 leading-none">
              PsicoAgenda
            </p>
            <p className="text-xs text-gray-400">Panel del psicólogo</p>
          </div>
        </div>
        <NavLinks />
        <div className="p-4 border-t border-gray-100 flex items-center justify-between">
          <span className="text-sm text-gray-700 truncate">{session.name}</span>
          <LogoutButton action={logoutAction} />
        </div>
      </aside>
      <main className="flex-1 p-4 md:p-8 max-w-6xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
}
