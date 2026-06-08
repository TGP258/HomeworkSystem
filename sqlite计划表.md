# SQLite迁移计划 - 智能作业批改系统

## Context（上下文）

当前项目使用JSON文件存储所有数据（users.json, classes.json, homeworks.json, submissions.json等），采用`JSON.parse/stringify`模式读写。项目已有一份MySQL数据库设计方案（database.sql），但未实施。现在需要将项目迁移到SQLite，保留所有功能并改进数据一致性。

## 目标

- ✅ 将所有JSON文件数据迁移到SQLite数据库
- ✅ 修改所有后端服务器（auth-server、grading-server等）以使用SQLite
- ✅ 确保前端Vue组件无需修改（API接口保持不变）
- ✅ 支持初始数据导入（从现有JSON文件）

## 主要问题

1. 目前没有任何DB驱动依赖（需添加better-sqlite3）
2. 数据竞态条件：JSON全量重写可能造成并发冲突
3. 复杂数据结构：JSON中的数组和嵌套对象需要正规化
4. 关键文件众多：auth-server.cjs涉及40+个API端点

## 数据库设计

### SQLite表结构（基于database.sql改编）

```sql
-- 管理员表
CREATE TABLE admins (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  name TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 教师表
CREATE TABLE teachers (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  subject TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 学生表
CREATE TABLE students (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL UNIQUE,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 班级表
CREATE TABLE classes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  class_code TEXT NOT NULL UNIQUE,
  teacher_id TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(teacher_id) REFERENCES teachers(id)
);

-- 班级学生关联表（多对多）
CREATE TABLE class_students (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(class_id, student_id),
  FOREIGN KEY(class_id) REFERENCES classes(id),
  FOREIGN KEY(student_id) REFERENCES students(id)
);

-- 作业表（包含普通作业和客观题）
CREATE TABLE homeworks (
  id TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL,
  class_id TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT,
  deadline TEXT,
  full_score INTEGER DEFAULT 100,
  type TEXT,  -- 'composition', 'subjective', 'objective'
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(teacher_id) REFERENCES teachers(id),
  FOREIGN KEY(class_id) REFERENCES classes(id)
);

-- 作业提交表
CREATE TABLE submissions (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  homework_id TEXT NOT NULL,
  class_id TEXT NOT NULL,
  essay_content TEXT,
  image_data TEXT,  -- 单张图片base64
  essay_images TEXT,  -- JSON数组存储多张图片base64
  submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  graded INTEGER DEFAULT 0,
  ai_score INTEGER,
  ai_feedback TEXT,
  score INTEGER,
  feedback TEXT,
  graded_at DATETIME,
  FOREIGN KEY(student_id) REFERENCES students(id),
  FOREIGN KEY(homework_id) REFERENCES homeworks(id),
  FOREIGN KEY(class_id) REFERENCES classes(id)
);

-- 客观题题目表（用于序列化objective content JSON）
CREATE TABLE objective_questions (
  id TEXT PRIMARY KEY,
  homework_id TEXT NOT NULL,
  question_index INTEGER,
  content TEXT NOT NULL,
  options TEXT NOT NULL,  -- JSON {A, B, C, D}
  answer TEXT NOT NULL,
  FOREIGN KEY(homework_id) REFERENCES homeworks(id)
);

-- 客观题提交表
CREATE TABLE objective_submissions (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  homework_id TEXT NOT NULL,
  class_id TEXT NOT NULL,
  answers TEXT,  -- JSON数组 ["B", "A", "C"]
  submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  graded INTEGER DEFAULT 0,
  ai_score INTEGER,
  ai_feedback TEXT,
  score INTEGER,
  feedback TEXT,
  graded_at DATETIME,
  FOREIGN KEY(student_id) REFERENCES students(id),
  FOREIGN KEY(homework_id) REFERENCES homeworks(id),
  FOREIGN KEY(class_id) REFERENCES classes(id)
);
```

## 实现步骤

### Step 1: 环境配置

- **文件**: `package.json`
- **操作**: 添加依赖 `better-sqlite3` 和 `sqlite` (或使用内置的 Node.js SQLite)
- **建议**: 使用 `better-sqlite3` (同步API，性能好)

### Step 2: 创建数据库模块

- **新建文件**: `server/db/init.js` - 数据库初始化和创建表
- **新建文件**: `server/db/database.js` - 数据库连接和查询工具
- **功能**:
  - 创建/连接SQLite数据库文件（`homework.db`）
  - 定义所有表结构
  - 提供通用查询方法（get, all, run, exec）
  - 支持事务处理

### Step 3: 创建数据迁移脚本

- **新建文件**: `server/db/migrate.js` - 从JSON导入到SQLite
- **功能**:
  - 读取所有JSON文件
  - 解析复杂嵌套结构
  - 批量插入到SQLite
  - 处理外键关系和约束

### Step 4: 修改后端服务器（最复杂）

#### 4.1 auth-server.cjs 主要改动

