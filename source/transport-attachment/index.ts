import type { EmailMessage } from "@sharadox/email-web-library/email-message/type";

/** A part Nodemailer adds to the message: an attachment, or an inline image when it has a `cid`. */
export interface TransportAttachment {
  cid?: string;
  filename: string;
  contentType: string;
  content: Buffer;
  contentDisposition: "inline" | "attachment";
}

/**
 * The files a message carries, as Nodemailer takes them: its inline images (referred to by `cid`) and its
 * attachments (to download). Both senders build their messages with it, so the two never differ.
 *
 * @example
 * transportAttachments({ …message, attachments: [{ filename: "a.pdf", contentType: "application/pdf", content }] });
 * // [{ filename: "a.pdf", contentType: "application/pdf", content: <Buffer>, contentDisposition: "attachment" }]
 */
export function transportAttachments(message: EmailMessage): TransportAttachment[] {
  return [
    ...(message.inlineImages ?? []).map((image) => ({
      cid: image.id,
      filename: image.filename,
      contentType: image.contentType,
      content: Buffer.from(image.content),
      contentDisposition: "inline" as const,
    })),
    ...(message.attachments ?? []).map((attachment) => ({
      filename: attachment.filename,
      contentType: attachment.contentType,
      content: Buffer.from(attachment.content),
      contentDisposition: "attachment" as const,
    })),
  ];
}
