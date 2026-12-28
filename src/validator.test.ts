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

const VALID_TEST_CASES = [
  {
    name: "top 3 adr for each hotel",
    query: `
      WITH ranked_bookings AS (
        SELECT
          hotel,
          id,
          adr,
          ROW_NUMBER() OVER (PARTITION BY hotel ORDER BY adr DESC) AS rn
        FROM bookings
      )
      SELECT hotel, id, adr
      FROM ranked_bookings
      WHERE rn <= 3
      ORDER BY hotel, adr DESC
    `,
  },
  {
    name: "cancellation rate for each hotel",
    query: `
      SELECT
        hotel,
        ROUND(
          COUNT(*) FILTER (WHERE is_canceled = true)::NUMERIC / NULLIF(COUNT(*), 0) * 100,
          2
        ) AS cancellation_rate_pct
      FROM bookings
      GROUP BY hotel
    `,
  },
  {
    name: "monthly bookings in 2016",
    query: `
      SELECT
        arrival_date_month,
        COUNT(*) AS total_bookings
      FROM bookings
      WHERE arrival_date_year = 2016
      GROUP BY arrival_date_month
      ORDER BY TO_DATE(arrival_date_month, 'Month')
    `,
  },
  {
    name: "assigned room updated from reserved room",
    query: `
      SELECT COUNT(*) AS booking_count
      FROM bookings
      WHERE assigned_room_type IS DISTINCT FROM reserved_room_type;
    `,
  },
];

VALID_TEST_CASES.forEach((testCase) =>
  test(`allows ${testCase.name}`, () => {
    const result = validate(testCase.query);
    assert.deepEqual(result, { ok: true, response: testCase.query });
  }),
);
