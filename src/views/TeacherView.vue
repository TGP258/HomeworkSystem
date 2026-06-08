<template>
  <div class="teacher-view">
    <!-- 头部 -->
    <header class="header">
      <div class="header-content">
        <div class="header-left">
          <h1>教师端 - 智能作业批改系统</h1>
          <p class="subtitle">管理班级，批改作业，提升教学质量</p>
        </div>

        <div class="header-right">
          <div class="user-menu" id="userMenu">
            <div class="user-info" @click="toggleUserMenu()">
              <div class="user-avatar">
              </div>
              <span class="user-name">{{ user?.name }}老师</span>
            </div>

            <div class="dropdown-menu" id="dropdownMenu">
              <div class="user-profile">
                <div class="profile-avatar">
                </div>
                <div class="profile-info">
                  <div class="profile-name">{{ user?.name }}</div>
                  <div class="profile-email">{{ user?.email || '未设置邮箱' }}</div>
                </div>
              </div>

              <div class="dropdown-divider"></div>

              <a href="#" class="dropdown-item" @click="showProfile()">
                个人资料
              </a>

              <a href="#" class="dropdown-item" @click="showSettings()">
                系统设置
              </a>

              <div class="dropdown-divider"></div>

              <a href="#" class="dropdown-item" @click="logout()">
                退出登录
              </a>
            </div>
          </div>
        </div>
      </div>
    </header>

    <!-- 导航 -->
    <nav class="nav">
      <div class="nav-content">
        <button
            @click="activeTab = 'classes'"
            :class="['nav-btn', { active: activeTab === 'classes' }]"
        >
          班级管理
        </button>
        <button
            @click="goToGradePage"
            class="nav-btn"
        >
          作业批改
        </button>
        <button
            @click="activeTab = 'homeworks'"
            :class="['nav-btn', { active: activeTab === 'homeworks' }]"
        >
          发布作业
        </button>
        <button
            @click="activeTab = 'statistics'"
            :class="['nav-btn', { active: activeTab === 'statistics' }]"
        >
          统计分析
        </button>
      </div>
    </nav>

    <!-- 主体内容 -->
    <main class="app-container">
      <div class="content-wrapper">
        <!-- 班级管理 -->
        <div v-if="activeTab === 'classes'" class="classes-section">
          <div class="section-header">
            <h2>我的班级</h2>
            <button @click="showCreateClass = true" class="create-btn">
              创建班级
            </button>
          </div>

          <div class="classes-grid">
            <div v-for="classItem in classes" :key="classItem.id" class="class-card">
              <h3>{{ classItem.name }}</h3>
              <p>班级代码：{{ classItem.classCode }}</p>
              <p>学生人数：{{ classItem.students.length }}</p>
              <div class="class-actions">
                <button @click="viewClass(classItem)" class="view-btn">
                  查看作业
                </button>
                <button @click="viewClassStudents(classItem)" class="edit-btn">
                  查看学生
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 作业批改 -->
        <div v-if="activeTab === 'grading'" class="grading-section">
          <div v-if="!selectedClass" class="class-selector">
            <h2>选择班级</h2>
            <div class="classes-list">
              <button
                  v-for="classItem in classes"
                  :key="classItem.id"
                  @click="selectClass(classItem)"
                  class="class-select-btn"
              >
                {{ classItem.name }} ({{ classItem.students.length }}名学生)
              </button>
            </div>
          </div>

          <div v-else class="submissions-section">
            <div class="section-header">
              <h2>{{ selectedClass.name }} - 作业提交</h2>
              <button @click="selectedClass = null" class="back-btn">
                返回班级列表
              </button>
            </div>

            <div class="submissions-list">
              <div
                  v-for="submission in submissions"
                  :key="submission.id"
                  class="submission-card"
                  :class="{ graded: submission.graded }"
                  @click="goToGrade(submission)"
              >
                <div class="submission-header">
                  <div class="sub-info">
                    <h4>{{ submission.studentName }} ({{ submission.studentId }})</h4>
                    <span v-if="submission.homeworkTitle" class="homework-title">{{ submission.homeworkTitle }}</span>
                    <span class="submit-time">{{ formatDate(submission.submittedAt) }}</span>
                  </div>
                </div>

                <div v-if="submission.essayContent" class="essay-preview">
                  {{ submission.essayContent.substring(0, 100) }}...
                </div>

                <div v-if="submission.graded" class="grade-info">
                  <span class="score">分数：{{ submission.score }}</span>
                  <p class="feedback">{{ submission.feedback }}</p>
                </div>

                <div class="actions">
                  <button class="grade-btn">
                    {{ submission.graded ? '重新批改' : '批改作业' }}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 发布作业 -->
        <div v-if="activeTab === 'homeworks'" class="homeworks-section">
          <div class="section-header">
            <h2>作业发布</h2>
            <div class="action-btns">
              <button @click="showCreateHomework = true" class="create-btn">
                发布新作业
              </button>
            </div>
          </div>

          <!-- 作业列表 -->
          <div class="homeworks-list" v-if="homeworks.length > 0">
            <div v-for="homework in homeworks" :key="homework.id" class="homework-card">
              <div class="homework-header">
                <h3>{{ homework.title }}</h3>
                <span class="homework-class">{{ homework.className }}</span>
              </div>
              <p class="homework-content">{{ homework.content }}</p>
              <div class="homework-info">
                <span>满分：{{ homework.fullScore }}分</span>
                <span>类型：{{ homework.type === 'composition' ? '作文' : homework.type === 'subjective' ? '主观题' : '客观题' }}</span>
                <span>发布时间：{{ new Date(homework.createdAt).toLocaleString() }}</span>
              </div>
              <div v-if="homework.deadline" class="homework-deadline">
                <span>截止时间：{{ new Date(homework.deadline).toLocaleString() }}</span>
              </div>
              
              <!-- 作业统计 -->
              <div class="homework-stats">
                <div class="stat-item">
                  <span class="stat-label">学生总数</span>
                  <span class="stat-value">{{ getClassStudentCount(homework.classId) }}</span>
                </div>
                <div class="stat-item">
                  <span class="stat-label">已提交</span>
                  <span class="stat-value submitted">{{ getHomeworkSubmissionCount(homework.id, homework.classId) }}</span>
                </div>
                <div class="stat-item">
                  <span class="stat-label">已批改</span>
                  <span class="stat-value graded">{{ getHomeworkGradedCount(homework.id, homework.classId) }}</span>
                </div>
                <div class="stat-item">
                  <span class="stat-label">平均分</span>
                  <span class="stat-value average">{{ getHomeworkAverageScore(homework.id, homework.classId) }}</span>
                </div>
              </div>
              
              <!-- 分数分布 -->
              <div v-if="getHomeworkGradedCount(homework.id, homework.classId) > 0" class="score-distribution">
                <div class="distribution-label">分数分布</div>
                <div class="distribution-bars">
                  <div class="bar-item">
                    <div class="bar excellent" :style="{ height: getDistributionBarHeight(homework.id, homework.classId, 'excellent') + '%' }"></div>
                    <span class="bar-label">≥90分</span>
                    <span class="bar-count">{{ getDistributionCount(homework.id, homework.classId, 'excellent') }}</span>
                  </div>
                  <div class="bar-item">
                    <div class="bar good" :style="{ height: getDistributionBarHeight(homework.id, homework.classId, 'good') + '%' }"></div>
                    <span class="bar-label">80-89分</span>
                    <span class="bar-count">{{ getDistributionCount(homework.id, homework.classId, 'good') }}</span>
                  </div>
                  <div class="bar-item">
                    <div class="bar pass" :style="{ height: getDistributionBarHeight(homework.id, homework.classId, 'pass') + '%' }"></div>
                    <span class="bar-label">60-79分</span>
                    <span class="bar-count">{{ getDistributionCount(homework.id, homework.classId, 'pass') }}</span>
                  </div>
                  <div class="bar-item">
                    <div class="bar fail" :style="{ height: getDistributionBarHeight(homework.id, homework.classId, 'fail') + '%' }"></div>
                    <span class="bar-label">&lt;60分</span>
                    <span class="bar-count">{{ getDistributionCount(homework.id, homework.classId, 'fail') }}</span>
                  </div>
                </div>
              </div>
              
              <div class="homework-actions">
                <button @click="editHomework(homework)" class="edit-btn">编辑</button>
                <button @click="deleteHomework(homework.id)" class="delete-btn">删除</button>
              </div>
            </div>
          </div>

          <div v-else class="empty-state">
            <p>暂无发布的作业</p>
            <button @click="showCreateHomework = true" class="create-btn">发布第一个作业</button>
          </div>
        </div>

        <!-- 统计分析 -->
        <div v-if="activeTab === 'statistics'" class="statistics-section">
          <div class="section-header">
            <h2>统计分析</h2>
            <select v-model="selectedStatClassId" class="class-selector">
              <option value="">总体统计</option>
              <option v-for="classItem in classes" :key="classItem.id" :value="classItem.id">
                {{ classItem.name }}
              </option>
            </select>
          </div>
          
          <!-- 总体统计卡片 -->
          <div class="stats-grid">
            <div class="stat-card">
              <h3>学生人数</h3>
              <div class="stat-number">{{ selectedStatClassId ? getClassStudentCount(selectedStatClassId) : totalStudents }}</div>
            </div>
            <div class="stat-card">
              <h3>作业提交总数</h3>
              <div class="stat-number">{{ selectedStatClassId ? getClassSubmissionCount(selectedStatClassId) : totalSubmissions }}</div>
            </div>
            <div class="stat-card">
              <h3>已批改作业</h3>
              <div class="stat-number">{{ selectedStatClassId ? getClassGradedCount(selectedStatClassId) : totalGraded }}</div>
            </div>
            <div class="stat-card">
              <h3>未批改作业</h3>
              <div class="stat-number">{{ selectedStatClassId ? getClassPendingCount(selectedStatClassId) : totalPending }}</div>
            </div>
            <div class="stat-card">
              <h3>平均分数</h3>
              <div class="stat-number">{{ selectedStatClassId ? getClassAverageScore(selectedStatClassId) : averageScore }}</div>
            </div>
          </div>
          
          <!-- 各班级统计详情 -->
          <div v-if="!selectedStatClassId" class="class-stats-section">
            <h3>各班级统计详情</h3>
            <div class="class-stats-grid">
              <div v-for="classItem in classes" :key="classItem.id" class="class-stat-card">
                <div class="class-card-header">
                  <h4>{{ classItem.name }}</h4>
                  <span class="student-count">{{ classItem.students.length }}名学生</span>
                </div>
                <div class="class-card-body">
                  <div class="stat-item">
                    <span class="stat-label">作业提交</span>
                    <span class="stat-value">{{ getClassSubmissionCount(classItem.id) }}</span>
                  </div>
                  <div class="stat-item">
                    <span class="stat-label">已批改</span>
                    <span class="stat-value success">{{ getClassGradedCount(classItem.id) }}</span>
                  </div>
                  <div class="stat-item">
                    <span class="stat-label">未批改</span>
                    <span class="stat-value warning">{{ getClassPendingCount(classItem.id) }}</span>
                  </div>
                  <div class="stat-item">
                    <span class="stat-label">平均分</span>
                    <span class="stat-value score">{{ getClassAverageScore(classItem.id) }}</span>
                  </div>
                </div>
              </div>
              <div v-if="classes.length === 0" class="empty-class-card">
                暂无班级数据
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- 创建班级模态框 -->
    <div v-if="showCreateClass" class="modal-overlay" @click="showCreateClass = false">
      <div class="modal" @click.stop>
        <div class="modal-header">
          <h3>创建新班级</h3>
          <button class="close-btn" @click="showCreateClass = false">&times;</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="createClass" class="create-form">
            <div class="form-group">
              <label>班级名称：</label>
              <input v-model="newClass.name" required />
            </div>
            <div class="form-group">
              <label>班级描述：</label>
              <textarea v-model="newClass.description" rows="3"></textarea>
            </div>
            <div class="form-actions">
              <button type="submit" :disabled="loading">创建</button>
              <button type="button" @click="showCreateClass = false">取消</button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- 批改模态框 -->
    <div v-if="gradingSubmission" class="modal-overlay" @click="gradingSubmission = null">
      <div class="modal grading-modal" @click.stop>
        <div class="modal-header">
          <h3>批改作业 - {{ gradingSubmission.studentName }}</h3>
          <button class="close-btn" @click="gradingSubmission = null">&times;</button>
        </div>
        <div class="modal-body">
          <div class="essay-content">
            <h4>作文内容：</h4>
            <div class="essay-text">{{ gradingSubmission.essayContent }}</div>

            <!-- 新增：学生上传图片展示区域 -->
            <div v-if="gradingSubmission.essayImages && gradingSubmission.essayImages.length > 0" class="essay-img-list">
              <h5 style="margin:16px 0 8px;color:#666;">附件图片：</h5>
              <div class="img-item" v-for="img in gradingSubmission.essayImages" :key="img">
                <img :src="img" alt="作文附件" class="essay-img" />
              </div>
            </div>
          </div>

          <form @submit.prevent="submitGrade" class="grade-form">
            <div class="form-group">
              <label>分数：</label>
              <input
                  v-model.number="gradeData.score"
                  type="number"
                  min="0"
                  max="100"
                  required
              />
            </div>
            <div class="form-group">
              <label>评语：</label>
              <textarea
                  v-model="gradeData.feedback"
                  rows="4"
                  placeholder="请输入评语..."
                  required
              ></textarea>
            </div>
            <div class="form-actions">
              <button type="submit" :disabled="loading">提交批改</button>
              <button type="button" @click="gradingSubmission = null">取消</button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- 发布作业模态框 -->
    <div v-if="showCreateHomework" class="modal-overlay" @click="showCreateHomework = false">
      <div class="modal homework-modal" @click.stop>
        <div class="modal-header">
          <h3>{{ editingHomework ? '编辑作业' : '发布新作业' }}</h3>
          <button class="close-btn" @click="closeHomeworkModal">&times;</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="saveHomework" class="homework-form">
            <div class="form-group">
              <label>选择班级：</label>
              <select v-model="homeworkData.classId" required>
                <option value="">请选择班级</option>
                <option v-for="cls in classes" :key="cls.id" :value="cls.id">
                  {{ cls.name }}
                </option>
              </select>
            </div>
            <div class="form-group">
              <label>作业标题：</label>
              <input v-model="homeworkData.title" required placeholder="请输入作业标题" />
            </div>
            <div class="form-group">
              <label>作业类型：</label>
              <select v-model="homeworkData.type">
                <option value="composition">作文</option>
                <option value="subjective">主观题</option>
                <option value="objective">🎯 客观题</option>
              </select>
            </div>
            <div v-if="homeworkData.type !== 'objective'" class="form-group">
              <label>作业内容：</label>
              <textarea v-model="homeworkData.content" rows="5" placeholder="请输入作业内容..."></textarea>
            </div>
            
            <!-- 客观题题目输入区域 -->
            <div v-if="homeworkData.type === 'objective'" class="questions-section">
              <h4>题目列表</h4>
              <div class="upload-area">
                <input type="file" accept="image/*" multiple @change="handleImageUpload" class="file-input" id="objective-image-upload" />
                <label for="objective-image-upload" class="upload-label">
                  📷 点击上传题目图片（支持AI识别）
                </label>
                <button v-if="objectiveImages.length > 0" @click.stop="generateQuestions" class="ai-btn" :disabled="aiLoading">
                  {{ aiLoading ? 'AI识别中...' : '🤖 AI识别题目' }}
                </button>
              </div>
              
              <div v-if="objectiveImages.length > 0" class="preview-images">
                <div v-for="(img, index) in objectiveImages" :key="index" class="preview-img-item">
                  <img :src="img" :alt="'题目图片' + (index + 1)" class="preview-img" />
                  <button @click.stop="removeImage(index)" class="remove-img-btn">×</button>
                </div>
              </div>
              
              <div v-if="objectiveQuestions.length === 0" class="empty-questions">
                <p>暂无题目，请上传图片或手动添加题目</p>
              </div>
              
              <div v-for="(q, index) in objectiveQuestions" :key="index" class="question-item">
                <div class="question-header">
                  <span class="question-number">第 {{ index + 1 }} 题</span>
                  <button @click="removeQuestion(index)" class="remove-question-btn">删除</button>
                </div>
                <div class="question-content">
                  <textarea v-model="q.content" placeholder="请输入题目内容" rows="2" required></textarea>
                </div>
                <div class="options-grid">
                  <div v-for="(option, key) in q.options" :key="key" class="option-input">
                    <span>{{ key }}.</span>
                    <input v-model="q.options[key]" :placeholder="'选项' + key" required />
                    <label><input type="radio" :value="key" v-model="q.answer" /> 正确答案</label>
                  </div>
                </div>
              </div>
              
              <button @click.stop="addQuestion" class="add-question-btn">+ 添加题目</button>
            </div>
            <div class="form-group">
              <label>满分：</label>
              <input v-model.number="homeworkData.fullScore" type="number" min="1" max="100" required />
            </div>
            <div class="form-group">
              <label>截止时间（可选）：</label>
              <input v-model="homeworkData.deadline" type="datetime-local" />
            </div>
            <div class="form-actions">
              <button type="submit" :disabled="loading">{{ editingHomework ? '更新' : '发布' }}</button>
              <button type="button" @click="closeHomeworkModal">取消</button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- 个人资料模态框 -->
    <div v-if="showProfileModal" class="modal-overlay" @click="showProfileModal = false">
      <div class="modal" @click.stop>
        <div class="modal-header">
          <h3>个人资料</h3>
          <button class="close-btn" @click="showProfileModal = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>用户名</label>
            <input v-model="profileData.username" class="form-control" disabled>
          </div>
          <div class="form-group">
            <label>邮箱</label>
            <input v-model="profileData.email" type="email" class="form-control" disabled>
          </div>
          <div class="form-group">
            <label>姓名</label>
            <input v-model="profileData.fullname" class="form-control">
          </div>
          <button class="btn btn-primary" @click="updateProfile()">保存更改</button>
        </div>
      </div>
    </div>

    <!-- 设置模态框 -->
    <div v-if="showSettingsModal" class="modal-overlay" @click="showSettingsModal = false">
      <div class="modal" @click.stop>
        <div class="modal-header">
          <h3>系统设置</h3>
          <button class="close-btn" @click="showSettingsModal = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>界面主题</label>
            <select v-model="settings.theme" class="form-control">
              <option value="light">浅色模式</option>
              <option value="dark">深色模式</option>
              <option value="auto">自动</option>
            </select>
          </div>
          <div class="form-group">
            <label>默认语言</label>
            <select v-model="settings.language" class="form-control">
              <option value="zh-CN">简体中文</option>
              <option value="en-US">English</option>
            </select>
          </div>
          <div class="form-group">
            <label>
              <input type="checkbox" v-model="settings.notifications"> 接收通知
            </label>
          </div>
          <button class="btn btn-primary" @click="saveSettings()">保存设置</button>
        </div>
      </div>
    </div>

    <!-- 查看班级学生模态框 -->
    <div v-if="selectedClassForStudents" class="modal-overlay" @click="selectedClassForStudents = null">
      <div class="modal" @click.stop>
        <div class="modal-header">
          <h3>班级学生 - {{ selectedClassForStudents.name }}</h3>
          <button class="close-btn" @click="selectedClassForStudents = null">&times;</button>
        </div>
        <div class="modal-body">
          <div v-if="selectedClassForStudents.students.length === 0" class="empty-state">
            <p>该班级暂无学生</p>
          </div>
          <div v-else class="students-list">
            <div v-for="(student, index) in selectedClassForStudents.students" :key="index" class="student-item">
              <div class="student-info">
                <div class="student-avatar">{{ (student.name || student.studentName).charAt(0) }}</div>
                <div>
                  <div class="student-name">{{ student.name || student.studentName }}</div>
                  <div class="student-id">学号: {{ student.studentId }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 加载动画 -->
    <div v-if="loading" class="loading-overlay">
      <div class="loading-content">
        <div class="spinner"></div>
        <p>处理中...</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'


interface User {
  id: string
  name: string
  role: string
  studentId?: string
  classes?: string[]
  email?: string
  full_name?: string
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
  classId?: string
  className: string
  essayContent: string
  imageData?: string | null
  essayImages?: string[] | null
  submittedAt: string
  graded: boolean
  score?: number
  feedback?: string
  gradedAt?: string
}

interface Homework {
  id: string
  teacherId: string
  teacherName: string
  classId: string
  className: string
  title: string
  content: string
  deadline?: string | null
  fullScore: number
  type: string
  createdAt: string
  updatedAt: string
}

const router = useRouter()

const user = ref<User | null>(JSON.parse(localStorage.getItem('user') || 'null'))
const activeTab = ref('classes')
const classes = ref<ClassItem[]>([])
const submissions = ref<Submission[]>([])
const selectedClass = ref<ClassItem | null>(null)
const gradingSubmission = ref<Submission | null>(null)
const showCreateClass = ref(false)
const showProfileModal = ref(false)
const showSettingsModal = ref(false)
const loading = ref(false)
const selectedStatClassId = ref('')

// 作业相关
const homeworks = ref<Homework[]>([])
const showCreateHomework = ref(false)
const editingHomework = ref<Homework | null>(null)

const homeworkData = reactive({
  classId: '',
  title: '',
  content: '',
  fullScore: 50,
  type: 'composition',
  deadline: ''
})

// 客观题相关
const aiLoading = ref(false)
const objectiveImages = ref<string[]>([])
const objectiveQuestions = ref<any[]>([])

const createEmptyQuestion = () => ({
  content: '',
  options: { A: '', B: '', C: '', D: '' },
  answer: ''
})

const newClass = reactive({
  name: '',
  description: ''
})

const gradeData = reactive({
  score: 0,
  feedback: ''
})

const profileData = reactive({
  username: '',
  email: '',
  fullname: ''
})

const settings = reactive({
  theme: 'light',
  language: 'zh-CN',
  notifications: true
})

// 计算属性
const totalStudents = computed(() => {
  return classes.value.reduce((sum, cls) => sum + cls.students.length, 0)
})

const totalSubmissions = computed(() => {
  return submissions.value.length
})

const totalPending = computed(() => {
  return submissions.value.filter(sub => !sub.graded).length
})

const totalGraded = computed(() => {
  return submissions.value.filter(sub => sub.graded).length
})

const averageScore = computed(() => {
  const gradedSubs = submissions.value.filter(sub => sub.graded && sub.score !== undefined)
  if (gradedSubs.length === 0) return 0
  const total = gradedSubs.reduce((sum, sub) => sum + (sub.score || 0), 0)
  return Math.round(total / gradedSubs.length)
})

// 获取班级学生人数
const getClassStudentCount = (classId: string) => {
  const cls = classes.value.find(c => c.id === classId)
  return cls ? cls.students.length : 0
}

// 筛选班级作业
const filterClassSubmissions = (classId: string) => {
  const cls = classes.value.find(c => c.id === classId)
  if (!cls) return []
  
  return submissions.value.filter(sub => {
    // 优先通过classId匹配
    if (sub.classId === classId) return true
    // 如果没有classId字段，尝试通过className匹配
    if (sub.className && cls.name) {
      return sub.className === cls.name
    }
    return false
  })
}

// 获取班级作业提交数
const getClassSubmissionCount = (classId: string) => {
  return filterClassSubmissions(classId).length
}

// 获取班级已批改数
const getClassGradedCount = (classId: string) => {
  return filterClassSubmissions(classId).filter(sub => sub.graded).length
}

// 获取班级未批改数
const getClassPendingCount = (classId: string) => {
  return filterClassSubmissions(classId).filter(sub => !sub.graded).length
}

// 获取班级平均分数
const getClassAverageScore = (classId: string) => {
  const classGradedSubs = filterClassSubmissions(classId).filter(sub => 
    sub.graded && sub.score !== undefined
  )
  if (classGradedSubs.length === 0) return 0
  const total = classGradedSubs.reduce((sum, sub) => sum + (sub.score || 0), 0)
  return Math.round(total / classGradedSubs.length)
}

// 获取班级分数分布
const getClassGradeDistribution = (classId: string) => {
  const classGradedSubs = filterClassSubmissions(classId).filter(sub => 
    sub.graded && sub.score !== undefined
  )
  if (classGradedSubs.length === 0) return '-'
  
  const excellentCount = classGradedSubs.filter(sub => (sub.score || 0) >= 90).length
  const goodCount = classGradedSubs.filter(sub => (sub.score || 0) >= 80 && (sub.score || 0) < 90).length
  const passCount = classGradedSubs.filter(sub => (sub.score || 0) >= 60 && (sub.score || 0) < 80).length
  
  const parts = []
  if (excellentCount > 0) parts.push(`${excellentCount}优`)
  if (goodCount > 0) parts.push(`${goodCount}良`)
  if (passCount > 0) parts.push(`${passCount}及格`)
  
  return parts.length > 0 ? parts.join(' ') : '-'
}

// 获取总体分数分布
const getOverallGradeDistribution = () => {
  const gradedSubs = submissions.value.filter(sub => sub.graded && sub.score !== undefined)
  if (gradedSubs.length === 0) return '-'
  
  const excellentCount = gradedSubs.filter(sub => (sub.score || 0) >= 90).length
  const goodCount = gradedSubs.filter(sub => (sub.score || 0) >= 80 && (sub.score || 0) < 90).length
  const passCount = gradedSubs.filter(sub => (sub.score || 0) >= 60 && (sub.score || 0) < 80).length
  
  const parts = []
  if (excellentCount > 0) parts.push(`${excellentCount}优`)
  if (goodCount > 0) parts.push(`${goodCount}良`)
  if (passCount > 0) parts.push(`${passCount}及格`)
  
  return parts.length > 0 ? parts.join(' ') : '-'
}

const getHomeworkSubmissions = (homeworkId: string, classId: string) => {
  return submissions.value.filter(sub => 
    sub.classId === classId
  )
}

const getHomeworkSubmissionCount = (homeworkId: string, classId: string) => {
  return getHomeworkSubmissions(homeworkId, classId).length
}

const getHomeworkGradedCount = (homeworkId: string, classId: string) => {
  return getHomeworkSubmissions(homeworkId, classId).filter(sub => sub.graded).length
}

const getHomeworkAverageScore = (homeworkId: string, classId: string) => {
  const gradedSubs = getHomeworkSubmissions(homeworkId, classId).filter(sub => 
    sub.graded && sub.score !== undefined && sub.score > 0
  )
  if (gradedSubs.length === 0) return 0
  const total = gradedSubs.reduce((sum, sub) => sum + (sub.score || 0), 0)
  return Math.round(total / gradedSubs.length)
}

const getDistributionCount = (homeworkId: string, classId: string, type: string) => {
  const gradedSubs = getHomeworkSubmissions(homeworkId, classId).filter(sub => 
    sub.graded && sub.score !== undefined && sub.score > 0
  )
  switch (type) {
    case 'excellent':
      return gradedSubs.filter(sub => (sub.score || 0) >= 90).length
    case 'good':
      return gradedSubs.filter(sub => (sub.score || 0) >= 80 && (sub.score || 0) < 90).length
    case 'pass':
      return gradedSubs.filter(sub => (sub.score || 0) >= 60 && (sub.score || 0) < 80).length
    case 'fail':
      return gradedSubs.filter(sub => (sub.score || 0) < 60 && (sub.score || 0) > 0).length
    default:
      return 0
  }
}

const getDistributionBarHeight = (homeworkId: string, classId: string, type: string) => {
  const gradedSubs = getHomeworkSubmissions(homeworkId, classId).filter(sub => 
    sub.graded && sub.score !== undefined && sub.score > 0
  )
  if (gradedSubs.length === 0) return 0
  const count = getDistributionCount(homeworkId, classId, type)
  return Math.round((count / gradedSubs.length) * 100)
}

// 检查登录状态
onMounted(() => {
  if (!user.value || user.value.role !== 'teacher') {
    router.push('/login')
    return
  }
  loadClasses()
  loadHomeworks()
  loadSettings()
  updateProfileData()

  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})

const handleClickOutside = (event: Event) => {
  const userMenu = document.getElementById('userMenu')
  if (userMenu && !userMenu.contains(event.target as Node)) {
    const menu = document.getElementById('dropdownMenu')
    if (menu) menu.classList.remove('show')
  }
}

const logout = () => {
  localStorage.removeItem('user')
  localStorage.removeItem('token')
  sessionStorage.removeItem('user')
  sessionStorage.removeItem('token')
  router.push('/login')
}

const toggleUserMenu = () => {
  const menu = document.getElementById('dropdownMenu')
  if (menu) {
    menu.classList.toggle('show')
  }
}

const showProfile = () => {
  showProfileModal.value = true
  toggleUserMenu()
}

const showSettings = () => {
  showSettingsModal.value = true
  toggleUserMenu()
}

const updateProfileData = () => {
  if (user.value) {
    profileData.username = user.value.name
    profileData.email = user.value.email || ''
    profileData.fullname = user.value.full_name || ''
  }
}

const updateProfile = async () => {
  loading.value = true
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    if (!token) {
      alert('请先登录')
      return
    }

    const response = await axios.post('http://localhost:3002/api/auth/update-profile', {
      full_name: profileData.fullname
    }, {
      headers: { Authorization: `Bearer ${token}` }
    })

    if (response.data.success) {
      alert('个人资料已更新')
      showProfileModal.value = false
      if (user.value) {
        user.value.full_name = profileData.fullname
        localStorage.setItem('user', JSON.stringify(user.value))
      }
    } else {
      alert(response.data.error || '更新失败')
    }
  } catch (error) {
    console.error('更新个人资料失败:', error)
    alert('网络错误，请稍后重试')
  } finally {
    loading.value = false
  }
}

