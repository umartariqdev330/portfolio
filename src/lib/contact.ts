// Shared by the contact form (client) and the /api/contact route (server).
export type ContactInput = { name: string; email: string; subject: string; message: string };
export type ContactErrors = Partial<Record<keyof ContactInput, string>>;

export const MESSAGE_MIN = 20;
export const MESSAGE_MAX = 5000;
export const SUBJECT_MAX = 150;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateContact({ name, email, subject, message }: ContactInput): ContactErrors {
  const errors: ContactErrors = {};
  if (!name.trim()) errors.name = "Please enter your name.";
  else if (name.trim().length > 100) errors.name = "Name is too long.";

  if (!email.trim()) errors.email = "Please enter your email.";
  else if (!EMAIL_PATTERN.test(email.trim()) || email.length > 200)
    errors.email = "Please enter a valid email address.";

  if (!subject.trim()) errors.subject = "Please add a subject.";
  else if (subject.trim().length > SUBJECT_MAX)
    errors.subject = `Please keep the subject under ${SUBJECT_MAX} characters.`;

  const length = message.trim().length;
  if (!length) errors.message = "Please enter a message.";
  else if (length < MESSAGE_MIN)
    errors.message = `Please write at least ${MESSAGE_MIN} characters.`;
  else if (length > MESSAGE_MAX) errors.message = `Please keep it under ${MESSAGE_MAX} characters.`;

  return errors;
}
