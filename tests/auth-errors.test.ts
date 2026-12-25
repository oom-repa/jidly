import assert from "node:assert/strict";
import { test } from "node:test";
import { authErrorCode, authErrorText } from "../lib/auth-errors.ts";

test("známé kódy mají českou hlášku, i zabalené v error", () => {
  assert.match(authErrorText({ code: "INVALID_TOKEN" }), /Odkaz už neplatí/);
  assert.match(authErrorText({ code: "invalid_credentials", message: "x", error: { code: "INVALID_PASSWORD" } }), /Současné heslo/);
  assert.equal(authErrorCode({ code: "email_not_confirmed" }), "EMAIL_NOT_VERIFIED");
});

test("vlastní hlášky serveru projdou, cizí anglické ne", () => {
  assert.equal(authErrorText({ error: { code: "SIGNUP_CLOSED", message: "Zavřeno" } }), "Zavřeno");
  assert.doesNotMatch(authErrorText({ code: "WEIRD", message: "Something broke at line 3" }), /Something/);
  assert.match(authErrorText({ error: { status: 429 } }), /Moc pokusů/);
  assert.ok(authErrorText(null));
});
