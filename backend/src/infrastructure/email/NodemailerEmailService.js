import nodemailer from "nodemailer";
import { IEmailService } from "../../domain/ports/IEmailService.js";
import { AppError } from "../../domain/errors/AppError.js";
import {
  buildVerificationEmailHtml,
  getEmailLogoAttachment,
} from "./emailTemplates.js";

function normalizeSmtpPass(value) {
  return String(value ?? "").replace(/\s+/g, "").trim();
}

function isSmtpNetworkBlocked(error) {
  const message = error?.message ?? "";
  return (
    /ENETUNREACH|ETIMEDOUT|ECONNREFUSED|EHOSTUNREACH|timeout/i.test(message) ||
    error?.code === "ENETUNREACH" ||
    error?.code === "ETIMEDOUT"
  );
}

export class NodemailerEmailService extends IEmailService {
  constructor() {
    super();
    this.transporter = null;
  }

  hasResend() {
    return Boolean(process.env.RESEND_API_KEY?.trim());
  }

  isConfigured() {
    if (this.hasResend()) {
      return true;
    }

    const hasAuth =
      Boolean(process.env.SMTP_USER?.trim()) &&
      Boolean(normalizeSmtpPass(process.env.SMTP_PASS));
    const hasHost =
      Boolean(process.env.SMTP_HOST?.trim()) ||
      Boolean(process.env.SMTP_SERVICE?.trim());

    return hasAuth && hasHost;
  }

