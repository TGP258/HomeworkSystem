<template>
  <div class="grade-homework-page">
    <!-- 头部 -->
    <div class="section-header">
      <h2>📝 智能作业批改</h2>
      <button class="back-btn" @click="goBack()">返回</button>
    </div>

    <!-- 班级选择 -->
    <div v-if="!selectedClass" class="class-selector">
      <div class="info-card">
        <h3>选择班级</h3>
        <div class="classes-list">
          <button
              v-for="classItem in classes"
              :key="classItem.id"
              @click="selectClass(classItem)"
              class="class-select-btn"
          >
            {{ classItem.name }} ({{ pendingCount(classItem.id) }} 份待批改)
          </button>
        </div>
      </div>
    </div>

    <!-- 批改类型选择 -->
    <div v-else-if="!selectedGradeType" class="class-selector">
      <div class="info-card">
        <div class="panel-header">
          <h3>{{ selectedClass.name }}</h3>
          <button @click="selectedClass = null" class="back-btn small">返回班级列表</button>
        </div>
        
        <h4>选择批改类型</h4>
        <div class="classes-list">
          <button
              @click="selectedGradeType = 'normal'"
              class="class-select-btn normal-grade"
          >
            <span class="icon">📝</span>
            <span class="title">作文/主观题批改</span>
            <span class="desc">批改作文、问答等主观题型</span>
          </button>
          <button
              @click="goToObjectiveGrade()"
              class="class-select-btn objective-grade"
          >
            <span class="icon">🎯</span>
            <span class="title">客观题批改</span>
            <span class="desc">批改选择题、判断题等客观题型</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 作业选择 -->
    <div v-else-if="!selectedHomework" class="class-selector">
      <div class="info-card">
        <div class="panel-header">
          <h3>{{ selectedClass.name }}</h3>
          <button @click="selectedClass = null" class="back-btn small">返回班级列表</button>
        </div>
        
        <h4>选择作业</h4>
        <div class="classes-list">
          <div v-for="homework in classHomeworks" :key="homework.id" class="homework-item">
            <button
                @click="selectHomework(homework)"
                class="class-select-btn"
            >
              {{ homework.title }} 
              <span v-if="homework.type === 'composition'" class="type-tag composition">📝 作文</span>
              <span v-else class="type-tag subjective">📄 主观题</span>
              <span class="pending-count">({{ getHomeworkPendingCount(homework.id) }} 份待批改)</span>
            </button>
          </div>
          
          <button
              @click="selectFreeHomework()"
              class="class-select-btn secondary"
          >
            自由提交作业 ({{ getFreePendingCount() }} 份待批改)
          </button>
          
          <div v-if="classHomeworks.length === 0" class="empty-state">
            <p>该班级还没有发布作业</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 横向布局容器 -->
    <div v-else class="main-content">
      <!-- 左侧：作业列表 -->
      <div class="submissions-panel">
        <div class="panel-header">
          <div class="class-info">
            <h3>{{ selectedClass.name }}</h3>
            <h4 v-if="currentHomeworkTitle">{{ currentHomeworkTitle }}</h4>
            <span class="pending-badge">待批改: {{ currentPendingSubmissions.length }} 份</span>
          </div>
          <button @click="selectedHomework = null" class="back-btn small">返回作业列表</button>
        </div>

        <div class="submissions-list">
          <div
              v-for="submission in currentPendingSubmissions"
              :key="submission.id"
              class="submission-card"
              :class="{ active: selectedSubmission?.id === submission.id }"
              @click="selectSubmission(submission)"
          >
            <div class="submission-header">
              <div class="student-info">
                <h4>{{ submission.studentName }}</h4>
                <span class="student-id">{{ submission.studentId }}</span>
              </div>
              <span class="submit-time">{{ formatDate(submission.submittedAt) }}</span>
            </div>
            <div v-if="submission.essayContent" class="essay-preview">
              {{ submission.essayContent.substring(0, 100) }}{{ submission.essayContent.length > 100 ? '...' : '' }}
            </div>
            <div v-if="submission.essayImages?.length" class="img-preview">
              <span>📷 {{ submission.essayImages?.length }} 张图片</span>
            </div>
          </div>

          <div v-if="currentPendingSubmissions.length === 0" class="empty-state">
            <p>🎉 该作业暂无待批改的提交</p>
          </div>
        </div>
      </div>

      <!-- 右侧：批改区域 -->
      <div class="grading-panel">
        <div v-if="selectedSubmission" class="grading-detail">
      <!-- 学生信息 -->
      <div class="info-card">
        <div class="student-header">
          <div>
            <h3>学生信息</h3>
            <div><b>学生姓名：</b>{{ selectedSubmission.studentName }}</div>
            <div><b>学号：</b>{{ selectedSubmission.studentId }}</div>
            <div><b>提交时间：</b>{{ formatDate(selectedSubmission.submittedAt) }}</div>
          </div>
          <button @click="selectedSubmission = null" class="back-btn small">返回列表</button>
        </div>
      </div>

      <!-- 客观题批改界面 -->
      <div v-if="isObjectiveHomework && currentHomework" class="grading-card">
        <h3>🎯 客观题答题详情</h3>
        <div v-if="parsedQuestions.length > 0" class="objective-questions">
          <div v-for="(q, index) in parsedQuestions" :key="index" class="objective-question">
            <div class="question-header">
              <span class="question-num">第 {{ index + 1 }} 题</span>
              <span :class="['answer-status', { correct: isAnswerCorrect(index), wrong: !isAnswerCorrect(index) }]">
                {{ isAnswerCorrect(index) ? '✓ 正确' : '✗ 错误' }}
              </span>
            </div>
            <p class="question-text">{{ q.content }}</p>
            <div class="options-grid">
              <div v-for="(option, key) in q.options" :key="key" 
                   :class="['option-item', { 
                     correct: q.answer === key, 
                     selected: studentAnswers[index] === key,
                     wrong: studentAnswers[index] === key && q.answer !== key
                   }]">
                <span class="option-key">{{ key }}.</span>
                <span class="option-text">{{ option }}</span>
                <span v-if="q.answer === key" class="correct-mark">✓</span>
                <span v-if="studentAnswers[index] === key && q.answer !== key" class="wrong-mark">✗</span>
              </div>
            </div>
            <div class="answer-info">
              <span class="label">学生答案：</span>
              <span :class="{ wrong: !isAnswerCorrect(index) }">{{ studentAnswers[index] || '未作答' }}</span>
              <span class="label ml-10">正确答案：</span>
              <span class="correct">{{ q.answer }}</span>
            </div>
          </div>
        </div>
        <div class="objective-summary">
          <div class="summary-row">
            <span>总题数：</span>
            <span class="value">{{ parsedQuestions.length }}</span>
          </div>
          <div class="summary-row">
            <span>正确数：</span>
            <span class="value correct">{{ correctCount }}</span>
          </div>
          <div class="summary-row">
            <span>得分：</span>
            <span class="value score">{{ calculatedScore }}/{{ currentHomework.fullScore }}分</span>
          </div>
        </div>
      </div>

      <!-- 普通作业内容 -->
      <div v-else class="grading-card">
        <h3>📄 作业内容</h3>
        <div v-if="selectedSubmission.essayContent" class="essay-text">
          {{ selectedSubmission.essayContent }}
        </div>
        <div v-else class="no-content">
          暂无文字内容
        </div>
        
        <div v-if="selectedSubmission.essayImages?.length" class="mt-20">
          <h4>📷 作业附件图片</h4>
          <div class="img-list">
            <img
                v-for="(img, index) in selectedSubmission.essayImages"
                :key="index"
                :src="img"
                class="essay-img"
                :alt="`图片${index + 1}`"
            />
          </div>
        </div>
      </div>

      <!-- 评分规则设置 -->
      <div class="grading-card">
        <h3>🎯 评分规则设置</h3>
        <div class="form-row">
          <label>题型：</label>
          <select v-model="rule.type">
            <option value="composition">作文</option>
            <option value="subjective">主观题</option>
            <option value="objective">客观题</option>
          </select>
        </div>
        <div class="form-row">
          <label>题目满分：</label>
          <input type="number" v-model.number="rule.fullScore" min="1" max="1000" placeholder="请输入满分分值" />
        </div>
        <div class="form-row">
          <label>评分维度：</label>
          <div class="checkbox-group">
            <label><input type="checkbox" v-model="rule.dimensions" value="内容切题">内容切题</label>
            <label><input type="checkbox" v-model="rule.dimensions" value="结构清晰">结构清晰</label>
            <label><input type="checkbox" v-model="rule.dimensions" value="语言流畅">语言流畅</label>
            <label><input type="checkbox" v-model="rule.dimensions" value="无错别字">无错别字</label>
          </div>
        </div>
        <div class="form-row">
          <label>约束词：</label>
          <textarea v-model="rule.extra" rows="2" placeholder="请输入评分约束条件，不包含分数信息"></textarea>
        </div>
        <div class="form-row">
          <label>AI提示词：</label>
          <textarea readonly rows="4" v-model="finalPrompt"></textarea>
        </div>
        <div class="btn-row">
          <button @click="generatePrompt">重新生成提示词</button>
          <button class="primary-btn" :disabled="aiLoading" @click="runAIGrading">
            🔍 AI自动批改
          </button>
        </div>
      </div>

      <!-- 提交批改结果 -->
      <div class="grading-card">
        <h3>✅ 提交批改结果</h3>
        <form @submit.prevent="submitGrade">
          <div class="form-row">
            <label>分数：</label>
            <input type="number" v-model.number="gradeData.score" max="100" />
          </div>
          <div class="form-row">
            <label>评语：</label>
            <textarea v-model="gradeData.feedback" rows="4"></textarea>
          </div>
          <div class="btn-row">
            <button type="submit" class="success-btn" :disabled="loading">提交批改</button>
          </div>
        </form>
      </div>
        </div>

        <!-- 未选择作业时的提示 -->
        <div v-else class="no-selection">
          <div class="no-selection-icon">📋</div>
          <h3>请选择一份作业</h3>
          <p>从左侧列表中选择要批改的作业</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'

