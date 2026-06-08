<template>
  <div class="publish-objective-page">
    <header class="header">
      <div class="header-content">
        <h1>📝 发布客观题作业</h1>
        <button @click="goBack" class="back-btn">← 返回</button>
      </div>
    </header>

    <main class="main-content">
      <!-- 班级选择 -->
      <div class="section">
        <h2>选择班级</h2>
        <div class="class-selector">
          <button
              v-for="cls in classes"
              :key="cls.id"
              :class="['class-btn', { active: selectedClass?.id === cls.id }]"
              @click="selectedClass = cls"
          >
            {{ cls.name }}
          </button>
        </div>
      </div>

      <!-- 题目来源 -->
      <div class="section">
        <h2>题目来源</h2>
        <div class="source-tabs">
          <button 
              :class="['tab-btn', { active: sourceType === 'image' }]"
              @click="sourceType = 'image'"
          >
            📷 图片识别
          </button>
          <button 
              :class="['tab-btn', { active: sourceType === 'manual' }]"
              @click="sourceType = 'manual'"
          >
            ✏️ 手动录入
          </button>
        </div>

        <!-- 图片上传 -->
        <div v-if="sourceType === 'image'" class="image-upload">
          <input 
              type="file" 
              accept="image/*" 
              @change="handleImageUpload"
              class="file-input"
              id="imageUpload"
          />
          <label for="imageUpload" class="upload-label">
            <span v-if="!uploadedImage">📁 点击上传题目图片</span>
            <span v-else>📷 已上传图片</span>
          </label>
          
          <div v-if="uploadedImage" class="image-preview">
            <img :src="uploadedImage" alt="题目图片" />
          </div>

          <button 
              v-if="uploadedImage" 
              @click="generateQuestions" 
              class="primary-btn"
              :disabled="loading"
          >
            🤖 AI识别题目
          </button>
        </div>

        <!-- 手动录入 -->
        <div v-if="sourceType === 'manual'" class="manual-input">
          <div v-for="(q, index) in questions" :key="index" class="question-item">
            <div class="question-header">
              <span class="question-num">第 {{ index + 1 }} 题</span>
              <button @click="removeQuestion(index)" class="remove-btn">×</button>
            </div>
            <div class="form-group">
              <label>题目内容：</label>
              <textarea 
                  v-model="q.content" 
                  rows="2" 
                  placeholder="请输入题目内容"
              ></textarea>
            </div>
            <div class="form-group">
              <label>选项：</label>
              <div class="options-grid">
                <input v-model="q.options.A" placeholder="选项A" class="option-input" />
                <input v-model="q.options.B" placeholder="选项B" class="option-input" />
                <input v-model="q.options.C" placeholder="选项C" class="option-input" />
                <input v-model="q.options.D" placeholder="选项D" class="option-input" />
              </div>
            </div>
            <div class="form-group">
              <label>正确答案：</label>
              <select v-model="q.answer">
                <option value="">请选择</option>
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
                <option value="D">D</option>
              </select>
            </div>
          </div>

          <button @click="addQuestion" class="secondary-btn">+ 添加题目</button>
        </div>
      </div>

      <!-- AI识别结果 -->
      <div v-if="questions.length > 0" class="section">
        <h2>📋 题目预览</h2>
        <div class="questions-preview">
          <div v-for="(q, index) in questions" :key="index" class="question-card">
            <div class="q-header">
              <span class="q-num">{{ index + 1 }}.</span>
              <span class="q-answer">正确答案：{{ q.answer }}</span>
            </div>
            <p class="q-content">{{ q.content }}</p>
            <div class="q-options">
              <span :class="['option', { correct: q.answer === 'A' }]">A. {{ q.options.A }}</span>
              <span :class="['option', { correct: q.answer === 'B' }]">B. {{ q.options.B }}</span>
              <span :class="['option', { correct: q.answer === 'C' }]">C. {{ q.options.C }}</span>
              <span :class="['option', { correct: q.answer === 'D' }]">D. {{ q.options.D }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 发布设置 -->
      <div class="section">
        <h2>发布设置</h2>
        <div class="form-group">
          <label>作业标题：</label>
          <input v-model="homeworkTitle" placeholder="请输入作业标题" />
        </div>
        <div class="form-group">
          <label>满分：</label>
          <input type="number" v-model.number="fullScore" min="1" />
        </div>
        <div class="form-group">
          <label>截止时间：</label>
          <input type="datetime-local" v-model="deadline" />
        </div>
      </div>

      <!-- 发布按钮 -->
      <div class="section">
        <button 
            @click="publishHomework" 
            class="primary-btn"
            :disabled="!canPublish"
        >
          🚀 发布作业
        </button>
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

interface Question {
  content: string
  options: { A: string; B: string; C: string; D: string }
  answer: string
}

const classes = ref<any[]>([])
const selectedClass = ref<any>(null)
const sourceType = ref<'image' | 'manual'>('image')
const uploadedImage = ref('')
const questions = ref<Question[]>([])
const homeworkTitle = ref('')
const fullScore = ref(100)
const deadline = ref('')
const loading = ref(false)
const loadingText = ref('')

const user = ref<any>(null)

const canPublish = computed(() => {
  return selectedClass.value && 
         homeworkTitle.value.trim() && 
         questions.value.length > 0 && 
         questions.value.every(q => q.content && q.answer) &&
         fullScore.value > 0 &&
         deadline.value
})

onMounted(async () => {
  const userStr = localStorage.getItem('user') || sessionStorage.getItem('user')
  if (userStr) {
    user.value = JSON.parse(userStr)
    await loadClasses()
  }
})

async function loadClasses() {
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    const response = await axios.get(`http://localhost:3002/api/teachers/${user.value.id}/classes`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    if (response.data.success) {
      classes.value = response.data.classes
    }
  } catch (error) {
    console.error('加载班级失败:', error)
  }
}

function handleImageUpload(event: any) {
  const file = event.target.files[0]
  if (file) {
    const reader = new FileReader()
    reader.onload = (e) => {
      uploadedImage.value = e.target?.result as string
    }
    reader.readAsDataURL(file)
  }
}

async function generateQuestions() {
  if (!uploadedImage.value) return
  
  loading.value = true
  loadingText.value = 'AI正在识别题目...'
  
  try {
    const response = await axios.post('http://localhost:3001/api/grade', {
      imageData: uploadedImage.value,
      type: 'objective',
      prompt: '请分析以下选择题图片，提取每道题的题目内容、四个选项和正确答案。输出格式为JSON数组，每个元素包含content(题目内容)、options(包含A/B/C/D四个选项的对象)、answer(正确答案，单个字母)。'
    })
    
    if (response.data.success && response.data.feedback) {
      try {
        const parsed = JSON.parse(response.data.feedback)
        if (Array.isArray(parsed)) {
          questions.value = parsed.map((q: any) => ({
            content: q.content || '',
            options: {
              A: q.options?.A || '',
              B: q.options?.B || '',
              C: q.options?.C || '',
              D: q.options?.D || ''
            },
            answer: q.answer || ''
          }))
        }
      } catch {
        alert('AI返回格式有误，请手动编辑题目')
      }
    }
  } catch (error) {
    console.error('AI识别失败:', error)
    alert('AI识别失败，请手动录入题目')
  } finally {
    loading.value = false
  }
}

function addQuestion() {
  questions.value.push({
    content: '',
    options: { A: '', B: '', C: '', D: '' },
    answer: ''
  })
}

function removeQuestion(index: number) {
  questions.value.splice(index, 1)
}

async function publishHomework() {
  if (!canPublish.value) return
  
  loading.value = true
  loadingText.value = '正在发布作业...'
  
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    const response = await axios.post('http://localhost:3002/api/homeworks', {
      teacherId: user.value.id,
      teacherName: user.value.name,
      classId: selectedClass.value.id,
      className: selectedClass.value.name,
      title: homeworkTitle.value,
      content: JSON.stringify(questions.value),
      deadline: new Date(deadline.value).toISOString(),
      fullScore: fullScore.value,
      type: 'objective',
      questions: questions.value
    }, {
      headers: { Authorization: `Bearer ${token}` }
    })
    
    if (response.data.success) {
      alert('作业发布成功！')
      router.push('/teacher')
    }
  } catch (error) {
    console.error('发布失败:', error)
    alert('发布失败')
  } finally {
    loading.value = false
  }
}

