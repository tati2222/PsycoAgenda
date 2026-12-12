import type { CampoObraSocial } from "./types";

/**
 * Convierte una etiqueta libre ("Token / código de autorización") en una
 * clave estable para guardar en JSON ("token_codigo_de_autorizacion").
 */
export function slugifyKey(label: string): string {
  const base = label
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // saca acentos
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return base || "campo";
}

export function parseCampos(campos: string | null | undefined): CampoObraSocial[] {
  if (!campos) return [];
  try {
    const parsed = JSON.parse(campos);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (c): c is CampoObraSocial =>
        c && typeof c.key === "string" && typeof c.label === "string"
    );
  } catch {
    return [];
  }
}

export function parseObraSocialDatos(
  datos: string | null | undefined
): Record<string, string> {
  if (!datos) return {};
  try {
    const parsed = JSON.parse(datos);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, string>;
    }
    return {};
  } catch {
    return {};
  }
}
