import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const BARANGAY_CODE_MAP: Record<string, string> = {
  MERCEDES: "Brgy. Mercedes",
  BUNUANAN: "Brgy. Bunuanan",
  GUINSORNGAN: "Brgy. Guinsorngan",
  CASANTOLAN: "Brgy. Casantolan",
  BRGY9: "Brgy. 9 (Poblacion)",
  BRGY13: "Brgy. 13",
  SANANDRES: "Brgy. San Andres",
  MAULONG: "Brgy. Maulong",
  CANLAPWAS: "Brgy. Canlapwas",
  MUNOZ: "Brgy. Muñoz",
  SILANGA: "Brgy. Silanga",
  PAYAO: "Brgy. Payao",
  SANPABLO: "Brgy. San Pablo",
  PANGDAN: "Brgy. Pangdan",
  LAGUNDI: "Brgy. Lagundi",
  IGUID: "Brgy. Iguid",
  PUPUA: "Brgy. Pupua",
  SALUG: "Brgy. Salug",
  BRGY1: "Brgy. 1 (Poblacion)",
  BRGY4: "Brgy. 4 (Poblacion)",
  BRGY7: "Brgy. 7 (Poblacion)",
  SANVICENTE: "Brgy. San Vicente",
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json",
    },
  });
}

function expandPurok(token: string) {
  const upper = String(token || "P1").trim().toUpperCase();
  const match = upper.match(/^P(\d+[A-Z]?)$/);
  return match ? `Purok ${match[1]}` : upper;
}

type ParsedSms =
  | { type: "req"; barangay: string; purok: string; accessType: "roadside" | "interior"; severity: "low_pressure" | "dry_24h" | "dry_3d" }
  | { type: "tank"; tankId: string; level: "full" | "half" | "empty"; pin: string }
  | { type: "leak"; barangay: string; severity: "minor_drip" | "burst_pipe" | "illegal_booster"; landmark: string };

