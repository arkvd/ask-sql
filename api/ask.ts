import z from "zod";
import { ask } from "../src/ask.ts";
import { HttpError } from "../src/utils.ts";
import { ALLOWED_ORIGIN } from "../src/config/env.ts";
import { qdb } from "../src/config/db.ts";

const RequestSchema = z.object({
  question: z
    .string()
    .min(1)
    .max(300, "Question can be at most 300 characters."),
});

const CORSHeaders = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: CORSHeaders,
  });
}

export async function POST(request: Request) {
  try {
    const req = await request.json();
    console.log(req);

    const validation = RequestSchema.safeParse(req);
    if (!validation.success)
      throw new HttpError(
        validation.error.issues[0]?.message ?? "Invalid request",
        400,
      );

    const data = validation.data;

    const insertQuery = "INSERT INTO questions (question) VALUES ( $1 )";
    await qdb.query(insertQuery, [data.question]);

    const response = await ask(data.question);

    return Response.json(
      { answer: response.rows, sql: response.sql },
      { headers: CORSHeaders },
    );
  } catch (error) {
    if (error instanceof HttpError) {
      console.error(`[Error Caught]: ${error.message}`);
      return Response.json(
        { error: error.message },
        { status: error.status, headers: CORSHeaders },
      );
    } else if (error instanceof SyntaxError) {
      console.error(`[Error Caught]: ${error.message}`);
      return Response.json(
        { error: "Invalid Entry" },
        { status: 400, headers: CORSHeaders },
      );
    }
    console.error(error);
    return Response.json(
      { error: "Internal server error" },
      { status: 500, headers: CORSHeaders },
    );
  }
}
