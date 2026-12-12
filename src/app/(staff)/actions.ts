"use server";

import { redirect } from "next/navigation";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, deleteSession } from "@/lib/auth/session";
import {
  createVenueWithStaffUser,
  findStaffUserByEmail,
} from "@/lib/db/staff";

export type SignupState =
  | { errors: { venueName?: string; email?: string; password?: string } }
  | undefined;

export type LoginState = { message: string } | undefined;

function readText(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function signup(
  _state: SignupState,
  formData: FormData,
): Promise<SignupState> {
  const venueName = readText(formData, "venueName").trim();
  const email = readText(formData, "email").trim().toLowerCase();
  const password = readText(formData, "password");

  const errors: { venueName?: string; email?: string; password?: string } = {};
  if (venueName.length < 2 || venueName.length > 100) {
    errors.venueName = "Navnet skal være mellem 2 og 100 tegn.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    errors.email = "Skriv en gyldig e-mail.";
  }
  // The upper limit stops someone from sending huge passwords to the hasher
  if (password.length < 8 || password.length > 200) {
    errors.password = "Adgangskoden skal være mellem 8 og 200 tegn.";
  }
  if (Object.keys(errors).length > 0) return { errors };

  if (await findStaffUserByEmail(email)) {
    return { errors: { email: "E-mailen er allerede i brug." } };
  }

  const user = await createVenueWithStaffUser({
    venueName,
    email,
    passwordHash: await hashPassword(password),
  });
  await createSession(user.id);
  redirect("/overview");
}

export async function login(
  _state: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = readText(formData, "email").trim().toLowerCase();
  const password = readText(formData, "password");

  const user = await findStaffUserByEmail(email);
  // Same message for unknown e-mail and wrong password, so nobody can probe for accounts
  if (!user || !(await verifyPassword(user.passwordHash, password))) {
    return { message: "Forkert e-mail eller adgangskode." };
  }

  await createSession(user.id);
  redirect("/overview");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
