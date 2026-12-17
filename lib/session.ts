import { auth } from '@/lib/auth'

const DEMO_USER = 'demo-user'

/**
 * Resolves the authenticated user ID from an incoming API request.
 *
 * Uses the full request headers so better-auth can find the session cookie
 * under any name — both "better-auth.session_token" (HTTP/dev) and
 * "__Secure-better-auth.session_token" (HTTPS/Vercel production).
 */
export async function getUserId(request: Request): Promise<string> {
  try {
    // Pass the full headers directly — better-auth handles cookie prefix detection
    const session = await auth.api.getSession({ headers: request.headers })
    if (session?.user?.id) return session.user.id
  } catch {}

  // Fallback: try x-session-token header set by middleware
  const token = request.headers.get('x-session-token')
  if (token) {
    try {
      const session = await auth.api.getSession({
        headers: new Headers({
          cookie: `better-auth.session_token=${token}; __Secure-better-auth.session_token=${token}`,
        }),
      })
      if (session?.user?.id) return session.user.id
    } catch {}
  }

  return DEMO_USER
}
