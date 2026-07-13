/**
 * Extrae solo el código de invitación.
 * Acepta "325967bc" o una URL tipo ".../invite/325967bc".
 */
export function normalizeInviteCode(raw = "") {
  const value = String(raw).trim();

  if (!value) {
    return "";
  }

  try {
    const asUrl = new URL(value);
    const parts = asUrl.pathname.split("/").filter(Boolean);
    const inviteIndex = parts.findIndex((part) => part.toLowerCase() === "invite");

    if (inviteIndex >= 0 && parts[inviteIndex + 1]) {
      return parts[inviteIndex + 1].trim().toLowerCase();
    }
  } catch {
    // No es URL completa.
  }

  const pathMatch = value.match(/\/invite\/([a-z0-9_-]+)/i);
  if (pathMatch?.[1]) {
    return pathMatch[1].trim().toLowerCase();
  }

  return value.replace(/^#/, "").trim().toLowerCase();
}
