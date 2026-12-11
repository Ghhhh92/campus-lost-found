<template>
  <div class="notfound">
    <div class="notfound__num">404</div>
    <h1>这个页面好像也走丢了</h1>
    <p>地址可能写错了，或者这条信息已经被下架。</p>
    <div class="notfound__actions">
      <el-button type="primary" round size="large" @click="router.push('/')">回到失物列表</el-button>
      <el-button round size="large" @click="router.back()">返回上一页</el-button>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
const router = useRouter()
</script>

<style scoped>
.notfound {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  padding: var(--space-8);
  text-align: center;
  background:
    radial-gradient(700px 400px at 50% 0%, rgba(22, 107, 87, 0.1), transparent 65%),
    var(--bg);
}

.notfound__num {
  font-size: 96px;
  font-weight: 900;
  line-height: 1;
  letter-spacing: -0.04em;
  color: var(--brand-600);
  opacity: 0.18;
}

.notfound h1 {
  font-size: var(--text-xl);
  font-weight: 800;
}

.notfound p {
  color: var(--ink-500);
}

.notfound__actions {
  margin-top: var(--space-4);
  display: flex;
  gap: var(--space-3);
}
</style>
