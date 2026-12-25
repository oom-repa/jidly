/** Nouzová brzda: SIGNUP_CLOSED=1 zavře registraci všem. Bez ní se registruje kdokoliv. */
export function isSignupClosed(value: string | undefined = process.env.SIGNUP_CLOSED): boolean {
  return ["1", "true", "yes", "ano"].includes((value ?? "").trim().toLowerCase());
}

export const SIGNUP_CLOSED_MESSAGE = "Registrace je teď zavřená. Zkuste to prosím později.";