- **API**: `/api/register` - 改为数据库写入
- **API**: `/api/login` - 从数据库查询用户
- **API**: `/api/classes` - 班级CRUD从DB操作
- **API**: `/api/submit` - 提交作业保存到DB
- **API**: `/api/grade/:submissionId` - 更新submission记录
- **关键变更**: 将所有`JSON.parse/stringify`替换为DB查询

#### 4.2 grading-server.mjs

- 无需大改（仅处理AI批改逻辑）
- 由auth-server调用

#### 4.3 ocr-server.cjs

- 无需大改（仅处理OCR识别）
- 由auth-server调用

### Step 5: 前端无需修改

- Vue组件和API调用保持不变
- auth-server仍响应相同的JSON API格式

## 关键API端点映射（DB版本）

| 功能   | 改动点                                            | 备注                            |
| :--- | :--------------------------------------------- | :---------------------------- |
| 用户注册 | INSERT INTO users                              | 支持教师/学生两表分别插入                 |
| 用户登录 | SELECT FROM users                              | 添加password hash验证（可选）         |
| 班级创建 | INSERT INTO classes + class\_students          | 处理多对多关系                       |
| 班级加入 | INSERT INTO class\_students                    | 验证class\_code                 |
| 获取班级 | SELECT \* FROM classes JOIN class\_students    | 返回班级+学生列表                     |
| 发布作业 | INSERT INTO homeworks                          | 同时处理objective content JSON序列化 |
| 提交作业 | INSERT INTO submissions/objective\_submissions | 支持图片base64数组                  |
| 批改作业 | UPDATE submissions SET score, feedback         | graded标记为true                 |
| 查询提交 | SELECT FROM submissions WHERE student\_id      | 结合pagination                  |

## 临界的数据结构映射

### users.json → SQLite

```
JSON: {
  "teachers": [{id, name, email, password, subject, ...}],
  "students": [{id, studentId, name, classIds: [id1, id2], ...}]
}

SQLite:
- teachers表: id, username, name, email, password, subject
- students表: id, student_id, username, name, password
- class_students表: class_id, student_id (处理多对多)
```

### homeworks.json → SQLite

```
JSON: [{id, teacherId, classId, title, content, deadline, fullScore, type}]

SQLite:
- homeworks表: 直接映射
- 特殊处理: objective类型的content是JSON数组
  → 可选方案1: 保存为TEXT (JSON字符串)
  → 可选方案2: 拆解到objective_questions表
```

### submissions.json → SQLite

```
JSON: [{
  id, studentId, homeworkId, essayContent, essayImages: [base64...],
  aiScore, aiFeedback, score, feedback, graded, gradedAt
}]

SQLite:
- submissions表: 直接映射
- essay_images: 保存为JSON数组字符串
```

## 文件修改清单

### 新增文件

- `server/db/init.js` - 数据库初始化
- `server/db/database.js` - DB连接和工具函数
- `server/db/migrate.js` - JSON→SQLite导入脚本
- `homework.db` - SQLite数据库文件（运行时生成）

### 修改文件

- `package.json` - 添加better-sqlite3依赖
- `server/auth-server.cjs` - 核心改动，90%代码需要改写
- `server/start-servers.js` - 在启动前执行数据库初始化

### 保持不变

- `server/grading-server.mjs` - API接口不变
- `server/ocr-server.cjs` - API接口不变
- 所有Vue组件

## 测试验证计划

### Unit Test

1. 数据库初始化正常
2. 迁移脚本成功导入JSON数据
3. 查询函数返回正确格式

### Integration Test

1. 用户注册和登录工作
2. 班级创建和学生加入
3. 作业发布和提交
4. 作业批改和评分更新
5. AI批改功能

### End-to-End Test

1. 启动所有服务器
2. 登录学生账户
3. 查看班级和作业
4. 上传作业并提交
5. 查看AI批改结果
6. 教师登录批改作业

## 注意事项

1. **不改动API格式** - auth-server仍返回相同的JSON格式
2. **保留JSON文件** - 迁移后可保存为备份
3. **事务处理** - 复杂操作（如班级删除）需用事务确保一致性
4. **字符编码** - 确保SQLite支持UTF-8（中文数据）
5. **日期处理** - JSON的ISO字符串需转换为DATETIME
6. **外键约束** - SQLite默认不启用，需手动启用
7. **批量操作** - 使用INSERT OR REPLACE处理冲突

## 预计工作量

- DB模块设计: 1-2小时
- 迁移脚本: 1-2小时
- auth-server改写: 3-4小时
- 测试调试: 1-2小时
- **总计: 6-10小时**

## 风险与缓解

- **风险**: auth-server改动范围大，易出错
  - **缓解**: 逐个API端点改写和测试
- **风险**: 数据迁移丢失
  - **缓解**: 备份JSON文件，校验迁移数据
- **风险**: 前端兼容性
  - **缓解**: 保持API格式不变

