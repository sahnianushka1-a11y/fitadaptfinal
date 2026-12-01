import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { fileURLToPath } from "node:url";

export const CATEGORIES = [
  "whack",
  "unbreak",
  "polish",
  "brainwave",
  "experiment",
  "blueprint",
  "scribble",
  "tune",
  "checkpoint",
];

const rules = [
  {
    category: "whack",
    content: [/\b(?:add|added|create|created|implement|implemented|introduce|support|enable)\b/i, /\b(?:feature|workflow|screen|endpoint|capability)\b/i],
    path: [],
  },
  {
    category: "unbreak",
    content: [/\b(?:bug|fix|fixed|repair|resolve|prevent|regression|crash|broken|incorrect)\b/i, /\b(?:error|exception|failure|fallback|guard)\b/i],
    path: [],
  },
  {
    category: "polish",
    content: [/\b(?:ui|ux|layout|visual|style|styling|responsive|animation|accessibility|a11y|interaction)\b/i, /\b(?:button|spacing|typography|colour|color|design)\b/i],
    path: [/(?:^|\/)(?:styles?|components?|screens?)\//i, /\.(?:css|scss)$/i],
  },
  {
    category: "brainwave",
    contentWeight: 4,
    pathWeight: 1,
    content: [/\b(?:ai|ml|machine learning|model|inference|pose detection|pose analysis|recommendation|personalization|personalisation)\b/i, /\b(?:gemini|llm|neural|classifier|prediction)\b/i],
    path: [/(?:^|\/)(?:ai|ml|models?)\//i],
  },
  {
    category: "experiment",
    contentWeight: 3,
    pathWeight: 1,
    content: [/\b(?:prototype|experiment|spike|proof of concept|poc|explore|try out)\b/i],
    path: [],
  },
  {
    category: "blueprint",
    content: [/\b(?:refactor|restructure|extract|reorganize|reorganise|decouple|architecture|modularize|modularise)\b/i, /\b(?:move|rename|consolidate)\b/i],
    path: [],
  },
  {
    category: "scribble",
    content: [/\b(?:documentation|document|readme|guide|instructions|jsdoc)\b/i],
    path: [/(?:^|\/)(?:docs?|documentation)\//i, /\.md$/i],
  },
  {
    category: "tune",
    content: [/\b(?:performance|optimi[sz]e|efficient|faster|speed up|latency|cache|memoize|memoise|lazy load|bundle size)\b/i],
    path: [],
  },
  {
    category: "checkpoint",
    contentWeight: 3,
    pathWeight: 1,
    content: [/\b(?:test|tests|testing|spec|assertion|coverage|validation|verify)\b/i],
    path: [/\.(?:test|spec)\.[cm]?[jt]sx?$/i, /(?:^|\/)__tests__\//i],
  },
];

function getChangedLines(diff) {
  return diff.split(/\r?\n/).filter((line) => /^[+-](?![+-])/.test(line)).map((line) => line.slice(1));
}

export function classifyChanges(diff, files = []) {
  const lines = getChangedLines(diff);
  const scores = Object.fromEntries(CATEGORIES.map((category) => [category, 0]));

  for (const rule of rules) {
    for (const pattern of rule.content) {
      if (lines.some((line) => pattern.test(line))) scores[rule.category] += rule.contentWeight ?? 2;
    }
    for (const pattern of rule.path) {
      if (files.some((file) => pattern.test(file))) scores[rule.category] += rule.pathWeight ?? 1;
    }
  }

  const ranked = CATEGORIES
    .map((category) => ({ category, score: scores[category] }))
    .sort((left, right) => right.score - left.score);
  const [first, second] = ranked;
  const ambiguous = first.score === 0 || first.score - second.score < 2;

  return { category: ambiguous ? null : first.category, scores, ambiguous, ranked };
}

function fileSubject(files) {
  const labels = files
    .map((file) => file.split(/[\\/]/).pop().replace(/\.[^.]+$/, ""))
    .map((name) => name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[-_]+/g, " ").toLowerCase())
    .filter((name) => name && !/^(?:index|main|app|types|test|spec)$/.test(name))
    .slice(0, 2);

  if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;
  return labels[0] ?? "staged changes";
}

export function createCommitMessage(category, files) {
  const verb = category === "polish" ? "improve" : category === "unbreak" ? "fix" : "update";
  return `${category}: ${verb} ${fileSubject(files)}`;
}

export function isValidCommitMessage(message) {
  const firstLine = message.split(/\r?\n/, 1)[0].trim();
  return new RegExp(`^(?:${CATEGORIES.join("|")}):\\s+\\S`).test(firstLine);
}

function getStagedChanges() {
  const files = execFileSync("git", ["diff", "--cached", "--name-only", "--diff-filter=ACDMRTUXB"], { encoding: "utf8" })
    .split(/\r?\n/)
    .filter(Boolean);
  const diff = execFileSync("git", ["diff", "--cached", "--no-ext-diff", "--unified=0", "--"], {
    encoding: "utf8",
    maxBuffer: 10 * 1024 * 1024,
  });
  return { diff, files };
}

async function chooseCategory(ranked) {
  if (!stdin.isTTY) {
    throw new Error("The staged changes are ambiguous. Run this command in a terminal and choose a category.");
  }

  const prompt = createInterface({ input: stdin, output: stdout });
  try {
    stdout.write("Change purpose is ambiguous. Choose the dominant category:\n");
    CATEGORIES.forEach((category, index) => {
      stdout.write(`  ${index + 1}. ${category} (score ${ranked.find((item) => item.category === category).score})\n`);
    });
    const answer = await prompt.question("Category number: ");
    const index = Number.parseInt(answer, 10) - 1;
    if (!Number.isInteger(index) || index < 0 || index >= CATEGORIES.length) {
      throw new Error("Invalid category selection; no commit message was generated.");
    }
    return CATEGORIES[index];
  } finally {
    prompt.close();
  }
}

export async function suggestCommitMessage({ diff, files }) {
  if (files.length === 0 || !diff.trim()) {
    throw new Error("No staged changes found. Stage changes before requesting a suggestion.");
  }

  const result = classifyChanges(diff, files);
  const category = result.category ?? await chooseCategory(result.ranked);
  return createCommitMessage(category, files);
}

async function main(args) {
  if (args.includes("--help")) {
    stdout.write("Usage: npm run whackiest:suggest\n");
    stdout.write("Analyze staged changes and suggest a supported wHACKiest commit message.\n");
    return;
  }

  const validationIndex = args.indexOf("--validate-message");
  if (validationIndex !== -1) {
    const messageFile = args[validationIndex + 1];
    if (!messageFile) throw new Error("--validate-message requires a commit message file path.");
    if (!isValidCommitMessage(readFileSync(messageFile, "utf8"))) {
      throw new Error(`Commit message must start with a supported prefix and description (${CATEGORIES.join(", ")}).`);
    }
    return;
  }

  const { diff, files } = getStagedChanges();
  const message = await suggestCommitMessage({ diff, files });
  const messageFileIndex = args.indexOf("--write-message");

  if (messageFileIndex === -1) {
    stdout.write(`${message}\n`);
    return;
  }

  const messageFile = args[messageFileIndex + 1];
  if (!messageFile) throw new Error("--write-message requires a commit message file path.");
  const existing = readFileSync(messageFile, "utf8");
  writeFileSync(messageFile, `${message}\n\n${existing}`);
  stdout.write(`Suggested commit message: ${message}\n`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(`wHACKiest: ${error.message}`);
    process.exitCode = 1;
  });
}