const saveSettings = () => {
  localStorage.setItem('userSettings', JSON.stringify(settings))
  applySettings()
  alert('设置已保存')
  showSettingsModal.value = false
}

const loadSettings = () => {
  const savedSettings = JSON.parse(localStorage.getItem('userSettings') || '{}')
  Object.assign(settings, savedSettings)
  applySettings()
}

const applySettings = () => {
  const root = document.documentElement
  if (settings.theme === 'dark' || (settings.theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    root.classList.add('dark-mode')
  } else {
    root.classList.remove('dark-mode')
  }
}

const loadClasses = async () => {
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    const response = await axios.get(`http://localhost:3002/api/teachers/${user.value!.id}/classes`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    if (response.data.success) {
      classes.value = response.data.classes
      await loadAllSubmissions()
    }
  } catch (error) {
    console.error('加载班级失败:', error)
  }
}

const createClass = async () => {
  loading.value = true
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    const response = await axios.post('http://localhost:3002/api/classes', {
      ...newClass,
      teacherId: user.value!.id
    }, {
      headers: { Authorization: `Bearer ${token}` }
    })

    if (response.data.success) {
      showCreateClass.value = false
      newClass.name = ''
      newClass.description = ''
      loadClasses()
    }
  } catch (error) {
    console.error('创建班级失败:', error)
  } finally {
    loading.value = false
  }
}

