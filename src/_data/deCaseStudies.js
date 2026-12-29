import { readFileSync } from "node:fs";
const projects = JSON.parse(readFileSync(new URL("./projects.json", import.meta.url), "utf8"));
export default projects
  .filter((p) => (p.featured === true || p.hasDeCaseStudy === true) && p.ready !== false)
  .sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99));
