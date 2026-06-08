-- 作业系统数据库设计
-- 创建时间: 2026-05-06

-- =============================================
-- 1. 管理员表
-- =============================================
CREATE TABLE IF NOT EXISTS admins (
    id VARCHAR(50) PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(100),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='管理员表';

-- =============================================
-- 2. 教师表
-- =============================================
CREATE TABLE IF NOT EXISTS teachers (
    id VARCHAR(50) PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='教师表';

-- =============================================
-- 3. 学生表
-- =============================================
CREATE TABLE IF NOT EXISTS students (
    id VARCHAR(50) PRIMARY KEY,
    student_id VARCHAR(50) NOT NULL UNIQUE COMMENT '学号',
    username VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='学生表';

-- =============================================
-- 4. 班级表
-- =============================================
CREATE TABLE IF NOT EXISTS classes (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL COMMENT '班级名称',
    class_code VARCHAR(50) NOT NULL UNIQUE COMMENT '班级代码',
    teacher_id VARCHAR(50) NOT NULL COMMENT '班主任ID',
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='班级表';

-- =============================================
-- 5. 班级学生关联表 (多对多)
-- =============================================
CREATE TABLE IF NOT EXISTS class_students (
    id VARCHAR(50) PRIMARY KEY,
    class_id VARCHAR(50) NOT NULL,
    student_id VARCHAR(50) NOT NULL COMMENT '学生学号',
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
    UNIQUE KEY uk_class_student (class_id, student_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='班级学生关联表';

-- =============================================
-- 6. 作业发布表
-- =============================================
CREATE TABLE IF NOT EXISTS homeworks (
    id VARCHAR(50) PRIMARY KEY,
    teacher_id VARCHAR(50) NOT NULL,
    class_id VARCHAR(50) NOT NULL,
    title VARCHAR(200) NOT NULL,
    content TEXT,
    deadline DATETIME,
    full_score DECIMAL(10,2) DEFAULT 100,
    type VARCHAR(50) COMMENT '作业类型',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE,
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='作业发布表';

-- =============================================
-- 7. 作业提交表
-- =============================================
CREATE TABLE IF NOT EXISTS submissions (
    id VARCHAR(50) PRIMARY KEY,
    homework_id VARCHAR(50) NOT NULL,
    student_id VARCHAR(50) NOT NULL COMMENT '学生学号',
    class_id VARCHAR(50),
    image_data LONGTEXT COMMENT '图片数据(base64)',
    image_path VARCHAR(500) COMMENT '图片文件路径',
    essay_content TEXT COMMENT '作文内容',
    submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (homework_id) REFERENCES homeworks(id) ON DELETE CASCADE,
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='作业提交表';

-- =============================================
-- 8. 作业批改表
-- =============================================
CREATE TABLE IF NOT EXISTS grades (
    id VARCHAR(50) PRIMARY KEY,
    submission_id VARCHAR(50) NOT NULL UNIQUE,
    teacher_id VARCHAR(50) NOT NULL,
    score DECIMAL(10,2),
    feedback TEXT,
    graded_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE,
    FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='作业批改表';

-- =============================================
-- 索引优化
-- =============================================
-- 学生表索引
CREATE INDEX idx_student_id ON students(student_id);
CREATE INDEX idx_student_username ON students(username);

-- 教师表索引
CREATE INDEX idx_teacher_username ON teachers(username);

-- 班级表索引
CREATE INDEX idx_class_teacher ON classes(teacher_id);
CREATE INDEX idx_class_code ON classes(class_code);

-- 班级学生关联表索引
CREATE INDEX idx_class_students_class ON class_students(class_id);
CREATE INDEX idx_class_students_student ON class_students(student_id);

-- 作业发布表索引
CREATE INDEX idx_homework_teacher ON homeworks(teacher_id);
CREATE INDEX idx_homework_class ON homeworks(class_id);

-- 作业提交表索引
CREATE INDEX idx_submission_homework ON submissions(homework_id);
CREATE INDEX idx_submission_student ON submissions(student_id);
CREATE INDEX idx_submission_class ON submissions(class_id);

-- 作业批改表索引
CREATE INDEX idx_grade_submission ON grades(submission_id);
CREATE INDEX idx_grade_teacher ON grades(teacher_id);
