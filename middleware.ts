import { NextRequest, NextResponse } from "next/server"
import { SESSION_COOKIE, verifySession } from "@/lib/auth"

export async function middleware(request: NextRequest) {
  const session = request.cookies.get(SESSION_COOKIE)?.value
  if (await verifySession(session)) {
    return NextResponse.next()
  }

  const loginUrl = new URL("/login", request.url)
  loginUrl.searchParams.set("redirect", request.nextUrl.pathname)
  return NextResponse.redirect(loginUrl)
}

export const config = {
  matcher: ["/clientes/:path*"],
}
