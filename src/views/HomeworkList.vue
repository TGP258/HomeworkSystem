<template>
  <div class="homework-list-page">
    <div class="header">
      <h2>📚 班级未批改作业列表</h2>
    </div>

    <div class="card-list">
      <div
          class="card"
          v-for="item in list"
          :key="item.id"
          @click="goGrade(item.id)"
      >
        <div class="card-top">
          <div><b>学生：</b>{{ item.studentName }}</div>
          <div><b>学号：</b>{{ item.studentId }}</div>
          <div><b>提交时间：</b>{{ formatDate(item.submittedAt) }}</div>
        </div>

        <div class="divider"></div>

        <div class="content">
          <div><b>作业内容：</b></div>
          <div class="text">{{ item.essayContent }}</div>

          <div v-if="item.essayImages?.length" class="img-group">
            <img v-for="img in item.essayImages" :src="img" />
          </div>
        </div>

        <div class="status">
          <span class="wait">待批改</span>
        </div>
      </div>

      <div v-if="list.length === 0" class="empty">暂无未批改作业</div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'

const router = useRouter()
const list = ref([])

onMounted(() => {
  getList()
})

// 获取当前班级 未批改 作业
async function getList() {
  try {
    const token = localStorage.getItem('token')
    const res = await axios.get('http://localhost:3002/api/class/ungraded', {
      headers: { Authorization: `Bearer ${token}` }
    })
    list.value = res.data
  } catch (err) {
    alert('获取作业列表失败')
  }
}

// 进入批改页面
function goGrade(id) {
  router.push({ path: '/grade', query: { id } })
}

function formatDate(t) {
  return new Date(t).toLocaleString('zh-CN')
}
</script>

<style scoped>
.homework-list-page {
  display: flex;
  flex-direction: column;
  width: 100vw;
  height: 100vh;
  position: fixed;
  top: 0;
  left: 0;
  background: #f5f7fa;
  overflow-y: auto;
  padding: 24px;
  box-sizing: border-box;
}

.header {
  margin-bottom: 20px;
}
.header h2 {
  font-size: 24px;
  margin: 0;
}

.card-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  cursor: pointer;
}

.card-top {
  display: flex;
  gap: 20px;
  font-size: 14px;
}

.divider {
  height: 1px;
  background: #eee;
  margin: 12px 0;
}

.content {
  font-size: 14px;
}
.content .text {
  background: #f9f9f9;
  padding: 10px;
  border-radius: 6px;
  margin: 6px 0;
  line-height: 1.6;
}

.img-group {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}
.img-group img {
  width: 100px;
  height: 120px;
  object-fit: cover;
  border-radius: 6px;
  border: 1px solid #eee;
}

.status {
  margin-top: 10px;
  text-align: right;
}
.status span {
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 12px;
}
.wait {
  background: #fff4e5;
  color: #ff8800;
}

.empty {
  text-align: center;
  padding: 40px;
  color: #999;
}
</style>