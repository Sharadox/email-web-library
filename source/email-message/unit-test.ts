import { describe, expect, it } from "vitest";
import { checkEmailMessage } from "@sharadox/email-web-library/email-message";
import type { EmailMessage } from "@sharadox/email-web-library/email-message/type";

const message: EmailMessage = {
  from: { name: "Website", address: "website@example.com" },
  to: "inbox@example.com",
  replyTo: "visitor@example.org",
  subject: "New enquiry",
  text: "Hello",
};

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

  it.each<[string, Partial<EmailMessage>]>([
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
