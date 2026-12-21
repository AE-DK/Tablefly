"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { submitAnswer } from "@/lib/db/answers";
import { findTeamByToken } from "@/lib/db/teams";
import { isUuid } from "@/lib/quiz/is-uuid";
import { TEAM_COOKIE } from "./team-cookie";

export async function answerQuestion(formData: FormData) {
  const questionId = formData.get("questionId");
  const optionId = formData.get("optionId");
  if (typeof questionId !== "string" || !isUuid(questionId)) return;
  if (typeof optionId !== "string" || !isUuid(optionId)) return;

  // The team comes from the cookie. The client only says which option it picked.
  const teamToken = (await cookies()).get(TEAM_COOKIE)?.value;
  const team = teamToken ? await findTeamByToken(teamToken) : undefined;
  if (!team) return;

  // Whatever the result, the page is fetched again and shows the real state: the
  // answer, "already answered" or "closed"
  await submitAnswer(team, questionId, optionId);
  revalidatePath("/play/[token]", "page");
}
