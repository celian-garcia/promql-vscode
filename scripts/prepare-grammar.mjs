import { copyFile, mkdir } from "node:fs/promises";

const source = new URL("../vendor/promql-textmate/lib/syntaxes/", import.meta.url);
const target = new URL("../syntaxes/", import.meta.url);
await mkdir(target, { recursive: true });
for (const name of ["promql.tmLanguage.json", "promql-yaml-injection.tmLanguage.json"]) {
  await copyFile(new URL(name, source), new URL(name, target));
}
