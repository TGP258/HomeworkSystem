<template>
  <div class="admin-login">
    <div class="login-container">
      <div class="login-header">
        <h1>🔐 管理员登录</h1>
        <p>作业批改系统 - 管理员后台</p>
      </div>
      
      <form @submit.prevent="login">
        <div class="form-group">
          <label for="username">用户名</label>
          <input 
            type="text" 
            id="username" 
            v-model="form.username" 
            placeholder="请输入管理员用户名"
            required
          />
        </div>
        
        <div class="form-group">
          <label for="password">密码</label>
          <input 
            type="password" 
            id="password" 
            v-model="form.password" 
            placeholder="请输入管理员密码"
            required
          />
        </div>
        
        <button type="submit" :disabled="loading" class="login-btn">
          <span v-if="loading">登录中...</span>
          <span v-else>登 录</span>
        </button>
        
        <p v-if="error" class="error">{{ error }}</p>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'

const router = useRouter()

const form = reactive({
  username: '',
  password: ''
})

const loading = ref(false)
const error = ref('')

async function login() {
  loading.value = true
  error.value = ''
  
  try {
    const response = await axios.post('http://localhost:3002/api/admin/login', {
      username: form.username,
      password: form.password
    })
    
    if (response.data.success) {
      localStorage.setItem('admin', JSON.stringify(response.data.admin))
      localStorage.setItem('token', response.data.token)
      router.push('/admin')
    } else {
      error.value = response.data.message || '登录失败'
    }
  } catch (err: any) {
    error.value = err.response?.data?.message || '登录失败，请重试'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.admin-login {
  width: 100vw;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  position: fixed;
  top: 0;
  left: 0;
  background: linear-gradient(135deg, #f0f0f5 0%, var(--color-background) 50%, #e8ecf1 100%);
}

.login-container {
  background: var(--md-surface);
  border-radius: 24px;
  padding: 48px 40px;
  width: 100%;
  max-width: 440px;
  box-shadow: var(--md-shadow-5);
  animation: loginSlide 0.5s ease-out;
}
@keyframes loginSlide {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.login-header {
  text-align: center;
  margin-bottom: 36px;
}
.login-header h1 {
  margin: 0 0 10px 0;
  color: var(--md-on-surface);
  font-size: 26px;
  font-weight: 600;
}
.login-header p {
  margin: 0;
  color: var(--md-text-secondary);
  font-size: 15px;
}

.form-group { margin-bottom: 24px; }
.form-group label {
  display: block;
  margin-bottom: 8px;
  color: var(--md-on-surface);
  font-weight: 500;
  font-size: 14px;
}
.form-group input {
  width: 100%;
  padding: 14px 16px;
  border: 2px solid var(--color-border);
  border-radius: 12px;
  font-size: 15px;
  background: var(--md-surface);
  color: var(--md-on-surface);
  transition: border 0.2s, box-shadow 0.2s;
  box-sizing: border-box;
}
.form-group input:focus {
  outline: none;
  border-color: var(--md-primary);
  box-shadow: 0 0 0 3px rgba(26,115,232,0.1);
}
.form-group input::placeholder { color: var(--md-text-secondary); }

.login-btn {
  width: 100%;
  padding: 15px;
  background: linear-gradient(135deg, var(--md-primary) 0%, var(--md-primary-dark) 100%);
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.25s ease;
  box-shadow: 0 4px 14px rgba(26,115,232,0.3);
  margin-top: 8px;
}
.login-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(26,115,232,0.4); }
.login-btn:disabled { opacity: 0.6; cursor: not-allowed; }

.error {
  color: var(--md-error);
  text-align: center;
  margin-top: 18px;
  font-size: 14px;
  padding: 10px 16px;
  background: rgba(179,38,30,0.06);
  border-radius: 8px;
  border: 1px solid rgba(179,38,30,0.15);
}
</style>