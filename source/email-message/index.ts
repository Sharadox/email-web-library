import { checkEmailAddress } from "@sharadox/email-web-library/email-address";
import { EmailError } from "@sharadox/email-web-library/email-error";
import type { EmailAttachment, EmailMessage } from "@sharadox/email-web-library/email-message/type";

/** Longest subject accepted, in characters. */
export const SUBJECT_LIMIT = 300;
/** Most recipients accepted in one message. */
export const RECIPIENT_LIMIT = 50;

/** Most attachments accepted in one message. */
export const ATTACHMENT_LIMIT = 10;
/**
 * Most bytes of attachments and inline images together in one message: 10 MiB, which stays under Amazon SES's
 * 40 MB message limit once encoded as base64 (a third larger) with the html around it.
 */
export const ATTACHMENT_SIZE_LIMIT = 10 * 1024 * 1024;
/** Longest attachment file name accepted, in characters. */
export const ATTACHMENT_NAME_LIMIT = 150;

/**
 * The attachment types accepted, each with the file name extensions that may carry it (lowercase): documents,
 * calendar events and pictures, never programs or archives (which mail servers block).
 */
export const ATTACHMENT_CONTENT_TYPES: Readonly<Record<string, readonly string[]>> = {
  "application/pdf": ["pdf"],
  "text/calendar": ["ics"],
  "text/csv": ["csv"],
  "text/plain": ["txt"],
  "image/png": ["png"],
  "image/jpeg": ["jpg", "jpeg"],
  "image/webp": ["webp"],
  "image/gif": ["gif"],
};

/** A media type's parameter, such as `; method=PUBLISH` or `; charset=utf-8`. */
const PARAMETER = /^[A-Za-z0-9-]+=[A-Za-z0-9._-]+$/;

/** Whether an attachment can be sent: allowed type, a plain name ending in one of its extensions, and some bytes. */
const allowedAttachment = ({ filename, contentType, content }: EmailAttachment) => {
  const [type = "", ...parameters] = contentType.split(";").map((part) => part.trim());
  const extensions = ATTACHMENT_CONTENT_TYPES[type.toLowerCase()];
  const extension = /\.([^.]+)$/.exec(filename)?.[1]?.toLowerCase();
  return (
    extensions !== undefined &&
    parameters.every((parameter) => PARAMETER.test(parameter)) &&
    extension !== undefined &&
    extensions.includes(extension) &&
    filename.length <= ATTACHMENT_NAME_LIMIT &&
    !filename.startsWith(".") &&
    !/[\\/\p{Cc}]/u.test(filename) &&
    content.byteLength > 0
  );
};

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
  const attachments = message.attachments ?? [];
  if (attachments.length > ATTACHMENT_LIMIT) {
    throw new EmailError("invalid-message", `a message carries at most ${ATTACHMENT_LIMIT} attachments`);
  }
  if (!attachments.every(allowedAttachment)) {
    throw new EmailError(
      "invalid-message",
      `attachments need an allowed type, a plain name of at most ${ATTACHMENT_NAME_LIMIT} characters ending in one of its extensions, and some content`,
    );
  }
  const size = [...attachments, ...(message.inlineImages ?? [])].reduce(
    (sum, file) => sum + file.content.byteLength,
    0,
  );
  if (size > ATTACHMENT_SIZE_LIMIT) {
    throw new EmailError(
      "invalid-message",
      `attachments and inline images take at most ${ATTACHMENT_SIZE_LIMIT} bytes`,
    );
  }
  return message;
}