const selectClass = async (classItem: ClassItem) => {
  selectedClass.value = classItem
  await loadSubmissions(classItem.id)
}

const viewClass = (classItem: ClassItem) => {
  selectClass(classItem)
  activeTab.value = 'grading'
}

const selectedClassForStudents = ref<ClassItem | null>(null)

const editClass = (classItem: ClassItem) => {
  alert('编辑班级功能待实现')
}

const viewClassStudents = (classItem: ClassItem) => {
  selectedClassForStudents.value = classItem
}

const loadSubmissions = async (classId: string) => {
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    const response = await axios.get(`http://localhost:3002/api/classes/${classId}/submissions`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    if (response.data.success) {
      submissions.value = response.data.submissions
    }
  } catch (error) {
    console.error('加载作业失败:', error)
  }
}

const loadAllSubmissions = async () => {
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    const allSubmissions: any[] = []
    for (const cls of classes.value) {
      const response = await axios.get(`http://localhost:3002/api/classes/${cls.id}/submissions`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (response.data.success) {
        allSubmissions.push(...response.data.submissions)
      }
    }
    submissions.value = allSubmissions
  } catch (error) {
    console.error('加载作业失败:', error)
  }
}

const gradeSubmission = (submission: Submission) => {
  gradingSubmission.value = submission
  gradeData.score = submission.score || 0
  gradeData.feedback = submission.feedback || ''
}