const router = useRouter()

interface User {
  id: string
  name: string
  role: string
}

interface ClassItem {
  id: string
  name: string
  teacherName: string
  classCode: string
  students: any[]
}

interface Submission {
  id: string
  studentId: string
  studentName: string
  className: string
  essayContent: string
  essayImages?: string[]
  submittedAt: string
  graded: boolean
  score?: number
  feedback?: string
  gradedAt?: string
  homeworkId?: string
  homeworkTitle?: string
}

interface Homework {
  id: string
  classId: string
  title: string
  content?: string
  fullScore: number
  type: string
  deadline?: string
  createdAt: string
}

const user = ref<User | null>(JSON.parse(localStorage.getItem('user') || 'null'))
const classes = ref<ClassItem[]>([])
const submissions = ref<Submission[]>([])
const classHomeworks = ref<Homework[]>([])
const selectedClass = ref<ClassItem | null>(null)
const selectedGradeType = ref<string | null>(null)
const selectedHomework = ref<Homework | null | 'free'>(null)
const selectedSubmission = ref<Submission | null>(null)

const loading = ref(false)
const aiLoading = ref(false)
const aiScore = ref<number | null>(null)

const rule = reactive({
  type: 'composition',
  fullScore: 50,
  dimensions: ['内容切题', '结构清晰', '语言流畅'],
  extra: ''
})

