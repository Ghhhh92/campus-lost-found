<template>
  <div class="login">
    <aside class="login__aside">
      <router-link to="/"><BrandMark /></router-link>

      <div class="login__pitch">
        <p class="login__school">浙江工商大学 · 下沙校区 <span>诚毅勤朴</span></p>
        <p class="eyebrow">ZJSU · CAMPUS LOST &amp; FOUND</p>
        <h1>让每一件失物，<br />都能找到回家的路</h1>
        <p class="login__desc">集中登记、结构化检索、认领核验。把散落在群聊里的信息，变成可以追溯的记录。</p>

        <ul class="login__points">
          <li>
            <el-icon><Search /></el-icon>
            <div>
              <strong>一句话检索</strong>
              <span>「昨天下午在二教丢了深色耳机」</span>
            </div>
          </li>
          <li>
            <el-icon><CircleCheck /></el-icon>
            <div>
              <strong>认领需要核验</strong>
              <span>未公开特征 + 值班人员审核，降低冒领风险</span>
            </div>
          </li>
          <li>
            <el-icon><Bell /></el-icon>
            <div>
              <strong>新拾物提醒</strong>
              <span>保存查询后，有匹配的拾物会收到站内消息</span>
            </div>
          </li>
        </ul>
      </div>

      <div class="login__a3" aria-hidden="true">
        <div class="login__a3-head">
          <span>一句话找失物</span>
          <em>A3 解析</em>
        </div>
        <p class="login__a3-query">“昨天下午在二教丢了深色耳机”</p>
        <div class="login__a3-tags">
          <span>时间 · 昨天</span>
          <span>地点 · 二教</span>
          <span>物品 · 耳机</span>
        </div>
        <p class="login__a3-result"><i></i>匹配到 3 条拾物记录</p>
      </div>

      <blockquote class="login__quote">
        “上周三丢的校园卡，第二天就在二教服务台找到了。登记信息比在群里刷屏靠谱。”
        <cite>—— 浙江工商大学 · 软件工程系 陈同学</cite>
      </blockquote>
    </aside>

    <main class="login__main">
      <div class="login__card">
        <h2>登录</h2>
        <p class="login__hint">学生使用学号，值班管理员使用工号</p>

        <el-form label-position="top" @submit.prevent="submit">
          <el-form-item label="学号 / 工号">
            <el-input
              v-model="form.account"
              size="large"
              placeholder="例如 2412190701"
              :prefix-icon="User"
              autocomplete="username"
              @keyup.enter="submit"
            />
          </el-form-item>
          <el-form-item label="密码">
            <el-input
              v-model="form.password"
              type="password"
              size="large"
              show-password
              placeholder="演示密码 123456"
              :prefix-icon="Lock"
              autocomplete="current-password"
              @keyup.enter="submit"
            />
          </el-form-item>

          <el-button type="primary" size="large" round class="login__submit" :loading="auth.loading" @click="submit">
            登录
          </el-button>
        </el-form>

        <div class="demo">
          <div class="demo__head">
            <span>演示账号</span>
            <span class="demo__tip">点击一键填入</span>
          </div>
          <button v-for="acc in accounts" :key="acc.account" type="button" class="demo__row" @click="fill(acc)">
            <span class="demo__avatar" :class="{ 'is-admin': acc.role === 'admin' }">
              {{ acc.name.slice(0, 1) }}
            </span>
            <span class="demo__info">
              <strong>{{ acc.name }}</strong>
              <em>{{ acc.note }}</em>
            </span>
            <span class="demo__role">{{ acc.role === 'admin' ? '管理员' : '学生' }}</span>
            <span class="demo__account numeric">{{ acc.account }}</span>
          </button>
        </div>
      </div>

      <router-link to="/" class="login__back">← 先随便看看</router-link>
    </main>
  </div>
</template>

<script setup>
import { reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Lock, User } from '@element-plus/icons-vue'
import BrandMark from '@/components/BrandMark.vue'
import { useAuthStore } from '@/stores/auth'
import { DEMO_ACCOUNTS } from '@/constants'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const accounts = DEMO_ACCOUNTS

const form = reactive({ account: '', password: '' })

function fill(acc) {
  form.account = acc.account
  form.password = acc.password
}

async function submit() {
  if (!form.account.trim()) {
    ElMessage.warning('请输入学号或工号')
    return
  }
  if (!form.password) {
    ElMessage.warning('请输入密码')
    return
  }
  try {
    const user = await auth.login(form.account.trim(), form.password)
    ElMessage.success(`欢迎回来，${user.name}`)
    if (user.role === 'admin') {
      router.replace('/admin')
      return
    }
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/'
    router.replace(redirect)
  } catch {
    /* 错误提示由 axios 拦截器统一处理 */
  }
}
</script>

<style scoped>
.login {
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  background: var(--bg);
}

.login__aside {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-10);
  padding: var(--space-12) var(--space-16);
  background:
    radial-gradient(900px 500px at 10% 0%, rgba(18, 74, 134, 0.16), transparent 60%),
    radial-gradient(700px 400px at 100% 100%, rgba(138, 154, 59, 0.18), transparent 60%),
    linear-gradient(160deg, #fbfcfb, #eef3f0);
  border-right: 1px solid var(--line);
  overflow: hidden;
}

.login__aside::after {
  content: '';
  position: absolute;
  width: 380px;
  height: 380px;
  right: -160px;
  top: -120px;
  border-radius: 50%;
  border: 1px solid var(--brand-200);
  opacity: 0.5;
}

