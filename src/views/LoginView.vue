<template>
  <div class="login-page">
    <!-- 左侧品牌区域 -->
    <div class="left-section">
      <div class="brand-content">
        <div class="logo">
          <svg width="80" height="80" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="#fff" />
            <path d="M2 17L12 22L22 17" stroke="#fff" stroke-width="2" />
            <path d="M2 12L12 17L22 12" stroke="#fff" stroke-width="2" />
          </svg>
        </div>
        <h1 class="brand-title">智能作业批改系统</h1>
        <p class="brand-subtitle">让批改作业变得简单而高效</p>
      </div>
    </div>

    <!-- 右侧登录区域 -->
    <div class="right-section">
      <div class="login-container">
        <div class="login-header">
          <h2>欢迎登录</h2>
          <p>请选择您的身份并登录系统</p>
        </div>

        <form @submit.prevent="handleLogin" class="login-form">
          <div class="role-selector">
            <button type="button" :class="['role-btn', { active: formData.role === 'student' }]" @click="formData.role = 'student'">
              <div class="role-icon">👨‍🎓</div>
              <div class="role-text">
                <span class="role-title">学生</span>
                <span class="role-desc">提交作业</span>
              </div>
            </button>
            <button type="button" :class="['role-btn', { active: formData.role === 'teacher' }]" @click="formData.role = 'teacher'">
              <div class="role-icon">👨‍🏫</div>
              <div class="role-text">
                <span class="role-title">教师</span>
                <span class="role-desc">批改作业</span>
              </div>
            </button>
          </div>

          <div class="form-fields">
            <div v-if="formData.role === 'student'" class="input-group">
              <label for="studentId">学号</label>
              <div class="input-wrapper">
                <input v-model="formData.studentId" type="text" id="studentId" placeholder="请输入您的学号" required />
              </div>
            </div>

            <div v-else class="input-group">
              <label for="username">账号</label>
              <div class="input-wrapper">
                <input v-model="formData.username" type="text" id="username" placeholder="请输入您的账号" required />
              </div>
            </div>

            <div class="input-group">
              <label for="password">密码</label>
              <div class="input-wrapper">
                <input v-model="formData.password" :type="showPassword ? 'text' : 'password'" id="password" placeholder="请输入密码" required />
                <button type="button" class="pwd-btn" @click="showPassword = !showPassword">
                  {{ showPassword ? '🙈' : '👁️' }}
                </button>
              </div>
            </div>
          </div>

          <button type="submit" :disabled="loading" class="login-btn">
            {{ loading ? '登录中...' : '登录系统' }}
          </button>
        </form>

        <div v-if="formData.role === 'student'" class="register-section">
          <p>还没有账号？<router-link to="/register" class="register-link">立即注册</router-link></p>
        </div>

        <div v-if="error" class="error-message">{{ error }}</div>

        <div class="footer-info">
          <p>© 2024 智能作业批改系统 | 为教育而生</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'

const router = useRouter()
const formData = reactive({ role: 'student', studentId: '', name: '', password: '' })
const loading = ref(false)
const error = ref('')
const showPassword = ref(false)

const handleLogin = async () => {
  loading.value = true
  error.value = ''
  try {
    const res = await axios.post('http://localhost:3002/api/login', formData)
    if (res.data.success) {
      localStorage.setItem('user', JSON.stringify(res.data.user))
      router.push(formData.role === 'teacher' ? '/teacher' : '/student')
    }
  } catch (err) {
    error.value = err.response?.data?.error || '登录失败'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
/* 核心：全屏铺满，无任何留白、滚动条、偏移 */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

.login-page {
  width: 100vw;
  height: 100vh;
  display: flex;
  overflow: hidden;
  position: fixed;
  top: 0;
  left: 0;
}

/* 左侧：渐变背景 占50%宽度 */
.left-section {
  flex: 1;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
}

.brand-content {
  text-align: center;
}

.logo {
  margin-bottom: 24px;
}

.brand-title {
  font-size: 36px;
  font-weight: 800;
  margin-bottom: 12px;
}

.brand-subtitle {
  font-size: 18px;
  opacity: 0.95;
}

/* 右侧：登录区域 占50%宽度 */
.right-section {
  flex: 1;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
}

.login-container {
  width: 100%;
  max-width: 460px;
}

.login-header {
  text-align: center;
  margin-bottom: 40px;
}

.login-header h2 {
  font-size: 32px;
  font-weight: 800;
  color: #1a202c;
  margin-bottom: 8px;
}

.login-header p {
  color: #64748b;
  font-size: 16px;
}

/* 角色选择 */
.role-selector {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 35px;
}

.role-btn {
  padding: 24px 16px;
  border: 2px solid #f1f5f9;
  border-radius: 16px;
  background: #fff;
  cursor: pointer;
  text-align: center;
  transition: 0.3s;
}

.role-btn.active {
  border-color: #667eea;
  background: #f8faff;
}

.role-icon {
  font-size: 36px;
  margin-bottom: 10px;
}

.role-title {
  font-weight: 700;
  font-size: 17px;
  color: #1e293b;
}

.role-desc {
  font-size: 13px;
  color: #64748b;
}

/* 表单 */
.form-fields {
  display: flex;
  flex-direction: column;
  gap: 24px;
  margin-bottom: 32px;
}

.input-group label {
  font-weight: 700;
  color: #334155;
  font-size: 15px;
  margin-bottom: 8px;
  display: block;
}

.input-wrapper {
  position: relative;
}

.input-wrapper input {
  width: 100%;
  padding: 16px 18px;
  border: 2px solid #e2e8f0;
  border-radius: 12px;
  font-size: 16px;
  background: #f8fafc;
}

.input-wrapper input:focus {
  outline: none;
  border-color: #667eea;
  background: #fff;
}

.pwd-btn {
  position: absolute;
  right: 16px;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  font-size: 16px;
  cursor: pointer;
}

/* 登录按钮 */
.login-btn {
  width: 100%;
  padding: 18px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 17px;
  font-weight: 700;
  cursor: pointer;
}

.login-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

/* 底部 */
.register-section {
  text-align: center;
  margin: 24px 0;
  padding-top: 24px;
  border-top: 1px solid #f1f5f9;
}

.register-link {
  color: #667eea;
  font-weight: 600;
  text-decoration: none;
}

.error-message {
  color: #e53e3e;
  text-align: center;
  font-size: 14px;
  margin-top: 12px;
}

.footer-info {
  text-align: center;
  margin-top: 32px;
  color: #94a3b8;
  font-size: 13px;
}

/* 手机自适应：自动变成上下布局，依然全屏 */
@media (max-width: 900px) {
  .login-page {
    flex-direction: column;
  }
  .left-section {
    height: 26vh;
    padding: 20px;
  }
  .right-section {
    height: 74vh;
    overflow-y: auto;
  }
  .brand-title {
    font-size: 26px;
  }
}
</style>