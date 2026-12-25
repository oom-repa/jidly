import assert from "node:assert/strict";
import { test } from "node:test";
import { isSignupClosed } from "../lib/signup.ts";

test("bez brzdy je registrace otevřená, SIGNUP_CLOSED ji zavře", () => {
  for (const v of ["", " ", "0", "false"]) assert.equal(isSignupClosed(v), false, v);
  for (const v of ["1", " true ", "ANO"]) assert.equal(isSignupClosed(v), true, v);
});
