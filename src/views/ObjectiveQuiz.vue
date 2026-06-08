<template>
  <div class="objective-quiz-page">
    <header class="header">
      <div class="header-content">
        <button @click="goBack" class="back-btn">← 返回</button>
        <h1>📝 {{ homework?.title || '客观题作业' }}</h1>
        <span class="class-badge">{{ homework?.className }}</span>
      </div>
    </header>

    <main class="main-content">
      <!-- 作业信息 -->
      <div v-if="homework" class="info-card">
        <div class="info-row">
          <span class="label">满分：</span>
          <span class="value">{{ homework.fullScore }}分</span>
        </div>
        <div class="info-row">
          <span class="label">截止时间：</span>
          <span class="value">{{ formatDate(homework.deadline) }}</span>
        </div>
        <div class="info-row">
          <span class="label">题目数量：</span>
          <span class="value">{{ questions.length }} 题</span>
        </div>
      </div>

      <!-- 答题区域 -->
      <div v-if="questions.length > 0" class="quiz-section">
        <div v-for="(q, index) in questions" :key="index" class="question-card">
          <div class="question-header">
            <span class="question-num">{{ index + 1 }}.</span>
            <span class="question-score">{{ singleScore }}分</span>
          </div>
          <p class="question-content">{{ q.content }}</p>
          <div class="options-list">
            <label 
                v-for="(option, key) in q.options" 
                :key="key"
                :class="['option-label', { selected: userAnswers[index] === key, correct: showResult && q.answer === key, wrong: showResult && userAnswers[index] === key && q.answer !== key }]"
            >
              <input 
                  type="radio" 
                  :name="'question-' + index" 
                  :value="key"
                  v-model="userAnswers[index]"
                  :disabled="showResult"
              />
              <span class="option-key">{{ key }}</span>
              <span class="option-text">{{ option }}</span>
            </label>
          </div>
        </div>
      </div>

      <!-- 答题结果 -->
      <div v-if="showResult" class="result-section">
        <div class="result-header">
          <h2>🎉 答题完成！</h2>
          <div class="score-display">
            <span class="score-value">{{ score }}</span>
            <span class="score-total">/{{ homework?.fullScore }}分</span>
          </div>
        </div>
        <div class="result-stats">
          <div class="stat-item">
            <span class="stat-value correct">{{ correctCount }}</span>
            <span class="stat-label">答对</span>
          </div>
          <div class="stat-item">
            <span class="stat-value wrong">{{ questions.length - correctCount }}</span>
            <span class="stat-label">答错</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">{{ ((score / (homework?.fullScore || 1)) * 100).toFixed(1) }}%</span>
            <span class="stat-label">正确率</span>
          </div>
        </div>
      </div>

      <!-- 操作按钮 -->
      <div class="action-section">
        <button 
            v-if="!showResult" 
            @click="submitAnswers" 
            class="primary-btn"
            :disabled="!allAnswered"
        >
          ✅ 提交答案
        </button>
        <button 
            v-if="showResult" 
            @click="goBack" 
            class="secondary-btn"
        >
          返回作业列表
        </button>
      </div>
    </main>

    <!-- 加载遮罩 -->
    <div v-if="loading" class="loading-overlay">
      <div class="loading-content">
        <div class="spinner"></div>
        <p>加载中...</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import axios from 'axios'

const router = useRouter()
const route = useRoute()

interface Question {
  content: string
  options: { A: string; B: string; C: string; D: string }
  answer: string
}

interface Homework {
  id: string
  title: string
  className: string
  fullScore: number
  deadline: string
  questions: Question[]
}

const homework = ref<Homework | null>(null)
const questions = ref<Question[]>([])
const userAnswers = ref<string[]>([])
const showResult = ref(false)
const score = ref(0)
const loading = ref(false)

const singleScore = computed(() => {
  if (!homework.value || questions.value.length === 0) return 0
  return Math.round(homework.value.fullScore / questions.value.length)
})

const allAnswered = computed(() => {
  return userAnswers.value.length === questions.value.length && 
         userAnswers.value.every(a => a !== '')
})

const correctCount = computed(() => {
  let count = 0
  questions.value.forEach((q, index) => {
    if (userAnswers.value[index] === q.answer) {
      count++
    }
  })
  return count
})

onMounted(async () => {
  const homeworkId = route.params.id as string
  await loadHomework(homeworkId)
  await checkExistingSubmission(homeworkId)
})

