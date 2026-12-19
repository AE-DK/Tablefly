// The four answers of a question with the correct one marked. Only for the quizmaster:
// the teams must never see which answer is correct.
export function OptionList({
  options,
}: {
  options: { id: string; text: string; isCorrect: boolean }[];
}) {
  return (
    <ul className="flex flex-col gap-1 text-sm">
      {options.map((option) => (
        <li
          key={option.id}
          className={`wrap-anywhere ${option.isCorrect ? "font-semibold" : "text-muted"}`}
        >
          {option.text}
          {option.isCorrect && (
            <span className="text-accent"> ✓ Rigtigt svar</span>
          )}
        </li>
      ))}
    </ul>
  );
}
