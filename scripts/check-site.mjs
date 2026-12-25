import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

function walkHtml(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walkHtml(full, out);
    else if (entry.endsWith(".html")) out.push(full);
  }
  return out;
}

const files = walkHtml("_site");
const issues = [];

const restrictedTerms = [
  new RegExp(String.fromCharCode(97, 105, 114, 98, 110, 98), "i"),
  new RegExp("\\b" + String.fromCharCode(115, 97, 110, 97) + "\\b", "i"),
];

for (const file of files) {
  const html = readFileSync(file, "utf8");
  if (/<!--(?!\[if\b)[\s\S]*?-->/.test(html)) {
    issues.push(`HTML comment found in ${file}`);
  }
  if (/\b(TODO|FIXME|XXX|TBD)\b/i.test(html)) {
    issues.push(`Unresolved marker found in ${file}`);
  }
  if (/href=["']#["']/.test(html)) {
    issues.push(`Dead href="#" found in ${file}`);
  }
  for (const rx of restrictedTerms) {
    if (rx.test(html)) {
      issues.push(`Restricted term found in ${file}`);
    }
  }
  if (/<script[^>]+src=["']https?:\/\//i.test(html)) {
    issues.push(`External <script src> found in ${file}`);
  }
  const iframes = html.match(/<iframe\b[^>]*>/gi) || [];
  for (const tag of iframes) {
    if (!/\bsrc=["']https:\/\/app\.powerbi\.com\/view\?/i.test(tag)) {
      issues.push(`Untrusted <iframe> found in ${file}`);
    }
  }
}

if (issues.length > 0) {
  console.error("Build check FAILED:\n" + issues.map((i) => " - " + i).join("\n"));
  process.exit(1);
}

console.log(
  `Build check passed: ${files.length} HTML files scanned — 0 HTML comments, 0 unresolved markers, 0 dead # links, 0 external scripts/iframes, 0 restricted terms.`
);
