<template>
  <footer class="footer">
    <div class="container footer__inner">
      <div class="footer__brand">
        <BrandMark />
        <p class="footer__desc">
          把分散在群聊与公告栏的失物信息收拢到一处：按时间、地点、特征检索， 在线提交认领，由值班人员核验后交还。
        </p>
        <p class="footer__school">浙江工商大学 · 下沙校区 <span>ZJSU · EST. 1911</span></p>
        <div class="footer__motto" aria-label="浙江工商大学校训">
          <span>诚</span><span>毅</span><span>勤</span><span>朴</span>
        </div>
      </div>

      <div class="footer__col">
        <h4>快速入口</h4>
        <router-link to="/">失物列表</router-link>
        <router-link to="/map">拾物地图</router-link>
        <router-link to="/publish">发布招领</router-link>
        <router-link to="/mine">我的认领</router-link>
      </div>

      <div class="footer__col">
        <h4>服务点</h4>
        <span>下沙校区 · 第二教学楼服务台</span>
        <span>下沙校区 · 图书馆一楼服务台</span>
        <span>工作日 8:30 — 20:30</span>
      </div>
    </div>

    <div class="container footer__bottom">
      <span>© 2026 浙江工商大学 · 拾光校园失物招领</span>
      <span>课程演示项目 · 页面人物、数据与图片均为虚构</span>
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

.footer__school {
  margin-top: var(--space-5);
  color: var(--zjsu-blue-700);
  font-size: var(--text-xs);
  font-weight: 700;
}

.footer__school span {
  margin-left: var(--space-2);
  color: var(--zjsu-olive-600);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.08em;
}

.footer__motto {
  display: flex;
  gap: 6px;
  margin-top: var(--space-3);
}

.footer__motto span {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border: 1px solid var(--zjsu-olive-100);
  border-radius: 6px;
  background: var(--zjsu-olive-50);
  color: var(--zjsu-olive-600);
  font-size: 12px;
  font-weight: 700;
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