  getTransporter() {
    if (this.transporter) {
      return this.transporter;
    }

    if (this.hasResend() || !this.isConfigured()) {
      return null;
    }

    const port = Number(process.env.SMTP_PORT || 587);
    const secure = process.env.SMTP_SECURE === "true" || port === 465;
    const user = process.env.SMTP_USER.trim();
    const pass = normalizeSmtpPass(process.env.SMTP_PASS);

    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST?.trim() || "smtp.gmail.com",
      port,
      secure,
      requireTLS: !secure,
      auth: { user, pass },
      // Render Free bloquea SMTP; acotar espera para no colgar la UI ~2 min.
      connectionTimeout: 8_000,
      greetingTimeout: 8_000,
      socketTimeout: 12_000,
      family: 4,
    });

    return this.transporter;
  }

  getFromAddress() {
    const from =
      process.env.RESEND_FROM?.trim() ||
      process.env.SMTP_FROM?.trim() ||
      process.env.SMTP_USER?.trim();

    if (from) {
      return from.replace(/^"|"$/g, "");
    }

    if (this.hasResend()) {
      return "LinkChat <onboarding@resend.dev>";
    }

    return "LinkChat <noreply@linkchat.local>";
  }

  getMirrorInbox() {
    // Solo si se pide explícito. Antes se copiaba siempre a SMTP_USER y duplicaba el envío.
    return process.env.SMTP_MIRROR_TO?.trim() || null;
  }

  getLogoAttachments() {
    const logo = getEmailLogoAttachment();
    return logo ? [logo] : [];
  }

  async deliverViaResend({ to, subject, html, text }) {
    const apiKey = process.env.RESEND_API_KEY.trim();
    const from = this.getFromAddress();

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        html,
        text,
      }),
      signal: AbortSignal.timeout(15_000),
    });

    const rawText = await response.text();
    let data = {};

    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      data = { message: rawText };
    }

    if (!response.ok) {
      const error = new Error(
        data.message ?? data.error ?? `Resend HTTP ${response.status}`,
      );
      error.statusCode = response.status;
      throw error;
    }

    return { delivered: true, messageId: data.id ?? null };
  }

  async deliver({ to, subject, html, text, purpose, code, codeTypeLabel }) {
    if (!this.isConfigured()) {
      console.warn(
        `[email] SMTP/Resend no configurado. ${purpose} → ${to} | código: ${code ?? "(n/a)"}`,
      );
      return { delivered: false, messageId: null, fallback: "console" };
    }

    const from = this.getFromAddress();
    const mirror = this.getMirrorInbox();
    const attachments = this.getLogoAttachments();

    try {
      let result;

      if (this.hasResend()) {
        result = await this.deliverViaResend({ to, subject, html, text });
        console.info(
          `[email] ${purpose} enviado vía Resend a ${to} (id: ${result.messageId})`,
        );
      } else {
        const transporter = this.getTransporter();
        const info = await transporter.sendMail({
          from,
          to,
          subject,
          text,
          html,
          replyTo: process.env.SMTP_USER?.trim(),
          attachments,
        });

        result = { delivered: true, messageId: info.messageId };
        console.info(
          `[email] ${purpose} enviado a ${to} (messageId: ${info.messageId})`,
        );
      }

      if (
        mirror &&
        String(mirror).toLowerCase() !== String(to).toLowerCase()
      ) {
        const typeLabel = codeTypeLabel || "Código de seguridad";
        const mirrorHtml = buildVerificationEmailHtml({
          title: `Copia · ${typeLabel}`,
          greeting: "Hola,",
          intro: `Copia del ${typeLabel.toLowerCase()} enviado a ${to}.`,
          code,
          outro: "Copia automática del correo emisor de LinkChat.",
          badgeLabel: typeLabel,
          codeTypeLabel: typeLabel,
        });
        const mirrorText = `Copia LinkChat\nTipo: ${typeLabel}\nDestinatario: ${to}\nCódigo: ${code}\n\n${text}`;
        const mirrorSubject = `[LinkChat] ${typeLabel} para ${to}`;

        if (this.hasResend()) {
          await this.deliverViaResend({
            to: mirror,
            subject: mirrorSubject,
            html: mirrorHtml,
            text: mirrorText,
          });
        } else {
          const transporter = this.getTransporter();
          await transporter.sendMail({
            from,
            to: mirror,
            subject: mirrorSubject,
            text: mirrorText,
            html: mirrorHtml,
            attachments,
          });
        }

        console.info(`[email] copia ${purpose} enviada a ${mirror}`);
      }

      return result;
    } catch (error) {
      console.error(`[email] Falló envío ${purpose} a ${to}:`, error.message);

      if (!this.hasResend() && isSmtpNetworkBlocked(error)) {
        throw new AppError(
          "Render Free bloquea SMTP (puertos 587/465). Configura RESEND_API_KEY (API HTTPS) o sube el plan de Render.",
          502,
          {
            code: "SMTP_BLOCKED_BY_HOST",
            reason: error.message,
          },
        );
      }

      throw new AppError(
        "No se pudo enviar el correo de verificación. Revisa tu configuración de email.",
        502,
        {
          code: "SMTP_SEND_FAILED",
          reason: error.message,
        },
      );
    }
  }

  async sendVerificationCode({ to, code, name }) {
    const displayName = name?.trim() || "usuario";
    const codeTypeLabel = "Código de registro";
    const subject = `${codeTypeLabel} — LinkChat`;
    const text = `Hola ${displayName},\n\nTipo: ${codeTypeLabel}\nTu código de registro de LinkChat es: ${code}\n\nExpira en 15 minutos.\n\nSi no creaste esta cuenta, ignora este correo.`;
    const html = buildVerificationEmailHtml({
      title: "Confirma tu registro",
      greeting: `Hola ${displayName},`,
      intro:
        "Este código es solo para completar tu registro y activar tu cuenta en LinkChat.",
      code,
      outro:
        "Si no creaste esta cuenta, ignora este correo. Nadie de LinkChat te pedirá este código por chat o llamada.",
      badgeLabel: "Registro de cuenta",
      codeTypeLabel,
    });

    return this.deliver({
      to,
      subject,
      html,
      text,
      code,
      codeTypeLabel,
      purpose: "email_verification",
    });
  }

  async sendPasswordResetCode({ to, code, name }) {
    const displayName = name?.trim() || "usuario";
    const codeTypeLabel = "Código de olvido de contraseña";
    const subject = `${codeTypeLabel} — LinkChat`;
    const text = `Hola ${displayName},\n\nTipo: ${codeTypeLabel}\nTu código para restablecer la contraseña es: ${code}\n\nExpira en 15 minutos.\n\nSi no pediste este cambio, ignora este correo.`;
    const html = buildVerificationEmailHtml({
      title: "Recuperar tu contraseña",
      greeting: `Hola ${displayName},`,
      intro:
        "Este código es solo para olvido de contraseña. Confírmalo para poder crear una nueva.",
      code,
      outro:
        "Si no pediste recuperar tu contraseña, ignora este correo y tu cuenta seguirá segura.",
      badgeLabel: "Olvido de contraseña",
      codeTypeLabel,
    });

    return this.deliver({
      to,
      subject,
      html,
      text,
      code,
      codeTypeLabel,
      purpose: "password_reset",
    });
  }
}
