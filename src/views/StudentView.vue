<template>
  <div class="student-view">
    <!-- 头部 -->
    <header class="header">
      <div class="header-content">
        <div class="header-left">
          <h1>学生端 - 智能作业批改系统</h1>
          <p class="subtitle">提交作业，查看反馈，提升水平</p>
        </div>

        <div class="header-right">
          <div class="user-menu" id="userMenu">
            <div class="user-info" @click="toggleUserMenu()">
              <div class="user-avatar"></div>
              <span class="user-name">{{ user?.name }}同学</span>
            </div>

            <div class="dropdown-menu" id="dropdownMenu">
              <div class="user-profile">
                <div class="profile-avatar"></div>
                <div class="profile-info">
                  <div class="profile-name">{{ user?.name }}</div>
                  <div class="profile-email">学号: {{ user?.studentId }}</div>
                </div>
              </div>
              <div class="dropdown-divider"></div>
              <a href="#" class="dropdown-item" @click="showProfile()">个人资料</a>
              <a href="#" class="dropdown-item" @click="showSettings()">系统设置</a>
              <div class="dropdown-divider"></div>
              <a href="#" class="dropdown-item" @click="logout()">退出登录</a>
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
          我的班级
        </button>
        <button
            @click="activeTab = 'homeworks'"
            :class="['nav-btn', { active: activeTab === 'homeworks' }]"
        >
          作业列表
        </button>
        <button
            @click="activeTab = 'submit'"
            :class="['nav-btn', { active: activeTab === 'submit' }]"
        >
          提交作业
        </button>
        <button
            @click="activeTab = 'history'"
            :class="['nav-btn', { active: activeTab === 'history' }]"
        >
          作业记录
        </button>
      </div>
    </nav>

    <!-- 主体内容 -->
    <main class="app-container">
      <div class="content-wrapper">
        <!-- 我的班级 -->
        <div v-if="activeTab === 'classes'" class="classes-section">
          <div class="section-header">
            <h2>我的班级</h2>
            <button @click="showJoinClass = true" class="create-btn">加入班级</button>
          </div>
          <div v-if="userClasses.length === 0" class="empty-state">
            <p>您还没有加入任何班级</p>
            <button @click="showJoinClass = true" class="create-btn">加入班级</button>
          </div>
          <div v-else class="classes-grid">
            <div v-for="classItem in userClasses" :key="classItem.id" class="class-card">
              <h3>{{ classItem.name }}</h3>
              <p>教师：{{ classItem.teacherName }}</p>
              <p>班级代码：{{ classItem.classCode }}</p>
              <p>班级人数：{{ classItem.students.length }}人</p>
              <div class="class-actions">
                <button @click="activeTab = 'submit'; submitData.classId = classItem.id" class="view-btn">去交作业</button>
                <button @click="viewClassStudents(classItem)" class="edit-btn">查看同学</button>
              </div>
            </div>
          </div>
        </div>

        <!-- 作业列表 -->
        <div v-if="activeTab === 'homeworks'" class="homeworks-section">
          <div class="section-header">
            <h2>老师布置的作业</h2>
          </div>

          <div v-if="userClasses.length === 0" class="empty-state">
            <p>请先加入班级后查看作业</p>
            <button @click="activeTab = 'classes'" class="create-btn">去加入班级</button>
          </div>

          <div v-else>
            <!-- 班级选择 -->
            <div class="class-selector">
              <label>选择班级：</label>
              <select v-model="selectedClassForHomeworks" @change="loadClassHomeworksForList">
                <option value="">所有班级</option>
                <option v-for="cls in userClasses" :key="cls.id" :value="cls.id">
                  {{ cls.name }}
                </option>
              </select>
            </div>

            <!-- 作业列表 -->
            <div v-if="filteredHomeworks.length > 0" class="homeworks-list">
              <div v-for="homework in filteredHomeworks" :key="homework.id" class="homework-card">
                <div class="homework-header">
                  <h3>{{ homework.title }}</h3>
                  <div class="homework-meta-right">
                    <span class="class-tag">{{ homework.className }}</span>
                    <span v-if="homework.type === 'objective'" class="type-badge objective">🎯 客观题</span>
                  </div>
                </div>

                <div v-if="homework.content && homework.type !== 'objective'" class="homework-content">
                  <strong>作业要求：</strong>
                  <p>{{ homework.content }}</p>
                </div>

                <div v-if="homework.type === 'objective'" class="objective-hint">
                  <p>📋 这是一道客观题作业，请点击下方按钮开始答题</p>
                </div>

                <div class="homework-info">
                  <span class="full-score">满分：{{ homework.fullScore }}分</span>
                  <span>类型：{{ formatHomeworkType(homework.type) }}</span>
                  <span class="publish-date">发布时间：{{ formatDate(homework.createdAt) }}</span>
                  <span v-if="homework.deadline" class="deadline">截止时间：{{ formatDate(homework.deadline) }}</span>
                </div>

                <div class="homework-actions">
                  <button 
                    v-if="homework.type === 'objective'"
                    @click="startObjectiveQuiz(homework)" 
                    class="submit-btn objective-btn"
                  >
                    🎯 开始答题
                  </button>
                  <button 
                    v-else
                    @click="goToSubmit(homework)" 
                    class="submit-btn"
                  >
                    去提交作业
                  </button>
                </div>
              </div>
            </div>

            <div v-else class="empty-state">
              <p>暂没有作业布置</p>
            </div>
          </div>
        </div>

        <!-- 提交作业 -->
        <div v-if="activeTab === 'submit'" class="submit-section">
          <div v-if="userClasses.length === 0" class="empty-state">
            <p>请先加入班级后再提交作业</p>
            <button @click="activeTab = 'classes'" class="create-btn">去加入班级</button>
          </div>
          <div v-else>
            <div class="section-header">
              <h2>提交新作业</h2>
            </div>
            <form @submit.prevent="submitHomework" class="submit-form card">
              <div class="form-group">
                <label>选择班级：</label>
                <select v-model="submitData.classId" class="form-control" required @change="loadClassHomeworks">
                  <option value="">请选择班级</option>
                  <option v-for="classItem in userClasses" :key="classItem.id" :value="classItem.id">
                    {{ classItem.name }} ({{ classItem.teacherName }})
                  </option>
                </select>
              </div>
              <div v-if="classHomeworks.length > 0" class="form-group">
                <label>选择作业（可选）：</label>
                <select v-model="submitData.homeworkId" class="form-control">
                  <option value="">自由提交（选择后可以查看教师发布的作业要求）</option>
                  <option v-for="hw in classHomeworks" :key="hw.id" :value="hw.id">
                    {{ hw.title }} - 满分{{ hw.fullScore }}分
                  </option>
                </select>
              </div>
              <div v-if="selectedHomework" class="homework-info card">
                <h4>{{ selectedHomework.title }}</h4>
                <div v-if="selectedHomework.content" class="homework-content">
                  <strong>作业要求：</strong>
                  <p>{{ selectedHomework.content }}</p>
                </div>
                <div class="homework-meta">
                  <span>满分：{{ selectedHomework.fullScore }}分</span>
                  <span v-if="selectedHomework.deadline">截止时间：{{ formatDate(selectedHomework.deadline) }}</span>
                </div>
              </div>
              <div class="form-group">
                <label>作文内容：</label>
                <textarea
                    v-model="submitData.essayContent"
                    class="form-control"
                    placeholder="在此输入您的作文内容..."
                    rows="15"
                ></textarea>
              </div>
              <div class="form-group">
                <label>或者上传图片：</label>
                <div class="file-upload-wrapper">
                  <input
                      type="file"
                      @change="handleFileUpload"
                      accept="image/*"
                      ref="fileInput"
                      id="file-input"
                  />
                  <label for="file-input" class="file-label">
                    <span>{{ fileName || '点击或拖拽上传图片' }}</span>
                  </label>
                  <p class="file-hint">支持 jpg、png 格式，最大 10MB</p>
                </div>
                
                <div v-if="essayImages.length > 0" class="uploaded-images">
                  <h4>已上传图片：</h4>
                  <div class="images-preview">
                    <div v-for="(img, index) in essayImages" :key="index" class="preview-item">
                      <img :src="img" :alt="`图片${index + 1}`" class="preview-img" />
                      <button class="remove-btn" @click="removeImage(index)">×</button>
                    </div>
                  </div>
                </div>
              </div>
              <div class="form-actions">
                <button type="submit" class="btn btn-primary btn-lg" :disabled="loading || (!submitData.essayContent && essayImages.length === 0)">
                  {{ loading ? '批改提交中...' : '提交并批改' }}
                </button>
                <button type="button" @click="clearForm" class="btn btn-secondary btn-lg">清空重填</button>
              </div>
            </form>
          </div>
        </div>

        <!-- 作业记录 -->
        <div v-if="activeTab === 'history'" class="history-section">
          <div class="section-header">
            <h2>我的作业记录</h2>
          </div>
          <div v-if="submissions.length === 0" class="empty-state">
            <p>暂无作业记录</p>
          </div>
          <div v-else class="submissions-list">
            <div
                v-for="submission in submissions"
                :key="submission.id"
                class="submission-card"
                :class="{ graded: submission.graded }"
            >
              <div class="submission-header">
                <div class="sub-info">
                  <h4>{{ submission.className }}</h4>
                  <span v-if="submission.homeworkTitle" class="homework-title">{{ submission.homeworkTitle }}</span>
                  <span v-if="isObjectiveSubmission(submission)" class="type-badge objective">🎯 客观题</span>
                  <span class="submit-time">{{ formatDate(submission.submittedAt) }}</span>
                </div>
                <div v-if="submission.graded" class="status-badge graded">已批改</div>
                <div v-else class="status-badge pending">待批改</div>
              </div>
              <div class="essay-preview">
                <div v-if="isObjectiveSubmission(submission)" class="objective-answers">
                  <div v-for="(answer, index) in getObjectiveAnswers(submission)" :key="index" class="answer-item">
                    <span class="answer-num">第{{ index + 1 }}题</span>
                    <span class="answer-value">{{ answer }}</span>
                  </div>
                </div>
                <div v-else class="essay-content-text">{{ submission.essayContent }}</div>
                <div v-if="submission.essayImages && submission.essayImages.length > 0" class="essay-images">
                  <h5>附件图片：</h5>
                  <div class="essay-images-grid">
                    <img 
                        v-for="(img, index) in (submission.essayImages || [])" 
                        :key="index" 
                        :src="img" 
                        :alt="`图片${index + 1}`" 
                        class="essay-image" 
                    />
                  </div>
                </div>
              </div>
              <div v-if="submission.aiScore && !submission.graded" class="ai-grade-container">
                <div class="grade-score">
                  <span class="label">AI 预批改分数</span>
                  <span class="value">{{ submission.aiScore }}分</span>
                </div>
                <div class="grade-feedback">
                  <strong>AI 评语：</strong>
                  <p>{{ submission.aiFeedback }}</p>
                </div>
              </div>
              <div v-if="submission.graded" class="grade-container">
                <div class="grade-score">
                  <span class="label">分数</span>
                  <span class="value">{{ submission.score }}</span>
                </div>
                <div class="grade-feedback">
                  <strong>教师评语：</strong>
                  <p>{{ submission.feedback }}</p>
                </div>
                <div class="grade-footer">
                  <span>批改时间：{{ formatDate(submission.gradedAt!) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- 加入班级模态框 -->
    <div v-if="showJoinClass" class="modal-overlay" @click="showJoinClass = false">
      <div class="modal" @click.stop>
        <div class="modal-header">
          <h3>加入新班级</h3>
          <button class="close-btn" @click="showJoinClass = false">&times;</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="joinClass" class="create-form">
            <div class="form-group">
              <label>班级代码：</label>
              <input
                  v-model="joinData.classCode"
                  class="form-control"
                  placeholder="请输入6位班级代码"
                  maxlength="6"
                  required
              />
            </div>
            <div class="form-group">
              <label>确认姓名：</label>
              <input
                  v-model="joinData.studentName"
                  class="form-control"
                  :placeholder="`请输入姓名：${user?.name}`"
                  required
              />
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="loading">加入</button>
              <button type="button" class="btn btn-secondary" @click="showJoinClass = false">取消</button>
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
            <label>学号</label>
            <input v-model="user!.studentId" class="form-control" disabled>
          </div>
          <div class="form-group">
            <label>姓名</label>
            <input v-model="user!.name" class="form-control" disabled>
          </div>
          <p class="hint">目前如需修改个人资料，请联系系统管理员。</p>
          <button class="btn btn-primary" @click="showProfileModal = false">确定</button>
        </div>
      </div>
    </div>

    <!-- 查看班级同学模态框 -->
    <div v-if="selectedClassForStudents" class="modal-overlay" @click="selectedClassForStudents = null">
      <div class="modal" @click.stop>
        <div class="modal-header">
          <h3>班级同学 - {{ selectedClassForStudents.name }}</h3>
          <button class="close-btn" @click="selectedClassForStudents = null">&times;</button>
        </div>
        <div class="modal-body">
          <div v-if="selectedClassForStudents.students.length === 0" class="empty-state">
            <p>该班级暂无其他同学</p>
          </div>
          <div v-else class="students-list">
            <div v-for="(student, index) in selectedClassForStudents.students" :key="index" class="student-item" :class="{ 'is-me': student.studentId === user?.studentId }">
              <div class="student-info">
                <div class="student-avatar">{{ (student.name || student.studentName).charAt(0) }}</div>
                <div>
                  <div class="student-name">
                    {{ student.name || student.studentName }}
                    <span v-if="student.studentId === user?.studentId" class="me-badge">我</span>
                  </div>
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
        <p>AI 批改中，请稍候...</p>
      </div>
    </div>

    <!-- 成功提示 -->
    <div v-if="successMessage" class="success-toast">{{ successMessage }}</div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'

axios.defaults.timeout = 15000

interface User {
  id: string
  name: string
  role: string
  studentId: string
  classes?: string[]
  password?: string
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
  essayImages?: string[]   // 【新增】图片数组，教师端会读取这个字段
  submittedAt: string
  graded: boolean
  score?: number
  feedback?: string
  gradedAt?: string
  aiScore?: number
  aiFeedback?: string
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

const router = useRouter()

const user = ref<User | null>(JSON.parse(localStorage.getItem('user') || 'null'))
const activeTab = ref('classes')
const userClasses = ref<ClassItem[]>([])
const submissions = ref<Submission[]>([])
const showJoinClass = ref(false)
const showProfileModal = ref(false)
const loading = ref(false)
const successMessage = ref('')
const fileName = ref('')
const selectedClassForStudents = ref<ClassItem | null>(null)

// 【新增】存储上传的图片数组（base64 格式）
const essayImages = ref<string[]>([])

// 【新增】作业相关
const classHomeworks = ref<Homework[]>([])
const allHomeworks = ref<Homework[]>([])
const selectedClassForHomeworks = ref('')

const submitData = reactive({
  classId: '',
  homeworkId: '',
  essayContent: '',
  imageData: null as string | null
})

// 计算当前选中的作业
const selectedHomework = computed(() => {
  if (!submitData.homeworkId) return null
  return classHomeworks.value.find(hw => hw.id === submitData.homeworkId)
})

// 过滤后的作业列表
const filteredHomeworks = computed(() => {
  if (!selectedClassForHomeworks.value) {
    return allHomeworks.value
  }
  return allHomeworks.value.filter(hw => hw.classId === selectedClassForHomeworks.value)
})

onMounted(async () => {
  if (!user.value || user.value.role !== 'student') {
    router.push('/login')
    return
  }
  await loadUserClasses()
  await loadAllHomeworks()
  loadSubmissions()
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})

const handleClickOutside = (event: Event) => {
  const userMenu = document.getElementById('userMenu')
  const dropdownMenu = document.getElementById('dropdownMenu')
  if (userMenu && !userMenu.contains(event.target as Node)) {
    if (dropdownMenu) dropdownMenu.classList.remove('show')
  }
}

const toggleUserMenu = () => {
  const menu = document.getElementById('dropdownMenu')
  if (menu) menu.classList.toggle('show')
}

const showProfile = () => {
  showProfileModal.value = true
  toggleUserMenu()
}

const showSettings = () => {
  alert('系统设置功能即将上线')
  toggleUserMenu()
}

const logout = () => {
  localStorage.removeItem('user')
  router.push('/login')
}

const loadUserClasses = async () => {
  if (!user.value) return
  try {
    const response = await axios.get(`http://localhost:3002/api/students/${user.value.studentId}/classes`)
    if (response.data.success) userClasses.value = response.data.classes
  } catch (error) {
    console.error('加载班级失败:', error)
  }
}

// 判断是否为客观题提交
const isObjectiveSubmission = (submission: any) => {
  // 客观题的essayContent是JSON数组格式，如["B", "A", "C"]
  if (!submission.essayContent) return false
  try {
    const content = JSON.parse(submission.essayContent)
    return Array.isArray(content)
  } catch {
    return false
  }
}

// 获取客观题答案数组
const getObjectiveAnswers = (submission: any) => {
  if (!submission.essayContent) return []
  try {
    const content = JSON.parse(submission.essayContent)
    return Array.isArray(content) ? content : []
  } catch {
    return []
  }
}

const loadSubmissions = async () => {
  if (!user.value) return
  try {
    const response = await axios.get(`http://localhost:3002/api/students/${user.value.studentId}/submissions`)
    if (response.data.success) submissions.value = response.data.submissions
  } catch (error) {
    console.error('加载作业记录失败:', error)
  }
}

const joinClass = async () => {
  if (!user.value) return
  
  loading.value = true
  try {
    const response = await axios.post('http://localhost:3002/api/classes/join', {
      classCode: joinData.classCode.toUpperCase(),
      studentId: user.value.studentId,
      studentName: joinData.studentName
    })
    
    if (!response.data || typeof response.data !== 'object') {
      throw new Error('无效的响应数据')
    }
    
    if (response.data.success) {
      showJoinClass.value = false
      joinData.classCode = ''
      joinData.studentName = ''
      await loadUserClasses()
      await loadAllHomeworks()
      successMessage.value = '成功加入班级！'
      setTimeout(() => successMessage.value = '', 3000)
    } else {
      alert(response.data.error || '操作失败')
    }
  } catch (error: any) {
    console.error('加入班级失败:', error)
    const errorMessage = error.response?.data?.error || 
                        error.message || 
                        '加入班级失败'
    alert(errorMessage)
  } finally {
    loading.value = false
  }
}

const viewClassStudents = (classItem: ClassItem) => {
  selectedClassForStudents.value = classItem
}

// 【新增】加载班级作业
const loadClassHomeworks = async () => {
  if (!submitData.classId) {
    classHomeworks.value = []
    return
  }
  try {
    const response = await axios.get(`http://localhost:3002/api/classes/${submitData.classId}/homeworks`)
    if (response.data.success) {
      classHomeworks.value = response.data.homeworks
    }
  } catch (error) {
    console.error('加载作业失败:', error)
  }
}

// 【新增】加载所有班级作业（作业列表页面用）
const loadAllHomeworks = async () => {
  if (!user.value) return
  try {
    const allHw: Homework[] = []
    // 遍历所有班级，获取每个班级的作业
    for (const cls of userClasses.value) {
      try {
        const response = await axios.get(`http://localhost:3002/api/classes/${cls.id}/homeworks`)
        if (response.data.success) {
          allHw.push(...response.data.homeworks)
        }
      } catch (e) {
        console.error(`获取班级 ${cls.name} 作业失败:`, e)
      }
    }
    allHomeworks.value = allHw.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
  } catch (error) {
    console.error('加载所有作业失败:', error)
  }
}

// 【新增】作业列表页面加载特定班级作业
const loadClassHomeworksForList = async () => {
  if (!selectedClassForHomeworks.value) {
    await loadAllHomeworks()
    return
  }
  try {
    const response = await axios.get(`http://localhost:3002/api/classes/${selectedClassForHomeworks.value}/homeworks`)
    if (response.data.success) {
      // 只更新该班级的作业
      allHomeworks.value = response.data.homeworks
    }
  } catch (error) {
    console.error('加载班级作业失败:', error)
  }
}

// 【新增】跳转到提交作业页面并预填作业
const goToSubmit = (homework: Homework) => {
  submitData.classId = homework.classId
  submitData.homeworkId = homework.id
  
  // 确保该班级被选中
  if (!userClasses.value.find(cls => cls.id === homework.classId)) {
    alert('您还没有加入该班级！')
    return
  }
  
  // 加载该班级的作业
  loadClassHomeworks()
  activeTab.value = 'submit'
}

const startObjectiveQuiz = (homework: Homework) => {
  // 确保该班级被选中
  if (!userClasses.value.find(cls => cls.id === homework.classId)) {
    alert('您还没有加入该班级！')
    return
  }
  
  // 跳转到客观题答题页面
  router.push(`/student/objective-quiz/${homework.id}`)
}

// 【新增】格式化作业类型
const formatHomeworkType = (type: string) => {
  switch (type) {
    case 'composition':
      return '作文'
    case 'subjective':
      return '主观题'
    case 'objective':
      return '客观题'
    default:
      return type
  }
}

// 【优化】文件上传 → 自动存入图片数组
const handleFileUpload = (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return

  const maxSize = 10 * 1024 * 1024
  if (file.size > maxSize) {
    alert('文件大小不能超过 10MB')
    return
  }

  fileName.value = file.name
  const reader = new FileReader()
  reader.onload = (e) => {
    const imgBase64 = e.target?.result as string
    submitData.imageData = imgBase64

    essayImages.value.push(imgBase64)
    console.log('图片已添加到数组，当前数量:', essayImages.value.length)
  }
  reader.readAsDataURL(file)
}

// 删除指定索引的图片
const removeImage = (index: number) => {
  essayImages.value.splice(index, 1)
  if (essayImages.value.length === 0) {
    fileName.value = ''
    submitData.imageData = null
  }
}

// ==============================================
// 【已修复】提交作业 + 携带图片数组
// ==============================================
const submitHomework = async () => {
  console.log('=========> 我被点击了！submitHomework 运行了！')
  if (!user.value) return
  
  if (!submitData.essayContent && essayImages.value.length === 0) {
    alert('请输入作文内容或上传图片')
    return
  }

  loading.value = true
  try {

    // 获取选中的作业信息
    const selectedHw = selectedHomework.value
    
    console.log('===== 学生端提交调试 =====')
    console.log('作文内容:', submitData.essayContent)
    console.log('imageData 是否存在:', !!submitData.imageData)
    console.log('imageData 长度:', submitData.imageData?.length)
    console.log('essayImages:', essayImages.value)
    console.log('essayImages 长度:', essayImages.value.length)
    console.log('选中的作业:', selectedHw)
    console.log('完整提交数据:', {
      studentId: user.value.studentId,
      essayContent: submitData.essayContent,
      imageData: submitData.imageData,
      essayImages: essayImages.value,
      homeworkId: selectedHw?.id,
      homeworkTitle: selectedHw?.title
    })
    // 1. AI 批改（携带图片）
    const gradeRes = await axios.post('http://localhost:3001/api/grade', {
      essay: submitData.essayContent,
      essayImages: essayImages.value,
      type: selectedHw?.type || 'composition'
    })

    if (!gradeRes.data.success) {
      throw new Error('AI 批改失败')
    }

    const aiResult = gradeRes.data

    // 2. 提交作业 + 【携带预批改分数 + 作业ID】
    await axios.post('http://localhost:3002/api/submit', {
      studentId: user.value.studentId,
      studentName: user.value.name,
      classId: submitData.classId,
      homeworkId: selectedHw?.id,
      homeworkTitle: selectedHw?.title,
      essayContent: submitData.essayContent,
      imageData: submitData.imageData,
      essayImages: essayImages.value,
      aiScore: aiResult.score.total,
      aiFeedback: aiResult.feedback
    })
    console.log('✅ 提交成功！预批改分数已发送！')

    clearForm()
    await loadSubmissions()
    successMessage.value = `✅ 提交成功！AI 预批改分数：${aiResult.score.total}分，等待教师最终批改！`
    setTimeout(() => successMessage.value = '', 5000)
    activeTab.value = 'history'
  } catch (error: any) {
    console.error(error)
    alert('提交失败：' + (error.message || '服务器错误'))
  } finally {
    loading.value = false
  }
}

const clearForm = () => {
  submitData.classId = ''
  submitData.homeworkId = ''
  submitData.essayContent = ''
  submitData.imageData = null
  fileName.value = ''
  essayImages.value = []   // 清空图片数组
  classHomeworks.value = []
  const fileInput = document.getElementById('file-input') as HTMLInputElement
  if (fileInput) fileInput.value = ''
}

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleString('zh-CN')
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
.student-view {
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

/* 头部：严格全屏，无左右留白 */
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
  display: block;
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

/* 导航：严格全屏 */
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
}
.nav-btn.active {
  color: #667eea;
  border-bottom-color: #667eea;
}
.nav-btn:hover {
  color: #667eea;
  background: #f8fafc;
}

/* 内容容器 */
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
}
.create-btn:hover {
  background: #218838;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(40, 167, 69, 0.15);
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

/* 提交表单 */
.submit-form {
  background: white;
  padding: 3rem;
  border-radius: 18px;
  box-shadow: 0 4px 15px rgba(0,0,0,0.05);
  max-width: 1000px;
  margin: 0 auto;
}
.form-group {
  margin-bottom: 2rem;
}
.form-group label {
  display: block;
  margin-bottom: 12px;
  font-weight: 600;
  color: #333;
  font-size: 16px;
}
.form-control {
  width: 100%;
  padding: 16px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  font-size: 16px;
  transition: all 0.3s;
  background: #fcfcfc;
  box-sizing: border-box;
}
.form-control:focus {
  outline: none;
  border-color: #667eea;
  background: white;
  box-shadow: 0 0 0 4px rgba(102, 126, 234, 0.1);
}
.file-upload-wrapper {
  border: 2px dashed #cbd5e0;
  padding: 45px;
  text-align: center;
  border-radius: 14px;
  background: #f8fafc;
  transition: all 0.3s;
}
.file-upload-wrapper:hover {
  border-color: #667eea;
  background: #f1f5f9;
}

/* 上传图片预览 */
.uploaded-images {
  margin-top: 16px;
}

.uploaded-images h4 {
  margin: 0 0 12px 0;
  font-size: 15px;
  color: #333;
}

.images-preview {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.preview-item {
  position: relative;
  width: 120px;
  height: 150px;
}

.preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 8px;
  border: 2px solid #e2e8f0;
}

.remove-btn {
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
  transition: background 0.2s;
}

.remove-btn:hover {
  background: #c82333;
}

/* 作业记录 */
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
}
.submission-card.graded {
  border-left-color: #28a745;
}
.sub-info h4 {
  font-size: 22px;
  margin-bottom: 8px;
  color: #333;
}
.essay-preview {
  background: #f8fafc;
  padding: 28px;
  border-radius: 14px;
  margin: 22px 0;
  border: 1px solid #edf2f7;
}
.essay-content-text {
  font-size: 16px;
  line-height: 1.8;
  color: #2d3748;
  white-space: pre-wrap;
}

.objective-answers {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.answer-item {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #f0f0ff;
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid #e0e0ff;
}

.answer-num {
  font-size: 13px;
  color: #666;
}

.answer-value {
  font-size: 14px;
  font-weight: 600;
  color: #667eea;
}

.essay-images {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px dashed #e2e8f0;
}

.essay-images h5 {
  margin: 0 0 10px 0;
  font-size: 14px;
  color: #666;
}

.essay-images-grid {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.essay-image {
  width: 100px;
  height: 120px;
  object-fit: cover;
  border-radius: 6px;
  border: 1px solid #e2e8f0;
}

.grade-container {
  margin-top: 25px;
  padding: 28px;
  border-radius: 14px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}

.ai-grade-container {
  margin-top: 25px;
  padding: 28px;
  border-radius: 14px;
  background: #fef9e7;
  border: 1px solid #f0e6a8;
}

.homework-info {
  background: #f0f4ff;
  border: 1px solid #c7d2fe;
  padding: 20px;
  margin-bottom: 20px;
}

.homework-info h4 {
  margin: 0 0 12px 0;
  color: #3730a3;
  font-size: 18px;
}

.homework-content {
  margin-bottom: 12px;
}

.homework-content strong {
  display: block;
  margin-bottom: 6px;
  color: #4c1d95;
}

.homework-content p {
  margin: 0;
  color: #444;
  line-height: 1.6;
}

.homework-meta {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
  font-size: 14px;
  color: #666;
}

.grade-score .value {
  font-size: 34px;
  font-weight: bold;
  color: #667eea;
}
.grade-feedback {
  font-size: 16px;
  margin-top: 15px;
  line-height: 1.7;
}
.status-badge {
  padding: 6px 14px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 600;
}
.status-badge.pending {
  background: #fff3e0;
  color: #ff9800;
}
.homework-title {
  background: #e0e7ff;
  color: #4338ca;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 13px;
  margin-top: 4px;
  display: inline-block;
}
.status-badge.graded {
  background: #e8f5e9;
  color: #28a745;
}

/* 作业列表页面样式 */
.homeworks-section {
  padding: 0;
}

.class-selector {
  margin-bottom: 24px;
  padding: 16px 20px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.05);
}

.class-selector label {
  font-size: 15px;
  font-weight: 500;
  color: #333;
  margin-right: 12px;
}

.class-selector select {
  padding: 10px 16px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 14px;
  min-width: 200px;
  cursor: pointer;
}

.homeworks-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.homework-card {
  background: white;
  padding: 28px;
  border-radius: 16px;
  box-shadow: 0 4px 16px rgba(0,0,0,0.06);
  border: 1px solid #eef0f2;
  transition: all 0.3s;
}

.homework-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0,0,0,0.1);
}

.homework-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 18px;
}

