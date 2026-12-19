const UUID_FORMAT =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Postgres throws an error when it is asked for an id that is not a uuid, so we
// check ids from the URL first and can show "not found" instead.
export function isUuid(value: string) {
  return UUID_FORMAT.test(value);
}
