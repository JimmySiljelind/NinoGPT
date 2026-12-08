# NinoGPT client

React, TypeScript, Vite and Tailwind CSS. Run `bun install` and `bun run dev` from the repository root to start the full stack.

## Source structure

```text
src/
├── app/                 # Application composition and global providers
│   ├── App.tsx
│   └── providers/
├── features/
│   ├── admin/           # Administration components, hooks and API
│   ├── auth/            # Authentication, user types and API
│   ├── chat/            # Chat and projects: components, hooks, API and types
│   └── settings/        # Settings components
├── shared/
│   ├── components/     # Reusable message rendering and theme controls
│   ├── hooks/          # Reusable hooks
│   ├── lib/            # Generic utilities
│   └── ui/             # Reusable shadcn/Radix primitives
├── index.css           # Global styles
└── main.tsx            # Browser entry point
```

Keep feature-specific components, state, API calls and types together. Place genuinely reusable components and utilities in `shared/`. Use `@/` for imports across modules and relative imports for nearby files. The Express backend and `/api` endpoints remain unchanged.

## Checks

From the repository root:

```bash
bun run lint
bun run typecheck
bun run test
bun run --filter client build
```
