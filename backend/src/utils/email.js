import nodemailer from 'nodemailer';

export async function sendTicketEmail(to, subject, text) {
  // If SMTP env is missing, do nothing (dev mode)
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return;
  }
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: false,
    auth: { user: SMTP_USER, pass: SMTP_PASS }
  });
  await transporter.sendMail({
    from: EMAIL_FROM || 'no-reply@algocare.local',
    to,
    subject,
    text
  });
}

