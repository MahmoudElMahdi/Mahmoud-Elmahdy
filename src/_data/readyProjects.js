import { readFileSync } from "node:fs";
const projects = JSON.parse(readFileSync(new URL("./projects.json", import.meta.url), "utf8"));
export default projects.filter((p) => p.ready !== false);
