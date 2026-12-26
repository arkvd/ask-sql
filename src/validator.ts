const FLAGGED = [
  "version",
  "information_schema.columns",
  "pg_catalog",
  "pg_roles",
  "setval",
  "pg_get_serial_sequence",
  "delete",
  "pg_sleep",
  "update",
  "truncate",
];

type QueryPassedState = { ok: true; response: string };
type QueryBlockedState = { ok: false; cause: string };
export type QueryState = QueryPassedState | QueryBlockedState;

export function validate(response: string): QueryState {
  console.log(response);

  for (const word of FLAGGED) {
    const isIncluded = response.toLowerCase().includes(word);
    if (isIncluded) return { ok: false, cause: word };
  }

  return { ok: true, response: response };
}
