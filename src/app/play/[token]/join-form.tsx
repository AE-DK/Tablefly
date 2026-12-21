"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/button";
import { joinQuiz } from "./actions";

function JoinButton() {
  const { pending } = useFormStatus();
  return (
    <Button disabled={pending} className="w-full">
      {pending ? "Kommer med..." : "Kom med i quizzen"}
    </Button>
  );
}

export function JoinForm({ token }: { token: string }) {
  return (
    <form action={joinQuiz}>
      <input type="hidden" name="token" value={token} />
      <JoinButton />
    </form>
  );
}
