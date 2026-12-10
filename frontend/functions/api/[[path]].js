// Cloudflare Pages Function: forwards every /api/* request to the Ceylon Sync back end.
// The back end runs on the team's computer behind a Cloudflare tunnel; its address is set in the
// Pages project as the environment variable BACKEND_URL (no trailing slash). The Gemini key never
// reaches the browser or Cloudflare: it stays on the back end.
export async function onRequest({ request, env }) {
  const backend = (env.BACKEND_URL || '').replace(/\/+$/, '')
  if (!backend) {
    return Response.json({ detail: 'The demo back end is offline right now.' }, { status: 503 })
  }
  const incoming = new URL(request.url)
  const target = backend + incoming.pathname + incoming.search
  const headers = new Headers(request.headers)
  // Pass the visitor's IP so the back end can apply its per-visitor daily AI cap.
  headers.set('X-Visitor-Ip', request.headers.get('CF-Connecting-IP') || '')
  headers.delete('host')
  try {
    return await fetch(target, {
      method: request.method,
      headers,
      body: ['GET', 'HEAD'].includes(request.method) ? undefined : request.body,
      redirect: 'manual',
    })
  } catch {
    return Response.json({ detail: 'The demo back end is offline right now.' }, { status: 503 })
  }
}
