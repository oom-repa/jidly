import assert from "node:assert/strict";
import { test } from "node:test";
import { confirmationMail, emailIn, issueNumber } from "../lib/feedback-confirm.ts";

test("e-mail z pole Kdo jste", () => {
  assert.equal(emailIn("Jan, Jan@Example.cz"), "jan@example.cz");
  assert.equal(emailIn("Oskar"), null);
  assert.equal(emailIn(null), null);
});

test("číslo issue z adresy", () => {
  assert.equal(issueNumber("https://github.com/oom-repa/zpetna-vazba/issues/39"), 39);
  assert.equal(issueNumber("https://github.com/oom-repa/zpetna-vazba"), null);
  assert.equal(issueNumber(null), null);
});

test("potvrzení obsahuje číslo hlášení", () => {
  const mail = confirmationMail(39);
  assert.match(mail.subject, /č\. 39/);
  assert.match(mail.text, /^Dobrý den[\s\S]*číslem 39/);
});
