import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "jsr:@supabase/supabase-js@2"

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

type Role = "owner" | "kasir"

function readKey(jsonName: string, legacyName: string) {
  const raw = Deno.env.get(jsonName)
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Record<string, string>
      if (parsed.default) return parsed.default
    } catch {
      // Fall back to the legacy env var below.
    }
  }
  return Deno.env.get(legacyName) ?? ""
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors })

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? ""
    const publishableKey = readKey("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY")
    const secretKey = readKey("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY")
    const authHeader = req.headers.get("Authorization") ?? ""
    const jwt = authHeader.replace(/^Bearer\s+/i, "")

    const userClient = createClient(supabaseUrl, publishableKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const admin = createClient(supabaseUrl, secretKey)

    const { data: authData, error: authError } = await userClient.auth.getUser(jwt)
    if (authError || !authData.user) {
      return json({ error: "Sesi login tidak valid." }, 401)
    }

    const { data: me, error: meError } = await admin
      .from("staff")
      .select("role")
      .eq("user_id", authData.user.id)
      .maybeSingle()
    if (meError) {
      return json({ error: `Gagal membaca role owner: ${meError.message}` }, 500)
    }
    if (me?.role !== "owner") {
      return json({ error: "Hanya owner yang boleh mengelola user." }, 403)
    }

    const body = await req.json()
    const action = body.action as string

    if (action === "list") {
      const { data, error } = await admin.from("staff").select("user_id, email, role, created_at").order("created_at")
      if (error) throw error
      return json({ users: data ?? [] })
    }

    if (action === "create") {
      const email = String(body.email ?? "").trim().toLowerCase()
      const password = String(body.password ?? "")
      const role = (body.role === "owner" ? "owner" : "kasir") as Role
      if (!email || password.length < 6) {
        return json({ error: "Email wajib diisi dan password minimal 6 karakter." }, 400)
      }
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      })
      if (error || !data.user) throw error ?? new Error("Gagal membuat user.")
      const { error: staffError } = await admin.from("staff").insert({
        user_id: data.user.id,
        email,
        role,
      })
      if (staffError) {
        await admin.auth.admin.deleteUser(data.user.id)
        throw staffError
      }
      return json({ ok: true })
    }

    if (action === "update-role") {
      const userId = String(body.user_id ?? "")
      const role = (body.role === "owner" ? "owner" : "kasir") as Role
      if (userId === authData.user.id && role !== "owner") {
        return json({ error: "Owner tidak bisa menurunkan role dirinya sendiri." }, 400)
      }
      const { error } = await admin.from("staff").update({ role }).eq("user_id", userId)
      if (error) throw error
      return json({ ok: true })
    }

    if (action === "delete") {
      const userId = String(body.user_id ?? "")
      if (userId === authData.user.id) {
        return json({ error: "Owner tidak bisa menghapus akun sendiri." }, 400)
      }
      const { error: staffError } = await admin.from("staff").delete().eq("user_id", userId)
      if (staffError) throw staffError
      const { error } = await admin.auth.admin.deleteUser(userId)
      if (error) throw error
      return json({ ok: true })
    }

    return json({ error: "Aksi tidak dikenali." }, 400)
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal mengelola user."
    return json({ error: message }, 400)
  }
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  })
}
