import { expect, test } from "vitest";
import { transportAttachments } from "@sharadox/email-web-library/transport-attachment";

const base = { from: "website@example.com", to: "inbox@example.com", subject: "Hello", text: "Hi" };

test("lists nothing for a message without files", () => {
  expect(transportAttachments(base)).toEqual([]);
});

test("lists the inline images first, by their id, then the attachments to download", () => {
  const files = transportAttachments({
    ...base,
    inlineImages: [{ id: "logo", filename: "logo.png", contentType: "image/png", content: new Uint8Array([1]) }],
    attachments: [{ filename: "a.pdf", contentType: "application/pdf", content: new Uint8Array([2]) }],
  });
  expect(files).toEqual([
    {
      cid: "logo",
      filename: "logo.png",
      contentType: "image/png",
      content: Buffer.from([1]),
      contentDisposition: "inline",
    },
    { filename: "a.pdf", contentType: "application/pdf", content: Buffer.from([2]), contentDisposition: "attachment" },
  ]);
});
