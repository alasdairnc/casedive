// /api/user-data.js — Vercel Serverless Function
// Cloud sync of bookmarks, history, and scenarios per authenticated user

import {
  applyStandardApiHeaders,
  handleOptionsAndMethod,
  isPlainObject,
  respondRateLimit,
  validateJsonRequest,
} from "./_apiCommon.js";
import { checkRateLimit, getClientIp, rateLimitHeaders } from "./_rateLimit.js";
import {
  getAuthedUser,
  getBearerToken,
  getServiceClient,
} from "./_subscription.js";
import { logValidationError } from "./_logging.js";

// Cloud sync fires on every bookmark and every search, and it makes no AI or
// CanLII call, so it gets a far higher ceiling than the hourly analyze bucket.
// It used to share that 5/hour IP-keyed default, which meant a logged-in user's
// sixth action in an hour silently stopped syncing. Keyed on the Supabase user
// id (never the IP) so a campus or library NAT can't exhaust it for strangers.
const USER_DATA_RATE_LIMIT_PER_HOUR = 120;

// Pre-auth abuse ceiling, keyed on IP, checked BEFORE the Supabase auth lookup
// so a client spraying invalid-but-present bearer tokens can't trigger an
// unbounded number of auth.getUser calls. Deliberately generous because a
// campus or library NAT shares it; the per-user bucket above is the real quota.
const USER_DATA_IP_RATE_LIMIT_PER_HOUR = 300;

const TABLE = {
  bookmarks: "user_bookmarks",
  history: "user_history",
  scenarios: "user_scenarios",
};

const MAX_ITEMS = {
  bookmarks: 200,
  history: 100,
  scenarios: 50,
};

const ORDER_COL = {
  bookmarks: "bookmarkedAt",
  history: "timestamp",
  scenarios: "savedAt",
};

