import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { DatabaseError } from "pg";
import { ask } from "./ask.ts";

const PG_INSUFFICIENT_PRIVILEGE = "42501";

const rl = readline.createInterface({ input, output });
let isDone = false;
console.log(
  "ask-sql v0.1 Ask anything about the hotel bookings data. Type 'exit' to quit. \n",
);

while (!isDone) {
  try {
    const typed = await rl.question("ask-sql> ");
    const question = typed.trim().toLowerCase();

    if (question === "exit") {
      isDone = true;
      rl.close();
      console.log("Goodbye :)");
      break;
    }

    const response = await ask(question);
    console.log(response.rows[0]);
  } catch (error: unknown) {
    if (
      error instanceof DatabaseError &&
      error.code === PG_INSUFFICIENT_PRIVILEGE
    ) {
      const message =
        "\nInsufficient privilege to perform this operation (PostgreSQL error 42501).\n";
      console.error(message);
    } else if (
      error instanceof Error &&
      "code" in error &&
      error.code === "ABORT_ERR"
    ) {
      break;
    } else {
      console.log(error);
    }
  }
}
