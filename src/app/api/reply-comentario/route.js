export const runtime = 'nodejs';
import nodemailer from 'nodemailer';

const {
  SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS,
  MAIL_FROM_EMAIL, MAIL_FROM_NAME,
} = process.env;

const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: Number(SMTP_PORT || 587),
  secure: String(SMTP_SECURE).toLowerCase() === 'true', 
  auth: { user: SMTP_USER, pass: SMTP_PASS },
});

export async function POST(req) {
  try {
    const { to, nombre, subject, message, radicado } = await req.json();
    if (!to) return Response.json({ ok:false, error:'Falta "to"' }, { status:400 });
    if (!subject || !message) return Response.json({ ok:false, error:'Asunto y mensaje son requeridos' }, { status:400 });

    const html = `
      <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto;line-height:1.5">
        <p>Hola ${nombre ? `<b>${nombre}</b>` : '—'},</p>
        <p>${message.replace(/\n/g,'<br/>')}</p>
        <hr/>
        <p style="color:#555">Radicado: <b>${radicado || '-'}</b></p>
        <p>Equipo Hachiko</p>
      </div>`;

    const info = await transporter.sendMail({
      from: `${MAIL_FROM_NAME || 'Hachiko'} <${MAIL_FROM_EMAIL}>`,
      to,
      subject,
      html,
    });

    return Response.json({ ok: true, id: info?.messageId || null });
  } catch (e) {
    console.error('reply-comentario:', e);
    return Response.json({ ok:false, error: e?.message || 'Error interno' }, { status:500 });
  }
}
