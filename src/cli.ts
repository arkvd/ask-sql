import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import OpenAI from "openai";
import { OPENAI_API_KEY } from "./config/env.ts";
import { db } from "./config/db.ts";
import { DatabaseError } from "pg";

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

const PG_INSUFFICIENT_PRIVILEGE = "42501";

const rl = readline.createInterface({ input, output });
let isDone = false;
console.log(
  "ask-sql v0.1 Ask anything about the hotel bookings data. Type 'exit' to quit. \n",
);

while (!isDone) {
  try {
    const ask = await rl.question("ask-sql> ");
    const question = ask.trim().toLowerCase();
    console.log(question);
    if (question === "exit") {
      isDone = true;
      rl.close();
      console.log("Goodbye :)");
      break;
    }
    const result = await client.responses.create({
      model: "gpt-6-luna",
      instructions: `You are a text-to-sql engine assistant that only asnwer in sql query using this table schema ${tableSchema} nothing else`,
      input: question,
    });
    const answer = result.output_text;
    console.log(answer);

    const query = answer;
    const response = await db.query(query);

    console.log(response.rows);
  } catch (error: unknown) {
    if (
      error instanceof DatabaseError &&
      error.code === PG_INSUFFICIENT_PRIVILEGE
    ) {
      const message =
        "\nInsufficient privilege to perform this operation (PostgreSQL error 42501).\n";
      console.error(message);
    } else {
      console.log(error);
    }
  }
}
