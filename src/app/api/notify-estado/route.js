export const runtime = 'nodejs'; // Fuerza runtime Node (no Edge)

import nodemailer from 'nodemailer';

// Lee envs una sola vez
const {
  SMTP_HOST,
  SMTP_PORT,
  SMTP_SECURE,
  SMTP_USER,
  SMTP_PASS,
  MAIL_FROM_EMAIL,
  MAIL_FROM_NAME,
} = process.env;

// Transporter global (reutilizable)
const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: Number(SMTP_PORT || 587),
  secure: String(SMTP_SECURE).toLowerCase() === 'true', // true para 465
  auth: SMTP_USER && SMTP_PASS ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
});

export async function GET() {
  try {
    await transporter.verify();
    return Response.json({ ok: true, ready: true, from: `${MAIL_FROM_NAME || ''} <${MAIL_FROM_EMAIL || ''}>` });
  } catch (e) {
    return Response.json({ ok: false, error: e?.message || 'verify failed' }, { status: 500 });
  }
}

function escapeHtml(s = '') {
  return String(s).replace(/[&<>"']/g, (m) => (
    { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[m]
  ));
}

function renderTemplate(nombre = '', estado = 'activo') {
  const e = String(estado).toLowerCase().trim();
  const activada = e === 'activo';
  const title = activada ? 'activada' : 'desactivada';

  return `
    <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto;line-height:1.5">
      <h2>Hola ${escapeHtml(nombre)}</h2>
      <p>Tu cuenta en <b>Hachiko</b> fue <b>${title}</b>.</p>
      <p>${
        activada
          ? 'Ya puedes iniciar sesión y usar la plataforma.'
          : 'Si crees que es un error, contáctanos para revisar tu caso.'
      }</p>
      <p style="color:#666;font-size:12px">Este mensaje se generó automáticamente.</p>
    </div>`;
}

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const to = body?.to;
    const nombre = body?.nombre || '';
    const estado = String(body?.estado || '').toLowerCase().trim();

    if (!to) {
      return Response.json({ ok: false, error: 'Falta "to"' }, { status: 400 });
    }
    if (!['activo', 'inactivo'].includes(estado)) {
      return Response.json({ ok: false, error: 'Estado inválido' }, { status: 400 });
    }
    if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !MAIL_FROM_EMAIL) {
      return Response.json({ ok: false, error: 'Config SMTP incompleta' }, { status: 500 });
    }

    const subject = estado === 'activo' ? 'Tu cuenta ha sido activada' : 'Tu cuenta ha sido desactivada';

    const info = await transporter.sendMail({
      from: `${MAIL_FROM_NAME || 'Hachiko'} <${MAIL_FROM_EMAIL}>`,
      to, // puede ser string o array
      subject,
      html: renderTemplate(nombre, estado),
    });

    // info.messageId útil para logs/depuración
    return Response.json({ ok: true, id: info?.messageId || null });
  } catch (err) {
    console.error('notify-estado error:', err);
    return Response.json({ ok: false, error: err?.message || 'Error interno' }, { status: 500 });
  }
}
