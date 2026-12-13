<script setup>
import AppIcon from './AppIcon.vue'

defineProps({ open: { type: Boolean, default: false } })
const emit = defineEmits(['close'])

const steps = [
  {
    no: '01',
    title: '点击地图选位置',
    text: '在图书馆、教学楼、操场或生活区，找到你捡到东西的地方，点一下地图。',
  },
  {
    no: '02',
    title: '补齐物品线索',
    text: '填物品名称、分类、拾到时间和只有失主能说清的细节。',
  },
  {
    no: '03',
    title: '等失主来认领',
    text: '信息会出现在地图和右侧清单里。物品先交到就近服务点，认领时再核对。',
  },
]
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="modal-layer" @click.self="emit('close')">
        <section class="help-modal" role="dialog" aria-modal="true" aria-labelledby="help-title">
          <button class="help-modal__close" type="button" aria-label="关闭说明" @click="emit('close')">
            <AppIcon name="close" :size="19" />
          </button>
          <p class="eyebrow">HOW IT WORKS · 使用说明</p>
          <h2 id="help-title">把拾物标在地图上</h2>
          <p class="help-modal__intro">这是一个校园拾物地图演示：不登录、不上传云端，所有标注只保存在当前浏览器。</p>

          <div class="help-steps">
            <article v-for="step in steps" :key="step.no" class="help-step">
              <span class="help-step__no">{{ step.no }}</span>
              <div>
                <h3>{{ step.title }}</h3>
                <p>{{ step.text }}</p>
              </div>
            </article>
          </div>

          <div class="help-modal__credit">
            <span>底图</span>
            浙江工商大学校园建设处《下沙校区校园总体规划修编（征求意见稿）》
          </div>

          <button class="btn btn--primary" type="button" @click="emit('close')">
            开始标注
            <AppIcon name="arrow" :size="18" />
          </button>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-layer {
  position: fixed;
  inset: 0;
  z-index: 1100;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(15, 35, 29, 0.42);
  backdrop-filter: blur(8px);
}

.help-modal {
  position: relative;
  width: min(510px, 100%);
  padding: 32px;
  border: 1px solid rgba(24, 63, 54, 0.13);
  border-radius: 27px;
  background: radial-gradient(420px 220px at 100% 0%, rgba(217, 154, 61, 0.12), transparent 70%), var(--card);
  box-shadow: var(--shadow-lg);
}

.help-modal__close {
  position: absolute;
  top: 17px;
  right: 17px;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: 1px solid var(--line);
  border-radius: 50%;
  background: rgba(255, 253, 247, 0.75);
  color: var(--muted);
}

.help-modal h2 {
  margin: 7px 0 8px;
  font-family: var(--font-serif);
  font-size: 32px;
  letter-spacing: -0.03em;
}

.help-modal__intro {
  max-width: 400px;
  margin: 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.7;
}

.help-steps {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 23px 0;
  border-top: 1px solid var(--line);
}

.help-step {
  display: flex;
  gap: 15px;
  padding: 16px 0;
  border-bottom: 1px solid var(--line);
}

.help-step__no {
  flex: none;
  color: var(--amber-dark);
  font-family: var(--font-serif);
  font-size: 21px;
  line-height: 1;
}

.help-step h3 {
  margin: 0 0 5px;
  font-size: 13px;
}

.help-step p {
  margin: 0;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.65;
}

.help-modal__credit {
  margin: 0 0 20px;
  padding: 10px 11px;
  border-radius: 9px;
  background: rgba(251, 247, 236, 0.8);
  color: var(--muted);
  font-size: 10px;
  line-height: 1.6;
}

.help-modal__credit span {
  margin-right: 5px;
  color: var(--green);
  font-weight: 700;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 41px;
  padding: 0 18px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
}

.btn--primary {
  background: var(--green-dark);
  color: #fffdf7;
  box-shadow: 0 10px 22px rgba(24, 63, 54, 0.2);
}

.btn--primary:hover {
  background: var(--green);
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 220ms ease;
}

.modal-enter-active .help-modal,
.modal-leave-active .help-modal {
  transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .help-modal,
.modal-leave-to .help-modal {
  transform: translateY(12px) scale(0.97);
}

@media (max-width: 640px) {
  .help-modal {
    padding: 25px 20px 20px;
  }

  .help-modal h2 {
    font-size: 27px;
  }
}
</style>
