<template>
  <div class="objective-grade-page">
    <!-- 头部 -->
    <div class="section-header">
      <h2>🎯 客观题批改</h2>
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

    <!-- 作业选择 -->
    <div v-else-if="!selectedHomework" class="class-selector">
      <div class="info-card">
        <div class="panel-header">
          <h3>{{ selectedClass.name }}</h3>
          <button @click="selectedClass = null" class="back-btn small">返回班级列表</button>
        </div>
        
        <h4>🎯 选择客观题作业</h4>
        <div class="classes-list">
          <button
              v-for="homework in classHomeworks"
              :key="homework.id"
              @click="selectHomework(homework)"
              class="class-select-btn objective-homework"
          >
            <span class="icon">📝</span>
            <span class="title">{{ homework.title }}</span>
            <span class="full-score">满分: {{ homework.fullScore }}分</span>
            <span class="pending-count-badge">{{ getHomeworkPendingCount(homework.id) }} 份待批改</span>
          </button>
          
          <div v-if="classHomeworks.length === 0" class="empty-state">
            <p>该班级暂无客观题作业</p>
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
              {{ submission.essayContent.substring(0, 50) }}{{ submission.essayContent.length > 50 ? '...' : '' }}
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
                    <span class="option-key">{{ key }}</span>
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

          <!-- 提交批改结果 -->
          <div class="grading-card">
            <h3>✅ 提交批改结果</h3>
            <form @submit.prevent="submitGrade">
              <div class="form-row">
                <label>分数：</label>
                <input type="number" v-model.number="gradeData.score" :max="currentHomework?.fullScore || 100" />
              </div>
              <div class="form-row">
                <label>评语：</label>
                <textarea v-model="gradeData.feedback" rows="3"></textarea>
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
import { ref, reactive, onMounted, computed } from 'vue'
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
const selectedHomework = ref<Homework | null>(null)
const selectedSubmission = ref<Submission | null>(null)

const loading = ref(false)
const gradeData = reactive({ score: 0, feedback: '' })

