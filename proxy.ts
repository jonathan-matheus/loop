import { NextResponse, type NextRequest } from "next/server";

/**
 * Sends visitors without a session cookie to /login, and logged-in ones away
 * from it. This is only a shortcut for the screens: the real check happens in
 * every /api route, which answers 401 when the session is missing or expired.
 */
const SESSION_COOKIE = "loop_session"; // same name as lib/server/auth.ts

export function proxy(request: NextRequest) {
  const loggedIn = request.cookies.has(SESSION_COOKIE);
  const onLogin = request.nextUrl.pathname === "/login";
  if (!loggedIn && !onLogin) return NextResponse.redirect(new URL("/login", request.url));
  if (loggedIn && onLogin) return NextResponse.redirect(new URL("/", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/semana", "/mes", "/historico", "/ajustes", "/login"],
};