function parseSms(rawText: string): { ok: true; parsed: ParsedSms } | { ok: false; error: string } {
  const clean = String(rawText || "").trim().replace(/\s+/g, " ");
  if (!clean) return { ok: false, error: "Empty SMS body." };
  const parts = clean.split(" ");
  if (parts[0].toUpperCase() !== "TUBIG" || parts.length < 4) {
    return { ok: false, error: "SMS must start with 'TUBIG REQ', 'TUBIG TANK', or 'TUBIG LEAK'." };
  }

  const cmd = parts[1].toUpperCase();
  if (cmd === "REQ") {
    if (parts.length < 6) {
      return { ok: false, error: "Format: TUBIG REQ <BRGY> <PUROK> <ROADSIDE|INTERIOR> <LOW|DRY24H|DRY3D>" };
    }
    const barangay = BARANGAY_CODE_MAP[parts[2].toUpperCase()];
    if (!barangay) return { ok: false, error: `Unknown barangay code: ${parts[2]}` };
    const purok = expandPurok(parts[3]);
    const accessTok = parts[4].toUpperCase();
    const accessType = accessTok === "INTERIOR" ? "interior" : accessTok === "ROADSIDE" ? "roadside" : null;
    if (!accessType) return { ok: false, error: `Invalid access type: ${parts[4]}` };
    const sevTok = parts[5].toUpperCase();
    const sevMap: Record<string, "low_pressure" | "dry_24h" | "dry_3d"> = {
      LOW: "low_pressure",
      DRY24H: "dry_24h",
      DRY3D: "dry_3d",
    };
    const severity = sevMap[sevTok];
    if (!severity) return { ok: false, error: `Invalid severity: ${parts[5]}` };
    return { ok: true, parsed: { type: "req", barangay, purok, accessType, severity } };
  }

  if (cmd === "TANK") {
    if (parts.length < 5) {
      return { ok: false, error: "Format: TUBIG TANK <TANK_ID> <FULL|HALF|EMPTY> PIN<4DIGITS>" };
    }
    const tankId = parts[2].toUpperCase();
    const lvlTok = parts[3].toUpperCase();
    const levelMap: Record<string, "full" | "half" | "empty"> = {
      FULL: "full",
      HALF: "half",
      EMPTY: "empty",
    };
    const level = levelMap[lvlTok];
    if (!level) return { ok: false, error: `Invalid tank level: ${parts[3]}` };
    const pinMatch = parts[4].toUpperCase().match(/^PIN(\d{4})$/);
    if (!pinMatch) return { ok: false, error: "PIN token must look like PIN0000 (4 digits)." };
    return { ok: true, parsed: { type: "tank", tankId, level, pin: pinMatch[1] } };
  }

  if (cmd === "LEAK") {
    if (parts.length < 5) {
      return { ok: false, error: "Format: TUBIG LEAK <BRGY> <MINOR|BURST|BOOSTER> <LANDMARK>" };
    }
    const barangay = BARANGAY_CODE_MAP[parts[2].toUpperCase()];
    if (!barangay) return { ok: false, error: `Unknown barangay code: ${parts[2]}` };
    const sevTok = parts[3].toUpperCase();
    const sevMap: Record<string, "minor_drip" | "burst_pipe" | "illegal_booster"> = {
      MINOR: "minor_drip",
      BURST: "burst_pipe",
      BOOSTER: "illegal_booster",
    };
    const severity = sevMap[sevTok];
    if (!severity) return { ok: false, error: `Invalid leak severity: ${parts[3]}` };
    const landmark = parts.slice(4).join(" ").trim().slice(0, 90);
    return { ok: true, parsed: { type: "leak", barangay, severity, landmark } };
  }

  return { ok: false, error: `Unknown SMS command: ${cmd}` };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Use POST with JSON { body, from?, dry_run? }." }, 405);
  }

  let bodyText = "";
  let from = "";
  let dryRun = false;

  const contentType = req.headers.get("content-type") || "";
  try {
    if (contentType.includes("application/x-www-form-urlencoded")) {
      const form = await req.formData();
      bodyText = String(form.get("Body") || form.get("body") || "");
      from = String(form.get("From") || form.get("from") || "");
      dryRun = String(form.get("dry_run") || "") === "true";
    } else {
      const json = await req.json();
      bodyText = String(json.body || json.Body || json.message || "");
      from = String(json.from || json.From || "");
      dryRun = Boolean(json.dry_run);
    }
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request payload." }, 400);
  }

  const parseRes = parseSms(bodyText);
  if (!parseRes.ok) {
    return jsonResponse({ ok: false, error: parseRes.error }, 400);
  }

  const parsed = parseRes.parsed;
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_ANON_KEY") || "";
  if (!supabaseUrl || !serviceKey) {
    return jsonResponse({ ok: false, error: "Supabase runtime env missing." }, 500);
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Load current shared state row
  const { data: row, error: fetchErr } = await supabase
    .from("water_app_state")
    .select("payload")
    .eq("id", "catbalogan-main")
    .maybeSingle();

  if (fetchErr || !row?.payload) {
    return jsonResponse({ ok: false, error: "Could not read water_app_state row." }, 500);
  }

  const payload = structuredClone(row.payload);
  const nowIso = new Date().toISOString();

  if (parsed.type === "tank") {
    const tanks = Array.isArray(payload.tanks) ? payload.tanks : [];
    const tankIdx = tanks.findIndex((t: { id?: string }) => String(t.id || "").toUpperCase() === parsed.tankId);
    if (tankIdx < 0) {
      return jsonResponse({ ok: false, error: `Unknown tank ID: ${parsed.tankId}` }, 404);
    }
    const tank = tanks[tankIdx];
    const { data: pinOk, error: pinErr } = await supabase.rpc("verify_official_pin", {
      p_role: "barangay",
      p_barangay: String(tank.barangay || ""),
      p_pin: parsed.pin,
    });
    if (pinErr || !pinOk) {
      return jsonResponse({ ok: false, error: "Invalid Barangay Official PIN." }, 403);
    }

    if (dryRun) {
      return jsonResponse({ ok: true, dry_run: true, action: "tank_update", parsed, pinVerified: true });
    }

    tanks[tankIdx] = {
      ...tank,
      level: parsed.level,
      lastUpdated: nowIso,
      updatedBy: from ? `SMS (${from.slice(-4)})` : "SMS Gateway",
      syncState: "synced",
    };
    payload.tanks = tanks;
    payload.lastSyncedAt = nowIso;
    payload._syncClientId = "sms-gateway-edge";
    payload._syncUpdatedAt = nowIso;

    const { error: saveErr } = await supabase
      .from("water_app_state")
      .upsert({ id: "catbalogan-main", payload, updated_at: nowIso }, { onConflict: "id" });

    if (saveErr) return jsonResponse({ ok: false, error: "Failed to persist tank update." }, 500);
    return jsonResponse({
      ok: true,
      action: "tank_update",
      summary: `Tank ${parsed.tankId} updated to ${parsed.level.toUpperCase()} via SMS.`,
    });
  }

  if (dryRun) {
    return jsonResponse({ ok: true, dry_run: true, action: parsed.type, parsed });
  }

  if (parsed.type === "req") {
    const requests = Array.isArray(payload.requests) ? payload.requests : [];
    const existingIdx = requests.findIndex(
      (r: { barangay?: string; purok?: string }) =>
        String(r.barangay || "").toLowerCase() === parsed.barangay.toLowerCase() &&
        String(r.purok || "").toLowerCase() === parsed.purok.toLowerCase()
    );
    if (existingIdx >= 0) {
      const existing = requests[existingIdx];
      requests[existingIdx] = {
        ...existing,
        accessType: parsed.accessType,
        severity: parsed.severity,
        pingCount: Number(existing.pingCount || 1) + 1,
        reportedAt: nowIso,
        syncState: "synced",
      };
    } else {
      requests.unshift({
        id: `sms-req-${Date.now()}`,
        barangay: parsed.barangay,
        purok: parsed.purok,
        accessType: parsed.accessType,
        severity: parsed.severity,
        isPiped: false,
        verified: false,
        pingCount: 1,
        reportedAt: nowIso,
        lastDeliveredAt: null,
        assignedTruckId: null,
        syncState: "synced",
      });
    }
    payload.requests = requests;
  } else if (parsed.type === "leak") {
    const tickets = Array.isArray(payload.tickets) ? payload.tickets : [];
    let maxNum = 1042;
    for (const item of tickets) {
      const m = String(item.id || "").match(/(\d+)$/);
      if (m) maxNum = Math.max(maxNum, Number(m[1]));
    }
    const ticketId = `CAT-${maxNum + 1}`;
    tickets.unshift({
      id: ticketId,
      type: "leak",
      status: "open",
      barangay: parsed.barangay,
      landmark: parsed.landmark,
      severity: parsed.severity,
      message: `Reported via SMS${from ? ` (...${from.slice(-4)})` : ""}: ${parsed.landmark}`,
      createdAt: nowIso,
      updatedAt: nowIso,
      syncState: "synced",
    });
    payload.tickets = tickets;
  }

  payload.lastSyncedAt = nowIso;
  payload._syncClientId = "sms-gateway-edge";
  payload._syncUpdatedAt = nowIso;

  const { error: saveErr } = await supabase
    .from("water_app_state")
    .upsert({ id: "catbalogan-main", payload, updated_at: nowIso }, { onConflict: "id" });

  if (saveErr) return jsonResponse({ ok: false, error: "Failed to persist SMS update." }, 500);
  return jsonResponse({
    ok: true,
    action: parsed.type,
    summary: `SMS ${parsed.type.toUpperCase()} ingested live for ${parsed.barangay}.`,
  });
});