onMounted(async () => {
  if (!user.value || user.value.role !== 'teacher') {
    router.push('/login')
    return
  }
  
  await loadClasses()
  
  // 检查是否有预设的班级
  const presetClassId = sessionStorage.getItem('batchGradeClassId')
  const presetClassName = sessionStorage.getItem('batchGradeClassName')
  const presetHomeworkId = sessionStorage.getItem('batchGradeHomeworkId')
  const presetHomeworkTitle = sessionStorage.getItem('batchGradeHomeworkTitle')

  if (presetClassId && presetClassName) {
    // 使用预设班级
    selectedClass.value = {
      id: presetClassId,
      name: presetClassName,
      teacherName: '',
      classCode: '',
      students: []
    }

    // 先保存预设作业信息，因为loadClassHomeworks需要用到
    if (presetHomeworkId) {
      classHomeworks.value = [{
        id: presetHomeworkId,
        title: presetHomeworkTitle || '',
        fullScore: 0,
        type: 'objective'
      } as Homework]
    }

    loadSubmissions(presetClassId)
    loadClassHomeworks(presetClassId)

    // 清除预设
    sessionStorage.removeItem('batchGradeClassId')
    sessionStorage.removeItem('batchGradeClassName')
    sessionStorage.removeItem('batchGradeHomeworkId')
    sessionStorage.removeItem('batchGradeHomeworkTitle')
  }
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
  selectedHomework.value = null
  selectedSubmission.value = null
  loadSubmissions(classItem.id)
  loadClassHomeworks(classItem.id)
}

async function loadClassHomeworks(classId: string) {
  try {
    const response = await axios.get(`http://localhost:3002/api/classes/${classId}/objective-homeworks`)
    if (response.data.success) {
      // 如果没有预设作业，使用API返回的数据
      if (classHomeworks.value.length === 0 || !classHomeworks.value[0]?.id) {
        classHomeworks.value = response.data.homeworks
      }

      // 自动选择第一个作业
      if (classHomeworks.value.length > 0) {
        selectHomework(classHomeworks.value[0])
      }
    }
  } catch (error) {
    console.error('加载班级作业失败:', error)
  }
}

function selectHomework(homework: Homework) {
  selectedHomework.value = homework
  selectedSubmission.value = null
}

function startBatchGrade(homework: Homework) {
  sessionStorage.setItem('batchGradeClassId', selectedClass.value!.id)
  sessionStorage.setItem('batchGradeClassName', selectedClass.value!.name)
  sessionStorage.setItem('batchGradeHomeworkId', homework.id)
  sessionStorage.setItem('batchGradeHomeworkTitle', homework.title)
  router.push('/teacher/objective-grade')
}

function getHomeworkPendingCount(homeworkId: string): number {
  return submissions.value.filter(sub => !sub.graded && sub.homeworkId === homeworkId).length
}

async function loadSubmissions(classId: string) {
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    const response = await axios.get(`http://localhost:3002/api/classes/${classId}/objective-submissions`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    if (response.data.success) {
      submissions.value = response.data.submissions
    }
  } catch (error) {
    console.error('加载作业失败:', error)
  }
}

function selectSubmission(submission: Submission) {
  selectedSubmission.value = submission
  gradeData.score = submission.score || calculatedScore.value
  gradeData.feedback = submission.feedback || `客观题自动批改：得分 ${calculatedScore.value}/${currentHomework.value?.fullScore || 100}，正确${correctCount.value}题`
}

const currentPendingSubmissions = computed(() => {
  if (selectedHomework.value) {
    return submissions.value.filter(sub => !sub.graded && sub.homeworkId === selectedHomework.value!.id)
  }
  return []
})

const currentHomeworkTitle = computed(() => {
  return selectedHomework.value?.title || ''
})

const currentHomework = computed(() => {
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

async function submitGrade() {
  if (!selectedSubmission.value) return
  
  loading.value = true
  try {
    const token = localStorage.getItem('token')
    await axios.post(`http://localhost:3002/api/grade/objective/${selectedSubmission.value.id}`, {
      score: gradeData.score,
      feedback: gradeData.feedback
    }, {
      headers: { Authorization: `Bearer ${token}` }
    })
    
    alert(`提交成功！得分: ${gradeData.score}分`)
    
    selectedSubmission.value = null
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
</script>

<style scoped>
.objective-grade-page {
  display: flex; flex-direction: column; width: 100vw; height: 100vh;
  position: fixed; top: 0; left: 0; background: var(--color-background); overflow: hidden;
}
.main-content { display: flex; flex: 1; overflow: hidden; }

.submissions-panel {
  width: 400px; background: var(--md-surface);
  border-right: 1px solid var(--color-border); display: flex; flex-direction: column; overflow: hidden;
}
.panel-header {
  padding: 20px 24px; border-bottom: 1px solid var(--color-border);
  display: flex; justify-content: space-between; align-items: center;
  background: var(--md-surface);
}
.panel-header .class-info { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.panel-header h3 { margin: 0; font-size: 19px; color: var(--md-on-surface); font-weight: 600; }
.panel-header h4 { margin: 6px 0 0 0; font-size: 14px; color: var(--md-primary); font-weight: 500; }

.submissions-panel .submissions-list { flex: 1; overflow-y: auto; padding: 14px; }
.submissions-panel .submission-card {
  padding: 16px; margin-bottom: 10px; background: var(--color-background);
  border-radius: 12px; cursor: pointer; transition: all 0.2s; border: 2px solid transparent;
}
.submissions-panel .submission-card:hover { background: var(--color-background-soft); transform: translateX(4px); }
.submissions-panel .submission-card.active { background: rgba(26,115,232,0.06); border-color: var(--md-primary); }
.submissions-panel .submission-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px; }
.submissions-panel .student-info h4 { margin: 0; font-size: 16px; color: var(--md-on-surface); font-weight: 500; }
.submissions-panel .student-id { font-size: 12px; color: var(--md-text-secondary); }
.submissions-panel .submit-time { font-size: 12px; color: var(--md-text-secondary); }
.submissions-panel .essay-preview { font-size: 13px; color: var(--md-text-secondary); line-height: 1.5; }

.grading-panel { flex: 1; overflow-y: auto; padding: 24px; background: var(--color-background); }
.no-selection {
  display: flex; flex-direction: column; align-items: center;
  justify-content: center; height: 60%; text-align: center; color: var(--md-text-secondary);
}
.no-selection-icon { font-size: 64px; margin-bottom: 16px; }

.section-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 20px 24px; border-bottom: 1px solid var(--color-border); background: var(--md-surface);
}
.section-header h2 { font-size: 22px; margin: 0; color: var(--md-on-surface); font-weight: 600; }

.back-btn {
  padding: 10px 18px; background: var(--md-surface-variant);
  color: var(--md-on-surface-variant); border: none; border-radius: 8px;
  cursor: pointer; font-weight: 500; font-size: 14px; transition: all 0.2s;
}
.back-btn:hover { background: var(--md-on-surface-variant); color: white; }
.back-btn.small { padding: 6px 14px; font-size: 13px; }

.class-selector { padding: 24px; overflow-y: auto; flex: 1; background: var(--color-background); }
.classes-list { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 16px; }

.class-select-btn {
  padding: 14px 24px; background: var(--md-surface);
  border: 2px solid var(--md-primary); border-radius: 12px;
  cursor: pointer; transition: all 0.25s; color: var(--md-primary);
  font-weight: 500; font-size: 15px;
}
.class-select-btn:hover { background: var(--md-primary); color: white; transform: translateY(-2px); box-shadow: 0 4px 16px rgba(26,115,232,0.3); }

.class-select-btn.objective-homework {
  display: flex; align-items: center; gap: 14px; padding: 18px 22px;
  background: linear-gradient(135deg, rgba(46,125,50,0.08) 0%, rgba(46,125,50,0.04) 100%);
  border-color: var(--md-success); color: var(--md-success);
}
.class-select-btn.objective-homework:hover { background: var(--md-success); color: white; }
.class-select-btn.objective-homework .icon { font-size: 22px; }
.class-select-btn.objective-homework .title { flex: 1; font-weight: 600; }
.class-select-btn.objective-homework .full-score { background: rgba(76,175,80,0.2); padding: 4px 12px; border-radius: 6px; font-size: 13px; }
.pending-count-badge { background: var(--md-warning); color: white; padding: 4px 14px; border-radius: 20px; font-size: 13px; font-weight: 500; }

.homework-item { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.pending-badge {
  padding: 4px 14px; background: rgba(245,124,0,0.12);
  color: var(--md-warning); border-radius: 20px; font-size: 13px;
  font-weight: 500; border: 1px solid rgba(245,124,0,0.2);
}

.batch-btn {
  padding: 12px 22px; background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  border: none; border-radius: 10px; cursor: pointer; color: white;
  font-weight: 500; font-size: 14px; transition: all 0.3s;
}
.batch-btn:hover { transform: translateY(-2px); box-shadow: 0 4px 16px rgba(17,153,142,0.4); }

.info-card {
  background: var(--md-surface); padding: 24px; margin-bottom: 20px;
  border-radius: 18px; box-shadow: var(--md-shadow-2); border: 1px solid var(--color-border);
}
.info-card h3 { margin: 0 0 10px 0; font-size: 20px; color: var(--md-on-surface); font-weight: 600; }

.empty-state {
  background: var(--md-surface); padding: 60px; border-radius: 16px;
  text-align: center; color: var(--md-text-secondary); box-shadow: var(--md-shadow-1);
}

.grading-card {
  background: var(--md-surface); padding: 24px; margin-bottom: 20px;
  border-radius: 16px; box-shadow: var(--md-shadow-2); border: 1px solid var(--color-border);
}
.grading-card h3 { font-size: 18px; margin: 0 0 20px 0; color: var(--md-on-surface); font-weight: 600; }

.student-header { display: flex; justify-content: space-between; align-items: flex-start; }
.student-header h3 { font-size: 18px; color: var(--md-on-surface); font-weight: 600; }
.student-header div:first-child { color: var(--md-text-secondary); font-size: 14px; line-height: 1.8; }
.student-header b { color: var(--md-on-surface); }

.form-row { display: flex; align-items: center; margin-top: 14px; gap: 12px; }
.form-row label { width: 100px; font-weight: 500; color: var(--md-on-surface); }
.form-row input, .form-row select, .form-row textarea {
  flex: 1; padding: 10px 14px; border: 2px solid var(--color-border);
  border-radius: 10px; font-size: 14px; background: var(--md-surface);
  color: var(--md-on-surface); transition: border 0.2s; font-family: inherit;
}
.form-row input:focus, .form-row select:focus, .form-row textarea:focus {
  outline: none; border-color: var(--md-primary); box-shadow: 0 0 0 3px rgba(26,115,232,0.08);
}

.btn-row { display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px; }
button { padding: 10px 18px; border: none; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: 500; transition: all 0.2s; }
button:disabled { opacity: 0.5; cursor: not-allowed; }
.success-btn { background: var(--md-primary); color: white; box-shadow: 0 2px 8px rgba(26,115,232,0.2); }
.success-btn:hover { background: var(--md-primary-dark); }

.objective-questions { margin-top: 16px; }
.objective-question {
  background: var(--color-background); border-radius: 14px; padding: 22px;
  margin-bottom: 16px; border: 1px solid var(--color-border);
}
.question-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.question-num { font-weight: 600; color: var(--md-primary); font-size: 15px; }
.answer-status { padding: 4px 14px; border-radius: 20px; font-size: 13px; font-weight: 500; }
.answer-status.correct { background: rgba(46,125,50,0.12); color: var(--md-success); border: 1px solid rgba(46,125,50,0.2); }
.answer-status.wrong { background: rgba(179,38,30,0.08); color: var(--md-error); border: 1px solid rgba(179,38,30,0.15); }
.question-text { font-size: 15px; line-height: 1.6; color: var(--md-on-surface); margin: 0 0 14px 0; }

.options-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px; }
.option-item { display: flex; align-items: center; gap: 10px; padding: 12px 16px; background: var(--md-surface); border-radius: 10px; border: 2px solid var(--color-border); }
.option-item.correct { background: rgba(46,125,50,0.08); border-color: var(--md-success); }
.option-item.selected { border-color: var(--md-primary); background: rgba(26,115,232,0.06); }
.option-item.wrong { background: rgba(245,124,0,0.08); border-color: var(--md-warning); }
.option-key { width: 26px; height: 26px; background: var(--color-background); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 600; font-size: 13px; color: var(--md-text-secondary); }
.option-item.correct .option-key { background: var(--md-success); color: white; }
.option-item.wrong .option-key { background: var(--md-warning); color: white; }
.option-text { flex: 1; font-size: 14px; color: var(--md-on-surface); }
.correct-mark, .wrong-mark { font-weight: bold; font-size: 17px; }
.correct-mark { color: var(--md-success); }
.wrong-mark { color: var(--md-warning); }
.answer-info { display: flex; flex-wrap: wrap; gap: 16px; padding-top: 12px; border-top: 1px dashed var(--color-border); }
.answer-info .label { color: var(--md-text-secondary); font-size: 14px; }
.answer-info .wrong { color: var(--md-error); font-weight: 600; }
.answer-info .correct { color: var(--md-success); font-weight: 600; }

.objective-summary {
  margin-top: 20px; padding: 22px;
  background: var(--md-surface);
  border-radius: 14px; color: var(--md-on-surface);
  border: 1px solid var(--color-border);
  box-shadow: var(--md-shadow-1);
}
.summary-row { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; font-size: 15px; }
.summary-row:not(:last-child) { border-bottom: 1px solid var(--color-border); }
.summary-row .value { font-weight: 600; font-size: 18px; }
.summary-row .value.correct { color: var(--md-success); }
.summary-row .value.score { font-size: 28px; font-weight: bold; }

@media (max-width: 800px) {
  .main-content { flex-direction: column; }
  .submissions-panel { width: 100%; max-height: 40vh; border-right: none; border-bottom: 1px solid var(--color-border); }
  .grading-panel { padding: 16px; }
}
</style>