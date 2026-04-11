import type { NextRequest } from "next/server";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type WebhookTable = "profiles" | "conversations" | "messages" | "reviews";

interface WebhookPayload {
  type: "INSERT" | "UPDATE" | "DELETE";
  table: WebhookTable;
  record: Record<string, unknown>;
  schema?: string;
  old_record?: Record<string, unknown>;
}

interface ForwardResult {
  success: boolean;
  status?: number;
  error?: string;
}

// ---------------------------------------------------------------------------
// Table → n8n webhook path mapping
// ---------------------------------------------------------------------------

const TABLE_WEBHOOK_MAP: Record<WebhookTable, string> = {
  profiles: "/webhook/levelup-welcome",
  conversations: "/webhook/levelup-new-call",
  messages: "/webhook/levelup-new-message",
  reviews: "/webhook/levelup-new-review",
};

const VALID_TABLES = new Set<string>(Object.keys(TABLE_WEBHOOK_MAP));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function isValidTable(table: string): table is WebhookTable {
  return VALID_TABLES.has(table);
}

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.SUPABASE_WEBHOOK_SECRET;
  if (!secret) {
    console.error("[supabase-webhook] SUPABASE_WEBHOOK_SECRET is not set");
    return false;
  }
  const headerValue = request.headers.get("x-supabase-webhook-secret");
  return headerValue === secret;
}

async function forwardToN8n(
  webhookPath: string,
  payload: WebhookPayload,
): Promise<ForwardResult> {
  const n8nBaseUrl = process.env.N8N_PUBLIC_URL;

  if (!n8nBaseUrl) {
    return { success: false, error: "N8N_PUBLIC_URL is not configured" };
  }

  const targetUrl = `${n8nBaseUrl.replace(/\/+$/, "")}${webhookPath}`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(targetUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.error(
        `[supabase-webhook] n8n responded with ${response.status} for ${webhookPath}`,
      );
      return { success: false, status: response.status, error: `n8n returned ${response.status}` };
    }

    return { success: true, status: response.status };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error(
      `[supabase-webhook] Failed to forward to n8n at ${targetUrl}: ${message}`,
    );
    return { success: false, error: message };
  }
}

// ---------------------------------------------------------------------------
// Route handler
// ---------------------------------------------------------------------------

/**
 * POST /api/webhooks/supabase
 *
 * Receives webhook POSTs from Supabase pg_net triggers and forwards them
 * to the appropriate n8n webhook endpoint.
 *
 * Expected payload:
 * {
 *   type: "INSERT",
 *   table: "conversations" | "messages" | "reviews",
 *   record: { ... }
 * }
 *
 * Security: validated via `x-supabase-webhook-secret` header.
 */
export async function POST(request: NextRequest) {
  // 1. Validate secret
  if (!isAuthorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 2. Parse body
  const body: unknown = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const payload = body as Partial<WebhookPayload>;

  // 3. Validate required fields
  if (!payload.table || !payload.type || !payload.record) {
    return Response.json(
      { error: "Missing required fields: type, table, record" },
      { status: 400 },
    );
  }

  if (!isValidTable(payload.table)) {
    return Response.json(
      { error: `Unknown table: ${payload.table}. Expected: ${Array.from(VALID_TABLES).join(", ")}` },
      { status: 400 },
    );
  }

  // 4. Determine target webhook path
  const webhookPath = TABLE_WEBHOOK_MAP[payload.table];

  // 5. Forward to n8n
  const result = await forwardToN8n(webhookPath, payload as WebhookPayload);

  if (!result.success) {
    // Log but return 200 to Supabase so it doesn't retry endlessly
    console.error(
      `[supabase-webhook] Forward failed for table=${payload.table}: ${result.error}`,
    );
    return Response.json(
      { forwarded: false, error: result.error },
      { status: 502 },
    );
  }

  return Response.json({ forwarded: true, table: payload.table, n8nStatus: result.status });
}
