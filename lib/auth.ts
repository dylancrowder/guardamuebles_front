const encoder = new TextEncoder()

export const SESSION_COOKIE = "guardamuebles_session"

function toBase64Url(bytes: Uint8Array): string {
  let binary = ""
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function fromBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/")
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4)
  const binary = atob(padded)
  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

async function sign(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  )
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload))
  return toBase64Url(new Uint8Array(signature))
}

export async function createSession(username: string): Promise<string> {
  const secret = process.env.AUTH_SECRET
  if (!secret) {
    throw new Error("AUTH_SECRET no está configurado")
  }

  const payload = JSON.stringify({
    username,
    expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
  })
  const encodedPayload = toBase64Url(encoder.encode(payload))
  const signature = await sign(encodedPayload, secret)
  return `${encodedPayload}.${signature}`
}

export async function verifySession(session: string | undefined): Promise<boolean> {
  if (!session) return false

  const secret = process.env.AUTH_SECRET
  if (!secret) return false

  const parts = session.split(".")
  if (parts.length !== 2) return false

  const [encodedPayload, signature] = parts
  const expectedSignature = await sign(encodedPayload, secret)
  if (signature !== expectedSignature) return false

  try {
    const payloadBytes = fromBase64Url(encodedPayload)
    const payload = JSON.parse(new TextDecoder().decode(payloadBytes)) as {
      username?: string
      expiresAt?: number
    }
    return (
      payload.username === process.env.ADMIN_USERNAME &&
      typeof payload.expiresAt === "number" &&
      payload.expiresAt > Date.now()
    )
  } catch {
    return false
  }
}
