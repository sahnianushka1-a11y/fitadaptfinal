import test from "node:test";
import assert from "node:assert/strict";
import { classifyChanges, createCommitMessage, isValidCommitMessage, suggestCommitMessage } from "./classify-commit.js";

const cases = [
  ["whack", "+implement a new workout planner screen", ["src/screens/WorkoutPlanner.tsx"]],
  ["unbreak", "+fix the broken camera permission fallback", ["src/hooks/useCamera.ts"]],
  ["polish", "+improve the responsive layout and button spacing", ["src/screens/YogaPlayer.tsx"]],
  ["brainwave", "+add AI pose detection using the inference model", ["src/lib/poseAnalysis.ts"]],
  ["experiment", "+prototype a new workout timer flow", ["src/components/Timer.tsx"]],
  ["blueprint", "+refactor and extract shared workout architecture", ["src/lib/workouts.ts"]],
  ["scribble", "+update the setup documentation and README", ["README.md"]],
  ["tune", "+optimize performance with memoization and caching", ["src/lib/cache.ts"]],
  ["checkpoint", "+add tests for workout generation coverage", ["src/lib/workouts.test.ts"]],
];

for (const [expected, line, files] of cases) {
  test(`classifies ${expected} changes`, () => {
    assert.equal(classifyChanges(`diff --git a/file b/file\n@@ -0,0 +1 @@\n${line}`, files).category, expected);
  });
}

test("asks for a category when change evidence is insufficient", () => {
  assert.equal(classifyChanges("@@ -1 +1 @@\n-oldValue\n+newValue", ["src/lib/value.ts"]).ambiguous, true);
});

test("requires staged changes before suggesting a message", async () => {
  await assert.rejects(() => suggestCommitMessage({ diff: "", files: [] }), /No staged changes/);
});

test("uses changed file names in an editable suggestion", () => {
  assert.equal(createCommitMessage("polish", ["src/screens/YogaPlayer.tsx"]), "polish: improve yoga player");
});

test("validates only the supported prefix format", () => {
  assert.equal(isValidCommitMessage("brainwave: add pose detection\n\nDetails"), true);
  assert.equal(isValidCommitMessage("feat: add pose detection"), false);
  assert.equal(isValidCommitMessage("polish:"), false);
});
