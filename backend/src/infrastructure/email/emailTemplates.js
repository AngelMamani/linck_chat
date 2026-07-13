import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const EMAIL_LOGO_CID = "linkchat-logo";

const LOGO_PATH = path.join(__dirname, "assets", "logo.png");

/** Paleta alineada al logo teal de LinkChat */
export const BRAND = {
  teal: "#14b8a6",
  tealDark: "#0f766e",
  tealDeep: "#115e59",
  tealSoft: "#ccfbf1",
  tealGlow: "#5eead4",
  ink: "#0b1220",
  slate: "#1e293b",
  muted: "#94a3b8",
  white: "#ffffff",
  card: "#0f172a",
};

export function getEmailLogoAttachment() {
  if (!fs.existsSync(LOGO_PATH)) {
    return null;
  }

  return {
    filename: "linkchat-logo.png",
    path: LOGO_PATH,
    cid: EMAIL_LOGO_CID,
    contentDisposition: "inline",
  };
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Plantilla HTML de correo de código (verificación / reset).
 * Compatible con clientes de correo (tablas + estilos inline).
 */
export function buildVerificationEmailHtml({
  title,
  greeting,
  intro,
  code,
  outro,
  badgeLabel = "Código de seguridad",
  codeTypeLabel = "Código de seguridad",
}) {
  const safeTitle = escapeHtml(title);
  const safeGreeting = escapeHtml(greeting);
  const safeIntro = escapeHtml(intro);
  const safeCode = escapeHtml(code);
  const safeOutro = escapeHtml(outro);
  const safeBadge = escapeHtml(badgeLabel);
  const safeCodeType = escapeHtml(codeTypeLabel);

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="color-scheme" content="dark light" />
  <title>${safeTitle} — LinkChat</title>
</head>
<body style="margin:0;padding:0;background:${BRAND.ink};font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${BRAND.ink};padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;border-collapse:separate;">
          <!-- Header brand -->
          <tr>
            <td style="padding:0 0 18px;text-align:center;">
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 auto;">
                <tr>
                  <td style="vertical-align:middle;padding-right:12px;">
                    <img
                      src="cid:${EMAIL_LOGO_CID}"
                      width="48"
                      height="48"
                      alt="LinkChat"
                      style="display:block;width:48px;height:48px;border:0;border-radius:12px;background:${BRAND.white};padding:4px;box-sizing:border-box;"
                    />
                  </td>
                  <td style="vertical-align:middle;text-align:left;">
                    <p style="margin:0;font-size:22px;font-weight:800;letter-spacing:-0.02em;color:${BRAND.white};">LinkChat</p>
                    <p style="margin:2px 0 0;font-size:12px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:${BRAND.tealGlow};">Tu comunidad, siempre cerca</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Card -->
          <tr>
            <td style="background:linear-gradient(180deg, ${BRAND.slate} 0%, ${BRAND.card} 48%);border:1px solid rgba(20,184,166,0.35);border-radius:24px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,0.45);">
              <!-- Accent bar -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="height:6px;background:linear-gradient(90deg, ${BRAND.tealDeep}, ${BRAND.teal}, ${BRAND.tealGlow});font-size:0;line-height:0;">&nbsp;</td>
                </tr>
              </table>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="padding:36px 32px 28px;">
                    <p style="margin:0 0 14px;display:inline-block;padding:7px 14px;border-radius:999px;background:rgba(20,184,166,0.18);border:1px solid rgba(94,234,212,0.45);font-size:12px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:${BRAND.tealGlow};">
                      ${safeBadge}
                    </p>

                    <h1 style="margin:0 0 10px;font-size:28px;line-height:1.2;font-weight:800;letter-spacing:-0.03em;color:${BRAND.white};">
                      ${safeTitle}
                    </h1>

                    <p style="margin:0 0 18px;font-size:14px;line-height:1.5;font-weight:700;color:${BRAND.teal};">
                      Tipo de código: ${safeCodeType}
                    </p>

                    <p style="margin:0 0 8px;font-size:16px;line-height:1.55;color:${BRAND.white};">
                      ${safeGreeting}
                    </p>
                    <p style="margin:0 0 28px;font-size:15px;line-height:1.65;color:${BRAND.muted};">
                      ${safeIntro}
                    </p>

                    <!-- Code panel -->
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px;">
                      <tr>
                        <td style="background:rgba(15,118,110,0.22);border:1px solid rgba(45,212,191,0.45);border-radius:18px;padding:22px 16px;text-align:center;">
                          <p style="margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${BRAND.tealGlow};">
                            ${safeCodeType}
                          </p>
                          <p style="margin:0 0 12px;font-size:13px;color:${BRAND.muted};">
                            Ingresa este código en LinkChat
                          </p>
                          <p style="margin:0;font-size:40px;line-height:1.1;font-weight:800;letter-spacing:0.28em;color:${BRAND.white};font-family:'Segoe UI',Consolas,Monaco,monospace;">
                            ${safeCode}
                          </p>
                        </td>
                      </tr>
                    </table>

                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 22px;">
                      <tr>
                        <td style="padding:14px 16px;background:rgba(15,23,42,0.75);border-radius:14px;border:1px solid rgba(148,163,184,0.2);">
                          <p style="margin:0;font-size:13px;line-height:1.55;color:${BRAND.muted};">
                            ⏱ Este <strong style="color:${BRAND.tealGlow};">${safeCodeType}</strong> expira en <strong style="color:${BRAND.tealGlow};">15 minutos</strong>. No lo compartas con nadie.
                          </p>
                        </td>
                      </tr>
                    </table>

                    <p style="margin:0;font-size:13px;line-height:1.6;color:${BRAND.muted};">
                      ${safeOutro}
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:22px 8px 0;text-align:center;">
              <p style="margin:0 0 6px;font-size:13px;font-weight:700;color:${BRAND.teal};">LinkChat</p>
              <p style="margin:0;font-size:12px;line-height:1.55;color:#64748b;">
                Conversaciones que encuentran su lugar.<br />
                Si no solicitaste este mensaje, puedes ignorarlo con tranquilidad.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
