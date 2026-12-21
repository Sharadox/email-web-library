import type { EmailAddress } from "@sharadox/email-web-library/email-address/type";

/** An email to send. Give `text`, `html` or both (text is the fallback for clients that don't show html). */
export interface EmailMessage {
  /** Sender. Most servers only accept the address you log in with (or an alias of it). */
  from: EmailAddress;
  /** One or more recipients. */
  to: EmailAddress | EmailAddress[];
  /** Where replies go, for example the visitor who filled a contact form. */
  replyTo?: EmailAddress;
  subject: string;
  text?: string;
  html?: string;
  /**
   * Images shown inside the html, such as the company's logo at the top: each is sent with the message and referred to
   * in the html as `cid:<id>` (`<img src="cid:logo">`), so it shows without loading anything from the internet.
   */
  inlineImages?: InlineImage[];
  /**
   * Files sent with the message for the recipient to download or open, such as a quotation's PDF or a visit's
   * calendar event (`.ics`). Each needs an allowed content type (`ATTACHMENT_CONTENT_TYPES`) and a file name ending
   * in one of its extensions; at most `ATTACHMENT_LIMIT` files, and `ATTACHMENT_SIZE_LIMIT` bytes together with the
   * inline images.
   */
  attachments?: EmailAttachment[];
  /**
   * Extra headers, for example RFC 8058's one-click unsubscribe (`List-Unsubscribe: <https://…>` and
   * `List-Unsubscribe-Post: List-Unsubscribe=One-Click`). Names are letters, digits and hyphens, values one line;
   * the headers the library writes itself (From, To, Subject, Reply-To and the message's structure) are refused.
   */
  headers?: Record<string, string>;
}

/** An image sent inside an email, referred to from its html as `cid:<id>`. */
export interface InlineImage {
  /** How the html refers to it: `<img src="cid:logo">` for the id "logo". */
  id: string;
  /** The image's file name, for example "logo.png". */
  filename: string;
  /** Its media type, for example "image/png". */
  contentType: string;
  /** The image's bytes. */
  content: Uint8Array;
}

/** A file sent with an email for the recipient to download or open, such as a PDF. */
export interface EmailAttachment {
  /** The name the recipient sees, ending in an extension of its type, for example "Quotation 2026-0042.pdf". */
  filename: string;
  /**
   * Its media type, one of `ATTACHMENT_CONTENT_TYPES`, with optional parameters, for example "application/pdf" or
   * "text/calendar; method=PUBLISH".
   */
  contentType: string;
  /** The file's bytes. */
  content: Uint8Array;
}
