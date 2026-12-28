import nodemailer from "nodemailer";
import type { Attachment } from "nodemailer/lib/mailer";

// All settings come from environment variables, so nothing secret is in the code
function createTransport() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT);
  if (!host || !port) throw new Error("SMTP_HOST and SMTP_PORT must be set");

  const user = process.env.SMTP_USER;
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: user ? { user, pass: process.env.SMTP_PASSWORD } : undefined,
  });
}

export async function sendMail(input: {
  to: string;
  subject: string;
  text: string;
  html?: string;
  attachments?: Attachment[];
}) {
  await createTransport().sendMail({ from: process.env.MAIL_FROM, ...input });
}
