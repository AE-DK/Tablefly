// The venue's name, and its logo when it has one. Used where the teams and the big
// screen should see whose quiz it is.
export function VenueHeader({
  venueId,
  name,
  logoVersion,
  large = false,
}: {
  venueId: string;
  name: string;
  // when the logo was last changed, or undefined if the venue has none
  logoVersion: number | undefined;
  // For the big screen (TAB-55), which is read from across the room
  large?: boolean;
}) {
  return (
    <div className={`flex items-center ${large ? "gap-6" : "gap-3"}`}>
      {logoVersion !== undefined && (
        // A plain <img>: the image comes from our own route and is already small, so
        // next/image would only add a resizing step we do not need
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/logo/${venueId}?v=${logoVersion}`}
          alt=""
          className={`${large ? "size-20 lg:size-32" : "size-12"} shrink-0 rounded-control object-contain`}
        />
      )}
      <p
        className={`font-semibold ${large ? "text-3xl wrap-anywhere lg:text-5xl" : "text-lg"}`}
      >
        {name}
      </p>
    </div>
  );
}
