// Modular notification service for enquiry alerts.
// Currently supports: Resend (email). Adding WhatsApp/SMS later is a drop-in.
//
// Auto-detection: If RESEND_API_KEY is missing/empty at request time, the enquiry
// is stored with notification_status="skipped" and no crash occurs. As soon as
// the env var is set + service restarts, subsequent enquiries send email automatically.
//
// The admin dashboard can retry failed / skipped enquiries via
// POST /api/admin/enquiries/:id/retry-notify.

let _resendClient = null;
function getResendClient() {
  const key = process.env.RESEND_API_KEY;
  if (!key || !key.trim()) return null;
  if (_resendClient && _resendClient.__key === key) return _resendClient;
  try {
    // Lazy import so build/dev doesn't require the package until first use.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { Resend } = require('resend');
    const client = new Resend(key.trim());
    client.__key = key;
    _resendClient = client;
    return client;
  } catch (e) {
    console.error('[notify] Failed to init Resend client:', e.message);
    return null;
  }
}

export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim());
}

function money(n) { return n == null ? '' : String(n); }

function renderEnquiryEmail(e) {
  const items = e.items || [];
  const rowsHtml = items.map(i => `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb"><b>${escapeHtml(i.name)}</b><br><span style="color:#64748b;font-size:12px">${escapeHtml(i.company || '')} · ${escapeHtml(i.pack || '')} · ${escapeHtml(i.dosage_form || '')}</span></td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#0f766e;font-size:12px">${escapeHtml(i.firm || '')}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right"><b>×${money(i.qty || 1)}</b></td>
    </tr>`).join('');

  const rowsText = items.map(i => `  • ${i.name} (${i.company || ''}) — ${i.pack || ''} — Qty: ${i.qty || 1} — Supplied by ${i.firm || ''}`).join('\n');

  const html = `<!doctype html>
<html><body style="margin:0;background:#f8fafc;font-family:Inter,Segoe UI,Arial,sans-serif;color:#0f172a">
  <div style="max-width:640px;margin:24px auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden">
    <div style="background:linear-gradient(135deg,#14b8a6,#059669);padding:20px 24px;color:#fff">
      <div style="font-size:12px;letter-spacing:2px;opacity:.9">NEW B2B ENQUIRY</div>
      <div style="font-size:22px;font-weight:800;margin-top:4px">PRAKASH MEDS</div>
    </div>
    <div style="padding:20px 24px">
      <table style="width:100%;font-size:14px">
        <tr><td style="color:#64748b;padding:4px 0;width:40%">Contact Person</td><td><b>${escapeHtml(e.name)}</b></td></tr>
        <tr><td style="color:#64748b;padding:4px 0">Store / Hospital</td><td><b>${escapeHtml(e.store_name)}</b></td></tr>
        <tr><td style="color:#64748b;padding:4px 0">Mobile</td><td><a href="tel:${escapeHtml(e.mobile)}" style="color:#0f766e;text-decoration:none"><b>${escapeHtml(e.mobile)}</b></a></td></tr>
        <tr><td style="color:#64748b;padding:4px 0">City</td><td>${escapeHtml(e.city)}</td></tr>
        ${e.gst ? `<tr><td style="color:#64748b;padding:4px 0">GST</td><td>${escapeHtml(e.gst)}</td></tr>` : ''}
        ${e.remarks ? `<tr><td style="color:#64748b;padding:4px 0;vertical-align:top">Remarks</td><td style="font-style:italic;color:#475569">“${escapeHtml(e.remarks)}”</td></tr>` : ''}
        <tr><td style="color:#64748b;padding:4px 0">Received</td><td>${new Date(e.created_at || Date.now()).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</td></tr>
      </table>
      <div style="margin-top:20px;font-size:12px;color:#64748b;letter-spacing:1px;text-transform:uppercase">Products enquired (${items.length})</div>
      <table style="width:100%;margin-top:6px;border-collapse:collapse;font-size:14px">
        ${rowsHtml || '<tr><td style="color:#94a3b8">No items</td></tr>'}
      </table>
      <div style="margin-top:24px;padding-top:16px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b">
        Enquiry ID: <code>${escapeHtml(e.id)}</code>
      </div>
    </div>
  </div>
</body></html>`;

  const text = [
    'NEW B2B ENQUIRY — PRAKASH MEDS',
    '',
    `Contact: ${e.name}`,
    `Store: ${e.store_name}`,
    `Mobile: ${e.mobile}`,
    `City: ${e.city}`,
    e.gst ? `GST: ${e.gst}` : null,
    e.remarks ? `Remarks: ${e.remarks}` : null,
    `Received: ${new Date(e.created_at || Date.now()).toISOString()}`,
    '',
    `Products (${items.length}):`,
    rowsText,
    '',
    `Enquiry ID: ${e.id}`,
  ].filter(Boolean).join('\n');

  return { html, text };
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

/**
 * Sends an enquiry notification via Resend if configured.
 * Never throws; returns a status object that can be persisted alongside the enquiry.
 * @param {object} enquiry - persisted enquiry document
 * @returns {Promise<{status: 'sent'|'skipped'|'failed', provider?: string, error?: string, sent_at?: Date, message_id?: string}>}
 */
export async function sendEnquiryNotification(enquiry) {
  if (!isEmailConfigured()) {
    return { status: 'skipped', provider: 'resend', error: 'RESEND_API_KEY not set' };
  }
  const client = getResendClient();
  if (!client) {
    return { status: 'failed', provider: 'resend', error: 'Failed to init Resend client' };
  }
  const to = (process.env.NOTIFY_TO_EMAIL || '').trim() || 'Ankitkrgupta44@gmail.com';
  const from = (process.env.NOTIFY_FROM_EMAIL || '').trim() || 'PRAKASH MEDS <onboarding@resend.dev>';
  const { html, text } = renderEnquiryEmail(enquiry);
  const subject = `[Enquiry] ${enquiry.store_name} · ${enquiry.city} · ${(enquiry.items || []).length} products`;
  try {
    const result = await client.emails.send({
      from,
      to: [to],
      reply_to: undefined,
      subject,
      html,
      text,
    });
    if (result?.error) {
      return { status: 'failed', provider: 'resend', error: (result.error.message || JSON.stringify(result.error)) };
    }
    return { status: 'sent', provider: 'resend', message_id: result?.data?.id || null, sent_at: new Date() };
  } catch (e) {
    return { status: 'failed', provider: 'resend', error: e?.message || String(e) };
  }
}
