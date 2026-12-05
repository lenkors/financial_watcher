# Project Context & Agent Instructions

## Tech Stack
- **Framework:** NativeScript (~8.9.0) + Vue 3 (`nativescript-vue` ^3.1.2)
- **Language:** TypeScript (~5.8.0) — strict mode
- **State Management:** Pinia
- **Styling:** Tailwind CSS v3 (`@nativescript/tailwind` ^2.1.0)
- **Package Manager:** `pnpm` (DO NOT use `npm` or `yarn` commands; package manager configs live in `pnpm-workspace.yaml`)
- **Bundler:** `@nativescript/webpack` (CommonJS target `--env.commonjs` for NativeScript Preview compatibility)
- **Linters:** `oxlint` (`.oxlintrc.json`) + `eslint` (`eslint.config.ts`)

---

## Strict Code & Linter Rules (Oxc + ESLint)
1. **No `.js` Config Files:** All configuration files MUST be written in TypeScript (`.ts`) or JSON (`.json`).
2. **Prefer `interface` over `type`:**
   - Always use `interface` for object shapes, component props, route params, store states, and API DTOs.
   - Use `type` ONLY for unions (`'KZT' | 'USD'`), intersections, tuples, mapped types, or function signatures.
3. **Oxlint & ESLint Compliance:**
   - **Type-only imports (`typescript/consistent-type-imports`):** Always separate type imports using `import type { ... } from '...'`.
   - **No `any` (`typescript/no-explicit-any`):** Never use `any`. Use `unknown` with type narrowing or strict generics.
   - **No unused variables (`no-unused-vars`):** Remove unused imports, variables, and arguments (prefix intentionally unused parameters with `_`).
   - **Vue imports:** Import reactivity, lifecycle hooks, and Vue types directly from `'nativescript-vue'` (do not install or import standalone `'vue'`).
4. **NativeScript UI Primitives ONLY:**
   - Never use web HTML tags (`<div>`, `<span>`, `<p>`, `<button>`, `<input>`, `<img>`).
   - Always use NativeScript components (`<Page>`, `<ActionBar>`, `<GridLayout>`, `<StackLayout>`, `<FlexboxLayout>`, `<ScrollView>`, `<Label>`, `<Button>`, `<TextField>`, `<Image>`).
   - `preflight` is disabled in `tailwind.config.ts`. Avoid web-only CSS properties (`box-shadow`, `position: fixed`, `hover:`).
5. **No Web DOM APIs:** Do not use `window`, `document`, `localStorage`, or `vue-router`. Use `@nativescript/core` (`ApplicationSettings`, `Http`, `Frame`).

---

## Architecture: Feature-Sliced Design (FSD)
Source root is `app/`. Follow strict unidirectional dependency flow enforced by `eslint-plugin-boundaries`:
`core` -> `pages` -> `widgets` -> `features` -> `entities` -> `shared`

- **Public API:** Every slice MUST expose its exports via an `index.ts` file. Deep imports into internal slice folders (`model/`, `ui/`, `lib/`) from outside the slice are forbidden.
- **Cross-imports:** Slices on the same layer MUST NOT import each other directly.
- **Global Stores:** Domain entities live in `entities/<name>/model/`, while globally accessible infrastructure/user stores may live in `shared/model/` (provided they do not import from upper layers).

### Page Structure Convention (Two-File Pattern)
Every screen inside `app/pages/` MUST be organized as a slice folder containing strictly two files:
```text
app/pages/
└── dashboard/
    ├── index.ts    # Public API re-exporting the default Vue component
    └── index.vue   # Screen component with <Page> as its root tag
```
- **`index.ts` content:**
  ```ts
  export { default } from './index.vue';
  ```
- **`index.vue` content:** Must always wrap content in `<Page>` and `<ActionBar>`.

---

## Custom Proxy Router (`@/shared/lib/router` & `@/core/router`)

### How It Works
- **Engine (`app/shared/lib/router/`):** Built on top of NativeScript's `<Frame>`, `$navigateTo`, and `$navigateBack` using a `Proxy` object (`router.push.<routeName>(params, options)`).
- **State:** `currentRoute` is stored in a `shallowRef` (exposed via `useRoute()`) to prevent Vue's `UnwrapRef` from breaking generic route keys.
- **Type Augmentation:** `app/core/router/index.ts` registers the `routes` map into `RegisterRouter` via TypeScript `declare module '@/shared/lib/router'`, giving full autocomplete and parameter type-checking everywhere via `useRouter()`.
- **Lazy Loading:** Supports both synchronous components and lazy imports `() => import('@/pages/...')` (resolved and cached before `$navigateTo`). **Rule:** `initialRoute` MUST always be imported synchronously so `<Frame>` mounts without an `<AsyncComponentWrapper>` warning.

### Rules for Adding a New Route
1. **Create the page slice** in `app/pages/<page-name>/` with `index.vue` and `index.ts` (`export { default } from './index.vue'`).
2. **Define route params as an `interface`** (if the route accepts props):
   ```ts
   export interface TransactionDetailsParams {
     id: string;
     readonly?: boolean;
   }
   ```
3. **Register the route in `app/core/router/index.ts`** using `defineRoute`:
   ```ts
   import DashboardPage from '@/pages/dashboard';

   export const routes = {
     // Initial route — ALWAYS synchronous import
     dashboard: defineRoute({
       component: DashboardPage,
       meta: { requiresAuth: true },
     }),
     // Secondary route — lazy import supported
     transactionDetails: defineRoute<TransactionDetailsParams>({
       component: () => import('@/pages/transaction-details').then((m) => m.default),
       meta: { requiresAuth: true },
     }),
   };
   ```
4. **Navigate in components** without importing from `pages/`:
   ```ts
   import { useRouter, useRoute } from '@/shared/lib/router';

   const router = useRouter();
   const route = useRoute();

   router.push.transactionDetails({ id: '42' });
   ```
5. **Navigation Guards (`router.beforeEach`):** Guards receive `(to, from)` and must return `true`, `false`, or a valid route key from `routes` (strictly typed against `RouteKey<TRoutes>`).

---

## Verification Commands
- **Check Oxlint & ESLint:** `pnpm lint`
- **Auto-fix lint issues:** `pnpm lint:fix`
- **Run on device (Preview):** `pnpm preview`
- **Clean & rebuild Preview:** `pnpm preview:clean`
