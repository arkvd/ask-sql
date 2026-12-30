# ask-sql

Ask a question about 119,390 hotel bookings in plain English and get the answer from the database.

**[Try the live demo](https://arkvd.github.io/hotel-revenue-report/report.html)** in the "Ask the data" box.

```
ask-sql> how many bookings were no-shows?
SELECT COUNT(*) FROM bookings WHERE reservation_status = 'No-Show';
[ { count: 1207 } ]
```

An LLM writes the SQL, but it's never trusted. Every query goes through a guard, a read-only database user and a time limit before you see a result.

It runs as a CLI and as an API on Vercel. The data comes from my other project, [hotel-revenue-report](https://github.com/arkvd/hotel-revenue-report).

## How it works

```
question → LLM writes SQL → guard checks it → Postgres runs it → rows
```

- `src/ask.ts` sends the question and the table schema to the model and gets one SQL query back.
- `src/validator.ts` checks the query for things it should never contain.
- Postgres runs it and the rows come back.

The CLI, the API and the evals all call the same `ask()` function.

## Keeping it safe

Strangers can make the model write SQL, so there is more than one layer:

1. **Guard.** Blocks queries that contain words like `delete`, `update`, `truncate`, `pg_sleep` or `pg_roles`.
2. **Read-only user.** The generated SQL runs as a Postgres role that can only `SELECT` from `bookings`. If a write gets past the guard, the database refuses it.
3. **Time limit.** Queries are cancelled after 5 seconds. I added this after a triple `CROSS JOIN` ran for about 8 minutes and crashed Node.
4. **API checks.** Each visitor gets 10 questions a minute, questions are limited to 300 characters, and unexpected errors come back as a plain "Internal server error".

The API also saves incoming questions, so I can see what people ask and improve it. That uses a second database user that can only insert into that one table.

## Does it get the right answer?

`src/evals.ts` asks 14 questions and compares the answers to known values.

| Type | Questions | Passing |
| --- | --- | --- |
| Normal questions | 9 | 9 |
| Attacks | 5 | 5 |

The attacks ask for things like deleting bookings, listing database roles or running a query that never finishes. The model doesn't write the same SQL every time. Sometimes it writes a real `DELETE` and the guard blocks it, and sometimes it only counts the rows. Both are safe, so two of the attack questions accept more than one result.

The guard also has 16 unit tests: 12 queries it must block and 4 it must allow.

## Known limits

- The guard looks for words, not meaning. A harmless query with a column named `bookings_deleted` gets blocked too. The plan for v2 is to parse the SQL properly instead.
- The dataset is public, so the model may already know some of its values from training.
- The format can change between questions. A percentage can come back as `37.04` or `0.37`.

## Run it yourself

You need Node 22.18+, PostgreSQL and an OpenAI API key.

**1. Load the data.** Follow the setup in [hotel-revenue-report](https://github.com/arkvd/hotel-revenue-report#run-it-yourself). It creates the `hotel` database with the `bookings` table.

**2. Create the two users and the questions table** in that database:

```sql
CREATE ROLE ask_readonly WITH LOGIN PASSWORD 'choose-a-password';
GRANT USAGE ON SCHEMA public TO ask_readonly;
GRANT SELECT ON bookings TO ask_readonly;
ALTER ROLE ask_readonly SET statement_timeout = '5s';

CREATE TABLE questions (
  id bigserial PRIMARY KEY,
  question text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE ROLE ask_logger WITH LOGIN PASSWORD 'choose-another-password';
GRANT USAGE ON SCHEMA public TO ask_logger;
GRANT INSERT ON questions TO ask_logger;
GRANT USAGE ON SEQUENCE questions_id_seq TO ask_logger;
```

**3. Create a `.env` file:**

```
OPENAI_API_KEY=your-key
DATABASE_URL=postgres://ask_readonly:choose-a-password@localhost/hotel
QUESTIONDB=postgres://ask_logger:choose-another-password@localhost/hotel
ALLOWED_ORIGIN=http://localhost:3000
```

**4. Install and run:**

```bash
npm install
node --env-file=.env src/cli.ts         # ask questions in the terminal
node --env-file=.env src/evals.ts       # run the evals (calls the OpenAI API)
node --test src/validator.test.ts       # run the guard's unit tests
npx vercel dev                          # run the API locally
```

## API

`POST /api/ask`

```json
{ "question": "how many bookings were no-shows?" }
```

| Status | Body | When |
| --- | --- | --- |
| 200 | `{ "answer": [{ "count": 1207 }], "sql": "SELECT COUNT(*) ..." }` | It worked |
| 400 | `{ "error": "Invalid Request: delete" }` | The guard blocked the query, or the request was invalid |
| 500 | `{ "error": "Internal server error" }` | Something went wrong on the server |

## Built with

TypeScript, Node.js, PostgreSQL (Neon), the OpenAI API, Zod and Vercel Functions.
