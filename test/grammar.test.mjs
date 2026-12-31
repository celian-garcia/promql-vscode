import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import yaml from "@shikijs/langs/yaml";
import oniguruma from "vscode-oniguruma";
import textmate from "vscode-textmate";

const readJson = (relativePath) =>
  JSON.parse(readFileSync(new URL(relativePath, import.meta.url), "utf8"));
const standalone = readJson("../syntaxes/promql.tmLanguage.json");
const injection = readJson("../syntaxes/promql-yaml-injection.tmLanguage.json");
const manifest = readJson("../package.json");
const grammars = new Map(
  [...yaml, standalone, injection].map((grammar) => [grammar.scopeName, grammar])
);

await oniguruma.loadWASM(
  readFileSync(new URL("../node_modules/vscode-oniguruma/release/onig.wasm", import.meta.url))
);
const registry = new textmate.Registry({
  onigLib: Promise.resolve({
    createOnigScanner: oniguruma.createOnigScanner,
    createOnigString: oniguruma.createOnigString
  }),
  loadGrammar: async (scopeName) => grammars.get(scopeName) ?? null,
  getInjections: (scopeName) => scopeName === "source.yaml" ? [injection.scopeName] : []
});

async function tokenize(scope, source) {
  const grammar = await registry.loadGrammar(scope);
  assert.ok(grammar, `Grammar ${scope} must load`);
  let state = null;
  return source.split("\n").map((line) => {
    const result = grammar.tokenizeLine(line, state);
    state = result.ruleStack;
    return result.tokens.map(({ startIndex, endIndex, scopes }) => ({
      text: line.slice(startIndex, endIndex),
      scopes
    }));
  });
}

function hasScope(tokens, text, scope) {
  return tokens.some((token) => token.text.includes(text) && token.scopes.includes(scope));
}

test("the manifest registers the standalone and injected grammars", () => {
  assert.ok(manifest.contributes.languages.some((language) =>
    language.id === "promql" && language.extensions.includes(".promql")
  ));
  assert.ok(manifest.contributes.grammars.some((grammar) =>
    grammar.scopeName === injection.scopeName && grammar.injectTo.includes("source.yaml")
  ));
});

test("highlights standalone PromQL functions, durations and comments", async () => {
  const lines = await tokenize("source.promql", "rate(http_requests_total[5m]) # traffic");
  assert.ok(hasScope(lines[0], "rate", "support.function.promql"));
  assert.ok(hasScope(lines[0], "5m", "constant.numeric.duration.promql"));
  assert.ok(hasScope(lines[0], "# traffic", "comment.line.number-sign.promql"));
});

test("injects inline and block YAML expressions but stops at a dedented rule", async () => {
  const lines = await tokenize("source.yaml", [
    "groups:",
    "  - name: example",
    "    rules:",
    "      - alert: First",
    "        expr: rate(up[5m]) > 0",
    "      - alert: Second",
    "        expr: |",
    "          # A comment in PromQL",
    "          sum(rate(http_requests_total[5m]))",
    "      - alert: Third",
    "        expr: up == 0",
    "    interval: 30s"
  ].join("\n"));
  assert.ok(hasScope(lines[4], "rate", "support.function.promql"));
  assert.ok(hasScope(lines[7], "# A comment", "comment.line.number-sign.promql"));
  assert.ok(hasScope(lines[8], "rate", "support.function.promql"));
  assert.ok(!lines[9].some(({ scopes }) => scopes.includes("meta.embedded.promql")));
  assert.ok(hasScope(lines[10], "up", "variable.other.promql"));
  assert.ok(!lines[11].some(({ scopes }) => scopes.includes("meta.embedded.promql")));
});

test("does not inject ordinary YAML keys or quoted expressions", async () => {
  const lines = await tokenize("source.yaml", [
    "query: rate(up[5m])",
    'expr: "rate(up[5m])"'
  ].join("\n"));
  assert.ok(lines.flat().every(({ scopes }) => !scopes.includes("meta.embedded.promql")));
});