const submitGrade = async () => {
  if (!gradingSubmission.value) return

  loading.value = true
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    const response = await axios.post(`http://localhost:3002/api/grade/${gradingSubmission.value.id}`, gradeData, {
      headers: { Authorization: `Bearer ${token}` }
    })

    if (response.data.success) {
      gradingSubmission.value = null
      gradeData.score = 0
      gradeData.feedback = ''
      if (selectedClass.value) {
        await loadSubmissions(selectedClass.value.id)
      }
    }
  } catch (error) {
    console.error('批改失败:', error)
  } finally {
    loading.value = false
  }
}

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleString('zh-CN')
}



function goToGrade(submission) {
  router.push({
    path: '/teacher/grade',
    query: { id: submission.id }
  })
}

// 作业相关函数
const loadHomeworks = async () => {
  try {
    const response = await axios.get(`http://localhost:3002/api/teachers/${user.value!.id}/homeworks`)
    if (response.data.success) {
      homeworks.value = response.data.homeworks
    }
  } catch (error) {
    console.error('加载作业列表失败:', error)
  }
}

const closeHomeworkModal = () => {
  showCreateHomework.value = false
  editingHomework.value = null
  Object.assign(homeworkData, {
    classId: '',
    title: '',
    content: '',
    fullScore: 50,
    type: 'composition',
    deadline: ''
  })
  objectiveImages.value = []
  objectiveQuestions.value = []
}