.homework-header h3 {
  margin: 0;
  font-size: 22px;
  color: #333;
}

.class-tag {
  background: #f0f4ff;
  color: #667eea;
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 500;
}

.homework-content {
  margin-bottom: 20px;
  padding: 16px;
  background: #f8fafc;
  border-radius: 10px;
}

.homework-content strong {
  display: block;
  margin-bottom: 10px;
  color: #333;
  font-size: 15px;
}

.homework-content p {
  margin: 0;
  color: #555;
  line-height: 1.7;
}

.homework-info {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  margin-bottom: 20px;
  color: #666;
  font-size: 14px;
}

.homework-info span {
  display: flex;
  align-items: center;
  gap: 6px;
}

.full-score {
  color: #faad14;
  font-weight: 600;
}

.publish-date {
  color: #999;
}

.deadline {
  color: #e74c3c;
  font-weight: 600;
}

.homework-actions {
  display: flex;
  justify-content: flex-end;
  padding-top: 16px;
  border-top: 1px solid #eef0f2;
}

.submit-btn {
  padding: 12px 28px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.submit-btn:hover {
  background: #5a67d8;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102,126,234,0.3);
}

.submit-btn.objective-btn {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
}

.submit-btn.objective-btn:hover {
  background: linear-gradient(135deg, #0e8a7e 0%, #2fda6e 100%);
  box-shadow: 0 4px 12px rgba(17, 153, 142, 0.4);
}

.type-badge {
  font-size: 0.75rem;
  padding: 2px 8px;
  border-radius: 4px;
  margin-left: 6px;
}

.type-badge.objective {
  background: #d4edda;
  color: #155724;
}

.objective-hint {
  padding: 0.75rem;
  background: #f8fff9;
  border-radius: 8px;
  margin-bottom: 0.75rem;
  border-left: 3px solid #28a745;
}

.objective-hint p {
  margin: 0;
  color: #155724;
}


/* 空状态 */
.empty-state {
  background: white;
  padding: 6rem 2rem;
  border-radius: 20px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.05);
  text-align: center;
}

/* 按钮 */
.btn-lg {
  padding: 16px 40px;
  font-size: 17px;
  border-radius: 12px;
}
.btn-primary {
  background: #667eea;
  color: white;
  border: none;
  transition: all 0.3s;
}
.btn-primary:hover {
  background: #5a67d8;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.2);
}
.btn-secondary {
  background: #f1f5f9;
  color: #475569;
  border: none;
  transition: all 0.3s;
}
.btn-secondary:hover {
  background: #e2e8f0;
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
.form-actions {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
  margin-top: 1.5rem;
}

/* 加载 & 提示 */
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
.success-toast {
  position: fixed;
  bottom: 30px;
  right: 30px;
  background: #28a745;
  color: white;
  padding: 16px 28px;
  border-radius: 12px;
  box-shadow: 0 8px 20px rgba(40, 167, 69, 0.2);
  z-index: 1000;
  font-size: 16px;
  font-weight: 500;
}

/* 响应式 */
@media (max-width: 768px) {
  .header-content,
  .nav-content,
  .content-wrapper {
    padding: 0 15px;
  }
  .classes-grid {
    grid-template-columns: 1fr;
  }
  .submit-form {
    padding: 1.8rem;
  }
  .modal {
    width: 96%;
  }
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
  transition: all 0.3s;
}
.student-item.is-me {
  background: #f0f4ff;
  border-color: #c7d2fe;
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
  display: flex;
  align-items: center;
  gap: 8px;
}
.me-badge {
  background: #28a745;
  color: white;
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 10px;
  font-weight: 500;
}
.student-id {
  font-size: 14px;
  color: #666;
}
</style>