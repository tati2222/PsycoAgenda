import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const COOKIE_NAME = "psico_session";

function getSecretKey() {
  const secret = process.env.JWT_SECRET || "dev-secret-cambiar-en-produccion";
  return new TextEncoder().encode(secret);
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isProtected =
    pathname.startsWith("/psicologo") || pathname.startsWith("/paciente");
  if (!isProtected) return NextResponse.next();

  const token = req.cookies.get(COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    const role = payload.role as string;

    if (pathname.startsWith("/psicologo") && role !== "PSICOLOGO") {
      return NextResponse.redirect(new URL("/paciente/dashboard", req.url));
    }
    if (pathname.startsWith("/paciente") && role !== "PACIENTE") {
      return NextResponse.redirect(new URL("/psicologo/dashboard", req.url));
    }

    return NextResponse.next();
  } catch {
    const res = NextResponse.redirect(new URL("/login", req.url));
    res.cookies.delete(COOKIE_NAME);
    return res;
  }
}

export const config = {
  matcher: ["/psicologo/:path*", "/paciente/:path*"],
};