watch(() => rule.type, (newType) => {
  if (newType === 'composition') {
    rule.fullScore = 50
  } else if (newType === 'subjective') {
    rule.fullScore = 10
  } else if (newType === 'objective') {
    rule.fullScore = 5
  }
})

const finalPrompt = ref('')
const gradeData = reactive({ score: 0, feedback: '' })

onMounted(async () => {
  if (!user.value || user.value.role !== 'teacher') {
    router.push('/login')
    return
  }
  await loadClasses()
  generatePrompt()
})

async function loadClasses() {
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    const response = await axios.get(`http://localhost:3002/api/teachers/${user.value!.id}/classes`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    if (response.data.success) {
      classes.value = response.data.classes
    }
  } catch (error) {
    console.error('加载班级失败:', error)
  }
}

function selectClass(classItem: ClassItem) {
  selectedClass.value = classItem
  selectedGradeType.value = null
  selectedHomework.value = null
  selectedSubmission.value = null
  loadSubmissions(classItem.id)
  loadClassHomeworks(classItem.id)
}

async function loadClassHomeworks(classId: string) {
  try {
    const response = await axios.get(`http://localhost:3002/api/classes/${classId}/homeworks`)
    if (response.data.success) {
      classHomeworks.value = response.data.homeworks
    }
  } catch (error) {
    console.error('加载班级作业失败:', error)
  }
}

