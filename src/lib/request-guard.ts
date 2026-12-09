// CSRF guard for JSON API routes (server actions already check Origin themselves).
// A request is accepted only if its Origin header matches the host it was sent to.
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
