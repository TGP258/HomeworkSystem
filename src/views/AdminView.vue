<template>
  <div class="admin-container">
    <aside class="admin-sidebar">
      <div class="sidebar-header">
        <h1>🎓 管理员控制台</h1>
        <p>作业批改系统管理后台</p>
      </div>
      <nav class="admin-nav">
        <button 
          v-for="tab in tabs" 
          :key="tab.id"
          @click="activeTab = tab.id"
          :class="['nav-btn', { active: activeTab === tab.id }]"
        >
          <span class="nav-icon">{{ tab.icon }}</span>
          <span class="nav-text">{{ tab.name }}</span>
        </button>
      </nav>
      <div class="sidebar-footer">
        <button @click="logout" class="logout-btn">退出登录</button>
      </div>
    </aside>

    <main class="admin-main">
      <!-- 学生管理 -->
      <div v-if="activeTab === 'students'" class="section">
        <div class="section-header">
          <h2>👨‍🎓 学生管理</h2>
          <button @click="showAddStudent = true" class="add-btn">+ 添加学生</button>
        </div>
        <div class="search-bar">
          <input 
            type="text" 
            v-model="studentSearch" 
            placeholder="搜索学生姓名或学号..."
            class="search-input"
          />
        </div>
        <table class="data-table">
          <thead>
            <tr>
              <th>学号</th>
              <th>姓名</th>
              <th>所属班级</th>
              <th>账号</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="student in filteredStudents" :key="student.id">
              <td>{{ student.studentId }}</td>
              <td>{{ student.name }}</td>
              <td>{{ student.classNames?.join(', ') || '未分配' }}</td>
              <td>{{ student.username }}</td>
              <td>
                <button @click="editStudent(student)" class="action-btn edit">编辑</button>
                <button @click="deleteStudent(student.id)" class="action-btn delete">删除</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 教师管理 -->
      <div v-if="activeTab === 'teachers'" class="section">
        <div class="section-header">
          <h2>👨‍🏫 教师管理</h2>
          <button @click="showAddTeacher = true" class="add-btn">+ 添加教师</button>
        </div>
        <div class="search-bar">
          <input 
            type="text" 
            v-model="teacherSearch" 
            placeholder="搜索教师姓名..."
            class="search-input"
          />
        </div>
        <table class="data-table">
          <thead>
            <tr>
              <th>教师ID</th>
              <th>姓名</th>
              <th>所管班级</th>
              <th>账号</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="teacher in filteredTeachers" :key="teacher.id">
              <td>{{ teacher.id }}</td>
              <td>{{ teacher.name }}</td>
              <td>{{ teacher.classNames?.join(', ') || '未分配' }}</td>
              <td>{{ teacher.username }}</td>
              <td>
                <button @click="editTeacher(teacher)" class="action-btn edit">编辑</button>
                <button @click="deleteTeacher(teacher.id)" class="action-btn delete">删除</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 班级管理 -->
      <div v-if="activeTab === 'classes'" class="section">
        <div class="section-header">
          <h2>🏫 班级管理</h2>
          <button @click="showAddClass = true" class="add-btn">+ 添加班级</button>
        </div>
        <table class="data-table">
          <thead>
            <tr>
              <th>班级名称</th>
              <th>班级代码</th>
              <th>班主任</th>
              <th>学生人数</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="cls in classes" :key="cls.id">
              <td>{{ cls.name }}</td>
              <td>{{ cls.classCode }}</td>
              <td>{{ cls.teacherName || '未分配' }}</td>
              <td>{{ cls.studentCount || 0 }}</td>
              <td>
                <button @click="editClass(cls)" class="action-btn edit">编辑</button>
                <button @click="deleteClass(cls.id)" class="action-btn delete">删除</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </main>

    <!-- 添加/编辑学生弹窗 -->
    <div v-if="showAddStudent" class="modal" @click.self="closeModals">
      <div class="modal-content">
        <h3>{{ editingStudent ? '编辑学生' : '添加学生' }}</h3>
        <div class="form-row">
          <label>学号：</label>
          <input v-model="studentForm.studentId" placeholder="请输入学号" />
        </div>
        <div class="form-row">
          <label>姓名：</label>
          <input v-model="studentForm.name" placeholder="请输入姓名" />
        </div>
        <div class="form-row">
          <label>所属班级（可多选）：</label>
          <select multiple v-model="studentForm.classIds" class="multiple-select">
            <option v-for="cls in classes" :key="cls.id" :value="cls.id">
              {{ cls.name }}
            </option>
          </select>
        </div>
        <div class="form-row">
          <label>账号：</label>
          <input v-model="studentForm.username" placeholder="请输入账号" />
        </div>
        <div class="form-row">
          <label>密码：</label>
          <input type="password" v-model="studentForm.password" placeholder="请输入密码" />
        </div>
        <div class="modal-actions">
          <button @click="saveStudent" class="save-btn">保存</button>
          <button @click="closeModals" class="cancel-btn">取消</button>
        </div>
      </div>
    </div>

    <!-- 添加/编辑教师弹窗 -->
    <div v-if="showAddTeacher" class="modal" @click.self="closeModals">
      <div class="modal-content">
        <h3>{{ editingTeacher ? '编辑教师' : '添加教师' }}</h3>
        <div class="form-row">
          <label>姓名：</label>
          <input v-model="teacherForm.name" placeholder="请输入姓名" />
        </div>
        <div class="form-row">
          <label>所管班级：</label>
          <select multiple v-model="teacherForm.classIds">
            <option v-for="cls in classes" :key="cls.id" :value="cls.id">
              {{ cls.name }}
            </option>
          </select>
        </div>
        <div class="form-row">
          <label>账号：</label>
          <input v-model="teacherForm.username" placeholder="请输入账号" />
        </div>
        <div class="form-row">
          <label>密码：</label>
          <input type="password" v-model="teacherForm.password" placeholder="请输入密码" />
        </div>
        <div class="modal-actions">
          <button @click="saveTeacher" class="save-btn">保存</button>
          <button @click="closeModals" class="cancel-btn">取消</button>
        </div>
      </div>
    </div>

    <!-- 添加/编辑班级弹窗 -->
    <div v-if="showAddClass" class="modal" @click.self="closeModals">
      <div class="modal-content">
        <h3>{{ editingClass ? '编辑班级' : '添加班级' }}</h3>
        <div class="form-row">
          <label>班级名称：</label>
          <input v-model="classForm.name" placeholder="请输入班级名称" />
        </div>
        <div class="form-row">
          <label>班级代码：</label>
          <input v-model="classForm.classCode" placeholder="请输入班级代码" />
        </div>
        <div class="form-row">
          <label>班主任：</label>
          <select v-model="classForm.teacherId">
            <option value="">请选择班主任</option>
            <option v-for="teacher in teachers" :key="teacher.id" :value="teacher.id">
              {{ teacher.name }}
            </option>
          </select>
        </div>
        <div class="modal-actions">
          <button @click="saveClass" class="save-btn">保存</button>
          <button @click="closeModals" class="cancel-btn">取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'

