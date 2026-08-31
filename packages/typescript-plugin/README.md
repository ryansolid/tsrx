# @tsrx/typescript-plugin

[![npm version](https://img.shields.io/npm/v/%40tsrx%2Ftypescript-plugin?logo=npm)](https://www.npmjs.com/package/@tsrx/typescript-plugin)
[![npm downloads](https://img.shields.io/npm/dm/%40tsrx%2Ftypescript-plugin?logo=npm&label=downloads)](https://www.npmjs.com/package/@tsrx/typescript-plugin)

TypeScript plugin for `.tsrx` files. It selects the compiler for the active
project, generates TypeScript virtual code, and maps language-service results back
to TSRX source.

The
[TSRX Syntax for VS Code](https://marketplace.visualstudio.com/items?itemName=TSRX.tsrx-vscode-plugin)
already bundles this plugin through `@tsrx/language-server`; no separate VS Code
configuration is needed.

## Configuration

For a standalone tsserver integration, install this package and add it to the
project's `tsconfig.json`. The compiler and `jsxImportSource` should match the
chosen target. For example, a React project can use:

```json
{
  "tsrx": {
    "compiler": "@tsrx/react"
  },
  "compilerOptions": {
    "jsx": "preserve",
    "jsxImportSource": "react",
    "plugins": [
      {
        "name": "@tsrx/typescript-plugin"
      }
    ]
  }
}
```

All targets use the `.tsrx` extension. The `tsrx.compiler` value must be a bare
package specifier such as `@tsrx/react`, `@tsrx/preact`, `@tsrx/solid`,
`@tsrx/vue`, `@tsrx/ripple`, `octane`, or a third-party TSRX compiler. Package
subpaths are supported; relative and absolute paths are not.

Compiler declarations follow the active TypeScript project's `extends` graph. If
no compiler is declared, the plugin detects installed target packages and uses the
nearest `package.json` to resolve ambiguity.

For Solid projects, the plugin prefers `@tsrx/solid`'s dedicated editor entry.
That entry consumes `@solidjs/compiler`'s compiler-owned typecheck projection and
exact mappings when the installed native compiler supports them, while retaining
the established projection for incomplete snapshots and older compiler releases.

The language server, tsserver plugin, and `tsrx-tsc` share the same compiler
selection behavior. See the [TSRX documentation](https://tsrx.dev/) for target
setup and authoring guidance.