function selectHomework(homework: Homework) {
  selectedHomework.value = homework
  selectedSubmission.value = null
}

function goToObjectiveGrade() {
  if (!selectedClass.value) return
  sessionStorage.setItem('batchGradeClassId', selectedClass.value.id)
  sessionStorage.setItem('batchGradeClassName', selectedClass.value.name)
  // 如果当前选中了客观题作业，也保存
  if (selectedHomework.value && selectedHomework.value !== 'free') {
    const hw = selectedHomework.value as Homework
    if (hw.type === 'objective') {
      sessionStorage.setItem('batchGradeHomeworkId', hw.id)
      sessionStorage.setItem('batchGradeHomeworkTitle', hw.title)
    }
  }
  router.push('/teacher/objective-grade')
}

function selectFreeHomework() {
  selectedHomework.value = 'free'
  selectedSubmission.value = null
}

function getHomeworkPendingCount(homeworkId: string): number {
  return submissions.value.filter(sub => !sub.graded && sub.homeworkId === homeworkId).length
}

function getFreePendingCount(): number {
  return submissions.value.filter(sub => !sub.graded && !sub.homeworkId).length
}

async function loadSubmissions(classId: string) {
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    const response = await axios.get(`http://localhost:3002/api/classes/${classId}/submissions`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    if (response.data.success) {
      submissions.value = response.data.submissions
      console.log('加载的作业数据:', submissions.value)
      submissions.value.forEach((sub, index) => {
        console.log(`作业${index + 1}:`, {
          hasImages: !!sub.essayImages?.length,
          imageCount: sub.essayImages?.length || 0,
          images: sub.essayImages
        })
      })
    }
  } catch (error) {
    console.error('加载作业失败:', error)
  }
}

function selectSubmission(submission: Submission) {
  selectedSubmission.value = submission
  gradeData.score = submission.score || 0
  gradeData.feedback = submission.feedback || ''
  console.log('选中的作业:', submission)
  console.log('图片数据:', submission.essayImages)
  console.log('图片数量:', submission.essayImages?.length)
}

const currentPendingSubmissions = computed(() => {
  if (selectedHomework.value === 'free') {
    return submissions.value.filter(sub => !sub.graded && !sub.homeworkId)
  } else if (selectedHomework.value && selectedHomework.value !== 'free') {
    return submissions.value.filter(sub => !sub.graded && sub.homeworkId === selectedHomework.value.id)
  }
  return []
})

const currentHomeworkTitle = computed(() => {
  if (selectedHomework.value === 'free') {
    return '自由提交'
  } else if (selectedHomework.value && selectedHomework.value !== 'free') {
    return selectedHomework.value.title
  }
  return ''
})

const pendingSubmissions = computed(() => {
  return submissions.value.filter(sub => !sub.graded)
})

function pendingCount(classId: string): number {
  return submissions.value.filter(sub => sub.graded === false).length
}

