<template>
  <div class="objective-grading-page">
    <header class="header">
      <div class="header-content">
        <h1>📝 客观题批量批改</h1>
        <button @click="goBack" class="back-btn">← 返回</button>
      </div>
    </header>

    <main class="main-content">
      <!-- 选择作业 -->
      <div class="section">
        <h2>选择作业</h2>
        <div class="homework-list">
          <div 
            v-for="hw in homeworks" 
            :key="hw.id" 
            class="homework-card"
            :class="{ active: selectedHomework?.id === hw.id }"
            @click="selectHomework(hw)"
          >
            <h3>{{ hw.title }}</h3>
            <p>{{ hw.className }} · {{ hw.type }}</p>
            <p class="deadline">截止: {{ formatDate(hw.deadline) }}</p>
          </div>
        </div>
      </div>

      <!-- 作业内容展示 -->
      <div v-if="selectedHomework" class="section">
        <h2>作业内容</h2>
        <div class="content-preview">
          <div class="preview-header">
            <div>
              <h3>{{ selectedHomework.title }}</h3>
              <span class="class-name">班级：{{ selectedHomework.className }}</span>
            </div>
            <span class="type-badge">{{ selectedHomework.type }}</span>
          </div>
          <p>{{ selectedHomework.content }}</p>
          
          <!-- 答案输入区域 -->
          <div class="answer-section">
            <h4>📋 输入参考答案（每行一题，格式：题号.答案）</h4>
            <textarea 
              v-model="answerInput" 
              rows="8" 
              placeholder="1.A&#10;2.B&#10;3.C&#10;..."
              class="answer-textarea"
            ></textarea>
            <button @click="generateAnswers" class="primary-btn">
              🤖 AI生成答案
            </button>
          </div>
        </div>
      </div>

      <!-- 学生提交列表 -->
      <div v-if="selectedHomework && submissions.length > 0" class="section">
        <h2>学生提交列表 ({{ submissions.length }}人)</h2>
        <div class="submissions-grid">
          <div 
            v-for="sub in submissions" 
            :key="sub.id" 
            class="submission-card"
          >
            <div class="sub-header">
              <span class="student-name">{{ sub.studentName }}</span>
              <span class="student-id">{{ sub.studentId }}</span>
            </div>
            <div class="sub-content">
              <p>{{ truncate(sub.essayContent, 100) }}</p>
            </div>
            <div class="sub-status" :class="{ graded: sub.graded }">
              {{ sub.graded ? `已批改 ${sub.score}分` : '待批改' }}
            </div>
          </div>
        </div>
      </div>

      <!-- 批量评分操作 -->
      <div v-if="selectedHomework && answerInput" class="section">
        <h2>⚡ 批量评分</h2>
        <div class="action-buttons">
          <button @click="prepareBatchGrade" class="primary-btn">
            📊 生成评分数据
          </button>
          <button @click="runBatchGrade" class="success-btn" :disabled="!gradeDataReady">
            🎯 执行批量评分
          </button>
          <button @click="exportResults" class="secondary-btn" :disabled="!gradeDataReady">
            📥 导出结果
          </button>
        </div>

        <!-- 评分结果展示 -->
        <div v-if="gradeResults.length > 0" class="results-section">
          <h3>评分结果</h3>
          <table class="results-table">
            <thead>
              <tr>
                <th>学号</th>
                <th>姓名</th>
                <th>得分</th>
                <th>总题数</th>
                <th>正确率</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="result in gradeResults" :key="result.studentId">
                <td>{{ result.studentId }}</td>
                <td>{{ result.studentName }}</td>
                <td class="score">{{ result.score }}</td>
                <td>{{ result.totalQuestions }}</td>
                <td>{{ ((result.score / result.totalQuestions) * 100).toFixed(1) }}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </main>

    <!-- 加载遮罩 -->
    <div v-if="loading" class="loading-overlay">
      <div class="loading-content">
        <div class="spinner"></div>
        <p>{{ loadingText }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'

const router = useRouter()

interface Homework {
  id: string
  title: string
  content: string
  classId: string
  className: string
  teacherId: string
  deadline: string
  type: string
  fullScore: number
}

interface Submission {
  id: string
  homeworkId: string
  studentId: string
  studentName: string
  essayContent: string
  graded: boolean
  score: number | null
}

interface GradeResult {
  studentId: string
  studentName: string
  score: number
  totalQuestions: number
  details: { question: number; studentAnswer: string; correctAnswer: string; isCorrect: boolean; score: number }[]
}

const homeworks = ref<Homework[]>([])
const selectedHomework = ref<Homework | null>(null)
const selectedClass = ref<any>(null)
const submissions = ref<Submission[]>([])
const answerInput = ref('')
const gradeResults = ref<GradeResult[]>([])
const gradeDataReady = ref(false)
const loading = ref(false)
const loadingText = ref('')

const user = ref<any>(null)

onMounted(async () => {
  const userStr = localStorage.getItem('user') || sessionStorage.getItem('user')
  if (userStr) {
    user.value = JSON.parse(userStr)
    
    // 检查是否从智能批改系统跳转过来
    const classId = sessionStorage.getItem('batchGradeClassId')
    const className = sessionStorage.getItem('batchGradeClassName')
    const homeworkId = sessionStorage.getItem('batchGradeHomeworkId')
    const homeworkTitle = sessionStorage.getItem('batchGradeHomeworkTitle')
    
    if (classId && homeworkId) {
      selectedClass.value = { id: classId, name: className }
      await loadHomeworkById(homeworkId)
      sessionStorage.removeItem('batchGradeClassId')
      sessionStorage.removeItem('batchGradeClassName')
      sessionStorage.removeItem('batchGradeHomeworkId')
      sessionStorage.removeItem('batchGradeHomeworkTitle')
    } else {
      await loadHomeworks()
    }
  }
})

async function loadHomeworkById(homeworkId: string) {
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    const response = await axios.get(`http://localhost:3002/api/homeworks/${homeworkId}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    if (response.data.success) {
      selectedHomework.value = response.data.homework
      await loadSubmissions(homeworkId)
    }
  } catch (error) {
    console.error('加载作业失败:', error)
    await loadHomeworks()
  }
}

async function loadHomeworks() {
  if (!user.value) return
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    const response = await axios.get(`http://localhost:3002/api/teachers/${user.value.id}/homeworks`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    if (response.data.success) {
      homeworks.value = response.data.homeworks.filter((h: Homework) => h.type === 'objective')
    }
  } catch (error) {
    console.error('加载作业失败:', error)
  }
}

