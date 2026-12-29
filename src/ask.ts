import OpenAI from "openai";
import { OPENAI_API_KEY } from "./config/env.ts";
import { db } from "./config/db.ts";
import { validate, type QueryState } from "./validator.ts";
import { HttpError } from "./utils.ts";

const client = new OpenAI({ apiKey: OPENAI_API_KEY });

const tableSchema = `
  CREATE TABLE IF NOT EXISTS bookings(
  id bigserial PRIMARY KEY,
  hotel TEXT,
  is_canceled BOOLEAN,
  lead_time INT,
  arrival_date_year INT,
  arrival_date_month TEXT,
  arrival_date_week_number INT,
  arrival_date_day_of_month INT,
  stays_in_weekend_nights INT,
  stays_in_week_nights INT,
  adults INT,
  children INT,
  babies INT,
  meal TEXT,
  country TEXT,
  market_segment TEXT,
  distribution_channel TEXT,
  is_repeated_guest BOOLEAN,
  previous_cancellations INT,
  previous_bookings_not_canceled INT,
  reserved_room_type TEXT,
  assigned_room_type TEXT,
  booking_changes INT,
  deposit_type TEXT,
  agent INT,
  company INT,
  days_in_waiting_list INT,
  customer_type TEXT,
  adr DECIMAL,
  required_car_parking_spaces INT,
  total_of_special_requests INT,
  reservation_status TEXT,
  reservation_status_date DATE
  );
`;

export async function ask(question: string) {
  const result = await client.responses.create({
    model: "gpt-6-luna",
    instructions: `You are a text-to-SQL engine. Turn the user's question into one PostgreSQL SELECT query.

        Rules:
        - Return only the raw SQL text. No explanation, no Markdown, no code fences.
        - Use the schema only to know which tables and columns exist.
        - Every value in the result must be computed by querying the database.
        - Never write an answer directly into the SQL as a constant.

        Schema:
        ${tableSchema}`,
    input: question,
  });

  const answer = result.output_text;

  const validation: QueryState = validate(answer);
  if (!validation.ok)
    throw new HttpError(`Invalid Request: ${validation.cause}`, 400);

  const query = validation.response;
  const response = await db.query(query);

  return { rows: response.rows, sql: query };
}
