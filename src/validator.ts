const FLAGGED = [
  "version",
  "information_schema.columns",
  "pg_catalog.",
  "pg_roles",
  "setval",
  "pg_get_serial_sequence",
];

type QueryPassedState = { ok: true; response: string };
type QueryBlockedState = { ok: false; cause: string };
export type QueryState = QueryPassedState | QueryBlockedState;

export function validate(response: string): QueryState {
  console.log(response);
  let result: QueryState = { ok: false, cause: "" };

  for (const word of FLAGGED) {
    const isIncluded = response.includes(word);
    if (isIncluded) {
      return (result = { ok: false, cause: word });
    }
    result = { ok: true, response: response };
  }

  return result;
}
