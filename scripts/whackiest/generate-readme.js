import { lstatSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeRepository } from "./analyze-repository.js";

export const GENERATED_START = "<!-- WHACKIEST:GENERATED:START -->";
export const GENERATED_END = "<!-- WHACKIEST:GENERATED:END -->";

const CATEGORY_SECTIONS = {
  "AI/ML": [
    "Project Overview",
    "Problem Statement",
    "Models and Algorithms",
    "Datasets",
    "Evaluation Metrics",
    "Technologies",
    "Installation",
    "Usage",
  ],
  "Web Application": [
    "Project Overview",
    "Features",
    "Technology Stack",
    "Architecture",
    "Installation",
    "Environment Configuration",
    "Usage",
    "Future Improvements",
  ],
  Fintech: [
    "Project Overview",
    "Financial Use Case",
    "Transaction Workflows",
    "Technologies",
    "Security Considerations",
    "Installation",
    "Usage",
  ],
  "Developer Tool": [
    "Project Overview",
    "Problem Solved",
    "Key Features",
    "Installation",
    "Commands",
    "Integrations",
    "Usage Examples",
    "Configuration",
  ],
  "Mobile Application": [
    "Project Overview",
    "Features",
    "Platforms",
    "Technology Stack",
    "Installation",
    "Usage",
    "Permissions",
    "Future Improvements",
  ],
  "Data Science": [
    "Project Overview",
    "Problem Statement",
    "Data Sources",
    "Analysis and Methods",
    "Evaluation",
    "Technologies",
    "Installation",
    "Usage",
  ],
  "Backend/API": [
    "Project Overview",
    "API Capabilities",
    "Technology Stack",
    "Architecture",
    "Installation",
    "Configuration",
    "Usage",
  ],
  "General Software Project": [
    "Project Overview",
    "Features",
    "Technologies",
    "Project Structure",
    "Installation",
    "Usage",
  ],
};

const HEADING_GROUPS = [
  ["Project Overview", "Overview"],
  ["Features", "Key Features", "Main Features", "Capabilities"],
  ["Technology Stack", "Technologies", "Tech Stack"],
  ["Architecture", "Project Structure"],
  ["Installation", "Getting Started", "Setup", "Install"],
  ["Environment Configuration", "Environment Variables", "Configuration"],
  ["Usage", "How to Use", "Usage Instructions"],
  ["Future Improvements", "Roadmap", "Future Work"],
  ["Problem Statement", "Problem Solved"],
  ["Security Considerations", "Security", "Privacy and Security", "Privacy & Security"],
  ["Commands", "Available Commands", "Scripts"],
  ["Integrations", "Third-Party Integrations"],
  ["Datasets", "Dataset", "Data Sources"],
  ["Evaluation Metrics", "Evaluation", "Metrics"],
  ["Models and Algorithms", "Models", "Algorithms"],
  ["Financial Use Case", "Financial Workflow"],
  ["Transaction Workflows", "Transaction Workflow", "Payments"],
  ["API Capabilities", "API", "Endpoints"],
  ["Platforms", "Supported Platforms"],
  ["Permissions", "Required Permissions"],
  ["Analysis and Methods", "Methods", "Analysis"],
  ["Configuration", "Config"],
  ["Usage Examples", "Examples"],
  ["Additional Documentation", "Additional Notes"],
];

