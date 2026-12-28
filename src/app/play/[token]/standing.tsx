type Row = { id: string; name: string; points: number; rank: number };

const SHOWN = 5;

// The standings on a team's phone: the team's own place in a sentence, and the best
// teams below it with the team's own row marked. Only shown when the answers have been
// closed, because getStandings leaves out the open question (see standings.ts).
export function Standing({
  rows,
  teamId,
  final = false,
}: {
  rows: Row[];
  teamId: string;
  final?: boolean;
}) {
  const own = rows.find((row) => row.id === teamId);
  if (!own) return null;

  const top = rows.slice(0, SHOWN);
  const showOwnBelow = !top.some((row) => row.id === teamId);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-lg font-semibold">
        {final ? "I blev" : "I er"} nr. {own.rank} af {rows.length} med{" "}
        {own.points} point
      </p>
      <ol className="flex flex-col gap-1.5 text-sm">
        {top.map((row) => (
          <StandingRow key={row.id} row={row} own={row.id === teamId} />
        ))}
        {showOwnBelow && (
          <>
            <li aria-hidden className="text-center text-muted">
              ...
            </li>
            <StandingRow row={own} own />
          </>
        )}
      </ol>
    </div>
  );
}

function StandingRow({ row, own }: { row: Row; own: boolean }) {
  return (
    <li
      className={`flex items-baseline justify-between gap-3 rounded-control px-3 py-2 ${own ? "bg-accent/10 font-semibold" : ""}`}
    >
      <span>
        {row.rank}. {row.name}
      </span>
      <span className="shrink-0">{row.points} p</span>
    </li>
  );
}