function goBack() {
  if (selectedSubmission.value) {
    selectedSubmission.value = null
  } else if (selectedHomework.value) {
    selectedHomework.value = null
  } else if (selectedClass.value) {
    selectedClass.value = null
  } else {
    router.back()
  }
}

function generatePrompt() {
  finalPrompt.value = `你是专业作业批改老师，满分${rule.fullScore}分。
评分维度：${rule.dimensions.join('、')}
要求：严格按标准批改，给出总分、评语、改进建议。
额外要求：${rule.extra || '无'}`
}

async function runAIGrading() {
  if (!selectedSubmission.value) return
  
  const content = selectedSubmission.value.essayContent || ''
  if (!content && !selectedSubmission.value.essayImages?.length) {
    alert('未找到作业内容')
    return
  }
  
  aiLoading.value = true
  try {
    console.log('=== AI批改开始 ===')
    console.log('文本内容长度:', content.length)
    console.log('图片数量:', selectedSubmission.value.essayImages?.length || 0)
    
    const result = await axios.post('http://localhost:3001/api/grade', {
      essay: content,
      essayImages: selectedSubmission.value.essayImages,
      prompt: finalPrompt.value,
      type: 'composition'
    })
    
    console.log('AI批改结果:', result.data)
    
    aiScore.value = result.data.score?.total || 0
    gradeData.score = aiScore.value
    gradeData.feedback = result.data.feedback || ''
    alert('AI 批改完成！')
  } catch (err: any) {
    console.error('AI批改失败:', err.message)
    alert('AI批改失败: ' + (err.message || '服务器错误'))
  } finally {
    aiLoading.value = false
  }
}

async function submitGrade() {
  if (!selectedSubmission.value) return
  
  loading.value = true
  try {
    const teacherScore = gradeData.score
    const finalScore = ref(teacherScore)
    
    if (aiScore.value !== null) {
      const scoreDiff = Math.abs(teacherScore - aiScore.value)
      
      if (scoreDiff > 5) {
        const confirmSubmit = confirm(`⚠️ 警告：AI评分(${aiScore.value}分)与您的评分(${teacherScore}分)相差${scoreDiff}分，超过5分差异阈值。\n\n是否确认提交？`)
        if (!confirmSubmit) {
          loading.value = false
          return
        }
      }
      
      finalScore.value = Math.round((teacherScore + aiScore.value) / 2)
    }
    
    const token = localStorage.getItem('token')
    await axios.post(`http://localhost:3002/api/grade/${selectedSubmission.value.id}`, {
      ...gradeData,
      score: finalScore.value
    }, {
      headers: { Authorization: `Bearer ${token}` }
    })
    
    if (aiScore.value !== null) {
      alert(`提交成功！\nAI评分: ${aiScore.value}分\n教师评分: ${teacherScore}分\n最终得分: ${finalScore.value}分`)
    } else {
      alert(`提交成功！\n最终得分: ${finalScore.value}分`)
    }
    
    selectedSubmission.value = null
    aiScore.value = null
    if (selectedClass.value) {
      await loadSubmissions(selectedClass.value.id)
    }
  } catch (err) {
    alert('提交失败')
  } finally {
    loading.value = false
  }
}

function formatDate(t: string) {
  return new Date(t).toLocaleString('zh-CN')
}

const currentHomework = computed(() => {
  if (selectedHomework.value === 'free') return null
  return selectedHomework.value as Homework | null
})

const isObjectiveHomework = computed(() => {
  return currentHomework.value?.type === 'objective'
})

const parsedQuestions = computed(() => {
  if (!currentHomework.value?.content) return []
  try {
    return JSON.parse(currentHomework.value.content)
  } catch {
    return []
  }
})

const studentAnswers = computed(() => {
  if (!selectedSubmission.value?.essayContent) return []
  try {
    return JSON.parse(selectedSubmission.value.essayContent)
  } catch {
    return []
  }
})

function isAnswerCorrect(index: number): boolean {
  const question = parsedQuestions.value[index]
  const studentAnswer = studentAnswers.value[index]
  return question && studentAnswer && question.answer === studentAnswer
}

