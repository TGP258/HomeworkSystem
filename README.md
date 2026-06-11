# 作业批改系统

一个基于 Vue 3 + Node.js 的智能作业批改系统，支持学生提交作业、教师批改作业、管理员管理用户等功能。

## 📁 项目结构

```
homeworksystem/
├── src/                      # 前端源代码
│   ├── views/               # 页面组件
│   │   ├── LoginView.vue    # 登录页面
│   │   ├── StudentView.vue  # 学生端页面
│   │   ├── TeacherView.vue  # 教师端页面
│   │   ├── GradeHomework.vue # 作业批改页面
│   │   ├── AdminLogin.vue   # 管理员登录页面
│   │   └── AdminView.vue    # 管理员控制台
│   ├── router.ts            # 路由配置
│   ├── main.ts              # 入口文件
│   └── App.vue              # 根组件
├── server/                  # 后端服务
│   ├── auth-server.cjs      # 认证服务器 (端口 3002)
│   ├── grading-server.mjs   # AI评分服务器 (端口 3001)
│   └── ocr-server.cjs       # OCR服务器
├── data/                    # 数据存储目录
│   ├── users.json           # 用户数据
│   ├── classes.json         # 班级数据
│   └── submissions.json     # 作业提交数据
├── D:/homework/             # 作业图片存储目录
├── index.html
├── package.json
├── vite.config.ts
└── README.md
```

## 🚀 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 启动后端服务

```bash
npm run start:servers
```

这将启动两个服务器：
- **认证服务器**: http://localhost:3002
- **AI评分服务器**: http://localhost:3001

### 3. 启动前端开发服务器

```bash
npm run dev
```

前端服务将在 http://localhost:5173 启动。

## 🔐 用户登录

### 学生登录
- 账号：`student`
- 密码：`123456`

### 教师登录
- 账号：`teacher`
- 密码：`123456`

### 管理员登录
访问：http://localhost:5173/admin/login
- 账号：`admin`
- 密码：`admin123`

## 📊 数据存储

### 用户数据 (data/users.json)
```json
{
  "teachers": [...],
  "students": [...],
  "users": [...]
}
```

### 班级数据 (data/classes.json)
```json
{
  "classes": [
    {
      "id": "xxx",
      "name": "三年级一班",
      "classCode": "G3-01",
      "teacherId": "xxx",
      "teacherName": "王老师",
      "students": [...]
    }
  ]
}
```

### 作业提交数据 (data/submissions.json)
```json
{
  "submissions": [
    {
      "id": "xxx",
      "studentId": "20230001",
      "studentName": "张三",
      "classId": "xxx",
      "essayContent": "作文内容...",
      "essayImages": ["http://localhost:3002/images/xxx.png"],
      "submittedAt": "2024-01-01T12:00:00Z",
      "graded": true,
      "score": 95,
      "feedback": "评语..."
    }
  ]
}
```

### 作业图片
图片存储在 `D:/homework/` 目录，通过 `http://localhost:3002/images/文件名.png` 访问。

## 🎯 功能说明

### 学生端功能
1. **查看班级** - 查看所在班级信息
2. **提交作业** - 支持文本和图片上传
3. **作业记录** - 查看历史作业和批改结果
4. **AI预批改** - 提交时自动获取AI评分

### 教师端功能
1. **班级管理** - 查看所管班级列表
2. **作业发布** - 支持发布作业。并支持上传选择题图片直接生成问卷
3. **作业批改** - 查看未批改作业并进行评分
4. **AI辅助批改** - 使用千问AI进行智能评分
5. **评分对比** - AI评分与教师评分差异超过5分自动提醒

### 管理员功能
1. **学生管理** - 添加、编辑、删除学生账号
2. **教师管理** - 添加、编辑、删除教师账号
3. **班级管理** - 添加、编辑、删除班级，分配班主任

## 🤖 AI评分系统

### 工作流程

```
学生提交作业 → 检测图片 → OCR识别 → 千问AI评分 → 返回结果
```

### 评分规则

| 科目 | 满分 | 评分维度 |
|------|------|----------|
| 语文作文 | 50分 | 内容切题、结构清晰、语言流畅、词汇丰富 |
| 数学 | 每题5分 | 答案正确性 |
| 英语 | 每题5分 | 选择题、填空题答案正确性 |
| 其他科目 | 每题5分 | 根据题目数量计算 |

### API配置

在 `server/grading-server.mjs` 中配置千问API：

```javascript
const QIANWEN_API_KEY = 'your-api-key';
const QIANWEN_VL_URL = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation';
const QIANWEN_TEXT_URL = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation';
```

### 图片处理流程

1. 学生上传图片（base64格式）
2. 后端保存到本地 `D:/homework/`
3. 批改时根据图片URL下载并转换为base64
4. 调用千问VL模型进行OCR识别
5. 将识别结果传给千问文本模型评分

## 🔧 API接口

### 认证服务器 (端口 3002)

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/login` | POST | 用户登录 |
| `/api/teachers/:id/classes` | GET | 获取教师班级 |
| `/api/classes/:id/submissions` | GET | 获取班级作业 |
| `/api/submit` | POST | 提交作业 |
| `/api/grade/:id` | POST | 批改作业 |
| `/api/admin/login` | POST | 管理员登录 |
| `/api/admin/students` | GET/POST | 学生管理 |
| `/api/admin/teachers` | GET/POST | 教师管理 |
| `/api/admin/classes` | GET/POST | 班级管理 |

### AI评分服务器 (端口 3001)

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/grade` | POST | 作业评分 |
| `/api/ocr` | POST | 图片OCR识别 |
| `/api/qianwen/image` | POST | 千问图片API |
| `/api/qianwen/text` | POST | 千问文本API |

## 🛠 技术栈

- **前端**: Vue 3 + TypeScript + Vite
- **后端**: Node.js + Express
- **AI服务**: 阿里云千问大模型
- **数据存储**: JSON文件 + 文件系统
- **路由**: Vue Router

## 📝 开发说明

### 添加新页面

1. 在 `src/views/` 创建新组件
2. 在 `src/router.ts` 注册路由
3. 在相应页面添加导航链接

### 添加新API

1. 在 `server/auth-server.cjs` 或 `server/grading-server.mjs` 添加接口
2. 处理请求和响应
3. 更新数据文件或调用外部服务

### 配置千问API

1. 登录阿里云控制台
2. 创建API Key
3. 在 `server/grading-server.mjs` 中替换API Key

## 📄 许可证

MIT License
