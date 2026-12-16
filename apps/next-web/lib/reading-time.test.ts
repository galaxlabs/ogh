import assert from "node:assert/strict";
import { test } from "node:test";
import { readingMinutes } from "./reading-time.ts";

test("list cards use the CMS reading time instead of always showing 1 min", () => {
  assert.equal(readingMinutes(undefined, 4), 4);
  assert.equal(readingMinutes(undefined, undefined), 1);
  assert.equal(readingMinutes("", 6), 6);
  assert.equal(readingMinutes("word ".repeat(660), 1), 3); // the body wins when present
});