export default async function handler(req, res) {
  applyStandardApiHeaders(
    req,
    res,
    "GET, POST, OPTIONS",
    "Content-Type, Authorization",
  );

  // Origin allowlist (403), preflight (200), method gate (405).
  if (handleOptionsAndMethod(req, res, ["GET", "POST"])) return;

  // Config guard — fail cleanly (not a crash) when Supabase isn't configured
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
    return res.status(503).json({ error: "Account sync is not available" });
  }

  // Auth — require a valid Bearer token. Requests without a token are
  // rejected before any network call; the Supabase check is timeout-guarded.
  const token = getBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  // IP-keyed pre-auth limiter (abuse ceiling only; headers are overwritten by
  // the per-user bucket below once auth succeeds).
  const ipResult = await checkRateLimit(getClientIp(req), "user-data-ip", {
    limit: USER_DATA_IP_RATE_LIMIT_PER_HOUR,
  });
  Object.entries(rateLimitHeaders(ipResult)).forEach(([k, v]) =>
    res.setHeader(k, v),
  );
  if (respondRateLimit(res, ipResult)) return;

  const user = await getAuthedUser(token);
  if (!user) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  // Rate limit — per user, with the sync-specific ceiling.
  const rlResult = await checkRateLimit(`user:${user.id}`, "user-data", {
    limit: USER_DATA_RATE_LIMIT_PER_HOUR,
  });
  const rlHdrs = rateLimitHeaders(rlResult);
  Object.entries(rlHdrs).forEach(([k, v]) => res.setHeader(k, v));
  if (respondRateLimit(res, rlResult)) return;

  // Service-role client (cached across invocations; bypasses RLS by design —
  // every query below is scoped to user.id explicitly).
  const supabase = await getServiceClient();
  if (!supabase) {
    return res.status(503).json({ error: "Account sync is not available" });
  }

  // POST — validate the JSON body before reading anything from it
  if (
    req.method === "POST" &&
    !validateJsonRequest(req, res, {
      requestId: "",
      endpoint: "user-data",
      maxBytes: 500_000,
      logValidationError,
    })
  ) {
    return;
  }

  // Type validation — prefer query param, fall back to body (POST sends type in body)
  const type =
    req.query?.type ?? (req.method === "POST" ? req.body.type : undefined);
  if (typeof type !== "string" || !Object.hasOwn(TABLE, type)) {
    return res.status(400).json({
      error: "Invalid type. Must be one of: bookmarks, history, scenarios",
    });
  }

  const table = TABLE[type];
  const maxItems = MAX_ITEMS[type];
  const orderCol = ORDER_COL[type];

  if (req.method === "GET") {
    // Twice the cap: if a save's cleanup failed (see POST below), the old and
    // new copies of the list are both stored until the next save, and reading
    // only maxItems rows would return half the list twice. The client merge
    // drops the duplicates and keeps at most maxItems.
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .eq("user_id", user.id)
      .order(orderCol, { ascending: false })
      .limit(maxItems * 2);

    if (error) {
      return res.status(500).json({ error: "Failed to fetch data" });
    }

    return res.status(200).json({ [type]: data ?? [] });
  }

  const { data: items } = req.body;
  if (!Array.isArray(items)) {
    return res.status(400).json({ error: "data must be an array" });
  }
  if (items.length > maxItems) {
    return res
      .status(400)
      .json({ error: `Maximum ${maxItems} items allowed for ${type}` });
  }
  if (!items.every(isPlainObject)) {
    return res.status(400).json({ error: "Each data item must be an object" });
  }

  // Build rows from an explicit field allowlist — never spread client data
  // into the DB row, which could overwrite user_id or inject unexpected columns.
  const rows = items.map((item) => {
    const base = { user_id: user.id };
    if (type === "bookmarks") {
      return {
        ...base,
        citation:
          typeof item.citation === "string" ? item.citation.slice(0, 500) : "",
        summary:
          typeof item.summary === "string" ? item.summary.slice(0, 2000) : "",
        type: typeof item.type === "string" ? item.type.slice(0, 50) : "",
        bookmarkedAt: Number.isFinite(item.bookmarkedAt)
          ? item.bookmarkedAt
          : Date.now(),
        verification: item.verification != null ? item.verification : null,
      };
    }
    if (type === "history") {
      return {
        ...base,
        query: typeof item.query === "string" ? item.query.slice(0, 1000) : "",
        filters:
          item.filters && typeof item.filters === "object" ? item.filters : {},
        resultCounts:
          item.resultCounts && typeof item.resultCounts === "object"
            ? item.resultCounts
            : {},
        timestamp: Number.isFinite(item.timestamp)
          ? item.timestamp
          : Date.now(),
      };
    }
    // scenarios
    return {
      ...base,
      name: typeof item.name === "string" ? item.name.slice(0, 200) : "",
      text: typeof item.text === "string" ? item.text.slice(0, 10000) : "",
      savedAt: Number.isFinite(item.savedAt) ? item.savedAt : Date.now(),
    };
  });

  // Replace semantics: the client POSTs the full desired array for this type.
  // An empty array clears the list.
  if (rows.length === 0) {
    const { error: clearError } = await supabase
      .from(table)
      .delete()
      .eq("user_id", user.id);
    if (clearError) {
      return res.status(500).json({ error: "Failed to save data" });
    }
    return res.status(200).json({ ok: true });
  }

  // Otherwise the new rows go in before the old ones come out, so a failed
  // save can't empty the list (it used to delete first). The cutoff is the
  // newest existing row's created_at, passed back exactly as read: it doesn't
  // depend on how the column default assigns times within one insert. If the
  // cleanup delete fails, both copies stay until the next save; GET reads
  // twice the cap and the client merge drops the duplicates.
  const { data: newest, error: readError } = await supabase
    .from(table)
    .select("created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1);
  if (readError) {
    return res.status(500).json({ error: "Failed to save data" });
  }

  const { error: insertError } = await supabase.from(table).insert(rows);
  if (insertError) {
    return res.status(500).json({ error: "Failed to save data" });
  }

  // `lte`, not `lt`: every row of the previous save came from one insert and
  // shares this timestamp, so `lt` would leave that whole list behind.
  const cutoff = newest?.[0]?.created_at;
  if (cutoff) {
    const { error: cleanupError } = await supabase
      .from(table)
      .delete()
      .eq("user_id", user.id)
      .lte("created_at", cutoff);
    if (cleanupError) {
      return res.status(500).json({ error: "Failed to save data" });
    }
  }

  return res.status(200).json({ ok: true });
}
