import { ResendForm } from "./resend-form";

export default function ResendPage() {
  return (
    <main className="mx-auto w-full max-w-sm p-6">
      <h1 className="mb-4 text-2xl font-bold">Send aktiveringsmail igen</h1>
      <ResendForm />
    </main>
  );
}
