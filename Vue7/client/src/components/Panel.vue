<template>
  <div class="panel" :class="{ flush }">
    <div class="panel-title" v-if="title">
      <span class="bar" />
      <span>{{ title }}</span>
      <slot name="extra" />
    </div>
    <div class="panel-body">
      <slot />
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: String,
  flush: Boolean
})
</script>

<style scoped>
.panel {
  background: linear-gradient(180deg, var(--theme-panel-bg, rgba(12, 36, 68, 0.92)), rgba(0, 0, 0, 0.2));
  border: 1px solid var(--theme-panel-border, rgba(64, 158, 255, 0.28));
  border-radius: 10px;
  box-shadow: inset 0 0 30px color-mix(in srgb, var(--theme-primary, #1e88e5) 12%, transparent);
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
  overflow: hidden;
}
.panel-title {
  height: 40px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 14px;
  font-size: 14px;
  color: var(--theme-text, #d7ecff);
  border-bottom: 1px solid color-mix(in srgb, var(--theme-panel-border, #409eff) 50%, transparent);
}
.bar {
  width: 3px;
  height: 14px;
  border-radius: 2px;
  background: linear-gradient(180deg, var(--theme-secondary, #40a9ff), var(--theme-primary, #00bcd4));
}
.panel-body {
  flex: 1;
  min-height: 220px;
  padding: 10px;
  display: flex;
  flex-direction: column;
}
.flush .panel-body { padding: 0; }
</style>
