<template>
  <div class="register-page">
    <div class="left-section">
      <div class="brand-content">
        <div class="logo">📚</div>
        <h1 class="brand-title">智能作业批改系统</h1>
        <p class="brand-subtitle">AI驱动的作业批改解决方案</p>
      </div>
    </div>
    <div class="right-section">
      <div class="register-container">
        <div class="register-header">
          <h2>用户注册</h2>
          <p>创建您的账号开始使用</p>
        </div>

        <div class="role-selector">
          <button 
            class="role-btn" 
            :class="{ active: formData.role === 'student' }"
            @click="formData.role = 'student'"
          >
            <span class="role-icon">👨‍🎓</span>
            <span class="role-title">学生</span>
            <span class="role-desc">提交作业查看评分</span>
          </button>
          <button 
            class="role-btn" 
            :class="{ active: formData.role === 'teacher' }"
            @click="formData.role = 'teacher'"
          >
            <span class="role-icon">👨‍🏫</span>
            <span class="role-title">教师</span>
            <span class="role-desc">发布作业批改作业</span>
          </button>
        </div>

        <div class="form-fields">
          <div class="input-group">
            <label>姓名</label>
            <div class="input-wrapper">
              <input 
                type="text" 
                v-model="formData.name" 
                placeholder="请输入姓名"
              />
            </div>
          </div>

          <div v-if="formData.role === 'student'" class="input-group">
            <label>学号</label>
            <div class="input-wrapper">
              <input 
                type="text" 
                v-model="formData.studentId" 
                placeholder="请输入学号"
              />
            </div>
          </div>

          <div class="input-group">
            <label>用户名</label>
            <div class="input-wrapper">
              <input 
                type="text" 
                v-model="formData.username" 
                placeholder="请输入用户名"
              />
            </div>
          </div>

          <div class="input-group">
            <label>密码</label>
            <div class="input-wrapper">
              <input 
                type="password" 
                v-model="formData.password" 
                placeholder="请输入密码"
              />
            </div>
          </div>

          <div class="input-group">
            <label>确认密码</label>
            <div class="input-wrapper">
              <input 
                type="password" 
                v-model="formData.confirmPassword" 
                placeholder="请再次输入密码"
              />
            </div>
          </div>
        </div>

        <button 
          class="register-btn" 
          :disabled="!isFormValid"
          @click="handleRegister"
        >
          注册
        </button>

        <div v-if="errorMessage" class="error-message">{{ errorMessage }}</div>
        <div v-if="successMessage" class="success-message">{{ successMessage }}</div>

        <div class="login-link-section">
          <p>已有账号？<router-link to="/login" class="login-link">立即登录</router-link></p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>import { reactive, computed, ref } from 'vue';
import axios from 'axios';
import { useRouter } from 'vue-router';
const router = useRouter();
const formData = reactive({
 name: '',
 studentId: '',
 username: '',
 password: '',
 confirmPassword: '',
 role: 'student'
});
const errorMessage = ref('');
const successMessage = ref('');
const isFormValid = computed(() => {
 if (!formData.name || !formData.username || !formData.password)
 return false;
 if (formData.role === 'student' && !formData.studentId)
 return false;
 if (formData.password !== formData.confirmPassword)
 return false;
 return true;
});
const handleRegister = async () => {
 errorMessage.value = '';
 successMessage.value = '';
 if (!isFormValid.value) {
 errorMessage.value = '请填写完整信息';
 return;
 }
 try {
 const response = await axios.post('http://localhost:3002/api/register', {
 name: formData.name,
 studentId: formData.studentId,
 username: formData.username,
 password: formData.password,
 role: formData.role
 });
 if (response.data.success) {
 successMessage.value = '注册成功！即将跳转到登录页...';
 setTimeout(() => {
 router.push('/login');
 }, 2000);
 }
 }
 catch (error) {
 errorMessage.value = error.response?.data?.error || '注册失败';
 }
};
</script>

<style scoped>
.register-page {
  width: 100vw;
  height: 100vh;
  display: flex;
  overflow: hidden;
  position: fixed;
  top: 0;
  left: 0;
}

.left-section {
  flex: 1;
  background: linear-gradient(135deg, var(--md-primary) 0%, var(--md-primary-dark) 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  box-shadow: 4px 0 30px rgba(0,0,0,0.25);
  position: relative;
  overflow: hidden;
}
.left-section::before {
  content: '';
  position: absolute;
  width: 500px;
  height: 500px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%);
  top: -100px;
  right: -120px;
}
.left-section::after {
  content: '';
  position: absolute;
  width: 350px;
  height: 350px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 70%);
  bottom: -80px;
  left: -60px;
}

