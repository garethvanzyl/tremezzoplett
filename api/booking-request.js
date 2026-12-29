const {
  dateRangeIsValid,
  getClientIp,
  isEmail,
  json,
  readJson,
  requireEnv,
  sanitizeText,
  sendEmail,
  supabaseFetch,
  verifyTurnstile,
} = require("./_lib");

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return json(res, 405, { error: "Method not allowed" });
  }

  try {
    const body = await readJson(req);
    if (body.company) {
      return json(res, 400, { error: "Your request could not be verified. Please reload the page and try again." });
    }

    const arrivalDate = sanitizeText(body.arrivalDate, 10);
    const departureDate = sanitizeText(body.departureDate, 10);
    const firstName = sanitizeText(body.firstName, 80);
    const lastName = sanitizeText(body.lastName, 80);
    const country = sanitizeText(body.country, 100);
    const name = `${firstName} ${lastName}`.trim();
    const phone = sanitizeText(body.phone, 60);
    const email = sanitizeText(body.email, 180).toLowerCase();
    const guests = Number(body.guests);
    const message = sanitizeText(body.message, 2000);

    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
    const value = type => parts.find(part => part.type === type).value;
    const today = `${value("year")}-${value("month")}-${value("day")}`;
    if (!dateRangeIsValid(arrivalDate, departureDate) || arrivalDate < today || departureDate <= arrivalDate) {
      return json(res, 400, { error: "Please choose valid arrival and departure dates." });
    }
    if (!firstName || !lastName || !country || !phone || !isEmail(email) || !Number.isInteger(guests) || guests < 1 || guests > 10) {
      return json(res, 400, { error: "Please complete your first name, surname, country, phone, email and number of guests." });
    }

    const ip = getClientIp(req);
    const turnstile = await verifyTurnstile(body.turnstileToken, ip);
    if (!turnstile.ok) {
      return json(res, 400, { error: "Please complete the anti-spam check and try again." });
    }

    // Refuse to accept new enquiries if delivery configuration is incomplete.
    requireEnv("RESEND_API_KEY");
    requireEnv("BOOKING_EMAIL_FROM");

    const overlaps = await supabaseFetch(
      `blocked_dates?select=id&start_date=lte.${departureDate}&end_date=gte.${arrivalDate}&limit=1`
    );
    if (overlaps.length) {
      return json(res, 409, { error: "Those dates are already unavailable. Please choose another stay." });
    }

    const inserted = await supabaseFetch("booking_requests", {
      method: "POST",
      headers: { prefer: "return=representation" },
      body: JSON.stringify({
        arrival_date: arrivalDate,
        departure_date: departureDate,
        name,
        first_name: firstName,
        last_name: lastName,
        country,
        phone,
        email,
        guests,
        message,
        user_agent: sanitizeText(req.headers["user-agent"], 500),
        source: "website",
      }),
    });

    const subject = `Tremezzo booking request: ${arrivalDate} to ${departureDate}`;
    const html = `
      <h2>New Tremezzo Plett booking request</h2>
      <p><strong>Dates:</strong> ${escapeHtml(arrivalDate)} to ${escapeHtml(departureDate)}</p>
      <p><strong>First name:</strong> ${escapeHtml(firstName)}</p>
      <p><strong>Surname:</strong> ${escapeHtml(lastName)}</p>
      <p><strong>Country:</strong> ${escapeHtml(country)}</p>
      <p><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p><strong>Phone:</strong> ${escapeHtml(phone)}</p>
      <p><strong>Guests:</strong> ${escapeHtml(guests)}</p>
      <p><strong>Message:</strong></p>
      <p>${escapeHtml(message || "No message provided.").replaceAll("\n", "<br>")}</p>
    `;
    try {
      await sendEmail({ subject, html, replyTo: email });
    } catch (error) {
      console.error("booking_email_error", error.message);
      if (inserted?.[0]?.id) {
        try {
          await supabaseFetch(`booking_requests?id=eq.${inserted[0].id}`, { method: "PATCH", body: JSON.stringify({ status: "email_failed" }) });
        } catch (statusError) {
          console.error("booking_request_status_error", statusError.message);
        }
      }
      return json(res, 502, { error: "Your enquiry was saved, but its email could not be sent. Please email bookings@tremezzoplett.co.za directly." });
    }

    return json(res, 200, {
      ok: true,
      requestId: inserted?.[0]?.id,
      message: "Thank you for your message! We will respond within 24 hours.",
    });
  } catch (error) {
    console.error("booking_request_error", error.message);
    const setupRequired = error.message && error.message.startsWith("Missing ");
    return json(res, setupRequired ? 503 : 500, {
      error: setupRequired
        ? "The booking backend is not configured yet. Please contact the host directly."
        : "Could not send the booking request. Please try again shortly.",
    });
  }
};

