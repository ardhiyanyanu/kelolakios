/** Who made a record. Older records do not say. */
export function EnteredBy({ username }: { username: string | null }) {
  return username && <> · {username}</>;
}
