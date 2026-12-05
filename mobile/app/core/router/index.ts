import {
  createNativeRouter,
  ROUTER_KEY,
  type RouteConfig,
} from '@/shared/lib/router';
import { RouteNames } from './consts';

// Вспомогательная функция для строгой типизации параметров каждого маршрута
function defineRoute<TParams = undefined>(
  config: Omit<RouteConfig<TParams>, '_params'>
): RouteConfig<TParams> {
  return config;
}

export const routes = {
  dashboard: defineRoute({
    component: () => import('@/pages/dashboard'),
    meta: { requiresAuth: true },
  }),
  auth: defineRoute({
    component: () => import('@/pages/auth'),
    meta: { requiresAuth: false },
  }),
};

// Регистрируем типы маршрутов глобально для useRouter() и useRoute()
declare module '@/shared/lib/router' {
  interface RegisterRouter {
    routes: typeof routes;
  }
}

export const router = createNativeRouter({
  routes,
  initialRoute: 'dashboard',
});

// Пример гарда (как в vue-router)
router.beforeEach((to) => {
  const isUnlocked = true; // здесь проверка из Pinia-стора
  if (to.meta.requiresAuth && !isUnlocked) {
    return RouteNames.Auth;
  }
  return true;
});

export { ROUTER_KEY };
