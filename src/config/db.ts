import pg from "pg";
import { DATABASE, QUESTIONDB } from "./env.ts";

const { Pool } = pg;

pg.types.setTypeParser(pg.types.builtins.NUMERIC, (val) => parseFloat(val));
pg.types.setTypeParser(pg.types.builtins.INT8, (val) => Number(val));

export const db = new Pool({
  connectionString: DATABASE,
  statement_timeout: 5000,
});

export const qdb = new Pool({
  connectionString: QUESTIONDB,
});