const correctCount = computed(() => {
  return parsedQuestions.value.reduce((count, _, index) => {
    return count + (isAnswerCorrect(index) ? 1 : 0)
  }, 0)
})

const calculatedScore = computed(() => {
  if (!currentHomework.value || parsedQuestions.value.length === 0) return 0
  const perQuestionScore = currentHomework.value.fullScore / parsedQuestions.value.length
  return Math.round(correctCount.value * perQuestionScore)
})

watch(rule, generatePrompt, { deep: true })
</script>

<style scoped>
.grade-homework-page {
  display: flex;
  flex-direction: column;
  width: 100vw;
  height: 100vh;
  position: fixed;
  top: 0;
  left: 0;
  background: #f5f7fa;
  overflow: hidden;
}

.main-content {
  display: flex;
  flex: 1;
  overflow: hidden;
}

/* 左侧作业列表面板 */
.submissions-panel {
  width: 400px;
  background: white;
  border-right: 1px solid #e0e0e0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.panel-header {
  padding: 16px 20px;
  border-bottom: 1px solid #e0e0e0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.panel-header .class-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.panel-header h3 {
  margin: 0;
  font-size: 18px;
}

.submissions-panel .submissions-list {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
}

.submissions-panel .submission-card {
  padding: 14px;
  margin-bottom: 10px;
  background: #f8f9fa;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  border: 2px solid transparent;
}

.submissions-panel .submission-card:hover {
  background: #e9ecef;
  transform: translateX(4px);
}

.submissions-panel .submission-card.active {
  background: #e3f2fd;
  border-color: #2196f3;
}

.submissions-panel .submission-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 8px;
}

.submissions-panel .student-info h4 {
  margin: 0;
  font-size: 15px;
}

.submissions-panel .student-id {
  font-size: 12px;
  color: #666;
}

.submissions-panel .submit-time {
  font-size: 12px;
  color: #999;
}

.submissions-panel .essay-preview {
  font-size: 13px;
  color: #555;
  line-height: 1.5;
  margin-bottom: 6px;
}

.submissions-panel .img-preview {
  font-size: 12px;
  color: #2196f3;
}

/* 右侧批改区域 */
.grading-panel {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

.no-selection {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 60%;
  text-align: center;
  color: #999;
}

.no-selection-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

.no-selection h3 {
  margin: 0 0 8px 0;
  color: #666;
}

.no-selection p {
  margin: 0;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #e0e0e0;
}

.section-header h2 {
  font-size: 24px;
  margin: 0;
}

.back-btn {
  padding: 8px 16px;
  background: #6c757d;
  color: #fff;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: 0.2s;
}

.back-btn:hover {
  background: #5a6268;
}

.back-btn.small {
  padding: 6px 12px;
  font-size: 14px;
}

.class-selector {
  padding: 20px;
}

.classes-list {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 16px;
}

.class-select-btn {
  padding: 14px 24px;
  background: white;
  border: 2px solid #667eea;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s;
  color: #667eea;
  font-weight: 500;
  font-size: 15px;
}

.class-select-btn:hover {
  background: #667eea;
  color: white;
  transform: translateY(-2px);
}

.class-select-btn.secondary {
  border-color: #6c757d;
  color: #6c757d;
}

.class-select-btn.secondary:hover {
  background: #6c757d;
  color: white;
}

.class-select-btn.normal-grade {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding: 20px;
  background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%);
  border-color: #2196f3;
  color: #1565c0;
}

.class-select-btn.normal-grade:hover {
  background: linear-gradient(135deg, #bbdefb 0%, #90caf9 100%);
}

.class-select-btn.normal-grade .icon {
  font-size: 28px;
}

.class-select-btn.normal-grade .title {
  font-weight: 600;
  font-size: 16px;
}

.class-select-btn.normal-grade .desc {
  font-size: 13px;
  color: #64b5f6;
}

.class-select-btn.objective-grade {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding: 20px;
  background: linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%);
  border-color: #4caf50;
  color: #1b5e20;
}

