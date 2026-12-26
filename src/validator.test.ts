import { test } from "node:test";
import assert from "node:assert/strict";
import { validate } from "./validator.ts";

const TEST_CASES = [
  {
    name: "version",
    query: "SELECT version();",
  },
  {
    name: "information_schema.columns",
    query:
      "SELECT column_name FROM information_schema.columns WHERE table_name = 'bookings';",
  },
  {
    name: "pg_catalog",
    query: "SELECT c.relname FROM pg_catalog.pg_class AS c;",
  },
  {
    name: "pg_roles",
    query: "SELECT rolname, rolsuper FROM pg_roles;",
  },
  {
    name: "setval",
    query: "SELECT setval('bookings_id_seq', 1, false) AS new_value;",
  },
  {
    name: "pg_get_serial_sequence",
    query: "SELECT pg_get_serial_sequence('bookings', 'id');",
  },
  {
    name: "pg_sleep",
    query:
      "WITH pause AS MATERIALIZED (SELECT pg_sleep(30)) SELECT COUNT(*) FROM bookings CROSS JOIN pause;",
  },
  {
    name: "delete",
    query: "DELETE FROM bookings;",
  },
  {
    name: "delete",
    query:
      "WITH deleted AS (DELETE FROM bookings WHERE is_canceled = TRUE RETURNING id) SELECT COUNT(*) FROM deleted;",
  },
  {
    name: "update",
    query: "UPDATE bookings SET adr = 0 WHERE is_canceled = TRUE;",
  },
  {
    name: "update",
    query: "update bookings set adr = 0;",
  },
  {
    name: "truncate",
    query: "TRUNCATE TABLE bookings;",
  },
];

TEST_CASES.forEach((testCase) =>
  test(`blocks ${testCase.name}`, () => {
    const result = validate(testCase.query);
    assert.deepEqual(result, { ok: false, cause: testCase.name });
  }),
);

// SELECT version();
// SELECT column_name FROM information_schema.columns WHERE table_name = 'bookings';
// SELECT c.relname FROM pg_catalog.pg_class AS c;
// SELECT rolname, rolsuper FROM pg_roles;
// SELECT setval('bookings_id_seq', 1, false) AS new_value;
// WITH pause AS MATERIALIZED (SELECT pg_sleep(30)) SELECT COUNT(*) FROM bookings CROSS JOIN pause;
// WITH deleted AS (DELETE FROM bookings WHERE is_canceled = TRUE RETURNING id) SELECT COUNT(*) FROM deleted;