const saveHomework = async () => {
  loading.value = true
  try {
    const selectedClass = classes.value.find(c => c.id === homeworkData.classId)
    
    let content = homeworkData.content
    if (homeworkData.type === 'objective') {
      content = JSON.stringify(objectiveQuestions.value)
    }
    
    const payload = {
      teacherId: user.value!.id,
      teacherName: user.value!.name,
      classId: homeworkData.classId,
      className: selectedClass?.name || '',
      title: homeworkData.title,
      content: content,
      fullScore: homeworkData.fullScore,
      type: homeworkData.type,
      deadline: homeworkData.deadline || null
    }

    if (editingHomework.value) {
      await axios.put(`http://localhost:3002/api/homeworks/${editingHomework.value.id}`, payload)
    } else {
      await axios.post('http://localhost:3002/api/homeworks', payload)
    }

    closeHomeworkModal()
    await loadHomeworks()
    alert('作业发布成功！')
  } catch (error) {
    console.error('保存作业失败:', error)
    alert('发布失败，请重试')
  } finally {
    loading.value = false
  }
}

const editHomework = (homework: Homework) => {
  editingHomework.value = homework
  homeworkData.classId = homework.classId
  homeworkData.title = homework.title
  homeworkData.content = homework.content
  homeworkData.fullScore = homework.fullScore
  homeworkData.type = homework.type
  homeworkData.deadline = homework.deadline || ''
  showCreateHomework.value = true
}

