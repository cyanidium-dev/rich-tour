<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Types in this repository

These rules apply to `src` and `scripts`. ESLint, `tsc` and `npm run check:architecture` enforce them; do not turn a compiler flag or a lint rule off for a file or for the project.

- Declare object shapes with `type`, not `interface`.
- Code must not use `any`, `@ts-*` comments, the non-null assertion `!` or type assertions `as` (`as const` is allowed). Narrow a value with a check, destructuring or a type guard instead. A read by index may be `undefined` (`noUncheckedIndexedAccess`), and an optional property cannot be set to `undefined` unless its type says `| undefined` (`exactOptionalPropertyTypes`).
- The only exception is `// eslint-disable-next-line <rule> -- <reason>` on the line before the place, for example where a library type cannot express a value the code already checks. `check:architecture` rejects any other form of `eslint-disable`.
- Tests may use `!` and `as` for fixtures and results, and `@ts-expect-error` with a description. `any` is not allowed in tests either.
- Data from outside the code — request bodies, CRM and other HTTP responses, `JSON.parse`, browser storage — is checked at the boundary before use: with a zod schema, whose type comes from `z.infer`, or with a type guard (`value is T`). The one documented exception is the decrypted user payload in `src/entities/user/api/crypto.ts`: AES-GCM has already authenticated it, and only this code writes it.
  Keep external data checks that `no-unnecessary-condition` flags, with a line-level exception that explains the source and possible runtime value.
- Types of Sanity data come only from `src/shared/api/sanity/sanity.types.ts` or are derived from it. The file is generated from the Studio schemas; never edit it by hand. Declare each GROQ query as a constant with `defineQuery`, and end its name with `Query`. See "Типы Sanity" in `README.md`.
- Behaviour must not change for the sake of types. If a type check needs new code, it either keeps the old behaviour (with a test that passes on the old and the new code) or comes with a test for the new case.
