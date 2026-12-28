// The venue's name, and its logo when it has one. Used where the teams and the big
// screen should see whose quiz it is.
export function VenueHeader({
  venueId,
  name,
  logoVersion,
}: {
  venueId: string;
  name: string;
  // when the logo was last changed, or undefined if the venue has none
  logoVersion: number | undefined;
}) {
  return (
    <div className="flex items-center gap-3">
      {logoVersion !== undefined && (
        // A plain <img>: the image comes from our own route and is already small, so
        // next/image would only add a resizing step we do not need
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/logo/${venueId}?v=${logoVersion}`}
          alt=""
          className="size-12 shrink-0 rounded-control object-contain"
        />
      )}
      <p className="text-lg font-semibold">{name}</p>
    </div>
  );
}