const router = useRouter()

const tabs = [
  { id: 'students', name: '学生管理', icon: '👨‍🎓' },
  { id: 'teachers', name: '教师管理', icon: '👨‍🏫' },
  { id: 'classes', name: '班级管理', icon: '🏫' }
]

const activeTab = ref('students')
const studentSearch = ref('')
const teacherSearch = ref('')

const students = ref<any[]>([])
const teachers = ref<any[]>([])
const classes = ref<any[]>([])

const showAddStudent = ref(false)
const showAddTeacher = ref(false)
const showAddClass = ref(false)

const editingStudent = ref<any>(null)
const editingTeacher = ref<any>(null)
const editingClass = ref<any>(null)

const studentForm = reactive({
  studentId: '',
  name: '',
  classIds: [] as string[],
  username: '',
  password: ''
})

const teacherForm = reactive({
  name: '',
  classIds: [] as string[],
  username: '',
  password: ''
})

const classForm = reactive({
  name: '',
  classCode: '',
  teacherId: ''
})

const filteredStudents = computed(() => {
  if (!studentSearch.value) return students.value
  const search = studentSearch.value.toLowerCase()
  return students.value.filter(s => 
    s.name.toLowerCase().includes(search) || 
    s.studentId.toLowerCase().includes(search)
  )
})

