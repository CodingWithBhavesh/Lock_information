export function validate(op, email, password, confirm, note) {
  if (!email.trim() || !password) return "Enter your email and password.";
  if (new TextEncoder().encode(password).length > 72)
    return "Use at most 72 bytes for the password.";
  if (op === "create" && [...password].length < 10)
    return "Use at least 10 characters.";
  if (op === "create" && password !== confirm) return "Passwords do not match.";
  if (op !== "open" && !note.trim()) return "Write something before saving.";
}
export const errors = {
  credentials: "Check your email and password.",
  exists:
    "This combination already has a note. Open it or choose another password.",
  capacity: "This email has reached its note limit.",
  limit: "Too many requests. Try again in five minutes.",
  conflict: "A newer version exists. Copy your draft before reopening.",
  body: "Enter a note of up to 100,000 characters.",
  invalid: "Check your details and try again.",
};