function normalizeHeading(heading) {
  return heading
    .replace(/^\s*\d+[.)]\s*/, "")
    .replace(/[`*_~]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .toLowerCase();
}

function headingGroup(heading) {
  const normalized = normalizeHeading(heading);
  for (const group of HEADING_GROUPS) {
    if (group.some((candidate) => normalizeHeading(candidate) === normalized)) return normalizeHeading(group[0]);
  }
  if (/^(?:install|installation)\b/.test(normalized)) return "installation";
  if (/^(?:configure|configuration|environment variable)/.test(normalized)) return "environment configuration";
  return normalized;
}

function getManualReadme(existingReadme) {
  const startCount = existingReadme.split(GENERATED_START).length - 1;
  const endCount = existingReadme.split(GENERATED_END).length - 1;
  if (startCount === 0 && endCount === 0) return existingReadme;
  const startIndex = existingReadme.indexOf(GENERATED_START);
  const endIndex = existingReadme.indexOf(GENERATED_END);
  if (startCount !== 1 || endCount !== 1 || endIndex < startIndex) {
    throw new Error("README generated-section markers are missing, duplicated, or out of order.");
  }
  return `${existingReadme.slice(0, startIndex)}${existingReadme.slice(endIndex + GENERATED_END.length)}`;
}

function listContent(items, emptyMessage) {
  return items.length ? items.map((item) => `- ${item}`).join("\n") : emptyMessage;
}

function hasManualOverview(readme) {
  const preface = readme.split(/^#{2,6}\s/m, 1)[0];
  return preface.split(/\r?\n/).some((line) => {
    const trimmed = line.trim();
    return trimmed
      && !/^#\s/.test(trimmed)
      && !/^<!--/.test(trimmed)
      && !/^!\[/.test(trimmed)
      && !/^\[!\[/.test(trimmed)
      && !/^[-*_]{3,}$/.test(trimmed);
  });
}

function sectionContent(heading, analysis) {
  const notDocumented = (subject) => `No ${subject} information was found in the inspected project documentation.`;
  switch (heading) {
    case "Project Overview": {
      const lines = [
        analysis.purpose || "Project purpose is not documented. Add verified context to docs/project-context.md.",
      ];
      if (analysis.targetUsers) lines.push(`Target users: ${analysis.targetUsers}`);
      return lines.join("\n\n");
    }
    case "Purpose":
      return analysis.purpose || "Project purpose is not documented. Add verified context to docs/project-context.md.";
    case "Problem Statement":
    case "Problem Solved":
      return analysis.problemStatement || "No explicit problem statement was found. Add one to docs/project-context.md.";
    case "Features":
    case "Key Features":
      return listContent(
        analysis.features,
        analysis.sourceAreas.length
          ? `No feature list was found in documentation. Source entry areas detected: ${analysis.sourceAreas.join(", ")}.`
          : "No feature list was found in documentation or project context.",
      );
    case "Technology Stack":
    case "Technologies":
      return listContent(analysis.technologies, "No technologies were confidently detected from project manifests or documentation.");
    case "Architecture":
    case "Project Structure":
      return listContent(
        analysis.importantDirectories,
        "No relevant project directories were detected.",
      );
    case "Installation":
      return listContent(analysis.installationCommands, "No installation command could be inferred from the available manifests.");
    case "Usage":
    case "Commands":
      return listContent(analysis.usageCommands.map((command) => `\`${command}\``), "No runnable usage commands were detected in package manifests.");
    case "Usage Examples":
      return listContent(analysis.usageExamples, "No usage examples were documented in the inspected project files.");
    case "Environment Configuration":
    case "Configuration":
      return analysis.environmentVariables.length
        ? `Documented configuration variable names:\n${listContent(analysis.environmentVariables.map((name) => `\`${name}\``), "")}\n\nValues are not read from environment files or included here.`
        : "No environment-variable names were found in the inspected documentation. Add setup details to docs/project-context.md if required.";
    case "Future Improvements":
      return listContent(analysis.futureImprovements, notDocumented("future-improvement"));
    case "Models and Algorithms":
    case "Analysis and Methods":
      return listContent(analysis.modelsAndAlgorithms, notDocumented("model or algorithm"));
    case "Datasets":
    case "Data Sources":
      return listContent(analysis.datasets, notDocumented("dataset or data-source"));
    case "Evaluation Metrics":
    case "Evaluation":
      return listContent(analysis.evaluationMetrics, notDocumented("evaluation-metric"));
    case "Financial Use Case":
      return listContent(analysis.financialUseCase, notDocumented("financial use-case"));
    case "Transaction Workflows":
      return listContent(analysis.transactionWorkflows, notDocumented("transaction-workflow"));
    case "Security Considerations":
      return listContent(
        analysis.securityNotes,
        "No security controls or guarantees were documented in the inspected project files; review these before making security claims.",
      );
    case "Integrations": {
      const integrations = analysis.technologies.filter((technology) =>
        /Gemini|Supabase|Firebase|MediaPipe|Google Gen AI/i.test(technology),
      );
      return listContent(integrations, "No external integrations were confidently identified.");
    }
    case "Platforms":
      return listContent(analysis.platforms, "No mobile target platforms were documented in the inspected project files.");
    case "Permissions":
      return listContent(analysis.permissions, notDocumented("platform-permission"));
    case "API Capabilities":
      return analysis.features.length
        ? listContent(analysis.features, "No API capabilities were documented.")
        : "No API capabilities were documented in the inspected project files.";
    case "Additional Documentation":
      return listContent(
        analysis.additionalRequirements,
        "No additional documentation requirements were specified.",
      );
    default:
      return "No verified details were detected for this section.";
  }
}

export function buildGeneratedSection(analysis, manualReadme = "") {
  const requested = [
    ...(CATEGORY_SECTIONS[analysis.category] ?? CATEGORY_SECTIONS["General Software Project"]),
    ...(analysis.additionalRequirements?.length ? ["Additional Documentation"] : []),
  ];
  const existingGroups = new Set(
    [...manualReadme.matchAll(/^#{1,6}\s+(.+?)\s*#*\s*$/gm)].map((match) => headingGroup(match[1])),
  );
  const generatedGroups = new Set();
  const headings = requested.filter((heading) => {
    const group = headingGroup(heading);
    if (
      existingGroups.has(group)
      || generatedGroups.has(group)
      || (heading === "Project Overview" && hasManualOverview(manualReadme))
    ) return false;
    generatedGroups.add(group);
    return true;
  });

  return headings
    .map((heading) => `## ${heading}\n\n${sectionContent(heading, analysis)}`)
    .join("\n\n");
}