const filteredTeachers = computed(() => {
  if (!teacherSearch.value) return teachers.value
  const search = teacherSearch.value.toLowerCase()
  return teachers.value.filter(t => 
    t.name.toLowerCase().includes(search)
  )
})

async function loadData() {
  try {
    const [studentsRes, teachersRes, classesRes] = await Promise.all([
      axios.get('http://localhost:3002/api/admin/students', { headers: getAuthHeader() }),
      axios.get('http://localhost:3002/api/admin/teachers', { headers: getAuthHeader() }),
      axios.get('http://localhost:3002/api/admin/classes', { headers: getAuthHeader() })
    ])
    
    students.value = studentsRes.data.success ? studentsRes.data.students : []
    teachers.value = teachersRes.data.success ? teachersRes.data.teachers : []
    classes.value = classesRes.data.success ? classesRes.data.classes : []
  } catch (err) {
    console.error('加载数据失败:', err)
    logout()
  }
}

function getAuthHeader() {
  const token = localStorage.getItem('token')
  return { Authorization: `Bearer ${token}` }
}

function logout() {
  localStorage.removeItem('admin')
  localStorage.removeItem('token')
  router.push('/admin/login')
}

function closeModals() {
  showAddStudent.value = false
  showAddTeacher.value = false
  showAddClass.value = false
  editingStudent.value = null
  editingTeacher.value = null
  editingClass.value = null
  
  Object.keys(studentForm).forEach(k => {
    if (k === 'classIds') studentForm[k as keyof typeof studentForm] = []
    else studentForm[k as keyof typeof studentForm] = ''
  })
  Object.keys(teacherForm).forEach(k => {
    if (k === 'classIds') teacherForm[k as keyof typeof teacherForm] = []
    else teacherForm[k as keyof typeof teacherForm] = ''
  })
  Object.keys(classForm).forEach(k => classForm[k as keyof typeof classForm] = '')
}

function editStudent(student: any) {
  editingStudent.value = student
  studentForm.studentId = student.studentId
  studentForm.name = student.name
  studentForm.classIds = student.classIds || []
  studentForm.username = student.username
  studentForm.password = ''
  showAddStudent.value = true
}

async function saveStudent() {
  try {
    const data = { ...studentForm }
    if (!data.password) delete data.password
    
    if (editingStudent.value) {
      await axios.put(`http://localhost:3002/api/admin/students/${editingStudent.value.id}`, 
        data, { headers: getAuthHeader() })
    } else {
      await axios.post('http://localhost:3002/api/admin/students', 
        data, { headers: getAuthHeader() })
    }
    
    closeModals()
    await loadData()
    alert('保存成功！')
  } catch (err: any) {
    alert('保存失败：' + (err.response?.data?.message || err.message))
  }
}

async function deleteStudent(id: string) {
  if (!confirm('确定要删除该学生吗？')) return
  try {
    await axios.delete(`http://localhost:3002/api/admin/students/${id}`, { headers: getAuthHeader() })
    await loadData()
    alert('删除成功！')
  } catch (err: any) {
    alert('删除失败：' + (err.response?.data?.message || err.message))
  }
}

function editTeacher(teacher: any) {
  editingTeacher.value = teacher
  teacherForm.name = teacher.name
  teacherForm.classIds = teacher.classIds || []
  teacherForm.username = teacher.username
  teacherForm.password = ''
  showAddTeacher.value = true
}

async function saveTeacher() {
  try {
    const data = { ...teacherForm }
    if (!data.password) delete data.password
    
    if (editingTeacher.value) {
      await axios.put(`http://localhost:3002/api/admin/teachers/${editingTeacher.value.id}`, 
        data, { headers: getAuthHeader() })
    } else {
      await axios.post('http://localhost:3002/api/admin/teachers', 
        data, { headers: getAuthHeader() })
    }
    
    closeModals()
    await loadData()
    alert('保存成功！')
  } catch (err: any) {
    alert('保存失败：' + (err.response?.data?.message || err.message))
  }
}

async function deleteTeacher(id: string) {
  if (!confirm('确定要删除该教师吗？')) return
  try {
    await axios.delete(`http://localhost:3002/api/admin/teachers/${id}`, { headers: getAuthHeader() })
    await loadData()
    alert('删除成功！')
  } catch (err: any) {
    alert('删除失败：' + (err.response?.data?.message || err.message))
  }
}