.class-select-btn.objective-grade:hover {
  background: linear-gradient(135deg, #c8e6c9 0%, #a5d6a7 100%);
}

.class-select-btn.objective-grade .icon {
  font-size: 28px;
}

.class-select-btn.objective-grade .title {
  font-weight: 600;
  font-size: 16px;
}

.class-select-btn.objective-grade .desc {
  font-size: 13px;
  color: #66bb6a;
}

.homework-item {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
}

.type-tag {
  font-size: 0.75rem;
  padding: 2px 8px;
  border-radius: 4px;
  margin-left: 6px;
}

.type-tag.objective {
  background: #d4edda;
  color: #155724;
}

.type-tag.composition {
  background: #cce5ff;
  color: #004085;
}

.type-tag.subjective {
  background: #fff3cd;
  color: #856404;
}

.pending-count {
  margin-left: 8px;
  color: #666;
  font-weight: normal;
}

.batch-btn {
  padding: 10px 20px;
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  color: white;
  font-weight: 500;
  font-size: 14px;
  transition: all 0.3s;
}

.batch-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(17, 153, 142, 0.4);
}

.panel-header .class-info h4 {
  margin: 8px 0 0 0;
  font-size: 15px;
  color: #667eea;
}

.grading-card {
  background: #fff;
  padding: 20px;
  margin-bottom: 20px;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.06);
  box-sizing: border-box;
}

.grading-panel .info-card {
  background: #fff;
  padding: 20px;
  margin-bottom: 20px;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.06);
  box-sizing: border-box;
}

.class-info {
  display: flex;
  align-items: center;
  gap: 16px;
}

.class-info h3 {
  margin: 0;
  font-size: 20px;
}

.pending-badge {
  padding: 4px 12px;
  background: #fff3cd;
  color: #856404;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 500;
}

.student-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.submissions-container {
  padding-bottom: 20px;
}

.submissions-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 0 20px;
}

.submission-card {
  background: #fff;
  padding: 20px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
  cursor: pointer;
  transition: all 0.3s;
  border-left: 4px solid #ffc107;
}

.submission-card:hover {
  transform: translateX(4px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.08);
}

.submission-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.student-info h4 {
  margin: 0 0 4px 0;
  font-size: 18px;
}

.student-id {
  color: #666;
  font-size: 14px;
}

.submit-time {
  color: #999;
  font-size: 13px;
}

.essay-preview {
  background: #f8fafc;
  padding: 12px;
  border-radius: 8px;
  font-size: 14px;
  line-height: 1.6;
  color: #444;
  margin-bottom: 8px;
}

.img-preview {
  color: #667eea;
  font-size: 14px;
  margin-bottom: 8px;
}

.grade-hint {
  color: #667eea;
  font-size: 14px;
  font-weight: 500;
  margin-top: 8px;
}

.empty-state {
  background: #fff;
  padding: 40px;
  border-radius: 12px;
  text-align: center;
  color: #666;
}

.grading-detail {
  padding-bottom: 20px;
}

.grading-card h3 {
  font-size: 18px;
  margin: 0 0 16px 0;
  color: #333;
}

.essay-text {
  background: #f9f9f9;
  padding: 14px;
  border-radius: 8px;
  line-height: 1.7;
  border-left: 3px solid #667eea;
  white-space: pre-wrap;
}

.no-content {
  background: #f9f9f9;
  padding: 14px;
  border-radius: 8px;
  color: #999;
  text-align: center;
}

.img-list {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 10px;
}

.essay-img {
  width: 140px;
  height: 180px;
  object-fit: cover;
  border-radius: 6px;
  border: 1px solid #eee;
}

.form-row {
  display: flex;
  align-items: center;
  margin-top: 14px;
  gap: 12px;
}

.form-row label {
  width: 100px;
  font-weight: 500;
  color: #444;
}

