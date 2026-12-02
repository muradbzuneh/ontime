import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(currentDir, "..");
const templatePath = path.join(repoRoot, "apps", "api", ".env.example");
const targetPath = path.join(repoRoot, "apps", "api", ".env");

const force = process.argv.includes("--force") || process.argv.includes("-f");

function isPlaceholder(value) {
  const trimmed = value.trim();
  return (
    trimmed.startsWith("replace-with-") ||
    trimmed.startsWith("change-in-production") ||
    trimmed === "..."
  );
}

function shouldGenerateSecret(key, value) {
  if (isPlaceholder(value)) {
    return true;
  }
  return key.endsWith("_SECRET") && value.trim().length === 0;
}

function generateSecret() {
  return randomBytes(32).toString("hex");
}

function parseEnvEntries(content) {
  const entries = new Map();
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }
    const eqIndex = rawLine.indexOf("=");
    if (eqIndex <= 0) {
      continue;
    }
    const key = rawLine.slice(0, eqIndex).trim();
    const value = rawLine.slice(eqIndex + 1).trim();
    entries.set(key, value);
  }
  return entries;
}

function resolveLineValue(key, rawValue) {
  if (shouldGenerateSecret(key, rawValue)) {
    return { value: generateSecret(), generated: true };
  }
  return { value: rawValue, generated: false };
}

function main() {
  if (!fs.existsSync(templatePath)) {
    console.error(`Missing template file: ${path.relative(repoRoot, templatePath)}`);
    process.exit(1);
  }

  const templateContent = fs.readFileSync(templatePath, "utf8");
  const templateLines = templateContent.split(/\r?\n/);

  if (!fs.existsSync(targetPath) || force) {
    const generatedKeys = [];
    const outputLines = templateLines.map((rawLine) => {
      const trimmed = rawLine.trim();
      if (!trimmed || trimmed.startsWith("#")) {
        return rawLine;
      }
      const eqIndex = rawLine.indexOf("=");
      if (eqIndex <= 0) {
        return rawLine;
      }
      const key = rawLine.slice(0, eqIndex).trim();
      const rawValue = rawLine.slice(eqIndex + 1);
      const resolved = resolveLineValue(key, rawValue);
      if (resolved.generated) {
        generatedKeys.push(key);
      }
      return `${key}=${resolved.value}`;
    });

    fs.writeFileSync(targetPath, outputLines.join("\n"), "utf8");

    const action = force ? "Reset" : "Created";
    console.log(`${action} ${path.relative(repoRoot, targetPath)} from defaults.`);
    if (generatedKeys.length > 0) {
      console.log(`Generated random secrets for: ${generatedKeys.join(", ")}`);
    }
    return;
  }

  const existingContent = fs.readFileSync(targetPath, "utf8");
  const existingEntries = parseEnvEntries(existingContent);
  const templateEntries = parseEnvEntries(templateContent);

  const addedKeys = [];
  const generatedKeys = [];
  const updatedLines = existingContent.split(/\r?\n/).map((rawLine) => {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      return rawLine;
    }
    const eqIndex = rawLine.indexOf("=");
    if (eqIndex <= 0) {
      return rawLine;
    }
    const key = rawLine.slice(0, eqIndex).trim();
    const rawValue = rawLine.slice(eqIndex + 1);
    if (shouldGenerateSecret(key, rawValue)) {
      generatedKeys.push(key);
      return `${key}=${generateSecret()}`;
    }
    return rawLine;
  });

  for (const [key, defaultValue] of templateEntries.entries()) {
    if (!existingEntries.has(key)) {
      const resolved = resolveLineValue(key, defaultValue);
      updatedLines.push(`${key}=${resolved.value}`);
      addedKeys.push(key);
      if (resolved.generated) {
        generatedKeys.push(key);
      }
    }
  }

  if (addedKeys.length === 0 && generatedKeys.length === 0) {
    console.log(`${path.relative(repoRoot, targetPath)} is already up to date.`);
    return;
  }

  const normalized = updatedLines.join("\n").replace(/\n*$/, "\n");
  fs.writeFileSync(targetPath, normalized, "utf8");

  console.log(`Updated ${path.relative(repoRoot, targetPath)}.`);
  if (addedKeys.length > 0) {
    console.log(`Added missing keys: ${addedKeys.join(", ")}`);
  }
  if (generatedKeys.length > 0) {
    console.log(`Generated random secrets for: ${generatedKeys.join(", ")}`);
  }
}

main();