function editClass(cls: any) {
  editingClass.value = cls
  classForm.name = cls.name
  classForm.classCode = cls.classCode
  classForm.teacherId = cls.teacherId || ''
  showAddClass.value = true
}

async function saveClass() {
  try {
    if (editingClass.value) {
      await axios.put(`http://localhost:3002/api/admin/classes/${editingClass.value.id}`, 
        classForm, { headers: getAuthHeader() })
    } else {
      await axios.post('http://localhost:3002/api/admin/classes', 
        classForm, { headers: getAuthHeader() })
    }
    
    closeModals()
    await loadData()
    alert('保存成功！')
  } catch (err: any) {
    alert('保存失败：' + (err.response?.data?.message || err.message))
  }
}

async function deleteClass(id: string) {
  if (!confirm('确定要删除该班级吗？')) return
  try {
    await axios.delete(`http://localhost:3002/api/admin/classes/${id}`, { headers: getAuthHeader() })
    await loadData()
    alert('删除成功！')
  } catch (err: any) {
    alert('删除失败：' + (err.response?.data?.message || err.message))
  }
}

onMounted(() => {
  const admin = localStorage.getItem('admin')
  if (!admin) {
    router.push('/admin/login')
    return
  }
  loadData()
})
</script>

<style scoped>
.admin-container {
  width: 100vw;
  height: 100vh;
  display: flex;
  overflow: hidden;
  position: fixed;
  top: 0;
  left: 0;
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
}

.admin-sidebar {
  width: 260px;
  background: #FFFFFF;
  color: var(--md-on-surface);
  display: flex;
  flex-direction: column;
  padding: 28px 20px;
  box-shadow: 4px 0 24px rgba(0, 0, 0, 0.06);
  z-index: 10;
  border-right: 1px solid #e0e0e0;
}

.sidebar-header {
  padding-bottom: 24px;
  border-bottom: 1px solid #e0e0e0;
  margin-bottom: 24px;
  text-align: center;
}

.sidebar-header h1 {
  margin: 0 0 6px 0;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: 0.5px;
  color: var(--md-primary);
}

.sidebar-header p {
  margin: 0;
  color: var(--md-text-secondary);
  font-size: 12px;
  font-weight: 400;
}

