import { LOGO_PNG_BASE64 } from "./logo-png";
import { sendMail } from "./index";

// Mail programs ignore most CSS, so the mail is built from tables with inline styles. The
// colors are the default design ("Legende og farverig", see src/lib/designs.ts) written out
// as fixed values: a mail cannot use the --ds-* variables.
const colors = {
  page: "#ffe9a8",
  card: "#ffffff",
  ink: "#1a1a1a",
  muted: "#5a5a5a",
  accent: "#ff5a5f",
  onAccent: "#ffffff",
};
const font = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

export type BrandedMail = {
  to: string;
  subject: string;
  heading: string;
  // One string per paragraph. Plain text: it is escaped for the HTML version.
  paragraphs: string[];
  button?: { label: string; url: string };
  // Small print under the button, like "ignore this mail if it was not you"
  small?: string;
};

// Text from outside (a venue name, an e-mail address) must never become HTML
function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderText(mail: BrandedMail) {
  const parts = [mail.heading, ...mail.paragraphs];
  if (mail.button) parts.push(`${mail.button.label}:\n${mail.button.url}`);
  if (mail.small) parts.push(mail.small);
  parts.push("Tablefly Quiz – pubquiz til caféer og barer");
  return parts.join("\n\n");
}

function renderHtml(mail: BrandedMail) {
  const paragraphs = mail.paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:${colors.ink};">${escapeHtml(p)}</p>`,
    )
    .join("");

  const button = mail.button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 20px;"><tr><td style="border-radius:14px;background:${colors.accent};border:2px solid ${colors.ink};"><a href="${escapeHtml(mail.button.url)}" style="display:inline-block;padding:14px 28px;font-family:${font};font-size:18px;font-weight:700;line-height:1.2;color:${colors.onAccent};text-decoration:none;border-radius:12px;">${escapeHtml(mail.button.label)}</a></td></tr></table>
      <p style="margin:0 0 20px;font-size:13px;line-height:1.5;color:${colors.muted};">Virker knappen ikke? Kopiér dette link ind i din browser:<br><a href="${escapeHtml(mail.button.url)}" style="color:${colors.muted};word-break:break-all;">${escapeHtml(mail.button.url)}</a></p>`
    : "";

  const small = mail.small
    ? `<p style="margin:0;padding-top:16px;border-top:1px solid #e8e0c8;font-size:13px;line-height:1.5;color:${colors.muted};">${escapeHtml(mail.small)}</p>`
    : "";

  return `<!DOCTYPE html>
<html lang="da">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>${escapeHtml(mail.subject)}</title>
</head>
<body style="margin:0;padding:0;background:${colors.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(mail.heading)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${colors.page};">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px;">
    <tr><td style="padding:0 0 20px;font-family:${font};">
      <table role="presentation" cellpadding="0" cellspacing="0"><tr>
        <td style="padding-right:10px;"><img src="cid:tablefly-logo" width="40" height="40" alt="" style="display:block;border:0;"></td>
        <td style="font-family:${font};font-size:20px;font-weight:700;color:${colors.ink};">Tablefly <span style="color:${colors.accent};">Quiz</span></td>
      </tr></table>
    </td></tr>
    <tr><td style="padding:0 6px 6px 0;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${colors.card};border:2px solid ${colors.ink};border-radius:22px;box-shadow:6px 6px 0 ${colors.ink};">
        <tr><td style="padding:36px 32px;font-family:${font};color:${colors.ink};">
          <h1 style="margin:0 0 20px;font-size:26px;line-height:1.25;font-weight:800;color:${colors.ink};">${escapeHtml(mail.heading)}</h1>
          ${paragraphs}
          ${button}
          ${small}
        </td></tr>
      </table>
    </td></tr>
    <tr><td style="padding:24px 6px 0;font-family:${font};font-size:12px;line-height:1.5;color:${colors.muted};text-align:center;">Tablefly Quiz – pubquiz til caféer og barer</td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

export async function sendBrandedMail(mail: BrandedMail) {
  await sendMail({
    to: mail.to,
    subject: mail.subject,
    text: renderText(mail),
    html: renderHtml(mail),
    // Inline in the mail itself, so it shows without the reader loading anything from a server
    attachments: [
      {
        filename: "tablefly-quiz.png",
        content: LOGO_PNG_BASE64,
        encoding: "base64",
        cid: "tablefly-logo",
        contentDisposition: "inline",
      },
    ],
  });
}
