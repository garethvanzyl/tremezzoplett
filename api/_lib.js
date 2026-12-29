const JSON_HEADERS = {
  "cache-control": "no-store",
  "content-type": "application/json; charset=utf-8",
};

function json(res, statusCode, payload) {
  res.writeHead(statusCode, JSON_HEADERS);
  res.end(JSON.stringify(payload));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1024 * 64) {
        reject(new Error("Request body too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

function requireEnv(name) {
  const value = cleanEnv(process.env[name]);
  if (!value) throw new Error(`Missing ${name}`);
  return value;
}

function cleanEnv(value) {
  const text = String(value || "").trim();
  if ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'"))) {
    return text.slice(1, -1).trim();
  }
  return text;
}

function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded) return forwarded.split(",")[0].trim();
  return req.socket?.remoteAddress || "";
}

function sanitizeText(value, maxLength) {
  return String(value || "").trim().slice(0, maxLength);
}

function isIsoDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || ""));
}

function dateRangeIsValid(startDate, endDate) {
  if (!isIsoDate(startDate) || !isIsoDate(endDate)) return false;
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  return Number.isFinite(start.valueOf()) && Number.isFinite(end.valueOf()) &&
    start.toISOString().slice(0, 10) === startDate && end.toISOString().slice(0, 10) === endDate && start <= end;
}

async function supabaseFetch(path, options = {}) {
  const baseUrl = requireEnv("SUPABASE_URL").replace(/\/$/, "");
  const key = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
  const response = await fetch(`${baseUrl}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: key,
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
      ...(options.headers || {}),
    },
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    const message = data?.message || data?.hint || response.statusText;
    throw new Error(`Supabase ${response.status}: ${message}`);
  }
  return data;
}

async function verifyTurnstile(token, ip) {
  const secret = requireEnv("TURNSTILE_SECRET_KEY");
  if (typeof token !== "string" || !token || token.length > 2048) return { ok: false };

  const params = new URLSearchParams();
  params.set("secret", secret);
  params.set("response", token);
  if (ip) params.set("remoteip", ip);

  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: params,
  });
  const result = await response.json();
  const allowedHosts = (cleanEnv(process.env.TURNSTILE_ALLOWED_HOSTNAMES) || "tremezzoplett.co.za,www.tremezzoplett.co.za").split(",").map(host => host.trim().toLowerCase());
  return { ok: response.ok && result.success === true && allowedHosts.includes(String(result.hostname || "").toLowerCase()) && result.action === "booking" };
}

async function sendEmail({ subject, html, replyTo }) {
  const apiKey = requireEnv("RESEND_API_KEY");
  const from = requireEnv("BOOKING_EMAIL_FROM");
  const to = cleanEnv(process.env.BOOKING_EMAIL_TO) || "bookings@tremezzoplett.co.za";
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from,
      to,
      reply_to: replyTo,
      subject,
      html,
    }),
  });
  const data = await response.json();
  if (!response.ok || !data?.id) throw new Error(data?.message || "Email failed");
  return data;
}

function adminAuthorized(req) {
  const password = cleanEnv(process.env.ADMIN_PASSWORD);
  if (!password) return false;
  return String(req.headers["x-admin-password"] || "").trim() === password;
}

module.exports = {
  adminAuthorized,
  cleanEnv,
  dateRangeIsValid,
  getClientIp,
  isEmail,
  isIsoDate,
  json,
  requireEnv,
  readJson,
  sanitizeText,
  sendEmail,
  supabaseFetch,
  verifyTurnstile,
};

