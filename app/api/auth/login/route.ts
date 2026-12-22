import { NextResponse } from "next/server"
import { createSession, SESSION_COOKIE } from "@/lib/auth"

export async function POST(request: Request) {
  const missingVariables = ["ADMIN_USERNAME", "ADMIN_PASSWORD", "AUTH_SECRET"].filter(
    (name) => !process.env[name]
  )

  if (missingVariables.length > 0) {
    return NextResponse.json(
      { error: `Faltan variables de entorno: ${missingVariables.join(", ")}` },
      { status: 500 }
    )
  }

  const body = await request.json().catch(() => null)
  const username = typeof body?.username === "string" ? body.username.trim() : ""
  const password = typeof body?.password === "string" ? body.password : ""

  if (
    username !== process.env.ADMIN_USERNAME ||
    password !== process.env.ADMIN_PASSWORD
  ) {
    return NextResponse.json(
      { error: "Usuario o contraseña incorrectos" },
      { status: 401 }
    )
  }

  const session = await createSession(username)
  const response = NextResponse.json({ ok: true })
  response.cookies.set(SESSION_COOKIE, session, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  })
  return response
}