function goBack() {
  router.push('/teacher')
}
</script>

<style scoped>
.publish-objective-page {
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
  max-width: 800px;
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

.main-content {
  max-width: 800px;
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

.class-selector {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 1rem;
}

.class-btn {
  padding: 10px 20px;
  border: 2px solid var(--md-primary);
  border-radius: 8px;
  background: white;
  color: var(--md-primary);
  cursor: pointer;
  transition: all 0.3s;
}

.class-btn.active, .class-btn:hover {
  background: var(--md-primary);
  color: white;
}

.source-tabs {
  display: flex;
  gap: 10px;
  margin-bottom: 1rem;
}

.tab-btn {
  padding: 10px 20px;
  border: 2px solid #ddd;
  border-radius: 8px;
  background: white;
  cursor: pointer;
  transition: all 0.3s;
}

.tab-btn.active {
  border-color: var(--md-primary);
  color: var(--md-primary);
}

.image-upload {
  text-align: center;
}

.file-input {
  display: none;
}

.upload-label {
  display: inline-block;
  padding: 2rem 4rem;
  border: 2px dashed var(--md-primary);
  border-radius: 12px;
  cursor: pointer;
  color: var(--md-primary);
  transition: all 0.3s;
}

.upload-label:hover {
  background: #f0f0ff;
}

.image-preview {
  margin-top: 1rem;
  max-width: 100%;
}

.image-preview img {
  max-width: 100%;
  border-radius: 8px;
}

.manual-input {
  margin-top: 1rem;
}

.question-item {
  border: 1px solid #eee;
  border-radius: 8px;
  padding: 1rem;
  margin-bottom: 1rem;
}

.question-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
}

.question-num {
  font-weight: bold;
  color: var(--md-primary);
}

.remove-btn {
  background: #dc3545;
  color: white;
  border: none;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  cursor: pointer;
}

.form-group {
  margin-bottom: 0.75rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.25rem;
  color: #555;
}

.form-group input, .form-group textarea, .form-group select {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #ddd;
  border-radius: 6px;
  box-sizing: border-box;
}

.options-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.option-input {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #ddd;
  border-radius: 6px;
}

.questions-preview {
  margin-top: 1rem;
}

.question-card {
  border: 1px solid #eee;
  border-radius: 8px;
  padding: 1rem;
  margin-bottom: 1rem;
}

.q-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
}

.q-num {
  font-weight: bold;
  color: var(--md-primary);
}

.q-answer {
  font-size: 0.9rem;
  color: #28a745;
  font-weight: bold;
}

.q-content {
  margin: 0 0 0.75rem 0;
  line-height: 1.5;
}

.q-options {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.option {
  padding: 0.5rem;
  background: #f8f9fa;
  border-radius: 4px;
}

.option.correct {
  background: #d4edda;
  color: #155724;
}

.primary-btn {
  width: 100%;
  padding: 1rem;
  background: var(--md-primary);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
}

.primary-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.primary-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.secondary-btn {
  padding: 0.75rem 1.5rem;
  background: #f8f9fa;
  border: 1px solid #ddd;
  border-radius: 8px;
  cursor: pointer;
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