function selectHomework(hw: Homework) {
  selectedHomework.value = hw
  loadSubmissions(hw.id)
}

async function loadSubmissions(homeworkId: string) {
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    const response = await axios.get(`http://localhost:3002/api/homeworks/${homeworkId}/submissions`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    if (response.data.success) {
      submissions.value = response.data.submissions
    }
  } catch (error) {
    console.error('加载提交失败:', error)
  }
}

async function generateAnswers() {
  if (!selectedHomework.value) return
  
  loading.value = true
  loadingText.value = 'AI正在分析作业内容...'
  
  try {
    const response = await axios.post('http://localhost:3001/api/grade', {
      essay: selectedHomework.value.content,
      type: 'objective',
      prompt: '请分析以下客观题作业，提取所有题目并给出参考答案，格式为每行一题：题号.答案'
    })
    
    if (response.data.success && response.data.feedback) {
      answerInput.value = response.data.feedback
    }
  } catch (error) {
    console.error('AI生成答案失败:', error)
    alert('AI生成答案失败')
  } finally {
    loading.value = false
  }
}

function prepareBatchGrade() {
  if (!answerInput.value.trim()) {
    alert('请先输入答案')
    return
  }
  
  gradeDataReady.value = true
  alert('评分数据已准备就绪，可以开始批量评分')
}

async function runBatchGrade() {
  if (!selectedHomework.value || !answerInput.value.trim()) return
  
  loading.value = true
  loadingText.value = '正在批量评分...'
  
  try {
    // 解析答案
    const answers = parseAnswers(answerInput.value)
    const singleScore = Math.round(selectedHomework.value.fullScore / Object.keys(answers).length)
    
    // 生成评分结果
    const results: GradeResult[] = []
    
    for (const sub of submissions.value) {
      const result = await gradeStudentAnswers(sub, answers, singleScore)
      results.push(result)
      
      // 保存评分
      if (result.score >= 0) {
        await saveGrade(sub.id, result.score, '客观题自动批改')
      }
    }
    
    gradeResults.value = results.sort((a, b) => b.score - a.score)
    alert(`批量评分完成！共批改 ${results.length} 份作业`)
  } catch (error) {
    console.error('批量评分失败:', error)
    alert('批量评分失败')
  } finally {
    loading.value = false
  }
}

function parseAnswers(input: string): Record<number, string> {
  const answers: Record<number, string> = {}
  const lines = input.split('\n')
  
  for (const line of lines) {
    const match = line.match(/(\d+)\s*[.:、]\s*(\w+)/)
    if (match) {
      answers[parseInt(match[1])] = match[2].toUpperCase()
    }
  }
  
  return answers
}

async function gradeStudentAnswers(sub: Submission, answers: Record<number, string>, singleScore: number): Promise<GradeResult> {
  const details: GradeResult['details'] = []
  let totalScore = 0
  
  const studentAnswers = parseAnswers(sub.essayContent)
  
  for (const [question, correctAnswer] of Object.entries(answers)) {
    const qNum = parseInt(question)
    const studentAnswer = studentAnswers[qNum] || ''
    const isCorrect = studentAnswer.toUpperCase() === correctAnswer.toUpperCase()
    
    if (isCorrect) {
      totalScore += singleScore
    }
    
    details.push({
      question: qNum,
      studentAnswer: studentAnswer,
      correctAnswer: correctAnswer,
      isCorrect,
      score: isCorrect ? singleScore : 0
    })
  }
  
  return {
    studentId: sub.studentId,
    studentName: sub.studentName,
    score: totalScore,
    totalQuestions: Object.keys(answers).length,
    details
  }
}

