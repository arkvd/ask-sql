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
  {
    question:
      "How many bookings came through the travel agent and tour operator channel?",
    expected: "97870",
  },
  {
    question: "How many transient party bookings were cancelled?",
    expected: "6389",
  },
  {
    question: "How many bookings were no-shows?",
    expected: "1207",
  },
  {
    question: "How many bookings were not made for a company?",
    expected: "112593",
  },
  {
    question: "How many different travel agents have made bookings?",
    expected: "333",
  },
  {
    question:
      "How many bookings got a different room type than the one they reserved?",
    expected: "14917",
  },
];

let countPass = 0;
const length = TEST_QUESTIONS.length;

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
      countPass++;
    } else {
      console.log("FAIL");
    }
  }
  db.end();
  console.log(`${countPass}/${length} PASSES`);
}

getEvals();
