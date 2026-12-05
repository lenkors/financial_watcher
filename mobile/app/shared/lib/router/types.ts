import type { Component } from 'vue';
import type { NavigationTransition } from '@nativescript/core';

export type LazyComponent = () => Promise<{ default: Component } | Component>;

export interface RouteConfig<TParams = Record<string, unknown>> {
  component: Component | LazyComponent;
  meta?: Record<string, unknown>;
  transition?: NavigationTransition;
  _params?: TParams;
}

export type RoutesMap = Record<string, RouteConfig<unknown>>;
export type RouteKey<TRoutes extends RoutesMap> = Extract<keyof TRoutes, string>;

export type ExtractRouteParams<T extends RouteConfig<any>> =
  T extends RouteConfig<infer P> ? P : Record<string, unknown>;

export interface PushOptions {
  clearHistory?: boolean;
  animated?: boolean;
  transition?: NavigationTransition;
}

export type ProxyNavigator<TRoutes extends RoutesMap> = {
  [K in RouteKey<TRoutes>]: undefined extends ExtractRouteParams<TRoutes[K]>
    ? (params?: ExtractRouteParams<TRoutes[K]>, options?: PushOptions) => Promise<boolean>
    : (params: ExtractRouteParams<TRoutes[K]>, options?: PushOptions) => Promise<boolean>;
};

export interface CurrentRoute<TRoutes extends RoutesMap> {
  name: RouteKey<TRoutes>;
  params: Record<string, unknown>;
  meta: Record<string, unknown>;
}

export type NavigationGuard<TRoutes extends RoutesMap> = (
  to: CurrentRoute<TRoutes>,
  from: CurrentRoute<TRoutes> | null
) => boolean | RouteKey<TRoutes> | Promise<boolean | RouteKey<TRoutes>>;
