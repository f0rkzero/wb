const PUBLIC_PATH = /^\/api\/configs\/public(?:\/[0-9]{10})?$/;
const PRIVATE_PATH = /^\/api\/configs\/mine(?:\/[0-9a-f]{32}(?:\/(?:publish|unpublish|delete))?)?$/;
const MAX_BODY = 4096;

export async function cloudConfigs(req, env, url, getSession, json) {
  const { pathname } = url;
  const isPublic = PUBLIC_PATH.test(pathname);
  if (!isPublic && !PRIVATE_PATH.test(pathname)) return json({ error: "Not found" }, 404);
  const reading = req.method === "GET";
  const writing = req.method === "POST";
  if (!reading && !writing || isPublic && !reading) return json({ error: "Method not allowed" }, 405);
  if (writing && req.headers.get("Origin") !== env.SITE_ORIGIN) return json({ error: "Invalid origin" }, 403);
  const session = isPublic ? null : await getSession(req, env);
  if (!isPublic && !session) return json({ error: "Sign in with Discord first" }, 401);
  if (!env.CONFIGS_API_KEY || !(env.CONFIGS_API_URL || env.STATS_API_URL)) {
    return json({ error: "Cloud Configs is unavailable" }, 503);
  }

  let body;
  if (writing && /^\/api\/configs\/mine(?:\/[0-9a-f]{32})?$/.test(pathname)) {
    if (req.headers.get("Content-Type")?.split(";")[0] !== "application/json") {
      return json({ error: "Expected JSON" }, 415);
    }
    if (!req.body) return json({ error: "Expected JSON" }, 400);
    const reader = req.body.getReader();
    const buffer = new Uint8Array(MAX_BODY);
    let bytes = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (bytes + value.length > MAX_BODY) {
        await reader.cancel();
        return json({ error: "Preset is too large" }, 413);
      }
      buffer.set(value, bytes);
      bytes += value.length;
    }
    body = buffer.subarray(0, bytes);
  }

  const headers = { "X-Configs-Key": env.CONFIGS_API_KEY };
  if (session) headers["X-Configs-Owner"] = session.discordId;
  if (body) headers["Content-Type"] = "application/json";
  try {
    const base = (env.CONFIGS_API_URL || env.STATS_API_URL).replace(/\/+$/, "");
    if (!base.startsWith("https://")) return json({ error: "Cloud Configs is unavailable" }, 503);
    const result = await fetch(`${base}${pathname}${url.search}`, {
      method: req.method, headers, body, redirect: "error", signal: AbortSignal.timeout(7000),
    });
    return json(await result.json(), result.status);
  } catch {
    return json({ error: "Cloud Configs is unavailable" }, 502);
  }
}
