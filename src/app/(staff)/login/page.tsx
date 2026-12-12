import Link from "next/link";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto w-full max-w-sm p-6">
      <h1 className="mb-4 text-2xl font-bold">Log ind</h1>
      <LoginForm />
      <p className="mt-4 text-sm">
        Har du ikke en konto?{" "}
        <Link href="/signup" className="underline">
          Opret konto
        </Link>
      </p>
    </main>
  );
}
