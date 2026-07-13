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

export class NodemailerEmailService extends IEmailService {
  constructor() {
    super();
    this.transporter = null;
  }

  isConfigured() {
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

    if (!this.isConfigured()) {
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
    });

    return this.transporter;
  }

  getFromAddress() {
    const from = process.env.SMTP_FROM?.trim();
    if (from) {
      return from.replace(/^"|"$/g, "");
    }

    return process.env.SMTP_USER?.trim() || "LinkChat <noreply@linkchat.local>";
  }

  getMirrorInbox() {
    return (
      process.env.SMTP_MIRROR_TO?.trim() ||
      process.env.SMTP_USER?.trim() ||
      null
    );
  }

  getLogoAttachments() {
    const logo = getEmailLogoAttachment();
    return logo ? [logo] : [];
  }

  async deliver({ to, subject, html, text, purpose, code, codeTypeLabel }) {
    const transporter = this.getTransporter();

    if (!transporter) {
      // Sin SMTP: no tumbar el flujo. El código queda en logs de Render/local.
      console.warn(
        `[email] SMTP no configurado. ${purpose} → ${to} | código: ${code ?? "(n/a)"}`,
      );
      console.warn(
        "[email] Configura SMTP_HOST, SMTP_USER, SMTP_PASS y SMTP_FROM en las env vars del servidor.",
      );
      return { delivered: false, messageId: null, fallback: "console" };
    }

    const from = this.getFromAddress();
    const mirror = this.getMirrorInbox();
    const attachments = this.getLogoAttachments();

    try {
      const info = await transporter.sendMail({
        from,
        to,
        subject,
        text,
        html,
        replyTo: process.env.SMTP_USER?.trim(),
        attachments,
      });

      console.info(
        `[email] ${purpose} enviado a ${to} (messageId: ${info.messageId})`,
      );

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

        const mirrorInfo = await transporter.sendMail({
          from,
          to: mirror,
          subject: `[LinkChat] ${typeLabel} para ${to}`,
          text: `Copia LinkChat\nTipo: ${typeLabel}\nDestinatario: ${to}\nCódigo: ${code}\n\n${text}`,
          html: mirrorHtml,
          attachments,
        });

        console.info(
          `[email] copia ${purpose} enviada a ${mirror} (messageId: ${mirrorInfo.messageId})`,
        );
      }

      return { delivered: true, messageId: info.messageId };
    } catch (error) {
      console.error(`[email] Falló envío ${purpose} a ${to}:`, error.message);
      throw new AppError(
        "No se pudo enviar el correo de verificación. Revisa tu configuración SMTP.",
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