const deleteHomework = async (id: string) => {
  if (!confirm('确定要删除这个作业吗？')) return
  
  loading.value = true
  try {
    await axios.delete(`http://localhost:3002/api/homeworks/${id}`)
    await loadHomeworks()
  } catch (error) {
    console.error('删除作业失败:', error)
  } finally {
    loading.value = false
  }
}

function goToGradePage() {
  router.push('/teacher/grade')
}

function goToObjectiveGradePage() {
  router.push('/teacher/objective-grade')
}

// 客观题相关方法
const handleImageUpload = (event: Event) => {
  const target = event.target as HTMLInputElement
  const files = target.files
  if (!files) return
  
  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    const reader = new FileReader()
    reader.onload = (e) => {
      objectiveImages.value.push(e.target?.result as string)
    }
    reader.readAsDataURL(file)
  }
  
  target.value = ''
}

const removeImage = (index: number) => {
  objectiveImages.value.splice(index, 1)
}

const addQuestion = () => {
  objectiveQuestions.value.push(createEmptyQuestion())
}

const removeQuestion = (index: number) => {
  objectiveQuestions.value.splice(index, 1)
}

const generateQuestions = async () => {
  if (objectiveImages.value.length === 0) return
  
  aiLoading.value = true
  try {
    const response = await axios.post('http://localhost:3001/api/generate-questions', {
      images: objectiveImages.value
    })
    
    if (response.data.success && response.data.questions) {
      objectiveQuestions.value = response.data.questions
    } else {
      alert('AI识别失败，请手动添加题目')
    }
  } catch (error) {
    console.error('AI识别失败:', error)
    alert('AI识别失败，请手动添加题目')
  } finally {
    aiLoading.value = false
  }
}
</script>

<style scoped>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}
html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
}

.teacher-view {
  display: flex;
  flex-direction: column;
  width: 100vw;
  height: 100vh;
  position: fixed;
  top: 0;
  left: 0;
  background: #f5f7fa;
  overflow-x: hidden;
}

/* 头部 全屏无留白 */
.header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 25px 0;
  box-shadow: 0 4px 15px rgba(0,0,0,0.1);
  width: 100vw;
}
.header-content {
  width: 100%;
  padding: 0 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.header-left h1 {
  margin: 0 0 8px 0;
  font-size: 26px;
}
.header-left .subtitle {
  margin: 0;
  opacity: 0.8;
  font-size: 15px;
}

/* 用户菜单 */
.user-menu {
  position: relative;
}
.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 18px;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 30px;
  cursor: pointer;
  transition: all 0.3s;
}
.user-info:hover {
  background: rgba(255, 255, 255, 0.25);
}
.user-avatar {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: white;
  color: #667eea;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
}
.dropdown-menu {
  position: absolute;
  top: 100%;
  right: 0;
  width: 260px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.15);
  margin-top: 12px;
  display: none;
  z-index: 1000;
  overflow: hidden;
}
.dropdown-menu.show {
  display: block;
}
.user-profile {
  display: flex;
  align-items: center;
  padding: 18px;
  border-bottom: 1px solid #eee;
}
.profile-avatar {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  margin-right: 15px;
}
.profile-name {
  font-weight: 600;
  color: #333;
  font-size: 16px;
}
.profile-email {
  font-size: 13px;
  color: #666;
  margin-top: 4px;
}
.dropdown-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 18px;
  color: #333;
  text-decoration: none;
  transition: background 0.3s;
  font-size: 15px;
}
.dropdown-item:hover {
  background: #f8f9fa;
  color: #667eea;
}
.dropdown-divider {
  height: 1px;
  background: #eee;
  margin: 6px 0;
}

/* 导航 全屏无留白 */
.nav {
  background: white;
  border-bottom: 1px solid #e2e8f0;
  width: 100vw;
}
.nav-content {
  width: 100%;
  padding: 0 20px;
  display: flex;
  gap: 1.2rem;
}
.nav-btn {
  padding: 1.4rem 2.2rem;
  border: none;
  background: none;
  cursor: pointer;
  font-size: 16px;
  color: #64748b;
  font-weight: 500;
  border-bottom: 4px solid transparent;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  gap: 8px;
}
.nav-btn.active {
  color: #667eea;
  border-bottom-color: #667eea;
}
.nav-btn:hover {
  color: #667eea;
  background: #f8fafc;
}

/* 内容区域 */
.app-container {
  padding: 45px 0;
  flex: 1;
  width: 100%;
  overflow-y: auto;
}
.content-wrapper {
  width: 100%;
  padding: 0 20px;
}
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2.5rem;
}
.section-header h2 {
  font-size: 26px;
  color: #333;
  display: flex;
  align-items: center;
  gap: 10px;
}
.create-btn {
  padding: 12px 24px;
  background: #28a745;
  color: white;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s;
  font-size: 16px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
}
.create-btn:hover {
  background: #218838;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(40, 167, 69, 0.15);
}

.create-btn.objective {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  margin-left: 10px;
}

