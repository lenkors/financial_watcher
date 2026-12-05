import { createApp } from 'nativescript-vue'
import { router, ROUTER_KEY } from '@/core/router';
import RootApp from '@/core/RootApp.vue';
import { createPinia } from 'pinia';

const app = createApp(RootApp);
app.use(createPinia());
app.provide(ROUTER_KEY, router);
app.start();
