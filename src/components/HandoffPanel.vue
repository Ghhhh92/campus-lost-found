<template>
  <div class="handoff">
    <div class="handoff__badge">开发占位</div>
    <h2>{{ module }}</h2>
    <p class="handoff__owner">
      该模块按分工由 <strong>{{ owner }}</strong> 实现，当前保留路由与接口契约，未编写业务逻辑。
    </p>
    <ul class="handoff__list">
      <li v-for="task in tasks" :key="task">{{ task }}</li>
    </ul>
    <div class="handoff__meta">
      <span
        >目标文件：<code>{{ file }}</code></span
      >
      <span>验收标准：<code>docs/00-协作规范与分工边界.md</code> 第四节</span>
    </div>
  </div>
</template>

<script setup>
defineProps({
  module: { type: String, required: true },
  owner: { type: String, default: '林炜博' },
  tasks: { type: Array, default: () => [] },
  file: { type: String, default: '' },
})
</script>

<style scoped>
.handoff {
  max-width: 720px;
  margin: var(--space-10) auto;
  padding: var(--space-8);
  background: var(--surface);
  border: 1px dashed var(--brand-300);
  border-radius: var(--radius-lg);
}

.handoff__badge {
  display: inline-block;
  padding: 2px 10px;
  border-radius: var(--radius-pill);
  background: var(--brand-50);
  color: var(--brand-600);
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.08em;
  margin-bottom: var(--space-4);
}

h2 {
  font-size: var(--text-xl);
  font-weight: 800;
}

.handoff__owner {
  margin-top: var(--space-3);
  color: var(--ink-600);
  line-height: 1.8;
}

.handoff__list {
  margin-top: var(--space-5);
  display: grid;
  gap: var(--space-2);
}

.handoff__list li {
  position: relative;
  padding-left: 20px;
  color: var(--ink-600);
  font-size: var(--text-sm);
  line-height: 1.7;
}

.handoff__list li::before {
  content: '';
  position: absolute;
  left: 2px;
  top: 9px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--brand-300);
}

.handoff__meta {
  margin-top: var(--space-6);
  padding-top: var(--space-4);
  border-top: 1px solid var(--line);
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: var(--text-xs);
  color: var(--ink-400);
}

code {
  font-family: var(--font-mono);
  font-size: 12px;
  background: var(--surface-sunken);
  padding: 2px 6px;
  border-radius: 4px;
}
</style>
