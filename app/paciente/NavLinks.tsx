"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/paciente/dashboard", label: "Inicio", icon: "🏠" },
  { href: "/paciente/actividades", label: "Mis actividades", icon: "✅" },
  { href: "/paciente/material", label: "Material", icon: "📚" },
  { href: "/paciente/perfil", label: "Mi perfil y pagos", icon: "👤" },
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
