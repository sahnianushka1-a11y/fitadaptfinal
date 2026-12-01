import { lstatSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const PROJECT_CATEGORIES = [
  "AI/ML",
  "Web Application",
  "Developer Tool",
  "Fintech",
  "Mobile Application",
  "Data Science",
  "Backend/API",
  "General Software Project",
];

const IGNORED_DIRECTORIES = new Set([
  ".git",
  "node_modules",
  "dist",
  "build",
  "coverage",
  "vendor",
  ".next",
  ".nuxt",
  ".turbo",
  ".cache",
  "target",
  "out",
  "bin",
  "obj",
]);
const MANIFEST_NAMES = new Set([
  "package.json",
  "requirements.txt",
  "pyproject.toml",
  "cargo.toml",
  "go.mod",
  "pom.xml",
  "pubspec.yaml",
]);
const SOURCE_EXTENSIONS = new Set([
  ".c", ".cc", ".cpp", ".cs", ".dart", ".go", ".h", ".html", ".hpp", ".java", ".js", ".jsx",
  ".kt", ".mjs", ".php", ".py", ".rb", ".rs", ".swift", ".ts", ".tsx", ".vue",
]);
const DOCUMENT_EXTENSIONS = new Set([".md", ".mdx", ".rst", ".txt"]);
const MAX_FILES = 500;
const MAX_FILE_BYTES = 192 * 1024;
const MAX_TOTAL_BYTES = 3 * 1024 * 1024;

const PACKAGE_TECHNOLOGIES = new Map([
  ["@mediapipe/tasks-vision", "MediaPipe Tasks Vision"],
  ["@tensorflow/tfjs", "TensorFlow.js"],
  ["@supabase/supabase-js", "Supabase"],
  ["@google/genai", "Google Gen AI SDK"],
  ["@vitejs/plugin-react", "Vite"],
  ["react-native", "React Native"],
  ["spring-boot-starter-web", "Spring Boot"],
  ["actix-web", "Actix Web"],
  ["tailwindcss", "Tailwind CSS"],
  ["spring-boot", "Spring Boot"],
  ["scikit-learn", "scikit-learn"],
  ["@angular/core", "Angular"],
  ["@nestjs/core", "NestJS"],
  ["@prisma/client", "Prisma"],
  ["@google/generative-ai", "Google Generative AI SDK"],
  ["expo", "Expo"],
  ["flutter", "Flutter"],
  ["actix", "Actix Web"],
  ["axum", "Axum"],
  ["spring", "Spring"],
  ["tokio", "Tokio"],
  ["gin", "Gin"],
  ["polars", "Polars"],
  ["numpy", "NumPy"],
  ["pandas", "pandas"],
  ["junit", "JUnit"],
  ["react-dom", "React"],
  ["typescript", "TypeScript"],
  ["next", "Next.js"],
  ["vite", "Vite"],
  ["react", "React"],
  ["vue", "Vue"],
  ["svelte", "Svelte"],
  ["express", "Express"],
  ["fastify", "Fastify"],
  ["koa", "Koa"],
  ["flask", "Flask"],
  ["django", "Django"],
  ["fastapi", "FastAPI"],
  ["tensorflow", "TensorFlow"],
  ["torch", "PyTorch"],
  ["pytorch", "PyTorch"],
  ["keras", "Keras"],
  ["xgboost", "XGBoost"],
  ["scipy", "SciPy"],
  ["jupyter", "Jupyter"],
  ["firebase", "Firebase"],
  ["lucide-react", "Lucide React"],
  ["jest", "Jest"],
  ["vitest", "Vitest"],
]);

const SOURCE_TECHNOLOGIES = [
  [/\bmediapipe(?:\s+tasks\s+vision)?\b/i, "MediaPipe Tasks Vision"],
  [/\bgoogle(?:'s)?\s+gemini(?:\s+api)?\b/i, "Google Gemini API"],
  [/\bscikit-learn\b/i, "scikit-learn"],
  [/\btensorflow(?:\.js)?\b/i, "TensorFlow"],
  [/\breact\s+native\b/i, "React Native"],
  [/\bnext\.js\b/i, "Next.js"],
  [/\btailwind\s+css\b/i, "Tailwind CSS"],
  [/\btypescript\b/i, "TypeScript"],
  [/\bjavascript\b/i, "JavaScript"],
  [/\bexpress(?:\.js)?\b/i, "Express"],
  [/\bfastapi\b/i, "FastAPI"],
  [/\bflutter\b/i, "Flutter"],
  [/\breact\b/i, "React"],
  [/\bvue(?:\.js)?\b/i, "Vue"],
  [/\bsvelte\b/i, "Svelte"],
  [/\bpostgres(?:ql)?\b/i, "PostgreSQL"],
  [/\bsupabase\b/i, "Supabase"],
];

function toPosixPath(path) {
  return path.split(sep).join("/");
}

function isSecretPath(path) {
  const parts = path.split(/[\\/]/);
  return parts.some((part) =>
    /^\.env(?:\.|$)/i.test(part)
    || /(?:secret|credential|private[-_]?key)/i.test(part)
    || /\.(?:pem|p12|pfx|key)$/i.test(part),
  );
}

function isRelevantFile(path) {
  if (isSecretPath(path)) return false;
  const name = basename(path).toLowerCase();
  if (MANIFEST_NAMES.has(name)) return true;
  if (/^readme(?:[.-].*)?\.md$/i.test(name)) return true;
  const pathParts = path.split(/[\\/]/);
  if (
    DOCUMENT_EXTENSIONS.has(extname(name))
    && (pathParts.length === 1 || pathParts.some((part) => part.toLowerCase() === "docs"))
  ) {
    return true;
  }
  return SOURCE_EXTENSIONS.has(extname(name));
}

function discoverRepository(root) {
  const files = [];
  const directories = new Set();
  const warnings = [];
  let visitedEntries = 0;

  function visit(directory, depth) {
    if (depth > 8 || visitedEntries > 12000) return;
    let entries;
    try {
      entries = readdirSync(directory, { withFileTypes: true })
        .sort((left, right) => left.name.localeCompare(right.name));
    } catch {
      warnings.push(`Could not inspect directory: ${toPosixPath(relative(root, directory)) || "."}`);
      return;
    }

    for (const entry of entries) {
      visitedEntries += 1;
      if (visitedEntries > 12000) break;
      const absolutePath = join(directory, entry.name);
      const relativePath = toPosixPath(relative(root, absolutePath));

      if (entry.isDirectory()) {
        if (IGNORED_DIRECTORIES.has(entry.name.toLowerCase()) || entry.name.startsWith(".") || isSecretPath(relativePath)) continue;
        if (depth < 2) directories.add(`${relativePath}/`);
        visit(absolutePath, depth + 1);
      } else if (entry.isFile() && isRelevantFile(relativePath)) {
        files.push(relativePath);
      }
    }
  }

  visit(root, 0);
  files.sort((left, right) => {
    const priority = (path) => {
      const name = basename(path).toLowerCase();
      if (MANIFEST_NAMES.has(name)) return 0;
      if (/^readme(?:[.-].*)?\.md$/i.test(name)) return 1;
      if (path.split("/").includes("docs")) return 2;
      return 3;
    };
    return priority(left) - priority(right) || left.localeCompare(right);
  });

  if (files.length > MAX_FILES) {
    warnings.push(`Repository scan limited to the first ${MAX_FILES} relevant files.`);
  }
  return { files: files.slice(0, MAX_FILES), directories: [...directories].sort(), warnings };
}

function readTextFile(root, relativePath, remainingBytes) {
  try {
    const absolutePath = join(root, relativePath);
    const fileStats = lstatSync(absolutePath);
    if (!fileStats.isFile()) return null;
    const size = fileStats.size;
    if (size > MAX_FILE_BYTES || size > remainingBytes) return null;
    const buffer = readFileSync(absolutePath);
    if (buffer.includes(0)) return null;
    return buffer.toString("utf8");
  } catch {
    return null;
  }
}

function safeText(value, maxLength = 500) {
  const line = String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[`*_~]/g, "")
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (
    !line
    || /(?:api[_ -]?key|secret|token|password|private[_ -]?key|credential)\s*(?:[:=]|\bis\b)\s*\S+/i.test(line)
    || /\bbearer\s+[A-Za-z0-9._~+/-]{12,}/i.test(line)
  ) {
    return "";
  }

  return line
    .replace(/\b(?:sk-[A-Za-z0-9_-]{16,}|AIza[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9_]{20,})\b/g, "[REDACTED]")
    .slice(0, maxLength);
}

function stripGeneratedSection(text) {
  const start = "<!-- WHACKIEST:GENERATED:START -->";
  const end = "<!-- WHACKIEST:GENERATED:END -->";
  const startIndex = text.indexOf(start);
  const endIndex = text.indexOf(end);
  if (startIndex < 0 || endIndex < 0 || endIndex < startIndex) return text;
  return `${text.slice(0, startIndex)}${text.slice(endIndex + end.length)}`;
}

function parseMarkdownSections(text) {
  const sections = [];
  let current = null;
  for (const line of stripGeneratedSection(text).split(/\r?\n/)) {
    const heading = line.match(/^#{1,6}\s+(.+?)\s*#*\s*$/);
    if (heading) {
      if (current) sections.push(current);
      current = { heading: safeText(heading[1], 120), lines: [] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) sections.push(current);
  return sections;
}

function sectionText(section) {
  if (!section) return "";
  return section.lines
    .filter((line) => !/^\s*<!--/.test(line))
    .map((line) => safeText(line.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, ""), 500))
    .filter(Boolean)
    .join(" ");
}

function sectionBullets(sections, headingPattern) {
  const result = [];
  for (const section of sections) {
    if (!headingPattern.test(section.heading)) continue;
    for (const line of section.lines) {
      if (!/^\s*(?:[-*+]|\d+[.)])\s+/.test(line)) continue;
      const bullet = safeText(line.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, ""), 320);
      if (bullet) result.push(bullet);
    }
  }
  return unique(result);
}

function extractContext(text) {
  if (!text) {
    return {
      purpose: "",
      problemStatement: "",
      targetUsers: "",
      preferredCategory: undefined,
      invalidPreferredCategory: "",
      features: [],
      additionalRequirements: [],
    };
  }
  const sections = parseMarkdownSections(text);
  const values = new Map(sections.map((section) => [section.heading.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(), section]));
  const find = (...names) => {
    for (const name of names) {
      const key = name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      if (values.has(key)) return values.get(key);
    }
    return null;
  };
  const purpose = sectionText(find("project purpose", "purpose"));
  const problemStatement = sectionText(find("problem statement", "problem"));
  const targetUsers = sectionText(find("target users", "users"));
  const preferredCategoryText = sectionText(find("preferred category", "project category"));
  const additionalRequirements = sectionBullets(sections, /additional documentation requirements/i);
  const features = sectionBullets(sections, /^(?:main features|features|key features)$/i);
  const preferredCategory = PROJECT_CATEGORIES.find(
    (category) => category.toLowerCase() === preferredCategoryText.toLowerCase(),
  );

  return {
    purpose: safeText(purpose, 900),
    problemStatement: safeText(problemStatement, 900),
    targetUsers: safeText(targetUsers, 400),
    preferredCategory,
    invalidPreferredCategory: preferredCategoryText && !preferredCategory ? preferredCategoryText : "",
    features,
    additionalRequirements,
  };
}

function extractIntro(readme) {
  const lines = stripGeneratedSection(readme).split(/\r?\n/);
  const paragraphs = [];
  let current = [];
  for (const line of lines) {
    if (/^#{2,6}\s/.test(line)) break;
    if (/^#\s/.test(line) || /^\s*<!--/.test(line) || /^\s*[-*_]{3,}\s*$/.test(line) || /^\s*!\[/.test(line)) {
      continue;
    }
    if (!line.trim()) {
      if (current.length) {
        paragraphs.push(current.join(" "));
        current = [];
      }
      continue;
    }
    current.push(line.trim());
  }
  if (current.length) paragraphs.push(current.join(" "));
  return safeText(paragraphs.slice(0, 3).join(" "), 900);
}

function extractHeadingContent(sections, pattern) {
  const values = [];
  for (const section of sections) {
    if (!pattern.test(section.heading)) continue;
    const bullets = sectionBullets([section], /./);
    if (bullets.length) values.push(...bullets);
    else {
      const text = sectionText(section);
      if (text) values.push(text);
    }
  }
  return unique(values);
}

function parsePackageManifest(relativePath, text, warnings) {
  try {
    const manifest = JSON.parse(text);
    if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) return null;
    return {
      path: relativePath,
      type: "npm",
      data: manifest,
      dependencies: Object.keys({
        ...(manifest.dependencies ?? {}),
        ...(manifest.devDependencies ?? {}),
        ...(manifest.optionalDependencies ?? {}),
        ...(manifest.peerDependencies ?? {}),
      }),
    };
  } catch {
    warnings.push(`Could not parse JSON manifest: ${relativePath}`);
    return null;
  }
}

function packageNames(relativePath, text) {
  const name = basename(relativePath).toLowerCase();
  if (name === "requirements.txt") {
    return text.split(/\r?\n/).map((line) => line.match(/^\s*([A-Za-z0-9_.-]+)/)?.[1]).filter(Boolean);
  }
  if (name === "pyproject.toml") {
    const dependencyKeys = [...text.matchAll(/^\s*([A-Za-z0-9_.-]+)\s*(?:[=<>~!]|$)/gm)].map((match) => match[1]);
    const quotedPackages = [...text.matchAll(/["']([A-Za-z0-9_.-]+)(?:\[[^\]]+\])?(?:[<>=~!][^"']*)?["']/g)]
      .map((match) => match[1]);
    return [...dependencyKeys, ...quotedPackages];
  }
  if (name === "cargo.toml") {
    return [...text.matchAll(/^\s*([A-Za-z0-9_-]+)\s*=/gm)].map((match) => match[1]);
  }
  if (name === "go.mod") {
    return [...text.matchAll(/^\s*(?:module|require)\s+([^\s(]+)/gm)].map((match) => match[1].split("/").pop());
  }
  if (name === "pom.xml") {
    return [...text.matchAll(/<artifactId>\s*([^<]+)\s*<\/artifactId>/g)].map((match) => match[1]);
  }
  if (name === "pubspec.yaml") {
    return [...text.matchAll(/^\s{2}([A-Za-z0-9_-]+)\s*:/gm)].map((match) => match[1]);
  }
  return [];
}

function detectTechnologies(manifests, files) {
  const found = new Set();
  const packageKeys = [];
  for (const manifest of manifests) {
    if (manifest.type === "npm") packageKeys.push(...manifest.dependencies);
    else packageKeys.push(...packageNames(manifest.path, manifest.text));
    if (manifest.type === "npm") found.add("Node.js");
    if (manifest.type === "go.mod") found.add("Go");
    if (manifest.type === "cargo.toml") found.add("Rust");
    if (manifest.type === "pom.xml") found.add("Java");
    if (manifest.type === "requirements.txt" || manifest.type === "pyproject.toml") found.add("Python");
    if (manifest.type === "pubspec.yaml") {
      found.add("Dart");
      found.add("Flutter");
    }
  }

  for (const dependency of packageKeys) {
    const key = dependency.toLowerCase();
    const exact = PACKAGE_TECHNOLOGIES.get(key);
    if (exact) found.add(exact);
    for (const [packageName, technology] of PACKAGE_TECHNOLOGIES) {
      if (key === packageName || key.endsWith(`.${packageName}`) || key.endsWith(`/${packageName}`)) {
        found.add(technology);
      }
    }
  }

  const sourceAndDocs = files.map((file) => file.text).join("\n");
  for (const [pattern, technology] of SOURCE_TECHNOLOGIES) {
    if (pattern.test(sourceAndDocs)) found.add(technology);
  }
  const extensionTechnologies = new Map([
    [".c", "C"],
    [".cc", "C++"],
    [".cpp", "C++"],
    [".cs", "C#"],
    [".dart", "Dart"],
    [".go", "Go"],
    [".java", "Java"],
    [".js", "JavaScript"],
    [".jsx", "JavaScript"],
    [".kt", "Kotlin"],
    [".mjs", "JavaScript"],
    [".php", "PHP"],
    [".py", "Python"],
    [".rb", "Ruby"],
    [".rs", "Rust"],
    [".swift", "Swift"],
    [".ts", "TypeScript"],
    [".tsx", "TypeScript"],
  ]);
  for (const file of files) {
    const technology = extensionTechnologies.get(extname(file.path).toLowerCase());
    if (technology) found.add(technology);
  }
  return [...found].sort((left, right) => left.localeCompare(right));
}

function findProjectName(readme, rootManifest, root) {
  const title = stripGeneratedSection(readme).match(/^#\s+(.+)$/m)?.[1] ?? "";
  const markdownName = safeText(title.split(/\s+[—|:]\s+/)[0], 100);
  if (markdownName) return markdownName;
  const manifestName = safeText(rootManifest?.data?.name ?? "", 100);
  if (manifestName) return manifestName;
  return safeText(basename(root), 100) || "Unnamed Project";
}

function detectCategory({ context, text, manifests, technologies, directories }) {
  if (context.preferredCategory) {
    return {
      category: context.preferredCategory,
      reason: "Selected in docs/project-context.md.",
    };
  }

  const allText = text.toLowerCase();
  const dependencyNames = manifests.flatMap((manifest) =>
    manifest.type === "npm" ? manifest.dependencies.map((item) => item.toLowerCase()) : packageNames(manifest.path, manifest.text).map((item) => item.toLowerCase()),
  );
  const hasDependency = (names) => names.some((name) =>
    dependencyNames.some((dependency) =>
      dependency === name || dependency.endsWith(`/${name}`) || dependency.startsWith(`${name}-`),
    ),
  );
  const has = (pattern) => pattern.test(allText);

  if (
    has(/\b(?:fintech|financial|banking|wallet)\b/)
    && has(/\b(?:payment|transaction|wallet|ledger|banking)\w*\b/)
  ) {
    return { category: "Fintech", reason: "Financial-domain language and transaction-related terms were found in project documentation." };
  }
  if (  hasDependency(["react-native", "expo", "flutter", "cordova", "ionic"])
  || /\bmobile (?:application|app)\b/.test(allText)
  || directories.some((directory) => /(?:^|\/)(?:android|ios)\/?$/i.test(directory))) {
    return { category: "Mobile Application", reason: "Mobile framework or explicit mobile-application evidence was detected." };
  }
  if (
    hasDependency(["torch", "pytorch", "tensorflow", "@tensorflow/tfjs", "keras", "scikit-learn", "xgboost"])
    || /\b(?:ai\/ml project|machine learning project|model training pipeline)\b/.test(allText)
  ) {
    return { category: "AI/ML", reason: "Machine-learning frameworks or explicit model-training project evidence was detected." };
  }
  if (
    hasDependency(["pandas", "numpy", "scipy", "jupyter", "polars"])
    || /\bdata science project\b|\bdata analysis project\b|\bnotebook analysis\b/.test(allText)
    || directories.some((directory) => /(?:^|\/)notebooks?\/?$/i.test(directory))
  ) {
    return { category: "Data Science", reason: "Data-science libraries or explicit data-analysis project evidence was detected." };
  }

  const hasWebFramework = hasDependency(["react", "react-dom", "next", "vue", "svelte", "@angular/core", "vite"])
    || directories.some((directory) => /^(?:src\/)?(?:screens|pages|components)\//.test(directory))
    || /\b(?:web application|web app|website|frontend application)\b/.test(allText);
  if (hasWebFramework) {
    return { category: "Web Application", reason: "A frontend framework or application UI structure was detected." };
  }
  if (hasDependency(["express", "fastify", "koa", "fastapi", "flask", "django", "gin", "axum", "spring-boot"])) {
    return { category: "Backend/API", reason: "A backend framework was detected without a frontend application framework." };
  }
  if (/\b(?:backend api|api service|backend service|rest api)\b/.test(allText)) {
    return { category: "Backend/API", reason: "Project documentation describes a backend or API service." };
  }

  const rootPackage = manifests.find((manifest) => manifest.path === "package.json");
  const hasCli = Boolean(rootPackage?.data?.bin) || /\b(?:command[- ]line|developer tool|cli tool)\b/.test(allText);
  if (hasCli) {
    return { category: "Developer Tool", reason: "A CLI entry point or explicit developer-tool documentation was detected." };
  }
  return { category: "General Software Project", reason: "No stronger category signals were found in the inspected files." };
}

function detectSourceAreas(files) {
  const result = [];
  for (const file of files) {
    const match = file.path.match(/(?:^|\/)(?:screens|pages|routes)\/([^/]+)\.(?:js|jsx|ts|tsx)$/i);
    if (!match) continue;
    const title = match[1].replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[-_]+/g, " ").trim();
    if (title && !/^index$/i.test(title)) result.push(title);
  }
  return unique(result).slice(0, 12);
}

function detectDirectories(directories) {
  return directories
    .filter((directory) => directory.split("/").length <= 2)
    .slice(0, 24);
}

function detectCommands(manifests) {
  const installation = [];
  const usage = [];
  for (const manifest of manifests) {
    const relativeDirectory = manifest.path.includes("/") ? manifest.path.slice(0, manifest.path.lastIndexOf("/")) : "";
    const prefix = relativeDirectory ? ` --prefix ${relativeDirectory}` : "";
    if (manifest.type === "npm") {
      installation.push(relativeDirectory ? `npm --prefix ${relativeDirectory} install` : "npm install");
      for (const [name, script] of Object.entries(manifest.data.scripts ?? {})) {
        if (!/^[A-Za-z0-9:_-]+$/.test(name) || /error|no test specified/i.test(String(script))) continue;
        usage.push(relativeDirectory ? `npm${prefix} run ${name}` : `npm run ${name}`);
      }
    } else if (basename(manifest.path).toLowerCase() === "requirements.txt") {
      installation.push(`python -m pip install -r ${manifest.path}`);
    } else if (basename(manifest.path).toLowerCase() === "pyproject.toml") {
      installation.push(`python -m pip install -e ${relativeDirectory || "."}`);
    } else if (manifest.type === "go.mod") {
      installation.push(`go mod download${relativeDirectory ? ` (from ${relativeDirectory})` : ""}`);
      usage.push(`go run .${relativeDirectory ? ` (from ${relativeDirectory})` : ""}`);
    } else if (manifest.type === "cargo.toml") {
      installation.push(`cargo build${relativeDirectory ? ` (from ${relativeDirectory})` : ""}`);
      usage.push(`cargo run${relativeDirectory ? ` (from ${relativeDirectory})` : ""}`);
    } else if (manifest.type === "pom.xml") {
      installation.push(`mvn -f ${manifest.path} install`);
      usage.push(`mvn -f ${manifest.path} exec:java`);
    } else if (manifest.type === "pubspec.yaml") {
      installation.push(`flutter pub get${relativeDirectory ? ` (from ${relativeDirectory})` : ""}`);
      usage.push(`flutter run${relativeDirectory ? ` (from ${relativeDirectory})` : ""}`);
    }
  }
  return { installation: unique(installation), usage: unique(usage).slice(0, 30) };
}

function extractEnvironmentVariableNames(documentationText) {
  const names = new Set();
  for (const line of documentationText.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z][A-Z0-9_]{1,})\s*=\s*/);
    if (match) names.add(match[1]);
  }
  return [...names].sort();
}

function unique(values) {
  const seen = new Set();
  return values.filter((value) => {
    const key = value.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function analyzeRepository(repositoryRoot = process.cwd()) {
  const root = resolve(repositoryRoot);
  let rootStats;
  try {
    rootStats = statSync(root);
  } catch {
    throw new Error(`Repository directory does not exist: ${root}`);
  }
  if (!rootStats.isDirectory()) throw new Error(`Repository path is not a directory: ${root}`);

  const inventory = discoverRepository(root);
  const fileContents = [];
  let totalBytes = 0;
  for (const path of inventory.files) {
    if (totalBytes >= MAX_TOTAL_BYTES) break;
    const content = readTextFile(root, path, MAX_TOTAL_BYTES - totalBytes);
    if (content === null) continue;
    totalBytes += Buffer.byteLength(content, "utf8");
    fileContents.push({ path, text: content });
  }
  if (totalBytes >= MAX_TOTAL_BYTES) inventory.warnings.push("Repository text scan reached its size limit.");

  const primaryReadme = fileContents.find((file) => file.path.toLowerCase() === "readme.md")
    ?? fileContents.find((file) => /^readme(?:[.-].*)?\.md$/i.test(basename(file.path)));
  const rootReadme = primaryReadme?.text ?? "";
  const docs = fileContents.filter((file) =>
    /^readme(?:[.-].*)?\.md$/i.test(basename(file.path))
    || (DOCUMENT_EXTENSIONS.has(extname(file.path).toLowerCase()) && file.path.split("/").includes("docs")),
  );
  const contextPath = join(root, "docs", "project-context.md");
  const contextContents = readTextFile(root, toPosixPath(relative(root, contextPath)), MAX_FILE_BYTES);
  const context = extractContext(contextContents);
  const parsedDocs = docs
    .filter((file) => file.path.toLowerCase() !== "docs/project-context.md")
    .map((file) => ({ path: file.path, text: stripGeneratedSection(file.text), sections: parseMarkdownSections(file.text) }));
  const docText = parsedDocs.map((file) => file.text).join("\n");
  const projectEvidenceFiles = fileContents.filter((file) =>
    !/^scripts\/whackiest\/(?:analyze-repository|generate-readme|readme-generator\.test)\.js$/i.test(file.path)
    && !/\.(?:test|spec)\.[cm]?[jt]sx?$/i.test(file.path),
  );
  const sourceAndManifestText = projectEvidenceFiles.map((file) => file.text).join("\n");
  const manifestFiles = fileContents.filter((file) => MANIFEST_NAMES.has(basename(file.path).toLowerCase()));
  const manifests = manifestFiles.map((file) => {
    const name = basename(file.path).toLowerCase();
    if (name === "package.json") return parsePackageManifest(file.path, file.text, inventory.warnings);
    return { path: file.path, type: name, text: file.text };
  }).filter(Boolean);

  const rootPackage = manifests.find((manifest) => manifest.path === "package.json");
  const contextFeatures = context.features;
  const docFeatures = parsedDocs.flatMap((file) =>
    sectionBullets(file.sections, /feature|capabilit|functionalit|what (?:the )?project does/i),
  );
  const features = (contextFeatures.length ? unique(contextFeatures) : unique(docFeatures)).slice(0, 16);
  const category = detectCategory({
    context,
    text: `${docText}\n${contextContents ?? ""}\n${sourceAndManifestText}`,
    manifests,
    directories: inventory.directories,
  });
  const commands = detectCommands(manifests);
  const technologies = detectTechnologies(manifests, projectEvidenceFiles);
  const rootManifest = rootPackage;
  const projectName = findProjectName(rootReadme, rootManifest, root);
  const documentationPurpose = extractIntro(rootReadme)
    || parsedDocs.filter((file) => file.path !== primaryReadme?.path).map((file) => extractIntro(file.text)).find(Boolean)
    || "";
  const purpose = context.purpose || documentationPurpose || safeText(rootManifest?.data?.description ?? "", 900);
  const problemStatement = context.problemStatement
    || unique(parsedDocs.flatMap((file) => extractHeadingContent(file.sections, /problem statement|problem\b/i)))[0]
    || "";
  const targetUsers = context.targetUsers;
  const modelsAndAlgorithms = unique([
    ...parsedDocs.flatMap((file) => extractHeadingContent(file.sections, /models? and algorithms?|algorithms? and models?/i)),
    ...((/gemini(?: api)?/i.test(sourceAndManifestText)) ? ["Google Gemini API integration"] : []),
    ...((/pose_landmarker|PoseLandmarker/i.test(sourceAndManifestText)) ? ["MediaPipe Pose Landmarker"] : []),
  ]);
  const datasets = unique(parsedDocs.flatMap((file) => extractHeadingContent(file.sections, /datasets?|data sources?/i)));
  const evaluationMetrics = unique(parsedDocs.flatMap((file) => extractHeadingContent(file.sections, /evaluation metrics?|model evaluation|metrics/i)));
  const futureImprovements = unique(parsedDocs.flatMap((file) => extractHeadingContent(file.sections, /future improvements?|roadmap/i)));
  const securityNotes = unique(parsedDocs.flatMap((file) => extractHeadingContent(file.sections, /security|privacy/i)));
  const usageExamples = unique(parsedDocs.flatMap((file) => extractHeadingContent(file.sections, /usage examples?|how to use|examples/i)));
  const permissions = unique([
    ...parsedDocs.flatMap((file) => extractHeadingContent(file.sections, /permissions?|camera access/i)),
    ...securityNotes.filter((note) => /\bpermission\b|\bpermissions\b/i.test(note)),
  ]);
  const platforms = [];
  if (inventory.directories.some((directory) => /(?:^|\/)android\/?$/i.test(directory))) platforms.push("Android");
  if (inventory.directories.some((directory) => /(?:^|\/)ios\/?$/i.test(directory))) platforms.push("iOS");
  if (!platforms.length && technologies.includes("React Native")) {
    if (/\bandroid\b/i.test(docText)) platforms.push("Android");
    if (/\bios\b/i.test(docText)) platforms.push("iOS");
  }
  const financialUseCase = unique(parsedDocs.flatMap((file) => extractHeadingContent(file.sections, /financial use case|financial workflow/i)));
  const transactionWorkflows = unique(parsedDocs.flatMap((file) => extractHeadingContent(file.sections, /transaction workflows?|payments?|transaction flow/i)));

  if (context.invalidPreferredCategory) {
    inventory.warnings.push(`Unknown preferred category in docs/project-context.md: ${context.invalidPreferredCategory}`);
  }

  return {
    root,
    projectName,
    purpose,
    problemStatement,
    targetUsers,
    category: category.category,
    categoryReason: category.reason,
    technologies,
    features,
    sourceAreas: detectSourceAreas(fileContents),
    importantDirectories: detectDirectories(inventory.directories),
    installationCommands: commands.installation,
    usageCommands: commands.usage,
    usageExamples,
    environmentVariables: extractEnvironmentVariableNames(docText),
    modelsAndAlgorithms,
    datasets,
    evaluationMetrics,
    futureImprovements,
    securityNotes,
    permissions,
    platforms,
    financialUseCase,
    transactionWorkflows,
    additionalRequirements: context.additionalRequirements,
    hasProjectContext: Boolean(contextContents),
    warnings: unique(inventory.warnings),
    scannedFiles: fileContents.map((file) => file.path),
  };
}

function printReport(analysis) {
  const lines = [
    `Project: ${analysis.projectName}`,
    `Purpose: ${analysis.purpose || "Not documented"}`,
    `Category: ${analysis.category}`,
    `Category evidence: ${analysis.categoryReason}`,
    `Technologies: ${analysis.technologies.join(", ") || "None detected"}`,
    `Features: ${analysis.features.join("; ") || "None documented"}`,
    `Directories: ${analysis.importantDirectories.join(", ") || "None detected"}`,
    `Installation: ${analysis.installationCommands.join(" | ") || "No install command detected"}`,
    `Usage: ${analysis.usageCommands.join(" | ") || "No usage command detected"}`,
  ];
  if (analysis.warnings.length) lines.push(`Warnings: ${analysis.warnings.join(" | ")}`);
  return `${lines.join("\n")}\n`;
}

function parseCliArguments(args) {
  const options = { root: process.cwd(), json: false, help: false };
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === "--root") {
      const value = args[index + 1];
      if (!value) throw new Error("--root requires a directory path.");
      options.root = resolve(value);
      index += 1;
    } else if (args[index] === "--json") {
      options.json = true;
    } else if (args[index] === "--help" || args[index] === "-h") {
      options.help = true;
    } else {
      throw new Error(`Unknown option: ${args[index]}`);
    }
  }
  return options;
}

function main(args) {
  const options = parseCliArguments(args);
  if (options.help) {
    console.log("Usage: node scripts/whackiest/analyze-repository.js [--root <directory>] [--json]");
    return;
  }
  const analysis = analyzeRepository(options.root);
  console.log(options.json ? JSON.stringify(analysis, null, 2) : printReport(analysis));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(`wHACKiest: ${error.message}`);
    process.exitCode = 1;
  }
}
