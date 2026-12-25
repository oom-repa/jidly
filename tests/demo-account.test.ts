import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_ACCOUNTS, demoPassword, findDemoAccount, isDemoEmail, resolveDemoLogin } from "../lib/demo-account.ts";

const secret = "vymyslene-tajemstvi-pro-test";
const [cook] = DEMO_ACCOUNTS;

test("demo jméno i alias `demo` s heslem demo se přeloží na demo účet", () => {
  for (const login of [cook.login, "demo", " Demo ", "KUCHARKA jana", "kuchařka  Jana"]) {
    const r = resolveDemoLogin(login, "demo", secret);
    assert.equal(r?.email, cook.email, login);
    assert.equal(r?.password, demoPassword(cook.email, secret));
  }
});

test("odvozené heslo je dost dlouhé a stabilní", () => {
  assert.ok(demoPassword(cook.email, secret).length >= 8);
  assert.equal(demoPassword(cook.email, secret), demoPassword(cook.email, secret));
  assert.notEqual(demoPassword(cook.email, secret), demoPassword(cook.email, "jine"));
});

test("ostatní přihlášení zůstanou beze změny", () => {
  assert.equal(resolveDemoLogin("demo", "spatne", secret), null);
  assert.equal(resolveDemoLogin("jan@firma.cz", "demo", secret), null);
  assert.equal(resolveDemoLogin("demo", "demo", undefined), null);
  assert.equal(findDemoAccount(""), null);
});

test("každý demo účet má vlastní e-mail a popis", () => {
  assert.equal(new Set(DEMO_ACCOUNTS.map((a) => a.email)).size, DEMO_ACCOUNTS.length);
  for (const a of DEMO_ACCOUNTS) {
    assert.ok(a.sees.length > 10);
    assert.ok(isDemoEmail(a.email));
  }
  assert.ok(isDemoEmail("ukazka@nutrimation.com"));
  assert.ok(!isDemoEmail("jan@firma.cz"));
});
