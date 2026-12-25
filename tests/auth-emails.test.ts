import assert from "node:assert/strict";
import { test } from "node:test";
import { authEmail } from "../lib/auth-emails.ts";

test("potvrzení e-mailu i nové heslo mají českou šablonu s odkazem", () => {
  const url = 'https://auth.example/verify?token=a&callbackURL="x"';
  for (const type of ["email-verification", "forget-password"]) {
    const mail = authEmail(type, url);
    assert.ok(mail);
    assert.ok(mail.text.includes(url));
    assert.ok(mail.html.includes("token=a&amp;callbackURL=&quot;x&quot;"));
    assert.ok(!mail.html.includes('"x"'));
  }
});

test("jiný typ nebo odkaz bez https se neposílá", () => {
  assert.equal(authEmail("sign-in", "https://auth.example"), null);
  assert.equal(authEmail("toString", "https://auth.example"), null);
  assert.equal(authEmail("email-verification", "javascript:alert(1)"), null);
});
