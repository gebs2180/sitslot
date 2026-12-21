/** Waitlist facts the page and the server share. Part of the landing-page stack (WAITLIST_ENABLED). */

/** Where deletion requests go. The address must receive mail before the page is launched. */
export const PRIVACY_EMAIL = "privacy@autoshed.app";

export const WAITLIST_LIMITS = { email: 254, name: 120, city: 120, answer: 1000 } as const;

/** The answers to "Which booking tool do you use?". Stored as shown; anything else is refused. */
export const BOOKING_TOOLS = [
  "Time To Pet",
  "Precise Petcare",
  "Pet Sitter Plus",
  "Other",
  "None, I use paper, texts or a spreadsheet",
] as const;

/**
 * The form's one open question, in the same words as the outreach notes, so answers compare. Answers are stored as
 * `answer` and exported in the CSV.
 */
export const WAITLIST_QUESTION =
  "When you're full for a holiday, how do you decide who gets a cancelled slot, and where do you keep the list?";

/** Hidden field that people never see. A value in it means a script filled in the form. */
export const HONEYPOT_FIELD = "hp_check";

/** The field Cloudflare's Turnstile widget adds to the form. */
export const TURNSTILE_FIELD = "cf-turnstile-response";
