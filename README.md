# PromQL for VS Code

An experimental extension that highlights standalone `.promql` files and
unquoted `expr:` values in YAML. This is syntax highlighting only: it does not
validate PromQL or provide completion.

## Install

Download the `promql-vscode` artifact from a successful
[CI run](https://github.com/celian-garcia/promql-vscode/actions/workflows/ci.yml)
and extract its outer archive. In VS Code, open the Extensions view, select
**… | Install from VSIX**, and choose the `.vsix` file. Alternatively, build
one locally with Node.js 22 or newer:

```sh
npm ci
npm test
npm run package
```

CI artifacts expire. The extension is not published to the VS Code Marketplace.

## YAML and templates

The YAML injection recognizes unquoted inline and block-scalar `expr:` values.
It is a heuristic: it matches any such YAML key, not just Prometheus rules.
Quoted `expr` values, `- expr:` sequence entries, and template syntax inside
expressions are not currently supported. The host file must be recognized as
YAML by VS Code; Helm or other template-language modes may use different scopes
and are not guaranteed to work.

## Grammar

The grammars are vendored from
[promql-textmate](https://github.com/celian-garcia/promql-textmate) at commit
`0143a0450bed8566ea971d4d6f5f900f9e25e4fa`. They are MIT-licensed; see
`LICENSE`. The YAML injection may contain extension-specific fixes.
