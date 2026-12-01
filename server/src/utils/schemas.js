// Small reusable Zod rules, so every route checks fields the same way.
const { z } = require("zod");

// "  Aarav@Mail.com " -> "aarav@mail.com"
const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email"));

// Optional text: an empty box in a form becomes null instead of "".
const optionalText = z
  .string()
  .trim()
  .nullish()
  .transform((v) => (v ? v : null));

// An id from the URL or a form ("12" -> 12).
const id = z.coerce.number().int().positive();

// An optional id: empty / null means "none" (e.g. no teacher assigned).
const optionalId = z
  .union([z.literal(""), z.coerce.number().int().positive()])
  .nullish()
  .transform((v) => (v === "" || v == null ? null : v));

// "2026-11-27"
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date format YYYY-MM-DD");

// "2026-11"
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use the month format YYYY-MM");

const password = z.string().min(6, "Password must be at least 6 characters");

module.exports = { email, optionalText, id, optionalId, isoDate, month, password };
