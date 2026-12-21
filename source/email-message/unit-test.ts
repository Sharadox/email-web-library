import { describe, expect, it } from "vitest";
import {
  ATTACHMENT_CONTENT_TYPES,
  ATTACHMENT_LIMIT,
  ATTACHMENT_SIZE_LIMIT,
  checkEmailMessage,
} from "@sharadox/email-web-library/email-message";
import type { EmailMessage } from "@sharadox/email-web-library/email-message/type";

const message: EmailMessage = {
  from: { name: "Website", address: "website@example.com" },
  to: "inbox@example.com",
  replyTo: "visitor@example.org",
  subject: "New enquiry",
  text: "Hello",
};

const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46]);

describe("checkEmailMessage", () => {
  it("passes a complete message through unchanged", () => {
    expect(checkEmailMessage(message)).toBe(message);
    expect(checkEmailMessage({ ...message, text: undefined, html: "<p>Hello</p>" })).toBeTruthy();
  });

  it("passes extra headers such as List-Unsubscribe (RFC 8058)", () => {
    const headers = {
      "List-Unsubscribe": "<https://example.com/communication-disabling?ticket=abc>",
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    };
    expect(checkEmailMessage({ ...message, headers }).headers).toBe(headers);
  });

  it("passes attachments of every allowed type, with a parameter such as a calendar's method", () => {
    const attachments = [
      { filename: "Orçamento 2026-0042.pdf", contentType: "application/pdf", content: pdf },
      { filename: "visit.ics", contentType: "text/calendar; method=PUBLISH", content: new Uint8Array([66]) },
      { filename: "Photo.JPEG", contentType: "image/jpeg", content: new Uint8Array([255]) },
    ];
    expect(checkEmailMessage({ ...message, attachments }).attachments).toBe(attachments);
    expect(Object.keys(ATTACHMENT_CONTENT_TYPES)).toContain("text/calendar");
  });

  it("passes attachments and inline images that fill the size limit exactly", () => {
    const half = new Uint8Array(ATTACHMENT_SIZE_LIMIT / 2);
    const attachments = [{ filename: "a.pdf", contentType: "application/pdf", content: half }];
    const inlineImages = [{ id: "logo", filename: "logo.png", contentType: "image/png", content: half }];
    expect(() => checkEmailMessage({ ...message, attachments, inlineImages })).not.toThrow();
  });

  it.each<[string, Partial<EmailMessage>]>([
    [
      "attachments over the size limit, counted with the inline images",
      {
        attachments: [
          { filename: "a.pdf", contentType: "application/pdf", content: new Uint8Array(ATTACHMENT_SIZE_LIMIT) },
        ],
        inlineImages: [{ id: "logo", filename: "logo.png", contentType: "image/png", content: new Uint8Array(1) }],
      },
    ],
    [
      "more attachments than the limit",
      {
        attachments: Array.from({ length: ATTACHMENT_LIMIT + 1 }, (_, index) => ({
          filename: `${index}.pdf`,
          contentType: "application/pdf",
          content: pdf,
        })),
      },
    ],
    [
      "an empty attachment",
      { attachments: [{ filename: "a.pdf", contentType: "application/pdf", content: new Uint8Array() }] },
    ],
    [
      "an attachment type that isn't allowed",
      { attachments: [{ filename: "a.exe", contentType: "application/x-msdownload", content: pdf }] },
    ],
    [
      "an attachment whose name doesn't fit its type",
      { attachments: [{ filename: "invoice.pdf.exe", contentType: "application/pdf", content: pdf }] },
    ],
    [
      "an attachment name with a path",
      { attachments: [{ filename: "../etc/a.pdf", contentType: "application/pdf", content: pdf }] },
    ],
    [
      "an attachment name with a line break",
      { attachments: [{ filename: "a\r\nBcc: x.pdf", contentType: "application/pdf", content: pdf }] },
    ],
    [
      "an attachment name without a name",
      { attachments: [{ filename: ".pdf", contentType: "application/pdf", content: pdf }] },
    ],
    [
      "an attachment name that is too long",
      { attachments: [{ filename: `${"a".repeat(200)}.pdf`, contentType: "application/pdf", content: pdf }] },
    ],
    [
      "an attachment type with a broken parameter",
      { attachments: [{ filename: "a.ics", contentType: "text/calendar; method", content: pdf }] },
    ],
    [
      "an attachment type with a line break",
      { attachments: [{ filename: "a.pdf", contentType: "application/pdf\r\nBcc: x", content: pdf }] },
    ],

    ["a subject with a line break", { subject: "Hi\r\nBcc: victim@example.com" }],
    ["an empty subject", { subject: "  " }],
    ["no body", { text: "", html: undefined }],
    ["no recipients", { to: [] }],
    ["a bad reply address", { replyTo: "nobody" }],
    ["a bad recipient in a list", { to: ["inbox@example.com", "broken"] }],
    [
      "a header value with a line break",
      { headers: { "List-Unsubscribe": "<https://a.example>\r\nBcc: victim@example.com" } },
    ],
    ["a header name that isn't one", { headers: { "List Unsubscribe": "<https://a.example>" } }],
    ["a header the library sets itself", { headers: { from: "someone@example.com" } }],
    ["an empty header value", { headers: { "List-Unsubscribe-Post": " " } }],
  ])("rejects %s", (_, change) => {
    expect(() => checkEmailMessage({ ...message, ...change })).toThrow(
      expect.objectContaining({ code: "invalid-message" }),
    );
  });
});
