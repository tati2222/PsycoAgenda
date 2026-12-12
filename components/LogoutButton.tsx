"use client";

import { useTransition } from "react";

export default function LogoutButton({
  action,
}: {
  action: () => Promise<void>;
}) {
  const [isPending, startTransition] = useTransition();
  return (
    <button
      onClick={() => startTransition(() => action())}
      disabled={isPending}
      className="text-sm text-gray-500 hover:text-gray-800"
    >
      {isPending ? "Saliendo..." : "Cerrar sesión"}
    </button>
  );
}
