import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import nodemailer, { type Transporter } from "nodemailer";

import { env } from "../env";
import { logger } from "../lib/logger";

export type OutgoingMail = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

const smtpConfigured = Boolean(env.SMTP_URL || env.SMTP_HOST);

export const LOGO_CID = "opencart-logo";
const logoFile = fileURLToPath(
  new URL("../../../frontend/public/icon-512.png", import.meta.url)
);

function inlineLogo() {
  try {
    return {
      filename: "opencart-logo.png",
      content: readFileSync(logoFile),
      cid: LOGO_CID,
      contentDisposition: "inline" as const,
    };
  } catch (error) {
    logger.warn({ err: error, logoFile }, "email logo file is missing");
    return null;
  }
}

const mailLogo = inlineLogo();

function buildTransport(): Transporter {
  if (env.SMTP_URL) return nodemailer.createTransport(env.SMTP_URL);
  if (env.SMTP_HOST) {
    return nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT ?? 587,
      secure: env.SMTP_SECURE === "true",
      ...(env.SMTP_USER
        ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS ?? "" } }
        : {}),
    });
  }
  return nodemailer.createTransport({ jsonTransport: true });
}

export const mailTransport = buildTransport();

export async function sendMail(mail: OutgoingMail) {
  try {
    const info = await mailTransport.sendMail({
      from: env.MAIL_FROM,
      to: mail.to,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      ...(env.MAIL_REPLY_TO ? { replyTo: env.MAIL_REPLY_TO } : {}),
      ...(mailLogo && mail.html.includes(`cid:${LOGO_CID}`)
        ? { attachments: [{ ...mailLogo }] }
        : {}),
    });
    if (!smtpConfigured)
      logger.info(
        {
          to: mail.to,
          subject: mail.subject,
          messageId: info.messageId,
          preview: mail.text.slice(0, 500),
        },
        "email rendered without SMTP — set SMTP_URL or SMTP_HOST to deliver it"
      );
    return info;
  } catch (error) {
    logger.error(
      { err: error, to: mail.to, subject: mail.subject },
      "email failed to send"
    );
    return null;
  }
}