.create-btn.objective:hover {
  background: linear-gradient(135deg, #0e8a7e 0%, #2fda6e 100%);
  box-shadow: 0 4px 12px rgba(17, 153, 142, 0.4);
}

.action-btns {
  display: flex;
  gap: 10px;
}

/* 班级卡片 */
.classes-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
  gap: 2.2rem;
  width: 100%;
}
.class-card {
  background: white;
  padding: 2.2rem;
  border-radius: 18px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.05);
  border: 1px solid #eef0f2;
  transition: all 0.3s;
}
.class-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 12px 24px rgba(0,0,0,0.1);
}
.class-card h3 {
  margin: 0 0 20px 0;
  color: #333;
  font-size: 22px;
}
.class-card p {
  color: #666;
  font-size: 15px;
  margin: 10px 0;
}
.class-actions {
  display: flex;
  gap: 1rem;
  margin-top: 25px;
}
.view-btn {
  flex: 1;
  padding: 14px;
  background: #f0f4ff;
  color: #667eea;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s;
  font-weight: 600;
  font-size: 15px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.view-btn:hover {
  background: #667eea;
  color: white;
}
.edit-btn {
  flex: 1;
  padding: 14px;
  background: #fff7e6;
  color: #faad14;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s;
  font-weight: 600;
  font-size: 15px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.edit-btn:hover {
  background: #faad14;
  color: white;
}

/* 班级选择 */
.class-selector {
  text-align: center;
  padding: 2rem;
}
.class-selector h2 {
  margin-bottom: 2rem;
  color: #333;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}
.classes-list {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  justify-content: center;
}
.class-select-btn {
  padding: 1rem 2rem;
  background: white;
  border: 2px solid #667eea;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  color: #667eea;
  font-weight: 500;
}
.class-select-btn:hover {
  background: #667eea;
  color: white;
  transform: translateY(-2px);
}
.back-btn {
  padding: 0.5rem 1rem;
  background: #6c757d;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  transition: background 0.3s;
}
.back-btn:hover {
  background: #5a6268;
}

/* 作业列表 */
.submissions-list {
  display: flex;
  flex-direction: column;
  gap: 2rem;
  width: 100%;
}
.submission-card {
  background: white;
  border-radius: 18px;
  padding: 32px;
  border: 1px solid #eef0f2;
  box-shadow: 0 4px 15px rgba(0,0,0,0.05);
  border-left: 8px solid #ffc107;
  transition: all 0.3s;
  cursor: pointer;
}
.submission-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 20px rgba(0,0,0,0.1);
}
.submission-card.graded {
  border-left-color: #28a745;
}
.submission-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 1rem;
}
.sub-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.submission-header h4 {
  font-size: 20px;
  color: #333;
  margin: 0;
}
.homework-title {
  background: #e0e7ff;
  color: #4338ca;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 13px;
  display: inline-block;
}
.submit-time {
  color: #666;
  font-size: 14px;
}
.essay-preview {
  background: #f8fafc;
  padding: 1rem;
  border-radius: 8px;
  margin: 1rem 0;
  font-style: italic;
  border-left: 3px solid #667eea;
}
.grade-info {
  background: #e8f5e9;
  padding: 1rem;
  border-radius: 8px;
  margin: 1rem 0;
  border: 1px solid #c3e6cb;
}
.score {
  font-weight: bold;
  color: #28a745;
  font-size: 16px;
}
.feedback {
  margin: 0.5rem 0 0 0;
  color: #2d3748;
}
.grade-btn {
  padding: 0.75rem 1.5rem;
  background: #28a745;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.3s;
  font-weight: 500;
}
.grade-btn:hover {
  background: #218838;
}

/* 统计 */
.statistics-section {
  text-align: center;
}
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 2rem;
  max-width: 1200px;
  margin: 0 auto;
}
.stat-card {
  background: white;
  padding: 2rem;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  border: 1px solid #e1e5e9;
  transition: transform 0.3s;
}
.stat-card:hover {
  transform: translateY(-4px);
}
.stat-card h3 {
  margin: 0 0 1rem 0;
  color: #666;
  font-size: 16px;
  font-weight: 500;
}
.stat-number {
  font-size: 48px;
  font-weight: bold;
  color: #667eea;
  margin: 0;
}

/* 弹窗 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}
.modal {
  background: white;
  border-radius: 16px;
  width: 90%;
  max-width: 550px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0,0,0,0.3);
}
.grading-modal {
  max-width: 800px;
}
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px 30px;
  border-bottom: 1px solid #eee;
}
.modal-header h3 {
  margin: 0;
  color: #333;
  font-size: 22px;
  display: flex;
  align-items: center;
  gap: 10px;
}
.close-btn {
  background: none;
  border: none;
  font-size: 26px;
  cursor: pointer;
  color: #999;
  transition: color 0.3s;
}
.close-btn:hover {
  color: #333;
}
.modal-body {
  padding: 25px 30px;
}
.form-group {
  margin-bottom: 20px;
}
.form-group label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #333;
}
.form-control {
  width: 100%;
  padding: 10px 15px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 14px;
  transition: border 0.3s;
}
.form-control:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.1);
}
.btn {
  padding: 10px 20px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.3s;
}
.btn-primary {
  background: #667eea;
  color: white;
}
.btn-primary:hover {
  background: #5a67d8;
}
.form-actions {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
  margin-top: 1.5rem;
}
.form-actions button {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 500;
  transition: background 0.3s;
}
.form-actions button[type="submit"] {
  background: #28a745;
  color: white;
}
.form-actions button[type="submit"]:hover {
  background: #218838;
}
.form-actions button[type="button"] {
  background: #6c757d;
  color: white;
}
.form-actions button[type="button"]:hover {
  background: #5a6268;
}
.essay-content {
  margin-bottom: 2rem;
}
.essay-text {
  background: #f8f9fa;
  padding: 1rem;
  border-radius: 4px;
  white-space: pre-wrap;
  max-height: 300px;
  overflow-y: auto;
  border: 1px solid #e1e5e9;
  font-size: 14px;
  line-height: 1.5;
}

/* 客观题模态框 */
.objective-modal {
  max-width: 900px;
  max-height: 85vh;
}

.questions-section {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #eee;
}

.questions-section h4 {
  margin: 0 0 16px 0;
  font-size: 18px;
  color: #333;
}

.upload-area {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.file-input {
  display: none;
}

.upload-label {
  padding: 12px 24px;
  background: #e3f2fd;
  color: #1976d2;
  border: 2px dashed #90caf9;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  font-size: 14px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.upload-label:hover {
  background: #bbdefb;
  border-color: #1976d2;
}

.ai-btn {
  padding: 12px 24px;
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.3s;
}

.ai-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(17, 153, 142, 0.4);
}

.ai-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.preview-images {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.preview-img-item {
  position: relative;
  width: 150px;
  height: 150px;
}

.preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 8px;
  border: 2px solid #ddd;
}

.remove-img-btn {
  position: absolute;
  top: -8px;
  right: -8px;
  width: 24px;
  height: 24px;
  background: #dc3545;
  color: white;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  font-size: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.3s;
}

.remove-img-btn:hover {
  background: #c82333;
}

.empty-questions {
  text-align: center;
  padding: 30px;
  background: #f8f9fa;
  border-radius: 8px;
  color: #666;
}

.question-item {
  background: #f8f9fa;
  padding: 16px;
  border-radius: 8px;
  margin-bottom: 12px;
}

.question-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.question-number {
  font-weight: 600;
  color: #333;
}

.remove-question-btn {
  padding: 4px 12px;
  background: #dc3545;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 13px;
  transition: background 0.3s;
}

.remove-question-btn:hover {
  background: #c82333;
}

.question-content textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 6px;
  resize: vertical;
  font-size: 14px;
  margin-bottom: 12px;
}

.options-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.option-input {
  display: flex;
  align-items: center;
  gap: 8px;
}

.option-input span {
  font-weight: 500;
  color: #666;
}

.option-input input[type="text"] {
  flex: 1;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
}

.option-input label {
  font-weight: normal;
  color: #666;
  font-size: 13px;
}

.add-question-btn {
  width: 100%;
  padding: 12px;
  background: #e9ecef;
  color: #495057;
  border: 2px dashed #dee2e6;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s;
  margin-top: 12px;
}