async function loadHomework(homeworkId: string) {
  loading.value = true
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    const response = await axios.get(`http://localhost:3002/api/homeworks/${homeworkId}`, {
      headers: { Authorization: `Bearer ${token}` }
    })

    if (response.data.success) {
      homework.value = response.data.homework

      // 解析题目
      if (homework.value.questions && Array.isArray(homework.value.questions)) {
        questions.value = homework.value.questions
      } else if (homework.value.content) {
        try {
          questions.value = JSON.parse(homework.value.content)
        } catch {
          questions.value = []
        }
      }

      // 初始化答案数组
      userAnswers.value = new Array(questions.value.length).fill('')
    }
  } catch (error) {
    console.error('加载作业失败:', error)
    alert('加载作业失败')
  } finally {
    loading.value = false
  }
}

// 检查学生是否已提交过这个客观题
async function checkExistingSubmission(homeworkId: string) {
  try {
    const userStr = localStorage.getItem('user') || sessionStorage.getItem('user')
    const user = userStr ? JSON.parse(userStr) : null
    if (!user) return

    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    const response = await axios.get(`http://localhost:3002/api/students/${user.studentId || user.id}/submissions`, {
      headers: { Authorization: `Bearer ${token}` }
    })

    if (response.data.success) {
      const submissions = response.data.submissions
      // 找到这个作业的提交记录
      const existingSubmission = submissions.find((s: any) => s.homeworkId === homeworkId)
      if (existingSubmission) {
        // 已提交过，恢复答案和结果
        try {
          const savedAnswers = JSON.parse(existingSubmission.essayContent)
          if (Array.isArray(savedAnswers)) {
            userAnswers.value = savedAnswers
            score.value = existingSubmission.aiScore || existingSubmission.score || 0
            showResult.value = true
          }
        } catch {
          // 解析失败，保持空白
        }
      }
    }
  } catch (error) {
    console.error('检查已提交记录失败:', error)
  }
}

function submitAnswers() {
  if (!allAnswered.value) {
    alert('请完成所有题目后再提交')
    return
  }

  // 计算分数
  let correct = 0
  questions.value.forEach((q, index) => {
    if (userAnswers.value[index] === q.answer) {
      correct++
    }
  })

  score.value = correct * singleScore.value
  showResult.value = true

  // 保存提交记录
  saveSubmission()

  // 3秒后自动跳转回学生端首页
  setTimeout(() => {
    router.push('/student')
  }, 2000)
}

async function saveSubmission() {
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    const userStr = localStorage.getItem('user') || sessionStorage.getItem('user')
    const user = userStr ? JSON.parse(userStr) : null

    if (!user || !homework.value) return

    await axios.post('http://localhost:3002/api/submit', {
      classId: homework.value.classId,
      className: homework.value.className,
      homeworkId: homework.value.id,
      homeworkTitle: homework.value.title,
      studentId: user.studentId || user.id,
      studentName: user.name,
      essayContent: JSON.stringify(userAnswers.value),
      aiScore: score.value,
      aiFeedback: `客观题自动批改：得分 ${score.value}/${homework.value.fullScore}，正确${correctCount.value}题`,
      isObjective: true
    }, {
      headers: { Authorization: `Bearer ${token}` }
    })
  } catch (error) {
    console.error('保存提交失败:', error)
  }
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function goBack() {
  router.push('/student')
}
</script>

<style scoped>
.objective-quiz-page {
  width: 100vw; min-height: 100vh; background: var(--color-background);
  position: fixed; top: 0; left: 0; overflow-y: auto;
}

.header {
  background: var(--header-bg);
  color: var(--header-text); padding: 22px 0; box-shadow: var(--header-shadow);
  border-bottom: 1px solid #e0e0e0;
}
.header-content {
  width: 100%; max-width: 1200px; margin: 0 auto; padding: 0 24px;
  display: flex; align-items: center; gap: 16px;
}
.header h1 { margin: 0; font-size: 22px; font-weight: 600; flex: 1; }
.class-badge {
  background: rgba(26,115,232,0.1); padding: 6px 16px;
  border-radius: 20px; font-size: 14px; font-weight: 500; color: var(--md-primary);
}

.main-content {
  width: 100%; max-width: 900px; margin: 0 auto; padding: 32px 24px;
}

.info-card {
  background: var(--md-surface); padding: 24px; border-radius: 18px;
  box-shadow: var(--md-shadow-2); margin-bottom: 24px; border: 1px solid var(--color-border);
  display: flex; gap: 32px; flex-wrap: wrap;
}
.info-row { display: flex; align-items: center; gap: 8px; }
.info-row .label { color: var(--md-text-secondary); font-size: 14px; }
.info-row .value { font-weight: 600; color: var(--md-on-surface); font-size: 15px; }

.quiz-section { display: flex; flex-direction: column; gap: 20px; }

