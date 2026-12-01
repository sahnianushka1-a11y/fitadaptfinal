import assert from "node:assert/strict";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { analyzeRepository } from "./analyze-repository.js";
import {
  GENERATED_END,
  GENERATED_START,
  buildGeneratedSection,
  generateReadme,
  mergeGeneratedSection,
} from "./generate-readme.js";

function createProject(t, files = {}) {
  const root = mkdtempSync(join(tmpdir(), "whackiest-readme-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [path, content] of Object.entries(files)) {
    const fullPath = join(root, path);
    mkdirSync(join(fullPath, ".."), { recursive: true });
    writeFileSync(fullPath, content, "utf8");
  }
  return root;
}

function writeContext(category, features = "- Verified project feature.") {
  return [
    "# Project Context",
    "",
    "## Project Purpose",
    "A factual project purpose.",
    "",
    "## Problem Statement",
    "A documented problem.",
    "",
    "## Target Users",
    "Project users.",
    "",
    "## Main Features",
    features,
    "",
    "## Preferred Category",
    category,
    "",
    "## Additional Documentation Requirements",
    "",
  ].join("\n");
}

test("detects the supported project categories from repository evidence", (t) => {
  const cases = [
    ["AI/ML", { "requirements.txt": "torch==2.1.0\n" }],
    ["Web Application", { "package.json": JSON.stringify({ dependencies: { react: "18.0.0" } }) }],
    ["Developer Tool", { "package.json": JSON.stringify({ name: "sample-cli", bin: { sample: "./cli.js" } }) }],
    ["Fintech", { "README.md": "# PayFlow\n\nA fintech application for payment transactions.\n" }],
    ["Mobile Application", { "package.json": JSON.stringify({ dependencies: { expo: "1.0.0" } }) }],
    ["Data Science", { "requirements.txt": "pandas==2.0.0\n" }],
    ["Backend/API", { "package.json": JSON.stringify({ dependencies: { express: "5.0.0" } }) }],
    ["General Software Project", { "README.md": "# Small Project\n\nA small utility.\n" }],
  ];

  for (const [category, files] of cases) {
    const root = createProject(t, files);
    assert.equal(analyzeRepository(root).category, category);
  }
});

test("detects technologies from package and language manifests without running scripts", (t) => {
  const root = createProject(t, {
    "package.json": JSON.stringify({
      dependencies: { react: "18.0.0", express: "5.0.0" },
      devDependencies: { typescript: "5.0.0", vite: "7.0.0" },
      scripts: { dev: "node -e \"require('fs').writeFileSync('executed.txt', 'bad')\"" },
    }),
    "requirements.txt": "pandas==2.0.0\n",
    "pyproject.toml": "[project]\ndependencies = [\"polars>=1.0\"]\n",
    "src/App.tsx": "export function App() { return null; }\n",
    ".env": "GEMINI_API_KEY=must-not-be-read\n",
    "private-key.pem": "private-key-material\n",
  });
  const analysis = analyzeRepository(root);

  for (const technology of ["Node.js", "React", "Express", "TypeScript", "Vite", "Python", "pandas", "Polars"]) {
    assert.ok(analysis.technologies.includes(technology), `${technology} should be detected`);
  }
  assert.equal(analysis.scannedFiles.some((path) => path.includes(".env") || path.includes("private-key")), false);
  assert.equal(analysis.scannedFiles.includes("executed.txt"), false);
  assert.equal(existsSync(join(root, "executed.txt")), false);
  assert.equal(analysis.technologies.includes("GEMINI_API_KEY"), false);
});

test("detects languages and frameworks from Go, Rust, and Maven manifests", (t) => {
  const root = createProject(t, {
    "go.mod": "module example.test/service\n\ngo 1.22\nrequire github.com/gin-gonic/gin v1.0.0\n",
    "Cargo.toml": "[package]\nname = \"sample\"\n[dependencies]\naxum = \"1.0\"\n",
    "pom.xml": "<project><dependencies><dependency><artifactId>junit</artifactId></dependency></dependencies></project>",
  });
  const analysis = analyzeRepository(root);

  for (const technology of ["Go", "Gin", "Rust", "Axum", "Java", "JUnit"]) {
    assert.ok(analysis.technologies.includes(technology), `${technology} should be detected`);
  }
});

test("loads project purpose, features, and a preferred category from project context", (t) => {
  const root = createProject(t, {
    "docs/project-context.md": writeContext("Developer Tool", "- Adds a verified command."),
  });
  const analysis = analyzeRepository(root);

  assert.equal(analysis.category, "Developer Tool");
  assert.equal(analysis.purpose, "A factual project purpose.");
  assert.deepEqual(analysis.features, ["Adds a verified command."]);
  assert.equal(analysis.hasProjectContext, true);
});

test("handles a missing project context without failing or inventing a purpose", (t) => {
  const root = createProject(t, {});
  const analysis = analyzeRepository(root);
  const section = buildGeneratedSection(analysis);

  assert.equal(analysis.hasProjectContext, false);
  assert.equal(analysis.purpose, "");
  assert.equal(analysis.category, "General Software Project");
  assert.match(section, /Project purpose is not documented/);
});

test("generates sections for the detected category using evidence from the project", (t) => {
  const root = createProject(t, {
    "README.md": "# Sample App\n\nA documented web application.\n\n## Key Features\n- A verified feature.\n",
    "package.json": JSON.stringify({
      dependencies: { react: "18.0.0" },
      scripts: { dev: "vite" },
    }),
    "src/screens/Home.tsx": "export function Home() { return null; }\n",
  });
  const analysis = analyzeRepository(root);
  const section = buildGeneratedSection(analysis, readFileSync(join(root, "README.md"), "utf8"));

  assert.equal(analysis.category, "Web Application");
  assert.doesNotMatch(section, /## Project Overview/);
  assert.match(section, /## Technology Stack/);
  assert.match(section, /React/);
  assert.match(section, /npm run dev/);
  assert.doesNotMatch(section, /## Features/);
});

test("renders category-specific sections and maintainer-specified documentation", () => {
  const base = {
    purpose: "Verified purpose.",
    problemStatement: "Verified problem.",
    targetUsers: "Verified users.",
    sourceAreas: [],
    features: [],
    technologies: [],
    importantDirectories: [],
    installationCommands: [],
    usageCommands: [],
    usageExamples: [],
    environmentVariables: [],
    modelsAndAlgorithms: [],
    datasets: [],
    evaluationMetrics: [],
    futureImprovements: [],
    securityNotes: [],
    permissions: [],
    platforms: [],
    financialUseCase: [],
    transactionWorkflows: [],
    additionalRequirements: [],
  };
  const aiReadme = buildGeneratedSection({ ...base, category: "AI/ML" });
  const fintechReadme = buildGeneratedSection({ ...base, category: "Fintech" });
  const toolReadme = buildGeneratedSection({
    ...base,
    category: "Developer Tool",
    additionalRequirements: ["Document the supported shell environments."],
  });

  assert.match(aiReadme, /## Models and Algorithms/);
  assert.match(aiReadme, /## Datasets/);
  assert.match(aiReadme, /## Evaluation Metrics/);
  assert.match(fintechReadme, /## Transaction Workflows/);
  assert.match(fintechReadme, /## Security Considerations/);
  assert.match(toolReadme, /## Commands/);
  assert.match(toolReadme, /## Integrations/);
  assert.match(toolReadme, /## Additional Documentation[\s\S]*supported shell environments/);
});

test("preserves manual README text and updates only a marked generated region", () => {
  const manualPrefix = "# Manual README\n\nKeep this paragraph exactly.\n\n";
  const oldGenerated = "## Old generated section";
  const manualSuffix = "\n\n## Maintainer Notes\n\nDo not remove these notes.\n";
  const existing = `${manualPrefix}${GENERATED_START}\n\n${oldGenerated}\n\n${GENERATED_END}${manualSuffix}`;
  const updated = mergeGeneratedSection(existing, "## New generated section");

  assert.ok(updated.startsWith(manualPrefix));
  assert.ok(updated.endsWith(manualSuffix));
  assert.match(updated, /## New generated section/);
  assert.doesNotMatch(updated, /## Old generated section/);
});

test("preview mode returns generated content without writing README.md", (t) => {
  const initialReadme = "# Manual README\n\nKeep this text.\n";
  const root = createProject(t, { "README.md": initialReadme });
  const result = generateReadme(root, { dryRun: true });

  assert.equal(result.dryRun, true);
  assert.equal(result.changed, true);
  assert.match(result.content, new RegExp(GENERATED_START));
  assert.equal(readFileSync(join(root, "README.md"), "utf8"), initialReadme);
});

test("documents environment variable names without copying their values", (t) => {
  const root = createProject(t, {
    "README.md": "# Sample App\n\nA web application.\n\n## Setup\n\n```env\nAPI_TOKEN=do-not-copy-this-value\n```\n",
    "package.json": JSON.stringify({ dependencies: { react: "18.0.0" } }),
  });
  const result = generateReadme(root, { dryRun: true });
  const generatedStart = result.content.indexOf(GENERATED_START) + GENERATED_START.length;
  const generatedEnd = result.content.indexOf(GENERATED_END);
  const generatedContent = result.content.slice(generatedStart, generatedEnd);

  assert.match(result.content, /API_TOKEN/);
  assert.doesNotMatch(generatedContent, /do-not-copy-this-value/);
});

test("does not duplicate generated sections or headings already written manually", (t) => {
  const root = createProject(t, {
    "README.md": "# Existing App\n\n## Features\n\nManual feature list.\n",
    "package.json": JSON.stringify({ dependencies: { react: "18.0.0" } }),
  });
  const first = generateReadme(root);
  const second = generateReadme(root);

  assert.equal(first.changed, true);
  assert.equal(second.changed, false);
  assert.equal(second.content.split(GENERATED_START).length - 1, 1);
  assert.equal(second.content.split("## Features").length - 1, 1);
  assert.equal(readFileSync(join(root, "README.md"), "utf8"), first.content);
});

test("preserves the original README byte-for-byte before the appended generated markers", (t) => {
  const original = "# Existing Documentation\r\n\r\nManual paragraph without a final newline.";
  const root = createProject(t, { "README.md": original });
  const result = generateReadme(root, { dryRun: true });

  assert.ok(result.content.startsWith(`${original}\n\n${GENERATED_START}`));
  assert.ok(result.content.endsWith(`${GENERATED_END}\n`));
});

test("rejects malformed or repeated generated markers instead of overwriting content", () => {
  assert.throws(() => mergeGeneratedSection(`${GENERATED_START}\ntext`, "new"), /markers/);
  assert.throws(
    () => mergeGeneratedSection(`${GENERATED_START}\na\n${GENERATED_END}\n${GENERATED_START}\nb\n${GENERATED_END}`, "new"),
    /markers/,
  );
});
