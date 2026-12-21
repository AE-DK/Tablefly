"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/button";
import { answerQuestion } from "./answer-actions";

function OptionButton({ id, text }: { id: string; text: string }) {
  // All four buttons are disabled while an answer is being sent, so a second tap
  // cannot send another one (the database would refuse it anyway)
  const { pending } = useFormStatus();
  return (
    <Button
      variant="secondary"
      name="optionId"
      value={id}
      disabled={pending}
      className="w-full justify-start text-left"
    >
      {text}
    </Button>
  );
}

export function AnswerForm({
  questionId,
  options,
}: {
  questionId: string;
  options: { id: string; text: string }[];
}) {
  return (
    <form action={answerQuestion} className="flex flex-col gap-3">
      <input type="hidden" name="questionId" value={questionId} />
      {options.map((option) => (
        <OptionButton key={option.id} id={option.id} text={option.text} />
      ))}
    </form>
  );
}