.login__pitch {
  margin-top: auto;
}

.login__school {
  margin: 0 0 10px;
  color: var(--zjsu-blue-700);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.login__school span {
  display: inline-block;
  margin-left: 8px;
  padding: 2px 8px;
  border: 1px solid var(--zjsu-olive-100);
  border-radius: var(--radius-pill);
  background: var(--zjsu-olive-50);
  color: var(--zjsu-olive-600);
  font-size: 10px;
  letter-spacing: 0.12em;
}

.login__pitch h1 {
  margin-top: var(--space-4);
  font-size: clamp(30px, 3.2vw, 42px);
  line-height: 1.25;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.login__desc {
  margin-top: var(--space-5);
  max-width: 460px;
  color: var(--ink-500);
  line-height: 1.85;
}

.login__points {
  margin-top: var(--space-8);
  display: grid;
  gap: var(--space-4);
}

.login__points li {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  color: var(--brand-600);
}

.login__points div {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.login__points strong {
  font-size: var(--text-sm);
  color: var(--ink-800);
}

.login__points span {
  font-size: var(--text-xs);
  color: var(--ink-500);
}

.login__a3 {
  max-width: 430px;
  margin-top: var(--space-6);
  padding: var(--space-4) var(--space-5);
  border: 1px solid rgba(255, 255, 255, 0.9);
  border-radius: var(--radius-lg);
  background: rgba(255, 255, 255, 0.66);
  box-shadow: 0 14px 34px rgba(15, 45, 38, 0.08);
  backdrop-filter: blur(14px);
}

.login__a3-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  color: var(--brand-700);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.1em;
}

.login__a3-head em {
  padding: 2px 8px;
  border-radius: var(--radius-pill);
  background: var(--brand-600);
  color: #fff;
  font-size: 9px;
  font-style: normal;
  letter-spacing: 0.06em;
}

.login__a3-query {
  margin: var(--space-3) 0 0;
  color: var(--ink-800);
  font-size: var(--text-sm);
  font-weight: 600;
  line-height: 1.6;
}

.login__a3-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: var(--space-3);
}

.login__a3-tags span {
  padding: 2px 8px;
  border: 1px solid var(--brand-100);
  border-radius: var(--radius-pill);
  background: #fff;
  color: var(--brand-700);
  font-size: 10px;
}

.login__a3-result {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: var(--space-3) 0 0;
  color: var(--brand-700);
  font-size: 11px;
}

.login__a3-result i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--brand-500);
  box-shadow: 0 0 0 3px rgba(22, 107, 87, 0.12);
}

.login__quote {
  margin-top: auto;
  padding: var(--space-5);
  background: rgba(255, 255, 255, 0.7);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  font-size: var(--text-sm);
  color: var(--ink-600);
  line-height: 1.8;
}

.login__quote cite {
  display: block;
  margin-top: var(--space-3);
  font-style: normal;
  font-size: var(--text-xs);
  color: var(--ink-400);
}

.login__main {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-5);
  padding: var(--space-10) var(--space-6);
}

.login__card {
  width: 100%;
  max-width: 420px;
  padding: var(--space-8);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-lg);
}

.login__card h2 {
  font-size: var(--text-2xl);
  font-weight: 800;
  letter-spacing: -0.01em;
}

.login__hint {
  margin: var(--space-2) 0 var(--space-6);
  font-size: var(--text-sm);
  color: var(--ink-400);
}

.login__submit {
  width: 100%;
  margin-top: var(--space-2);
}

.demo {
  margin-top: var(--space-6);
  padding-top: var(--space-5);
  border-top: 1px dashed var(--line);
}

.demo__head {
  display: flex;
  justify-content: space-between;
  font-size: var(--text-xs);
  color: var(--ink-400);
  margin-bottom: var(--space-3);
}

.demo__tip {
  color: var(--brand-500);
}

.demo__row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 8px;
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  background: transparent;
  cursor: pointer;
  text-align: left;
  transition:
    background var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out);
}

.demo__row:hover {
  background: var(--brand-50);
  border-color: var(--brand-100);
}

.demo__avatar {
  width: 32px;
  height: 32px;
  flex: none;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--brand-600);
  color: #fff;
  font-size: 13px;
  font-weight: 700;
}

.demo__avatar.is-admin {
  background: var(--ink-700);
}

.demo__info {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
}

.demo__info strong {
  font-size: var(--text-sm);
  color: var(--ink-800);
}

.demo__info em {
  font-style: normal;
  font-size: 11px;
  color: var(--ink-400);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.demo__role {
  flex: none;
  font-size: 11px;
  color: var(--ink-400);
  border: 1px solid var(--line);
  padding: 1px 8px;
  border-radius: var(--radius-pill);
}

.demo__account {
  flex: none;
  font-size: 11px;
  color: var(--ink-300);
}

.login__back {
  font-size: var(--text-sm);
  color: var(--ink-400);
}

.login__back:hover {
  color: var(--brand-600);
}

@media (max-width: 960px) {
  .login {
    grid-template-columns: 1fr;
  }

  .login__aside {
    padding: var(--space-8) var(--space-6) var(--space-6);
    border-right: none;
    border-bottom: 1px solid var(--line);
  }

  .login__pitch {
    margin-top: var(--space-6);
  }

  .login__points,
  .login__a3,
  .login__quote {
    display: none;
  }

  .login__main {
    padding: var(--space-6) var(--space-4) var(--space-10);
  }

  .login__card {
    padding: var(--space-6);
  }
}
</style>