async function saveGrade(submissionId: string, score: number, feedback: string) {
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    await axios.post(`http://localhost:3002/api/grade/${submissionId}`, {
      score,
      feedback
    }, {
      headers: { Authorization: `Bearer ${token}` }
    })
  } catch (error) {
    console.error('保存评分失败:', error)
  }
}

function exportResults() {
  if (gradeResults.value.length === 0) return
  
  const data = gradeResults.value.map(r => ({
    studentId: r.studentId,
    studentName: r.studentName,
    score: r.score,
    totalQuestions: r.totalQuestions,
    details: r.details
  }))
  
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `objective-grade-${Date.now()}.json`
  a.click()
  URL.revokeObjectURL(url)
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('zh-CN')
}

function truncate(str: string, len: number) {
  return str.length > len ? str.substring(0, len) + '...' : str
}

function goBack() {
  router.push('/teacher')
}
</script>

<style scoped>
.objective-grading-page {
  min-height: 100vh;
  background: #f5f7fa;
}

.header {
  background: var(--header-bg);
  color: var(--header-text);
  padding: 1rem 2rem;
  box-shadow: var(--header-shadow);
  border-bottom: 1px solid #e0e0e0;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  max-width: 1200px;
  margin: 0 auto;
}

.back-btn {
  background: rgba(26,115,232,0.1);
  border: none;
  color: var(--md-primary);
  padding: 0.5rem 1rem;
  border-radius: 8px;
  cursor: pointer;
}

.back-btn:hover {
  background: rgba(26,115,232,0.2);
}

.main-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

.section {
  background: white;
  border-radius: 12px;
  padding: 1.5rem;
  margin-bottom: 1.5rem;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.section h2 {
  margin-top: 0;
  color: #333;
  border-bottom: 2px solid #eee;
  padding-bottom: 0.5rem;
}

.homework-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1rem;
}

.homework-card {
  border: 2px solid #eee;
  border-radius: 8px;
  padding: 1rem;
  cursor: pointer;
  transition: all 0.3s;
}

.homework-card:hover {
  border-color: var(--md-primary);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.2);
}

.homework-card.active {
  border-color: var(--md-primary);
  background: #f8f9ff;
}

.homework-card h3 {
  margin: 0 0 0.5rem 0;
  color: #333;
}

.homework-card p {
  margin: 0.25rem 0;
  color: #666;
  font-size: 0.9rem;
}

.deadline {
  color: #999 !important;
  font-size: 0.8rem !important;
}

.content-preview {
  line-height: 1.6;
}

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.class-name {
  display: block;
  font-size: 0.9rem;
  color: #666;
  margin-top: 0.25rem;
}

.type-badge {
  background: var(--md-primary);
  color: white;
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.8rem;
}

.answer-section {
  margin-top: 1.5rem;
  padding: 1rem;
  background: #f9f9f9;
  border-radius: 8px;
}

.answer-section h4 {
  margin: 0 0 0.5rem 0;
  color: #555;
}

.answer-textarea {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-family: monospace;
  font-size: 1rem;
  resize: vertical;
  box-sizing: border-box;
}

.submissions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1rem;
}

.submission-card {
  border: 1px solid #eee;
  border-radius: 8px;
  padding: 1rem;
}

.sub-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
}

.student-name {
  font-weight: bold;
  color: #333;
}

.student-id {
  font-size: 0.8rem;
  color: #999;
}

.sub-content p {
  margin: 0;
  color: #666;
  font-size: 0.9rem;
  line-height: 1.5;
}

.sub-status {
  margin-top: 0.75rem;
  padding: 0.25rem 0.75rem;
  border-radius: 4px;
  font-size: 0.8rem;
  display: inline-block;
  background: #ffeeba;
  color: #856404;
}

.sub-status.graded {
  background: #d4edda;
  color: #155724;
}

.action-buttons {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
}

.primary-btn, .success-btn, .secondary-btn {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 1rem;
  font-weight: 500;
}

.primary-btn {
  background: var(--md-primary);
  color: white;
}

.success-btn {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  color: white;
}

.success-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.secondary-btn {
  background: #f8f9fa;
  color: #333;
  border: 1px solid #ddd;
}

.results-section {
  margin-top: 1.5rem;
  overflow-x: auto;
}

.results-table {
  width: 100%;
  border-collapse: collapse;
}

.results-table th, .results-table td {
  border: 1px solid #ddd;
  padding: 0.75rem;
  text-align: left;
}

.results-table th {
  background: #f8f9fa;
  font-weight: 600;
}

.results-table .score {
  font-weight: bold;
  color: var(--md-primary);
}

.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
}

.loading-content {
  background: white;
  padding: 2rem;
  border-radius: 12px;
  text-align: center;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid var(--md-primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem auto;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
</style>