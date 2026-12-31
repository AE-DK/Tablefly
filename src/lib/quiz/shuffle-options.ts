import { randomInt } from "node:crypto";
import type { QuestionInput } from "./validate-question";

// The AI test showed that every model puts the correct answer in a skewed place and
// almost never on D. A team that spots the pattern could guess better than by chance,
// so the server shuffles the options of AI questions before they are saved.
// Fisher-Yates: every order is equally likely. Each option is moved as one object,
// so isCorrect always stays with its text.
export function shuffleOptions(question: QuestionInput): QuestionInput {
  const options = [...question.options];
  for (let i = options.length - 1; i > 0; i--) {
    // randomInt's upper bound is exclusive, so j is 0..i
    const j = randomInt(i + 1);
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { text: question.text, options };
}
