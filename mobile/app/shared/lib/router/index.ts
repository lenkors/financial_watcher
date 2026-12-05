import { inject, type InjectionKey } from 'vue';
import type { RoutesMap } from './types';
import type { createNativeRouter } from './createRouter';

export { createNativeRouter } from './createRouter';
export type { RouteConfig, RoutesMap, PushOptions } from './types';

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface RegisterRouter {}

export type AppRoutes = RegisterRouter extends { routes: infer R extends RoutesMap }
  ? R
  : RoutesMap;

export type AppRouter = ReturnType<typeof createNativeRouter<AppRoutes>>;

export const ROUTER_KEY: InjectionKey<AppRouter> = Symbol('NativeRouter');

export function useRouter(): AppRouter {
  const router = inject(ROUTER_KEY);
  if (!router) {
    throw new Error('[NativeRouter] Router not provided. Make sure to call app.provide(ROUTER_KEY, router)');
  }
  return router;
}

export function useRoute() {
  return useRouter().currentRoute;
}
