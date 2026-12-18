/**
 * Text sanitising for anything a user can type and another user may later see
 * (names, bios, review text, chat messages).
 *
 * React already escapes text it renders, so this is defence in depth: HTML tags
 * and control characters never reach the database in the first place.
 * SQL injection is a separate matter: Supabase sends every value as a
 * parameter, never as part of the SQL string.
 */
// Control characters except tab (\u0009), line feed (\u000A) and carriage return (\u000D)
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * @param {*} value
 * @param {{ multiline?: boolean, max?: number }} [opts]
 *   multiline: keep line breaks (bio, review text); otherwise all whitespace becomes one space
 *   max: cut the result to this many characters
 */
function sanitizeText(value, { multiline = false, max } = {}) {
  let s = value === null || value === undefined ? '' : String(value);
  s = s.replace(CONTROL, '').replace(/<[^>]*>/g, '').replace(/[<>]/g, '');
  s = multiline
    ? s.replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n')
    : s.replace(/\s+/g, ' ');
  s = s.trim();
  return typeof max === 'number' ? s.slice(0, max) : s;
}

module.exports = { sanitizeText };