#!/usr/bin/env node
/**
 * 문시 경량 빌드 스크립트 (외부 의존성 없음)
 * src/template.html + src/styles.css + src/data/sentences.json + src/app.js
 * -> 단독 실행 가능한 munsi-2.html 생성
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const templatePath = path.join(rootDir, "src", "template.html");
const stylesPath = path.join(rootDir, "src", "styles.css");
const dataPath = path.join(rootDir, "src", "data", "sentences.json");
const scriptPath = path.join(rootDir, "src", "app.js");
const outPath = path.join(rootDir, "munsi-2.html");

const VALID_TIME_OF_DAY = new Set(["dawn", "morning", "afternoon", "evening", "night"]);
const VALID_SEASONS = new Set(["spring", "summer", "autumn", "winter"]);

function validateAndCompactSentences(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("sentences.json must be a non-empty array.");
  }
  const seenIds = new Set();
  const seenLegacy = new Set();

  return items.map((item, idx) => {
    if (!item || typeof item !== "object") {
      throw new Error(`Sentence at index ${idx} must be an object.`);
    }
    if (typeof item.id !== "string" || !item.id.trim()) {
      throw new Error(`Sentence at index ${idx} is missing a valid string id.`);
    }
    const id = item.id.trim();
    if (seenIds.has(id)) {
      throw new Error(`Duplicate sentence id: ${id}`);
    }
    seenIds.add(id);

    if (typeof item.content !== "string" || !item.content.trim()) {
      throw new Error(`Sentence ${id} is missing non-empty content.`);
    }

    const out = {
      id,
      content: item.content,
      author: typeof item.author === "string" ? item.author : "",
      source: typeof item.source === "string" ? item.source : "",
      originalText: typeof item.originalText === "string" ? item.originalText : ""
    };

    if (typeof item.legacyIndex === "number") {
      if (seenLegacy.has(item.legacyIndex)) {
        throw new Error(`Duplicate legacyIndex: ${item.legacyIndex}`);
      }
      seenLegacy.add(item.legacyIndex);
      out.legacyIndex = item.legacyIndex;
    }

    if (typeof item.category === "string" && item.category.trim() && item.category !== "스토아 철학") {
      out.category = item.category.trim();
    }

    if (Array.isArray(item.timeOfDay) && item.timeOfDay.length > 0) {
      for (const t of item.timeOfDay) {
        if (!VALID_TIME_OF_DAY.has(t)) {
          throw new Error(`Invalid timeOfDay "${t}" in sentence ${id}`);
        }
      }
      out.timeOfDay = item.timeOfDay;
    }

    if (Array.isArray(item.seasons) && item.seasons.length > 0) {
      for (const s of item.seasons) {
        if (!VALID_SEASONS.has(s)) {
          throw new Error(`Invalid season "${s}" in sentence ${id}`);
        }
      }
      out.seasons = item.seasons;
    }

    return out;
  });
}

function safeInlineJSON(value) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function indentBlock(text, spaces) {
  const pad = " ".repeat(spaces);
  return text
    .trimEnd()
    .split("\n")
    .map((line) => (line.length ? pad + line : ""))
    .join("\n");
}

const template = fs.readFileSync(templatePath, "utf8");
const css = fs.readFileSync(stylesPath, "utf8");
const rawData = JSON.parse(fs.readFileSync(dataPath, "utf8"));
const script = fs.readFileSync(scriptPath, "utf8");

const compactSeed = validateAndCompactSentences(rawData);

// 생성 전 런타임 스크립트 문법 검증
new Function(`"use strict"; var SEED = ${safeInlineJSON(compactSeed)};\n${script}`);

const output = template
  .replace("/* {{STYLE}} */", () => indentBlock(css, 6))
  .replace("/* {{SEED_DATA}} */", () => safeInlineJSON(compactSeed))
  .replace("/* {{SCRIPT}} */", () => script.trimEnd());

if (output.includes("{{STYLE}}") || output.includes("{{SEED_DATA}}") || output.includes("{{SCRIPT}}")) {
  throw new Error("Template placeholder replacement failed.");
}

fs.writeFileSync(outPath, output, "utf8");
const stats = fs.statSync(outPath);
console.log(`Built munsi-2.html (${compactSeed.length} sentences, ${(stats.size / 1024).toFixed(1)} KB)`);
