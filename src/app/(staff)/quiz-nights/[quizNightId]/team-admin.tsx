"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { TEAM_NAME_MAX } from "@/lib/team-name";
import {
  removeTeamAction,
  renameTeamAction,
  type RenameTeamState,
} from "../actions";
import { SubmitButton } from "../submit-button";

type Team = { id: string; name: string };

// TAB-87: the quizmaster renames or removes a team. Laid out like the list of tables
// (tables/table-row.tsx). The server decides everything: the buttons are only shown
// while the quiz night is not finished, and the actions check it again.
export function TeamAdminList({
  quizNightId,
  teams,
}: {
  quizNightId: string;
  teams: Team[];
}) {
  return (
    <ul className="divide-y divide-card-border rounded-control border border-card-border text-sm">
      {teams.map((team) => (
        <TeamRow key={team.id} quizNightId={quizNightId} team={team} />
      ))}
    </ul>
  );
}

function TeamRow({ quizNightId, team }: { quizNightId: string; team: Team }) {
  const [mode, setMode] = useState<"view" | "rename" | "remove">("view");
  const [state, rename, pending] = useActionState(
    async (prev: RenameTeamState, formData: FormData) => {
      const next = await renameTeamAction(team.id, prev, formData);
      // Saved: back to the list, which now shows the new name
      if (next?.saved) setMode("view");
      return next;
    },
    undefined,
  );

  if (mode === "rename") {
    return (
      <li className="px-3 py-2.5">
        <form action={rename} className="flex flex-col gap-2">
          <Field
            label={`Nyt navn til ${team.name}`}
            name="name"
            defaultValue={state?.error ? state.name : team.name}
            maxLength={TEAM_NAME_MAX}
            required
            autoFocus
            error={state?.error}
          />
          <div className="flex gap-2">
            <Button type="submit" disabled={pending}>
              {pending ? "Gemmer..." : "Gem"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setMode("view")}
            >
              Annuller
            </Button>
          </div>
        </form>
      </li>
    );
  }

  if (mode === "remove") {
    return (
      <li className="flex flex-col gap-2 px-3 py-2.5">
        <p role="status" className="font-semibold wrap-anywhere">
          {team.name}: Holdet og dets svar fjernes. Det kan ikke fortrydes.
        </p>
        <form
          action={removeTeamAction.bind(null, quizNightId, team.id)}
          className="flex gap-2"
        >
          <SubmitButton className="">Ja, fjern holdet</SubmitButton>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setMode("view")}
          >
            Annuller
          </Button>
        </form>
      </li>
    );
  }

  return (
    <li className="flex flex-wrap items-center gap-2 px-3 py-2.5">
      <span className="mr-auto min-w-0 wrap-anywhere">{team.name}</span>
      <Button
        type="button"
        variant="secondary"
        onClick={() => setMode("rename")}
        aria-label={`Omdøb ${team.name}`}
      >
        Omdøb
      </Button>
      <Button
        type="button"
        variant="secondary"
        className="text-danger"
        onClick={() => setMode("remove")}
        aria-label={`Fjern ${team.name}`}
      >
        Fjern
      </Button>
    </li>
  );
}
