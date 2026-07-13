export function logEmailCode({ email, code, purpose }) {
  console.info(`[email:code] ${purpose} → ${email} | código: ${code}`);
}
