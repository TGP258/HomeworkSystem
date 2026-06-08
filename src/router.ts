import { createRouter, createWebHistory } from 'vue-router'
import TeacherView from './views/TeacherView.vue'
import StudentView from './views/StudentView.vue'
import LoginView from './views/LoginView.vue'
import AdminLogin from './views/AdminLogin.vue'
import AdminView from './views/AdminView.vue'

const routes = [
  {
    path: '/',
    redirect: '/login'
  },
  {
    path: '/login',
    name: 'Login',
    component: LoginView
  },
  {
    path: '/teacher',
    name: 'Teacher',
    component: TeacherView
  },
  {
    path: '/student',
    name: 'Student',
    component: StudentView
  },
  {
    path: '/teacher/grade',
    name: 'GradeHomework',
    component: () => import('@/views/GradeHomework.vue'),
    meta: { requiresAuth: true, role: 'teacher' }
  },
  {
    path: '/teacher/objective-grade',
    name: 'ObjectiveGrading',
    component: () => import('@/views/ObjectiveGrade.vue'),
    meta: { requiresAuth: true, role: 'teacher' }
  },
  {
    path: '/student/objective-quiz/:id',
    name: 'ObjectiveQuiz',
    component: () => import('@/views/ObjectiveQuiz.vue'),
    meta: { requiresAuth: true, role: 'student' }
  },
  {
    path: '/admin/login',
    name: 'AdminLogin',
    component: AdminLogin
  },
  {
    path: '/admin',
    name: 'Admin',
    component: AdminView
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
