import "server-only";

import nodemailer from "nodemailer";

export async function sendEmail(to: string, subject: string, text: string) {
  const host = process.env.MAIL_HOST;
  const user = process.env.MAIL_USER;
  const pass = process.env.MAIL_PASS;
  const from = process.env.AUTH_EMAIL_FROM || user;
  const port = Number(process.env.MAIL_PORT || 587);

  if (!host || !user || !pass || !from) {
    throw new Error("Email delivery is not configured. Set MAIL_HOST, MAIL_USER, MAIL_PASS, and AUTH_EMAIL_FROM.");
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("MAIL_PORT must be a valid TCP port.");
  }

  try {
    const transport = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: port !== 465,
      auth: { user, pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
    await transport.sendMail({ from, to, subject, text });
  } catch {
    throw new Error("The email provider could not send the message. Check the SMTP settings and try again.");
  }
}
