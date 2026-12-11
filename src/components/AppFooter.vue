<template>
  <footer class="footer">
    <div class="container footer__inner">
      <div class="footer__brand">
        <BrandMark />
        <p class="footer__desc">
          把分散在群聊与公告栏的失物信息收拢到一处：按时间、地点、特征检索，
          在线提交认领，由值班人员核验后交还。
        </p>
      </div>

      <div class="footer__col">
        <h4>快速入口</h4>
        <router-link to="/">失物列表</router-link>
        <router-link to="/publish">发布招领</router-link>
        <router-link to="/mine">我的认领</router-link>
      </div>

      <div class="footer__col">
        <h4>服务点</h4>
        <span>第二教学楼一楼服务台</span>
        <span>图书馆一楼服务台</span>
        <span>工作日 8:30 — 20:30</span>
      </div>
    </div>

    <div class="container footer__bottom">
      <span>© 2026 拾光 · 校园失物招领</span>
      <span>课程演示项目 · 页面人物与数据均为虚构</span>
    </div>
  </footer>
</template>

<script setup>
import BrandMark from './BrandMark.vue'
</script>

<style scoped>
.footer {
  margin-top: var(--space-20);
  padding-top: var(--space-12);
  background: #fff;
  border-top: 1px solid var(--line);
}

.footer__inner {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr;
  gap: var(--space-10);
  padding-bottom: var(--space-10);
}

.footer__desc {
  margin-top: var(--space-4);
  max-width: 380px;
  font-size: var(--text-sm);
  color: var(--ink-500);
  line-height: 1.8;
}

.footer__col {
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: var(--text-sm);
  color: var(--ink-500);
}

.footer__col h4 {
  font-size: var(--text-sm);
  font-weight: 700;
  color: var(--ink-800);
  margin-bottom: 2px;
}

.footer__col a:hover {
  color: var(--brand-600);
}

.footer__bottom {
  display: flex;
  justify-content: space-between;
  gap: var(--space-4);
  padding-top: var(--space-5);
  padding-bottom: var(--space-6);
  border-top: 1px solid var(--line);
  font-size: var(--text-xs);
  color: var(--ink-400);
}

@media (max-width: 860px) {
  .footer {
    margin-top: var(--space-12);
    padding-top: var(--space-8);
  }

  .footer__inner {
    grid-template-columns: 1fr;
    gap: var(--space-6);
  }

  .footer__bottom {
    flex-direction: column;
    padding-bottom: calc(var(--tabbar-h) + var(--space-4));
  }
}
</style>
