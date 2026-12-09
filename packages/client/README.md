# NinoGPT client

React 19, TypeScript, Vite and Tailwind CSS.

## Development

From the repository root, run `bun install` and `bun run dev`.

Client checks: `bun run --filter client typecheck`, `bun run --filter client lint`, and `bun run --filter client build`.

## Source structure

```text
src/
   app/                 Application entry component and providers
   features/
      admin/            Administration components, hooks and API
      auth/             Authentication components, hooks, API and user types
      chat/             Chat components, hooks, API and conversation types
      settings/         Settings components
   shared/
      components/       Reusable application components
      hooks/            Reusable hooks
      lib/              Utilities
      ui/               Reusable UI primitives
   main.tsx             React bootstrap
   index.css            Global styles
```

Keep feature-specific code next to its feature. Place reusable components and utilities in `shared`. Use the `@/` alias for imports across folders and relative imports within a module. The Express backend and API routes are unchanged.