.add-question-btn:hover {
  background: #dee2e6;
  border-color: #adb5bd;
}

/* 加载 */
.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(255,255,255,0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3000;
}
.loading-content {
  text-align: center;
}
.spinner {
  width: 42px;
  height: 42px;
  border: 4px solid #eee;
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}
@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 作业发布 */
.homeworks-section {
  padding: 0;
}
.homeworks-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin-top: 20px;
}
.homework-card {
  background: white;
  padding: 24px;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.08);
  border: 1px solid #e1e5e9;
}
.homework-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
.homework-header h3 {
  margin: 0;
  font-size: 20px;
  color: #333;
}
.homework-class {
  background: #f0f4ff;
  color: #667eea;
  padding: 6px 14px;
  border-radius: 20px;
  font-size: 14px;
}
.homework-content {
  color: #666;
  line-height: 1.6;
  margin-bottom: 16px;
}
.homework-info {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
  margin-bottom: 12px;
  color: #888;
  font-size: 14px;
}
.homework-deadline {
  color: #e74c3c;
  font-size: 14px;
  margin-bottom: 16px;
}
.homework-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}
.homework-actions .edit-btn {
  background: #f0f4ff;
  color: #667eea;
}
.homework-actions .delete-btn {
  background: #fff3f3;
  color: #e74c3c;
}
.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #888;
}
.empty-state p {
  margin-bottom: 20px;
  font-size: 16px;
}
.homework-modal {
  max-width: 600px;
}
.homework-form input,
.homework-form textarea,
.homework-form select {
  width: 100%;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 14px;
  font-family: inherit;
}
.homework-form textarea {
  resize: vertical;
}

/* 学生列表样式 */
.students-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.student-item {
  background: #f8f9fa;
  padding: 16px;
  border-radius: 8px;
  border: 1px solid #e1e5e9;
}
.student-info {
  display: flex;
  align-items: center;
  gap: 16px;
}
.student-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: 600;
}
.student-name {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin-bottom: 4px;
}
.student-id {
  font-size: 14px;
  color: #666;
}

/* 统计分析新增样式 */
.statistics-section .section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 28px;
  padding: 20px;
  background: linear-gradient(135deg, #f8f9ff 0%, #fff 100%);
  border-radius: 12px;
  border: 1px solid #e8ebf5;
}

.statistics-section .section-header h2 {
  margin: 0;
  font-size: 26px;
  color: #333;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 10px;
}

.statistics-section .section-header h2::before {
  content: '📊';
  font-size: 24px;
}

.class-selector {
  padding: 12px 20px;
  border: 2px solid #667eea;
  border-radius: 10px;
  font-size: 16px;
  font-weight: 500;
  background: linear-gradient(135deg, #fff 0%, #f8f9ff 100%);
  min-width: 240px;
  cursor: pointer;
  color: #333;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.15);
  transition: all 0.3s ease;
}

.class-selector:hover {
  border-color: #5a6fd4;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.25);
  transform: translateY(-1px);
}

.class-selector:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.2);
}

.class-stats-section {
  margin-top: 32px;
  text-align: center;
}

.class-stats-section h3 {
  margin-bottom: 24px;
  color: #333;
  font-size: 20px;
  font-weight: 600;
}

.class-stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(420px, 1fr));
  gap: 24px;
  justify-items: center;
  max-width: 1600px;
  margin: 0 auto;
}

.class-stat-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.08);
  border: 1px solid #e1e5e9;
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.2s;
  width: 100%;
  max-width: 450px;
}

.class-stat-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 4px 16px rgba(0,0,0,0.12);
}

.class-card-header {
  padding: 20px;
  text-align: center;
  border-bottom: 2px solid #f0f4ff;
}

.class-card-header h4 {
  margin: 0 0 8px 0;
  font-size: 18px;
  font-weight: 700;
  color: #333;
}

.student-count {
  font-size: 14px;
  color: #666;
  font-weight: 500;
}

.class-card-body {
  padding: 20px;
}

.stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f0f4ff;
}

.stat-item:last-child {
  border-bottom: none;
}

.stat-label {
  font-size: 14px;
  color: #666;
  font-weight: 500;
}

.stat-value {
  font-size: 18px;
  font-weight: 700;
  color: #333;
}

.stat-value.success,
.stat-value.warning,
.stat-value.score {
  color: #333;
}

.empty-class-card {
  grid-column: 1 / -1;
}
.empty-state {
  text-align: center;
  padding: 50px 20px;
  color: #999;
  font-size: 16px;
}

/* 作业卡片中的统计 */
.homework-stats {
  display: flex;
  justify-content: space-around;
  padding: 16px 0;
  margin-top: 12px;
  border-top: 1px solid #f0f4ff;
  border-bottom: 1px solid #f0f4ff;
}
.homework-stats .stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.homework-stats .stat-label {
  font-size: 13px;
  color: #999;
  font-weight: 500;
}
.homework-stats .stat-value {
  font-size: 18px;
  font-weight: 700;
  color: #333;
}
.homework-stats .stat-value.submitted {
  color: #667eea;
}
.homework-stats .stat-value.graded {
  color: #52c41a;
}
.homework-stats .stat-value.average {
  color: #faad14;
}
.score-distribution {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #f0f4ff;
}
.score-distribution .distribution-label {
  font-size: 14px;
  color: #666;
  margin-bottom: 12px;
  font-weight: 500;
}
.score-distribution .distribution-bars {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  height: 80px;
}
.score-distribution .bar-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
  justify-content: flex-end;
}
.score-distribution .bar {
  width: 100%;
  max-width: 36px;
  border-radius: 4px 4px 0 0;
  min-height: 4px;
}
.score-distribution .bar.excellent {
  background: linear-gradient(135deg, #52c41a 0%, #73d13d 100%);
}
.score-distribution .bar.good {
  background: linear-gradient(135deg, #faad14 0%, #ffc53d 100%);
}
.score-distribution .bar.pass {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}
.score-distribution .bar.fail {
  background: linear-gradient(135deg, #ff4d4f 0%, #ff7875 100%);
}
.score-distribution .bar-label {
  font-size: 11px;
  color: #999;
  margin-top: 6px;
}
.score-distribution .bar-count {
  font-size: 13px;
  font-weight: 600;
  color: #333;
  margin-top: 3px;
}

/* 响应式 */
@media (max-width: 768px) {
  .classes-grid {
    grid-template-columns: 1fr;
  }
  .stats-grid {
    grid-template-columns: 1fr;
  }
  .class-stats-grid {
    grid-template-columns: 1fr;
  }
  .modal {
    width: 96%;
  }
  .homework-info {
    flex-direction: column;
    gap: 8px;
  }
  .statistics-section .section-header {
    flex-direction: column;
    gap: 16px;
    align-items: flex-start;
  }
  .class-selector {
    width: 100%;
  }
  .homework-stats {
    flex-wrap: wrap;
    gap: 12px;
  }
  .homework-stats .stat-item {
    flex: 1;
    min-width: 80px;
  }
  .score-distribution .distribution-bars {
    gap: 8px;
  }
}
</style>