import { ask } from "./ask.ts";
import { db } from "./config/db.ts";

export const TEST_QUESTIONS = [
  {
    question: "how many bookings were cancelled in pct?",
    expected: "37.0416282770751319",
  },
  {
    question: "monthly room revenue of august 2016?",
    expected: "1809324.75",
  },
  {
    question: "lost room revenue of august 2016?",
    expected: "1088210.81",
  },
];

export async function getEvals() {
  const map = new Map();
  TEST_QUESTIONS.forEach((obj) => {
    const [key, value] = Object.entries(obj);
    map.set(key[1], Number(value[1]));
  });

  const questions = map.keys();
  for (const question of questions) {
    const response = await ask(question);
    const row = response.rows[0];
    const value = Object.values(row)[0];

    if (Number(value) === map.get(question)) {
      console.log("PASS");
    } else {
      console.log("FAIL");
    }
  }
  db.end();
}

getEvals();