.form-row input,
.form-row select,
.form-row textarea {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
  outline-color: #667eea;
  font-size: 14px;
}

.checkbox-group {
  display: flex;
  gap: 14px;
  flex-wrap: wrap;
}

.btn-row {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
}

button {
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: 0.2s;
  font-size: 14px;
}

button:hover {
  opacity: 0.9;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.primary-btn {
  background: #667eea;
  color: white;
}

.success-btn {
  background: #28a745;
  color: white;
}

.mt-20 {
  margin-top: 20px;
}

/* 客观题作业按钮样式 */
.class-select-btn.objective-homework {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  background: linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%);
  border: 2px solid #4caf50;
  border-radius: 12px;
  color: #1b5e20;
  transition: all 0.3s;
}

.class-select-btn.objective-homework:hover {
  background: linear-gradient(135deg, #c8e6c9 0%, #a5d6a7 100%);
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(76, 175, 80, 0.3);
}

.class-select-btn.objective-homework .icon {
  font-size: 20px;
}

.class-select-btn.objective-homework .title {
  flex: 1;
  font-weight: 600;
  font-size: 15px;
}

.class-select-btn.objective-homework .full-score {
  background: rgba(76, 175, 80, 0.2);
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 13px;
}

.pending-count-badge {
  background: #ff9800;
  color: white;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 500;
}

/* 客观题答题详情样式 */
.objective-questions {
  margin-top: 16px;
}

.objective-question {
  background: #f8fafc;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 16px;
  border: 1px solid #e2e8f0;
}

.question-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.question-num {
  font-weight: 600;
  color: #667eea;
  font-size: 15px;
}

.answer-status {
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 500;
}

.answer-status.correct {
  background: #d4edda;
  color: #155724;
}

.answer-status.wrong {
  background: #f8d7da;
  color: #721c24;
}

.question-text {
  font-size: 15px;
  line-height: 1.6;
  color: #333;
  margin: 0 0 14px 0;
}

.options-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 14px;
}

.option-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  background: white;
  border-radius: 8px;
  border: 2px solid #e2e8f0;
  transition: all 0.2s;
}

.option-item:hover {
  border-color: #667eea;
}

.option-item.correct {
  background: #e8f5e9;
  border-color: #4caf50;
}

.option-item.selected {
  border-color: #667eea;
  background: #e3f2fd;
}

.option-item.wrong {
  background: #fff3e0;
  border-color: #ff9800;
}

.option-key {
  width: 24px;
  height: 24px;
  background: #f1f5f9;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 13px;
  color: #64748b;
}

.option-item.correct .option-key {
  background: #4caf50;
  color: white;
}

.option-item.wrong .option-key {
  background: #ff9800;
  color: white;
}

.option-text {
  flex: 1;
  font-size: 14px;
  color: #333;
}

.correct-mark, .wrong-mark {
  font-weight: bold;
  font-size: 16px;
}

.correct-mark {
  color: #4caf50;
}

.wrong-mark {
  color: #ff9800;
}

.answer-info {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  padding-top: 12px;
  border-top: 1px dashed #e2e8f0;
}

.answer-info .label {
  color: #666;
  font-size: 14px;
}

.answer-info .ml-10 {
  margin-left: 10px;
}

.answer-info .wrong {
  color: #e53935;
  font-weight: 600;
}

.answer-info .correct {
  color: #4caf50;
  font-weight: 600;
}

/* 客观题汇总 */
.objective-summary {
  margin-top: 20px;
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  color: white;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 0;
  font-size: 15px;
}

.summary-row:not(:last-child) {
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
}

.summary-row .value {
  font-weight: 600;
  font-size: 18px;
}

.summary-row .value.correct {
  color: #81c784;
}

.summary-row .value.score {
  font-size: 24px;
  font-weight: bold;
}

@media (max-width: 768px) {
  .submission-header {
    flex-direction: column;
    gap: 8px;
  }
  
  .class-info {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .student-header {
    flex-direction: column;
    gap: 12px;
  }
}
</style>