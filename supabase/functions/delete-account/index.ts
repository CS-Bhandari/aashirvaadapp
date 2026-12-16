import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://cs-bhandari.github.io",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]);

function responseHeaders(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin)
      ? origin
      : "https://cs-bhandari.github.io",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
    "Content-Type": "application/json; charset=utf-8",
  };
}

function jsonResponse(body: Record<string, unknown>, status: number, origin: string | null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: responseHeaders(origin),
  });
}

function defaultKey(envName: string) {
  const raw = Deno.env.get(envName);
  if (!raw) return "";
  try {
    const keys = JSON.parse(raw) as Record<string, string>;
    return keys.default || "";
  } catch {
    return "";
  }
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("Origin");
  if (request.method === "OPTIONS") {
    if (origin && !allowedOrigins.has(origin)) {
      return jsonResponse({ error: "Origin not allowed." }, 403, origin);
    }
    return new Response("ok", { headers: responseHeaders(origin) });
  }

  if (origin && !allowedOrigins.has(origin)) {
    return jsonResponse({ error: "Origin not allowed." }, 403, origin);
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "Use POST to delete an account." }, 405, origin);
  }

  const authorization = request.headers.get("Authorization") || "";
  const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);
  if (!tokenMatch) {
    return jsonResponse({ error: "A signed-in session is required." }, 401, origin);
  }

  const projectUrl = Deno.env.get("SUPABASE_URL");
  const publicKey = defaultKey("SUPABASE_PUBLISHABLE_KEYS") || Deno.env.get("SUPABASE_ANON_KEY") || "";
  const adminKey = defaultKey("SUPABASE_SECRET_KEYS") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!projectUrl || !publicKey || !adminKey) {
    return jsonResponse({ error: "The account deletion service is not configured." }, 500, origin);
  }

  const authClient = createClient(projectUrl, publicKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: userData, error: authError } = await authClient.auth.getUser(tokenMatch[1]);
  if (authError || !userData.user) {
    return jsonResponse({ error: "Your sign-in has expired. Sign in again, then retry deletion." }, 401, origin);
  }

  const adminClient = createClient(projectUrl, adminKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  // Remove private Storage objects before Auth deletion cascades their metadata rows.
  // A missing table means the custom-image migration has not been applied yet.
  const userId = userData.user.id;
  const { data: customEmojiRows, error: customEmojiQueryError } = await adminClient
    .from("custom_emoji_assets")
    .select("storage_path")
    .eq("owner_id", userId);

  if (customEmojiQueryError && !["42P01", "PGRST205"].includes(customEmojiQueryError.code || "")) {
    return jsonResponse({ error: "Supabase could not find the account's custom images: " + customEmojiQueryError.message }, 500, origin);
  }

  if (!customEmojiQueryError && customEmojiRows && customEmojiRows.length) {
    const paths = customEmojiRows.map((row) => row.storage_path);
    for (let start = 0; start < paths.length; start += 100) {
      const { error: storageDeleteError } = await adminClient.storage
        .from("family-custom-emojis")
        .remove(paths.slice(start, start + 100));
      if (storageDeleteError) {
        return jsonResponse({ error: "Supabase could not remove the account's custom images: " + storageDeleteError.message }, 500, origin);
      }
    }
  }

  const { error: deleteError } = await adminClient.auth.admin.deleteUser(userId, false);
  if (deleteError) {
    return jsonResponse({ error: "Supabase could not delete the account: " + deleteError.message }, 500, origin);
  }

  return jsonResponse({ ok: true }, 200, origin);
});
