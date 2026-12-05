import {
  shallowRef,
  readonly,
  defineAsyncComponent,
  type Component,
  type AsyncComponentLoader,
} from 'nativescript-vue';
import { Frame, type NavigationTransition } from '@nativescript/core';
import { $navigateTo, $navigateBack } from 'nativescript-vue';
import type {
  RoutesMap,
  RouteKey,
  RouteConfig,
  LazyComponent,
  ProxyNavigator,
  CurrentRoute,
  NavigationGuard,
  PushOptions,
} from './types';

function isLazyComponent(comp: Component | LazyComponent): comp is LazyComponent {
  return typeof comp === 'function';
}

async function resolveRouteComponent(config: RouteConfig<unknown>): Promise<Component> {
  if (!isLazyComponent(config.component)) {
    return config.component;
  }

  const loaded = await config.component();
  const resolved =
    typeof loaded === 'object' && loaded !== null && 'default' in loaded
      ? loaded.default
      : loaded;

  // Кэшируем загруженный компонент для мгновенных повторных переходов
  config.component = resolved;
  return resolved;
}

export function createNativeRouter<TRoutes extends RoutesMap>(options: {
  routes: TRoutes;
  initialRoute: RouteKey<TRoutes>;
}) {
  const { routes, initialRoute } = options;

  const initialState: CurrentRoute<TRoutes> = {
    name: initialRoute,
    params: {},
    meta: routes[initialRoute]?.meta ?? {},
  };

  const currentRoute = shallowRef<CurrentRoute<TRoutes>>(initialState);
  const historyStack: Array<CurrentRoute<TRoutes>> = [initialState];
  const guards: Array<NavigationGuard<TRoutes>> = [];

  function beforeEach(guard: NavigationGuard<TRoutes>) {
    guards.push(guard);
  }

  async function navigate(
    routeName: RouteKey<TRoutes>,
    params: Record<string, unknown> = {},
    navOptions: PushOptions = {}
  ): Promise<boolean> {
    const targetConfig = routes[routeName];
    if (!targetConfig) {
      console.error(`[NativeRouter] Маршрут "${routeName}" не найден.`);
      return false;
    }

    const nextRoute: CurrentRoute<TRoutes> = {
      name: routeName,
      params,
      meta: targetConfig.meta ?? {},
    };

    const prevRoute = historyStack[historyStack.length - 1] ?? null;

    for (const guard of guards) {
      const result = await guard(nextRoute, prevRoute);
      if (result === false) return false;
      if (typeof result === 'string' && result in routes) {
        return navigate(result as RouteKey<TRoutes>, {}, navOptions);
      }
    }

    // Разрешаем компонент (синхронный или lazy import) до обновления стека
    const resolvedComponent = await resolveRouteComponent(targetConfig);

    if (navOptions.clearHistory) {
      historyStack.length = 0;
    }
    historyStack.push(nextRoute);
    currentRoute.value = nextRoute;

    const defaultTransition: NavigationTransition = {
      name: 'slide',
      duration: 220,
      curve: 'easeOut',
    };

    await $navigateTo(resolvedComponent, {
      props: params,
      clearHistory: navOptions.clearHistory ?? false,
      animated: navOptions.animated ?? true,
      transition: navOptions.transition ?? targetConfig.transition ?? defaultTransition,
    });

    return true;
  }

  function back() {
    const frame = Frame.topmost();
    if (frame && frame.canGoBack()) {
      if (historyStack.length > 1) {
        historyStack.pop();
        const prev = historyStack[historyStack.length - 1];
        if (prev) {
          currentRoute.value = prev;
        }
      }
      $navigateBack();
    }
  }

  const push = new Proxy({} as ProxyNavigator<TRoutes>, {
    get(_, prop: string) {
      return (params?: Record<string, unknown>, navOptions?: PushOptions) =>
        navigate(prop as RouteKey<TRoutes>, params, navOptions);
    },
  });

  // Безопасная обработка начального экрана (поддерживает и обычный, и lazy-импорт)
  const initialConfig = routes[initialRoute];
  const initialComponent: Component = isLazyComponent(initialConfig.component)
    ? defineAsyncComponent(initialConfig.component as AsyncComponentLoader<Component>)
    : initialConfig.component;

  return {
    push,
    back,
    beforeEach,
    currentRoute: readonly(currentRoute),
    initialComponent,
  };
}
