"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/psicologo/dashboard", label: "Inicio", icon: "🏠" },
  { href: "/psicologo/agenda", label: "Agenda", icon: "📅" },
  { href: "/psicologo/pacientes", label: "Pacientes", icon: "🧑‍🤝‍🧑" },
  { href: "/psicologo/materiales", label: "Material educativo", icon: "📚" },
  { href: "/psicologo/whatsapp", label: "WhatsApp", icon: "💬" },
  { href: "/psicologo/ingreso", label: "Control de ingreso", icon: "🎫" },
  { href: "/psicologo/obras-sociales", label: "Obras sociales", icon: "🏥" },
  { href: "/psicologo/facturacion", label: "Facturación OS", icon: "🧾" },
  { href: "/psicologo/perfil", label: "Mi perfil", icon: "⚙️" },
];

export default function NavLinks() {
  const pathname = usePathname();
  return (
    <nav className="p-2 flex md:flex-col gap-1 overflow-x-auto">
      {ITEMS.map((item) => {
        const active = pathname?.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm whitespace-nowrap ${
              active
                ? "bg-brand-50 text-brand-800 font-medium"
                : "text-gray-600 hover:bg-gray-50"
            }`}
          >
            <span>{item.icon}</span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
