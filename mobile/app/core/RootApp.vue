<script setup lang="ts">
import { router } from '@/core/router';
</script>

<template>
  <Frame>
    <component :is="router.initialComponent" />
  </Frame>
</template>
