import { checkEmailAddress } from "@sharadox/email-web-library/email-address";
import { EmailError } from "@sharadox/email-web-library/email-error";
import type { EmailMessage } from "@sharadox/email-web-library/email-message/type";

/** Longest subject accepted, in characters. */
export const SUBJECT_LIMIT = 300;
/** Most recipients accepted in one message. */
export const RECIPIENT_LIMIT = 50;

/** Headers the library writes itself, which `headers` can't set (lowercase). */
export const RESERVED_HEADERS: readonly string[] = [
  "from",
  "to",
  "cc",
  "bcc",
  "reply-to",
  "subject",
  "sender",
  "date",
  "message-id",
  "mime-version",
  "content-type",
  "content-transfer-encoding",
];

/** Whether an extra header can be sent: a plain name the library doesn't write, and a one-line value. */
const allowedHeader = ([name, value]: [string, string]) =>
  /^[A-Za-z0-9-]+$/.test(name) &&
  !RESERVED_HEADERS.includes(name.toLowerCase()) &&
  value.trim() !== "" &&
  !/[\r\n]/.test(value);

/**
 * Checks a message before it reaches the server: valid addresses, a one-line subject (no header injection), at
 * least one recipient, a body, and extra headers with plain names and one-line values. Returns the message unchanged; throws `invalid-message` otherwise.
 */
export function checkEmailMessage(message: EmailMessage): EmailMessage {
  checkEmailAddress(message.from, "from");
  const recipients = Array.isArray(message.to) ? message.to : [message.to];
  if (recipients.length === 0 || recipients.length > RECIPIENT_LIMIT) {
    throw new EmailError("invalid-message", `to needs between 1 and ${RECIPIENT_LIMIT} recipients`);
  }
  recipients.forEach((recipient, index) => checkEmailAddress(recipient, `to[${index}]`));
  if (message.replyTo !== undefined) checkEmailAddress(message.replyTo, "replyTo");
  if (!message.subject.trim() || /[\r\n]/.test(message.subject) || message.subject.length > SUBJECT_LIMIT) {
    throw new EmailError("invalid-message", `subject must be one line of 1 to ${SUBJECT_LIMIT} characters`);
  }
  if (!message.text?.trim() && !message.html?.trim()) {
    throw new EmailError("invalid-message", "the message needs a text or html body");
  }
  if (message.headers && !Object.entries(message.headers).every(allowedHeader)) {
    throw new EmailError("invalid-message", "headers need plain names the library doesn't set and one-line values");
  }
  return message;
}