.admin-nav {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.nav-btn {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  border: none;
  background: transparent;
  border-radius: 12px;
  cursor: pointer;
  font-size: 15px;
  font-weight: 500;
  transition: all 0.25s ease;
  color: var(--md-on-surface-variant);
  text-align: left;
}

.nav-icon { font-size: 20px; width: 24px; text-align: center; }
.nav-text { flex: 1; }
.nav-btn:hover { background: rgba(26,115,232,0.08); color: var(--md-primary); transform: translateX(4px); }
.nav-btn.active { background: rgba(26,115,232,0.12); color: var(--md-primary); font-weight: 600; box-shadow: 0 2px 8px rgba(0,0,0,0.08); }

.sidebar-footer { padding-top: 20px; border-top: 1px solid #e0e0e0; }

.logout-btn {
  width: 100%;
  padding: 12px;
  background: transparent;
  border: 1px solid #e0e0e0;
  color: var(--md-on-surface-variant);
  border-radius: 12px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.25s ease;
}
.logout-btn:hover { background: rgba(179,38,30,0.06); color: var(--md-error); border-color: rgba(179,38,30,0.2); }

.admin-main {
  flex: 1;
  background: var(--color-background);
  padding: 32px;
  overflow-y: auto;
}

.section {
  background: var(--md-surface);
  border-radius: 20px;
  box-shadow: var(--md-shadow-2);
  overflow: hidden;
  border: 1px solid var(--color-border);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px 28px;
  border-bottom: 1px solid var(--color-border);
  background: linear-gradient(to bottom, rgba(26,115,232,0.03), transparent);
}

.section-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: var(--md-on-surface);
}

.add-btn {
  padding: 10px 22px;
  background: var(--md-primary);
  color: white;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.25s ease;
  box-shadow: 0 2px 8px rgba(26, 115, 232, 0.2);
}
.add-btn:hover { background: var(--md-primary-dark); transform: translateY(-1px); box-shadow: 0 4px 16px rgba(26, 115, 232, 0.3); }

.search-bar {
  padding: 16px 28px;
  border-bottom: 1px solid var(--color-border);
  background: var(--color-background);
}

.search-input {
  width: 320px;
  padding: 10px 20px;
  border: 2px solid var(--color-border);
  border-radius: 10px;
  font-size: 14px;
  background: var(--md-surface);
  color: var(--md-on-surface);
  transition: border 0.2s;
}
.search-input:focus { outline: none; border-color: var(--md-primary); box-shadow: 0 0 0 3px rgba(26,115,232,0.12); }

.data-table {
  width: 100%;
  border-collapse: collapse;
}

.data-table th,
.data-table td {
  padding: 16px 28px;
  text-align: left;
  border-bottom: 1px solid var(--color-border);
  font-size: 14px;
}

.data-table th {
  background: var(--color-background);
  font-weight: 600;
  color: var(--md-text-secondary);
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.8px;
}

.data-table tbody tr { transition: background 0.15s; }
.data-table tbody tr:hover { background: rgba(26,115,232,0.03); }
.data-table td { color: var(--md-on-surface); }

.action-btn {
  padding: 6px 16px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  margin-right: 8px;
  transition: all 0.2s;
}
.action-btn.edit { background: rgba(46,125,50,0.1); color: var(--md-success); border: 1px solid rgba(46,125,50,0.2); }
.action-btn.edit:hover { background: var(--md-success); color: white; }
.action-btn.delete { background: rgba(179,38,30,0.08); color: var(--md-error); border: 1px solid rgba(179,38,30,0.15); }
.action-btn.delete:hover { background: var(--md-error); color: white; }

.modal {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
}

.modal-content {
  background: var(--md-surface);
  border-radius: 20px;
  padding: 32px;
  width: 100%;
  max-width: 480px;
  box-shadow: var(--md-shadow-5);
  animation: modalIn 0.25s ease-out;
}
@keyframes modalIn {
  from { opacity: 0; transform: scale(0.95) translateY(10px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}

.modal-content h3 {
  margin: 0 0 24px 0;
  font-size: 20px;
  color: var(--md-on-surface);
  font-weight: 600;
}

.form-row {
  display: flex;
  margin-bottom: 18px;
  align-items: center;
}

.form-row label {
  width: 110px;
  display: flex;
  align-items: center;
  color: var(--md-on-surface);
  font-weight: 500;
  font-size: 14px;
  flex-shrink: 0;
}

.form-row input,
.form-row select {
  flex: 1;
  padding: 10px 14px;
  border: 2px solid var(--color-border);
  border-radius: 10px;
  font-size: 14px;
  background: var(--md-surface);
  color: var(--md-on-surface);
  transition: border 0.2s;
}
.form-row input:focus,
.form-row select:focus {
  outline: none;
  border-color: var(--md-primary);
  box-shadow: 0 0 0 3px rgba(26,115,232,0.1);
}
.form-row select[multiple] { height: 120px; }

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 28px;
}

.save-btn {
  padding: 12px 28px;
  background: var(--md-primary);
  color: white;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  font-size: 15px;
  font-weight: 500;
  transition: all 0.25s ease;
  box-shadow: 0 2px 8px rgba(26,115,232,0.2);
}
.save-btn:hover { background: var(--md-primary-dark); transform: translateY(-1px); }

.cancel-btn {
  padding: 12px 28px;
  background: var(--color-background);
  color: var(--md-text-secondary);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  cursor: pointer;
  font-size: 15px;
  font-weight: 500;
  transition: all 0.2s;
}
.cancel-btn:hover { background: var(--color-background-soft); }

@media (max-width: 768px) {
  .admin-sidebar { width: 200px; padding: 20px 16px; }
  .admin-main { padding: 20px; }
  .section-header { flex-direction: column; gap: 12px; align-items: flex-start; }
  .data-table th, .data-table td { padding: 10px 14px; font-size: 13px; }
  .search-input { width: 100%; }
  .modal-content { width: 95%; padding: 24px; border-radius: 16px; }
}
</style>