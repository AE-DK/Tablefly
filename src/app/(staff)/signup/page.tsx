import Link from "next/link";
import { SignupForm } from "./signup-form";

export default function SignupPage() {
  return (
    <main className="mx-auto w-full max-w-sm p-6">
      <h1 className="mb-4 text-2xl font-bold">Opret konto til dit sted</h1>
      <SignupForm />
      <p className="mt-4 text-sm">
        Har du allerede en konto?{" "}
        <Link href="/login" className="underline">
          Log ind
        </Link>
      </p>
    </main>
  );
}