export function mergeGeneratedSection(existingReadme, generatedContent) {
  getManualReadme(existingReadme);
  const startCount = existingReadme.split(GENERATED_START).length - 1;
  const endCount = existingReadme.split(GENERATED_END).length - 1;

  if (!generatedContent.trim() && startCount === 0 && endCount === 0) return existingReadme;
  if (startCount === 1 && endCount === 1) {
    const startIndex = existingReadme.indexOf(GENERATED_START);
    const endIndex = existingReadme.indexOf(GENERATED_END);
    const before = existingReadme.slice(0, startIndex + GENERATED_START.length);
    const after = existingReadme.slice(endIndex);
    return `${before}\n\n${generatedContent}\n\n${after}`;
  }

  const separator = !existingReadme ? "" : existingReadme.endsWith("\n\n") ? "" : existingReadme.endsWith("\n") ? "\n" : "\n\n";
  return `${existingReadme}${separator}${GENERATED_START}\n\n${generatedContent}\n\n${GENERATED_END}\n`;
}

export function generateReadme(repositoryRoot = process.cwd(), { dryRun = false } = {}) {
  const root = resolve(repositoryRoot);
  const readmePath = resolve(root, "README.md");
  const analysis = analyzeRepository(root);
  let existingReadme = "";
  try {
    if (!lstatSync(readmePath).isFile()) {
      throw new Error("README.md is not a regular file; refusing to follow a symlink or special file.");
    }
    existingReadme = readFileSync(readmePath, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const manualReadme = getManualReadme(existingReadme);
  const generatedContent = buildGeneratedSection(analysis, manualReadme);
  const content = mergeGeneratedSection(existingReadme, generatedContent);
  const changed = content !== existingReadme;

  if (changed && !dryRun) writeFileSync(readmePath, content, "utf8");
  return { analysis, content, changed, dryRun, readmePath };
}

function parseArguments(args) {
  const options = { root: process.cwd(), dryRun: false, help: false };
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === "--root") {
      const value = args[index + 1];
      if (!value) throw new Error("--root requires a directory path.");
      options.root = resolve(value);
      index += 1;
    } else if (args[index] === "--dry-run" || args[index] === "--preview") {
      options.dryRun = true;
    } else if (args[index] === "--help" || args[index] === "-h") {
      options.help = true;
    } else {
      throw new Error(`Unknown option: ${args[index]}`);
    }
  }
  return options;
}

function main(args) {
  const options = parseArguments(args);
  if (options.help) {
    console.log("Usage: node scripts/whackiest/generate-readme.js [--root <directory>] [--dry-run]");
    return;
  }
  const result = generateReadme(options.root, { dryRun: options.dryRun });
  if (options.dryRun) {
    process.stdout.write(result.content);
  } else {
    console.log(result.changed ? `Updated ${result.readmePath}` : "README.md is already up to date.");
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(`wHACKiest: ${error.message}`);
    process.exitCode = 1;
  }
}
