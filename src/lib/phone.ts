/**
 * The phone rule shared by every lead form and /api/lead.
 *
 * Required since 2026-12-21: enquiries were arriving with an email only, and
 * most were never answered because there was no number to call or WhatsApp.
 *
 * Deliberately loose on format, strict on substance: digits, spaces, brackets,
 * dots, dashes and one leading +, with 7 to 15 digits (15 is the longest a
 * number can be under E.164). "0501234567", "+971 50 123 4567" and
 * "00 44 20 7946 0958" all pass; "123" and "call me" do not.
 */
export const PHONE_MIN_DIGITS = 7;
export const PHONE_MAX_DIGITS = 15;

/** The same rule as an HTML `pattern`, so the browser blocks the submit too.
 *  Browsers compile `pattern` with the `v` flag, where ( ) . and - must be
 *  escaped inside a character class; unescaped, the pattern is invalid and
 *  the browser silently ignores it. */
export const PHONE_PATTERN = "\\+?[0-9\\s\\(\\)\\.\\-]{7,40}";

export const PHONE_MESSAGE =
  "Please add a full phone or WhatsApp number, with country code, e.g. +971 50 123 4567.";

export function isValidPhone(value: string | undefined): boolean {
  if (!value) return false;
  const v = value.trim();
  if (!/^\+?[0-9\s().-]+$/.test(v)) return false;
  const digits = v.replace(/\D/g, "").length;
  return digits >= PHONE_MIN_DIGITS && digits <= PHONE_MAX_DIGITS;
}