.brand-content {
  text-align: center;
  position: relative;
  z-index: 1;
  animation: brandFadeIn 0.8s ease-out;
}
@keyframes brandFadeIn {
  from { opacity: 0; transform: translateY(30px); }
  to { opacity: 1; transform: translateY(0); }
}

.logo {
  font-size: 64px;
  margin-bottom: 28px;
  filter: drop-shadow(0 8px 16px rgba(0,0,0,0.35));
  animation: logoFloat 3s ease-in-out infinite;
}
@keyframes logoFloat {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-8px); }
}

.brand-title {
  font-size: 38px;
  font-weight: 600;
  margin-bottom: 14px;
  letter-spacing: 1px;
  text-shadow: 0 2px 8px rgba(0,0,0,0.3);
}

.brand-subtitle {
  font-size: 18px;
  opacity: 0.9;
  font-weight: 300;
  letter-spacing: 2px;
}

.right-section {
  flex: 1;
  background: var(--md-surface);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
}

.register-container {
  width: 100%;
  max-width: 460px;
  animation: containerSlideIn 0.6s ease-out;
}
@keyframes containerSlideIn {
  from { opacity: 0; transform: translateX(20px); }
  to { opacity: 1; transform: translateX(0); }
}

.register-header {
  text-align: center;
  margin-bottom: 40px;
}

.register-header h2 {
  font-size: 32px;
  font-weight: 500;
  color: var(--md-on-surface);
  margin-bottom: 8px;
}

.register-header p {
  color: var(--md-text-secondary);
  font-size: 16px;
}

.role-selector {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 35px;
}

.role-btn {
  padding: 24px 16px;
  border: 1px solid var(--color-border);
  border-radius: var(--md-radius-large);
  background: var(--md-surface);
  cursor: pointer;
  text-align: center;
  transition: all var(--md-transition-normal);
}

.role-btn:hover {
  box-shadow: var(--md-shadow-2);
}

.role-btn.active {
  border-color: var(--md-primary);
  background: rgba(26,115,232, 0.08);
}

.role-icon {
  font-size: 36px;
  margin-bottom: 10px;
}

.role-title {
  font-weight: 500;
  font-size: 17px;
  color: var(--md-on-surface);
  display: block;
}

.role-desc {
  font-size: 13px;
  color: var(--md-text-secondary);
  display: block;
  margin-top: 4px;
}

.form-fields {
  display: flex;
  flex-direction: column;
  gap: 24px;
  margin-bottom: 32px;
}

.input-group label {
  font-weight: 500;
  color: var(--md-on-surface);
  font-size: 14px;
  margin-bottom: 8px;
  display: block;
}

.input-wrapper {
  position: relative;
}

.input-wrapper input {
  width: 100%;
  padding: 16px 18px;
  border: 1px solid var(--color-border);
  border-radius: var(--md-radius-medium);
  font-size: 16px;
  background: var(--md-surface);
  transition: all var(--md-transition-fast);
}

.input-wrapper input:focus {
  outline: none;
  border-color: var(--md-primary);
  border-width: 2px;
}

.register-btn {
  width: 100%;
  padding: 18px;
  background: linear-gradient(135deg, var(--md-primary) 0%, var(--md-primary-dark) 100%);
  color: white;
  border: none;
  border-radius: var(--md-radius-medium);
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: all var(--md-transition-normal);
}

.register-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: var(--md-shadow-3);
}

.register-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.error-message {
  color: var(--md-error);
  text-align: center;
  font-size: 14px;
  margin-top: 12px;
  padding: 12px;
  background: rgba(179, 38, 30, 0.08);
  border-radius: var(--md-radius-small);
}

.success-message {
  color: var(--md-success);
  text-align: center;
  font-size: 14px;
  margin-top: 12px;
  padding: 12px;
  background: rgba(46, 125, 50, 0.08);
  border-radius: var(--md-radius-small);
}

.login-link-section {
  text-align: center;
  margin: 24px 0;
  padding-top: 24px;
  border-top: 1px solid var(--color-border);
}

.login-link {
  color: var(--md-primary);
  font-weight: 500;
  text-decoration: none;
}

.login-link:hover {
  text-decoration: underline;
}

@media (max-width: 900px) {
  .register-page {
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