import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

const { auth } = NextAuth(authConfig);

const PORTADA = "x-portada-publica";

const conSesion = auth((req) => {
  const isLoggedIn = !!req.auth;
  const role = (req.auth?.user as { role?: string } | undefined)?.role;
  const isParent = role === "PARENT";
  const path = req.nextUrl.pathname;

  const isParentArea = path === "/brujula" || path.startsWith("/brujula/");
  const isParentLogin = path === "/brujula/login";
  const isStaffLogin = path === "/login";
  const isApiAuth = path.startsWith("/api/auth");
  const isPublicArea =
    path === "/reserva" || path.startsWith("/reserva/") || path === "/movimiente" || path.startsWith("/movimiente/");

  if (isApiAuth || isPublicArea) return NextResponse.next();

  // Página pública: vive en /inicio, pero siempre se ve en "/" (una sola dirección para Google)
  if (path === "/inicio") return NextResponse.redirect(new URL("/", req.nextUrl.origin));

  if (!isLoggedIn) {
    if (path === "/") return new NextResponse(null, { headers: { [PORTADA]: "1" } });
    if (isParentArea && !isParentLogin) {
      return NextResponse.redirect(new URL("/brujula/login", req.nextUrl.origin));
    }
    if (!isParentArea && !isStaffLogin) {
      return NextResponse.redirect(new URL("/login", req.nextUrl.origin));
    }
    return NextResponse.next();
  }

  if (isParent) {
    if (!isParentArea || isParentLogin) {
      return NextResponse.redirect(new URL("/brujula", req.nextUrl.origin));
    }
    return NextResponse.next();
  }

  const isCoachArea = path === "/formador" || path.startsWith("/formador/");
  if (role === "COACH") {
    if (!isCoachArea) return NextResponse.redirect(new URL("/formador", req.nextUrl.origin));
    return NextResponse.next();
  }

  // Staff/admin session
  if (isParentArea || isStaffLogin) {
    return NextResponse.redirect(new URL("/", req.nextUrl.origin));
  }
  return NextResponse.next();
});

// La portada se reescribe aquí afuera: dentro de auth(), req.nextUrl usa AUTH_URL en vez del dominio real
// y Next trataría la reescritura como un sitio externo.
export default async function middleware(req: NextRequest, event: NextFetchEvent) {
  const res = await (conSesion as unknown as (r: NextRequest, e: NextFetchEvent) => Promise<Response>)(req, event);
  return res?.headers.has(PORTADA) ? NextResponse.rewrite(new URL("/inicio", req.url)) : res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