.question-card {
  background: var(--md-surface); padding: 28px; border-radius: 18px;
  box-shadow: var(--md-shadow-2); border: 1px solid var(--color-border);
  transition: all 0.2s;
}
.question-card:hover { box-shadow: var(--md-shadow-3); }
.question-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
.question-num { font-size: 15px; font-weight: 600; color: var(--md-primary); }
.question-score { font-size: 14px; color: var(--md-text-secondary); }
.question-content { font-size: 17px; line-height: 1.7; color: var(--md-on-surface); margin: 0 0 20px 0; }

.options-list { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }

.option-label {
  display: flex; align-items: center; gap: 14px; padding: 16px 18px;
  background: var(--color-background); border-radius: 12px; cursor: pointer;
  transition: all 0.2s; border: 2px solid var(--color-border);
  min-height: 72px;
}
.option-label:hover { border-color: var(--md-primary); background: rgba(26,115,232,0.04); }
.option-label.selected { border-color: var(--md-primary); background: rgba(26,115,232,0.08); }
.option-label.correct { border-color: var(--md-success); background: rgba(46,125,50,0.08); }
.option-label.wrong { border-color: var(--md-error); background: rgba(179,38,30,0.08); }
.option-label input[type="radio"] { accent-color: var(--md-primary); }
.option-key { width: 30px; height: 30px; background: var(--md-surface-variant); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 600; font-size: 14px; color: var(--md-text-secondary); flex-shrink: 0; }
.option-label.correct .option-key { background: var(--md-success); color: white; }
.option-label.wrong .option-key { background: var(--md-error); color: white; }
.option-text { flex: 1; font-size: 15px; color: var(--md-on-surface); }

.result-section {
  background: var(--md-surface); border-radius: 20px; padding: 40px;
  margin-bottom: 24px; box-shadow: var(--md-shadow-4); text-align: center;
  border: 1px solid var(--color-border);
}
.result-header h2 { margin: 0 0 16px 0; color: var(--md-on-surface); font-size: 26px; font-weight: 600; }
.score-display { margin-bottom: 24px; }
.score-value { font-size: 72px; font-weight: bold; color: var(--md-primary); line-height: 1; }
.score-total { font-size: 22px; color: var(--md-text-secondary); }
.result-stats { display: flex; justify-content: center; gap: 48px; }
.stat-item { text-align: center; }
.stat-value { display: block; font-size: 28px; font-weight: bold; color: var(--md-on-surface); }
.stat-value.correct { color: var(--md-success); }
.stat-value.wrong { color: var(--md-error); }
.stat-label { font-size: 14px; color: var(--md-text-secondary); margin-top: 4px; }

.action-section { text-align: center; padding-bottom: 40px; }
.primary-btn {
  padding: 16px 48px;
  background: linear-gradient(135deg, var(--md-primary) 0%, var(--md-primary-dark) 100%);
  color: white; border: none; border-radius: 14px;
  font-size: 18px; font-weight: 600; cursor: pointer;
  transition: all 0.25s; box-shadow: 0 4px 16px rgba(26,115,232,0.3);
}
.primary-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 6px 24px rgba(26,115,232,0.4); }
.primary-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.secondary-btn {
  padding: 16px 48px; background: var(--color-background);
  border: 2px solid var(--color-border); border-radius: 14px;
  font-size: 18px; font-weight: 500; cursor: pointer; color: var(--md-on-surface);
  transition: all 0.2s;
}
.secondary-btn:hover { background: var(--color-background-soft); }

.loading-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; backdrop-filter: blur(4px); }
.loading-content { background: var(--md-surface); padding: 40px; border-radius: 20px; text-align: center; box-shadow: var(--md-shadow-5); }
.spinner { width: 44px; height: 44px; border: 4px solid var(--color-border); border-top-color: var(--md-primary); border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 16px; }
@keyframes spin { to { transform: rotate(360deg); } }

.back-btn {
  padding: 10px 20px; background: rgba(26,115,232,0.08);
  color: var(--md-primary); border: 1px solid rgba(26,115,232,0.2);
  border-radius: 10px; cursor: pointer; font-size: 14px; font-weight: 500;
  transition: all 0.2s;
}
.back-btn:hover { background: rgba(26,115,232,0.15); }

@media (max-width: 768px) {
  .header-content { flex-wrap: wrap; gap: 10px; }
  .header h1 { font-size: 18px; }
  .main-content { padding: 20px 16px; }
  .question-card { padding: 20px; }
  .options-list { grid-template-columns: 1fr; }
  .score-value { font-size: 56px; }
  .result-stats { gap: 24px; }
  .result-section { padding: 28px 20px; }
}
</style>