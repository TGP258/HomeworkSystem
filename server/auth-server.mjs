// auth-server.mjs
import express from 'express';
import cors from 'cors';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// SQLite 数据库模块
import { initDB, runSQL, getRow, getAll } from './db/database.js';
import { initSchema } from './db/init.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// 初始化数据库
initDB();
initSchema();

const app = express();
const PORT = 3002;
const HOMEWORK_DIR = path.join(__dirname, '../../homework_images');

// 确保作业目录存在
async function ensureDirectoryExists(dirPath) {
    try {
        await fs.access(dirPath);
    } catch (error) {
        await fs.mkdir(dirPath, { recursive: true });
    }
}

// 中间件
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// 静态文件服务 - 提供作业图片访问
app.use('/images', express.static(HOMEWORK_DIR));

// 健康检查
app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: '认证与班级管理服务' });
});

// 注册用户
app.post('/api/register', async (req, res) => {
    try {
        const { name, studentId, role, password, username } = req.body;

        if (!name || !role || !password) {
            return res.status(400).json({ error: '姓名、角色和密码是必填项' });
        }

        if (role === 'student' && !studentId) {
            return res.status(400).json({ error: '学生必须提供学号' });
        }

        // 检查用户是否已存在
        if (role === 'student') {
            const existingStudent = getRow(
                'SELECT * FROM students WHERE student_id = ? OR username = ?',
                [studentId, username || name]
            );
            if (existingStudent) {
                return res.status(409).json({ error: '用户已存在' });
            }
        } else {
            const existingTeacher = getRow(
                'SELECT * FROM teachers WHERE username = ?',
                [username || name]
            );
            if (existingTeacher) {
                return res.status(409).json({ error: '用户已存在' });
            }
        }

        const newUser = {
            id: Date.now().toString(),
            name,
            studentId: role === 'student' ? studentId : null,
            role,
            password,
            username: role === 'student' ? (username || name) : (username || name),
            createdAt: new Date().toISOString()
        };

        if (role === 'student') {
            runSQL(
                `INSERT INTO students (id, student_id, username, password, name, created_at) 
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [newUser.id, newUser.studentId, newUser.username, newUser.password, newUser.name, newUser.createdAt]
            );
        } else {
            runSQL(
                `INSERT INTO teachers (id, username, password, name, created_at) 
                 VALUES (?, ?, ?, ?, ?)`,
                [newUser.id, newUser.username, newUser.password, newUser.name, newUser.createdAt]
            );
        }

        res.json({
            success: true,
            message: '注册成功',
            user: {
                id: newUser.id,
                name: newUser.name,
                role: newUser.role,
                studentId: newUser.studentId
            }
        });
    } catch (error) {
        console.error('注册失败:', error);
        res.status(500).json({ error: '注册失败' });
    }
});

// 用户登录
app.post('/api/login', async (req, res) => {
    try {
        const { studentId, username, password, role } = req.body;

        if (!role || !password) {
            return res.status(400).json({ error: '角色和密码是必填项' });
        }

        let user;
        
        if (role === 'student') {
            if (!studentId && !username) {
                return res.status(400).json({ error: '学号或用户名是必填项' });
            }
            user = getRow(
                'SELECT * FROM students WHERE (student_id = ? OR username = ?) AND password = ?',
                [studentId || username, studentId || username, password]
            );
        } else {
            if (!username) {
                return res.status(400).json({ error: '账号是必填项' });
            }
            user = getRow(
                'SELECT * FROM teachers WHERE username = ? AND password = ?',
                [username, password]
            );
        }

        if (!user) {
            return res.status(401).json({ error: '用户名或密码错误' });
        }

        res.json({
            success: true,
            message: '登录成功',
            user: {
                id: user.id,
                name: user.name,
                role: role,
                studentId: user.student_id || null,
                username: user.username
            }
        });
    } catch (error) {
        console.error('登录失败:', error);
        res.status(500).json({ error: '登录失败' });
    }
});

// 创建班级
app.post('/api/classes', async (req, res) => {
    try {
        const { name, teacherId, description } = req.body;

        if (!name || !teacherId) {
            return res.status(400).json({ error: '班级名称和教师ID是必填项' });
        }

        const teacher = getRow('SELECT * FROM teachers WHERE id = ?', [teacherId]);
        if (!teacher) {
            return res.status(404).json({ error: '教师不存在' });
        }

        const classCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        const classId = Date.now().toString();

        runSQL(
            `INSERT INTO classes (id, name, class_code, teacher_id, created_at) VALUES (?, ?, ?, ?, ?)`,
            [classId, name, classCode, teacherId, new Date().toISOString()]
        );

        res.json({
            success: true,
            message: '班级创建成功',
            classInfo: {
                id: classId,
                name,
                teacherId,
                teacherName: teacher.name,
                classCode,
                description: description || '',
                students: [],
                createdAt: new Date().toISOString()
            }
        });
    } catch (error) {
        console.error('创建班级失败:', error);
        res.status(500).json({ error: '创建班级失败' });
    }
});

// 加入班级
app.post('/api/classes/join', async (req, res) => {
    try {
        const { classCode, studentId, studentName } = req.body;

        if (!classCode || !studentId || !studentName) {
            return res.status(400).json({ error: '班级代码、学号和姓名是必填项' });
        }

        const targetClass = getRow(
            'SELECT * FROM classes WHERE UPPER(class_code) = ?',
            [classCode.toUpperCase()]
        );
        if (!targetClass) {
            return res.status(404).json({ error: '班级不存在' });
        }

        // 检查学生是否已在班级中
        const existing = getRow(
            'SELECT * FROM class_students WHERE class_id = ? AND student_id = ?',
            [targetClass.id, studentId]
        );
        if (existing) {
            return res.status(409).json({ error: '学生已在班级中' });
        }

        // 添加学生到班级
        runSQL(
            `INSERT INTO class_students (id, class_id, student_id, joined_at) VALUES (?, ?, ?, ?)`,
            [`${targetClass.id}-${studentId}`, targetClass.id, studentId, new Date().toISOString()]
        );

        // 获取教师信息
        const teacher = getRow('SELECT name FROM teachers WHERE id = ?', [targetClass.teacher_id]);

        res.json({
            success: true,
            message: '加入班级成功',
            classInfo: {
                id: targetClass.id,
                name: targetClass.name,
                teacherName: teacher ? teacher.name : ''
            }
        });
    } catch (error) {
        console.error('加入班级失败:', error);
        res.status(500).json({ error: '加入班级失败' });
    }
});

// 获取教师的所有班级
app.get('/api/teachers/:teacherId/classes', async (req, res) => {
    try {
        const { teacherId } = req.params;
        const classes = getAll('SELECT * FROM classes WHERE teacher_id = ?', [teacherId]);

        res.json({
            success: true,
            classes: classes.map(c => {
                let safeCount = 0;
                try {
                    const studentCount = getRow(
                        'SELECT COUNT(*) as count FROM class_students WHERE class_id = ?',
                        [c.id]
                    );
                    if (studentCount && studentCount.count !== undefined) {
                        safeCount = Number(studentCount.count) || 0;
                    }
                } catch (e) {
                    console.error('获取学生数量失败:', e);
                }
                return {
                    id: c.id,
                    name: c.name,
                    teacherId: c.teacher_id,
                    classCode: c.class_code,
                    createdAt: c.created_at,
                    studentCount: safeCount
                };
            })
        });
    } catch (error) {
        console.error('获取班级列表失败:', error);
        res.status(500).json({ error: '获取班级列表失败' });
    }
});

// 获取班级详情
app.get('/api/classes/:classId', async (req, res) => {
    try {
        const { classId } = req.params;
        
        const classInfo = getRow('SELECT * FROM classes WHERE id = ?', [classId]);
        if (!classInfo) {
            return res.status(404).json({ error: '班级不存在' });
        }
        
        // 获取教师信息
        const teacher = getRow('SELECT name FROM teachers WHERE id = ?', [classInfo.teacher_id]);
        
        // 获取班级学生列表 - 同时获取id(UUID), 学号(student_id), 姓名
        const students = getAll(
            `SELECT cs.*, s.name as studentName, s.student_id as studentNumber
             FROM class_students cs 
             LEFT JOIN students s ON cs.student_id = s.id 
             WHERE cs.class_id = ?`,
            [classId]
        );
        
        res.json({
            success: true,
            classInfo: {
                id: classInfo.id,
                name: classInfo.name,
                teacherId: classInfo.teacher_id,
                teacherName: teacher ? teacher.name : '',
                classCode: classInfo.class_code,
                students: students.map(s => ({
                    id: s.student_id,
                    studentId: s.studentNumber,
                    studentName: s.studentName || '',
                    joinedAt: s.joined_at
                })),
                createdAt: classInfo.created_at
            }
        });
    } catch (error) {
        console.error('获取班级详情失败:', error);
        res.status(500).json({ error: '获取班级详情失败' });
    }
});

// 提交作业
app.post('/api/submit', async (req, res) => {
    try {
        const { studentId, studentName, classId, homeworkId, homeworkTitle, imageData, essayContent, essayImages, aiScore, aiFeedback, isObjective } = req.body;

        console.log('===== 后端接收调试 =====');
        console.log('studentId:', studentId);
        console.log('studentName:', studentName);
        console.log('classId:', classId);
        console.log('homeworkId:', homeworkId);
        console.log('essayContent:', essayContent);
        console.log('aiScore:', aiScore);
        console.log('aiFeedback:', aiFeedback);
        console.log('imageData 是否存在:', !!imageData);
        console.log('essayImages:', essayImages);
        console.log('essayImages 类型:', typeof essayImages);
        console.log('essayImages 长度:', essayImages ? essayImages.length : 0);
        console.log('isObjective:', isObjective);

        if (!studentId || !studentName || !classId || (!imageData && !essayContent && !essayImages)) {
            return res.status(400).json({ error: '缺少必要参数' });
        }

        // 验证班级和学生
        const classInfo = getRow('SELECT * FROM classes WHERE id = ?', [classId]);
        if (!classInfo) {
            return res.status(404).json({ error: '班级不存在' });
        }

        const student = getRow('SELECT * FROM students WHERE id = ?', [studentId]);
        if (!student) {
            return res.status(403).json({ error: '学生不存在' });
        }

        // 检查学生是否在班级中
        const classStudent = getRow(
            'SELECT * FROM class_students WHERE class_id = ? AND student_id = ?',
            [classId, studentId]
        );
        if (!classStudent) {
            return res.status(403).json({ error: '学生不在该班级中' });
        }

        // 确保作业目录存在
        await ensureDirectoryExists(HOMEWORK_DIR);

        // 保存图片数组到本地
        const savedImagePaths = [];
        if (essayImages && Array.isArray(essayImages)) {
            for (let i = 0; i < essayImages.length; i++) {
                const imgBase64 = essayImages[i];
                if (imgBase64) {
                    const imageName = `${studentId}_${Date.now()}_${i}.png`;
                    const imagePath = path.join(HOMEWORK_DIR, imageName);
                    const base64Data = imgBase64.replace(/^data:image\/\w+;base64,/, '');
                    await fs.writeFile(imagePath, Buffer.from(base64Data, 'base64'));
                    savedImagePaths.push(`http://localhost:3002/images/${imageName}`);
                    console.log('图片保存成功:', imagePath);
                }
            }
        }
        console.log('保存的图片路径数组:', savedImagePaths);

        const submissionId = Date.now().toString();
        const now = new Date().toISOString();

        // 根据是否为客观题选择不同的表
        if (isObjective) {
            runSQL(
                `INSERT INTO objective_submissions (id, student_id, homework_id, class_id, answers, submitted_at, graded, ai_score, ai_feedback, score, feedback, graded_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [submissionId, studentId, homeworkId || null, classId, essayContent || '', now, 1, aiScore || null, aiFeedback || '', aiScore || 0, aiFeedback || '', now]
            );
        } else {
            // 保存单个图片
            let imagePath = null;
            if (imageData) {
                const imageName = `${studentId}_${Date.now()}.png`;
                imagePath = path.join(HOMEWORK_DIR, imageName);
                const base64Data = imageData.replace(/^data:image\/\w+;base64,/, '');
                await fs.writeFile(imagePath, Buffer.from(base64Data, 'base64'));
                imagePath = `/images/${imageName}`;
            }

            runSQL(
                `INSERT INTO submissions (id, student_id, homework_id, class_id, essay_content, image_data, essay_images, submitted_at, graded, ai_score, ai_feedback, score, feedback, graded_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [submissionId, studentId, homeworkId || null, classId, essayContent || '', imagePath, JSON.stringify(savedImagePaths), now, 1, aiScore || null, aiFeedback || '', aiScore || 0, aiFeedback || '', now]
            );
        }

        res.json({
            success: true,
            message: '作业提交成功',
            submissionId: submissionId
        });
    } catch (error) {
        console.error('提交作业失败:', error);
        res.status(500).json({ error: '提交作业失败' });
    }
});

// 获取班级的作业提交
app.get('/api/classes/:classId/submissions', async (req, res) => {
    try {
        const { classId } = req.params;
        
        const submissions = getAll(
            `SELECT s.*, st.name as studentName, h.title as homeworkTitle 
             FROM submissions s 
             LEFT JOIN students st ON s.student_id = st.id 
             LEFT JOIN homeworks h ON s.homework_id = h.id 
             WHERE s.class_id = ?`,
            [classId]
        );

        // 转换数据格式以匹配前端期望
        const formattedSubmissions = submissions.map(s => ({
            id: s.id,
            studentId: s.student_id,
            studentName: s.studentName || '',
            classId: s.class_id,
            homeworkId: s.homework_id,
            homeworkTitle: s.homeworkTitle || '',
            imageData: s.image_data,
            essayContent: s.essay_content,
            essayImages: s.essay_images ? JSON.parse(s.essay_images) : [],
            submittedAt: s.submitted_at,
            graded: s.graded === 1,
            aiScore: s.ai_score,
            aiFeedback: s.ai_feedback,
            score: s.score,
            feedback: s.feedback,
            gradedAt: s.graded_at
        }));

        res.json({
            success: true,
            submissions: formattedSubmissions
        });
    } catch (error) {
        console.error('获取作业提交失败:', error);
        res.status(500).json({ error: '获取作业提交失败' });
    }
});

// 获取单个作业详情
app.get('/api/homeworks/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        const homework = getRow('SELECT * FROM homeworks WHERE id = ?', [id]);

        if (!homework) {
            return res.status(404).json({ success: false, error: '作业不存在' });
        }

        const teacher = getRow('SELECT name FROM teachers WHERE id = ?', [homework.teacher_id]);
        const classInfo = getRow('SELECT name FROM classes WHERE id = ?', [homework.class_id]);

        res.json({
            success: true,
            homework: {
                id: homework.id,
                teacherId: homework.teacher_id,
                teacherName: teacher ? teacher.name : '',
                classId: homework.class_id,
                className: classInfo ? classInfo.name : '',
                title: homework.title,
                content: homework.content,
                deadline: homework.deadline,
                fullScore: homework.full_score,
                type: homework.type,
                createdAt: homework.created_at,
                updatedAt: homework.updated_at
            }
        });
    } catch (error) {
        console.error('获取作业失败:', error);
        res.status(500).json({ success: false, error: '获取作业失败' });
    }
});

// 获取指定作业的所有提交
app.get('/api/homeworks/:homeworkId/submissions', async (req, res) => {
    try {
        const { homeworkId } = req.params;
        
        const submissions = getAll(
            `SELECT s.*, st.name as studentName 
             FROM submissions s 
             LEFT JOIN students st ON s.student_id = st.id 
             WHERE s.homework_id = ?`,
            [homeworkId]
        );

        const formattedSubmissions = submissions.map(s => ({
            id: s.id,
            studentId: s.student_id,
            studentName: s.studentName || '',
            classId: s.class_id,
            homeworkId: s.homework_id,
            imageData: s.image_data,
            essayContent: s.essay_content,
            essayImages: s.essay_images ? JSON.parse(s.essay_images) : [],
            submittedAt: s.submitted_at,
            graded: s.graded === 1,
            aiScore: s.ai_score,
            aiFeedback: s.ai_feedback,
            score: s.score,
            feedback: s.feedback,
            gradedAt: s.graded_at
        }));

        res.json({
            success: true,
            submissions: formattedSubmissions
        });
    } catch (error) {
        console.error('获取作业提交失败:', error);
        res.status(500).json({ error: '获取作业提交失败' });
    }
});

// 批改作业
app.post('/api/grade/:submissionId', async (req, res) => {
    try {
        const { submissionId } = req.params;
        const { score, feedback } = req.body;

        if (!score || !feedback) {
            return res.status(400).json({ error: '分数和评语是必填项' });
        }

        // 先尝试从普通提交表查找
        let submission = getRow('SELECT * FROM submissions WHERE id = ?', [submissionId]);
        let tableName = 'submissions';

        // 如果没找到，尝试从客观题提交表查找
        if (!submission) {
            submission = getRow('SELECT * FROM objective_submissions WHERE id = ?', [submissionId]);
            tableName = 'objective_submissions';
        }

        if (!submission) {
            return res.status(404).json({ error: '作业不存在' });
        }

        const now = new Date().toISOString();
        runSQL(
            `UPDATE ${tableName} SET graded = 1, score = ?, feedback = ?, graded_at = ? WHERE id = ?`,
            [score, feedback, now, submissionId]
        );

        const updatedSubmission = getRow(`SELECT * FROM ${tableName} WHERE id = ?`, [submissionId]);

        res.json({
            success: true,
            message: '批改成功',
            submission: {
                id: updatedSubmission.id,
                studentId: updatedSubmission.student_id,
                classId: updatedSubmission.class_id,
                homeworkId: updatedSubmission.homework_id,
                graded: updatedSubmission.graded === 1,
                score: updatedSubmission.score,
                feedback: updatedSubmission.feedback,
                gradedAt: updatedSubmission.graded_at
            }
        });
    } catch (error) {
        console.error('批改作业失败:', error);
        res.status(500).json({ error: '批改作业失败' });
    }
});

// 获取学生的作业记录
app.get('/api/students/:studentId/submissions', async (req, res) => {
    try {
        const { studentId } = req.params;

        const submissions = getAll(
            `SELECT s.*, h.title as homeworkTitle, c.name as className 
             FROM submissions s 
             LEFT JOIN homeworks h ON s.homework_id = h.id 
             LEFT JOIN classes c ON s.class_id = c.id 
             WHERE s.student_id = ?`,
            [studentId]
        );

        const objectiveSubmissions = getAll(
            `SELECT os.*, h.title as homeworkTitle, c.name as className 
             FROM objective_submissions os 
             LEFT JOIN homeworks h ON os.homework_id = h.id 
             LEFT JOIN classes c ON os.class_id = c.id 
             WHERE os.student_id = ?`,
            [studentId]
        );

        const allSubmissions = [
            ...submissions.map(s => ({
                id: s.id,
                studentId: s.student_id,
                classId: s.class_id,
                className: s.className || '',
                homeworkId: s.homework_id,
                homeworkTitle: s.homeworkTitle || '',
                imageData: s.image_data,
                essayContent: s.essay_content,
                essayImages: s.essay_images ? JSON.parse(s.essay_images) : [],
                submittedAt: s.submitted_at,
                graded: s.graded === 1,
                aiScore: s.ai_score,
                aiFeedback: s.ai_feedback,
                score: s.score,
                feedback: s.feedback,
                gradedAt: s.graded_at
            })),
            ...objectiveSubmissions.map(s => ({
                id: s.id,
                studentId: s.student_id,
                classId: s.class_id,
                className: s.className || '',
                homeworkId: s.homework_id,
                homeworkTitle: s.homeworkTitle || '',
                essayContent: s.answers,
                submittedAt: s.submitted_at,
                graded: s.graded === 1,
                aiScore: s.ai_score,
                aiFeedback: s.ai_feedback,
                score: s.score,
                feedback: s.feedback,
                gradedAt: s.graded_at
            }))
        ];

        allSubmissions.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));

        res.json({
            success: true,
            submissions: allSubmissions
        });
    } catch (error) {
        console.error('获取作业记录失败:', error);
        res.status(500).json({ error: '获取作业记录失败' });
    }
});

// 获取学生的班级
app.get('/api/students/:studentId/classes', async (req, res) => {
  try {
    const { studentId } = req.params;
    
    const studentClasses = getAll(
      `SELECT c.*, t.name as teacherName 
       FROM classes c 
       LEFT JOIN teachers t ON c.teacher_id = t.id 
       INNER JOIN class_students cs ON c.id = cs.class_id 
       WHERE cs.student_id = ?`,
      [studentId]
    );
    
    const formattedClasses = studentClasses.map(c => {
      let studentCount = 0;
      try {
        const countResult = getRow('SELECT COUNT(*) as count FROM class_students WHERE class_id = ?', [c.id]);
        studentCount = countResult ? (Number(countResult.count) || 0) : 0;
      } catch (e) {}
      
      return {
        id: c.id,
        name: c.name,
        teacherId: c.teacher_id,
        teacherName: c.teacherName || '',
        classCode: c.class_code,
        studentCount: studentCount,
        createdAt: c.created_at
      };
    });

    res.json({
      success: true,
      classes: formattedClasses
    });
  } catch (error) {
    console.error('获取学生班级失败:', error);
    res.status(500).json({ error: '获取学生班级失败' });
  }
});

// ==================== 管理员API ====================

// 管理员登录
app.post('/api/admin/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        const admin = getRow('SELECT * FROM admins WHERE username = ? AND password = ?', [username, password]);
        
        if (admin) {
            const adminInfo = { id: admin.id, username: admin.username, name: admin.name };
            const token = 'admin_token_' + Date.now();
            
            res.json({
                success: true,
                admin: adminInfo,
                token
            });
        } else {
            res.status(401).json({ success: false, message: '用户名或密码错误' });
        }
    } catch (error) {
        console.error('管理员登录失败:', error);
        res.status(500).json({ success: false, message: '登录失败' });
    }
});

// 获取所有学生
app.get('/api/admin/students', async (req, res) => {
    try {
        const students = getAll('SELECT * FROM students ORDER BY created_at DESC');
        
        const studentsWithClass = students.map(student => {
            const studentClasses = getAll(
                `SELECT c.id, c.name FROM classes c 
                 INNER JOIN class_students cs ON c.id = cs.class_id 
                 WHERE cs.student_id = ?`,
                [student.id]
            );
            
            return {
                id: student.id,
                studentId: student.student_id,
                username: student.username,
                name: student.name,
                email: student.email || '',
                phone: student.phone || '',
                createdAt: student.created_at,
                classId: studentClasses.length > 0 ? studentClasses[0].id : '',
                className: studentClasses.length > 0 ? studentClasses[0].name : '',
                classIds: studentClasses.map(c => c.id),
                classNames: studentClasses.map(c => c.name)
            };
        });
        
        res.json({ success: true, students: studentsWithClass });
    } catch (error) {
        console.error('获取学生列表失败:', error);
        res.status(500).json({ success: false, message: '获取失败' });
    }
});

// 添加学生
app.post('/api/admin/students', async (req, res) => {
    try {
        const { studentId, name, classIds, username, password } = req.body;
        
        if (!studentId || !name || !username || !password) {
            return res.status(400).json({ success: false, message: '缺少必要参数' });
        }
        
        const existingStudent = getRow('SELECT * FROM students WHERE student_id = ?', [studentId]);
        if (existingStudent) {
            return res.status(400).json({ success: false, message: '学号已存在' });
        }
        
        const existingUser = getRow('SELECT * FROM students WHERE username = ?', [username]);
        if (existingUser) {
            return res.status(400).json({ success: false, message: '账号已存在' });
        }
        
        const newId = Date.now().toString();
        const now = new Date().toISOString();
        
        runSQL(
            `INSERT INTO students (id, student_id, username, password, name, created_at, updated_at) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [newId, studentId, username, password, name, now, now]
        );
        
        if (classIds && classIds.length > 0) {
            classIds.forEach(classId => {
                const classStudentId = `${classId}-${newId}`;
                runSQL(
                    `INSERT INTO class_students (id, class_id, student_id, joined_at) VALUES (?, ?, ?, ?)`,
                    [classStudentId, classId, newId, now]
                );
            });
        }
        
        res.json({ success: true, message: '添加成功' });
    } catch (error) {
        console.error('添加学生失败:', error);
        res.status(500).json({ success: false, message: '添加失败' });
    }
});

// 更新学生
app.put('/api/admin/students/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { studentId, name, classIds, username, password } = req.body;
        
        const student = getRow('SELECT * FROM students WHERE id = ?', [id]);
        if (!student) {
            return res.status(404).json({ success: false, message: '学生不存在' });
        }
        
        if (studentId && studentId !== student.student_id) {
            const existingStudent = getRow('SELECT * FROM students WHERE student_id = ? AND id != ?', [studentId, id]);
            if (existingStudent) {
                return res.status(400).json({ success: false, message: '学号已存在' });
            }
        }
        
        if (username && username !== student.username) {
            const existingUser = getRow('SELECT * FROM students WHERE username = ? AND id != ?', [username, id]);
            if (existingUser) {
                return res.status(400).json({ success: false, message: '账号已存在' });
            }
        }
        
        const now = new Date().toISOString();
        
        runSQL(
            `UPDATE students SET 
                student_id = COALESCE(?, student_id),
                username = COALESCE(?, username),
                name = COALESCE(?, name),
                updated_at = ?
             WHERE id = ?`,
            [studentId || null, username || null, name || null, now, id]
        );
        
        if (password) {
            runSQL('UPDATE students SET password = ? WHERE id = ?', [password, id]);
        }
        
        if (classIds && Array.isArray(classIds)) {
            runSQL('DELETE FROM class_students WHERE student_id = ?', [id]);
            
            classIds.forEach(classId => {
                const classStudentId = `${classId}-${id}`;
                runSQL(
                    `INSERT INTO class_students (id, class_id, student_id, joined_at) VALUES (?, ?, ?, ?)`,
                    [classStudentId, classId, id, now]
                );
            });
        }
        
        res.json({ success: true, message: '更新成功' });
    } catch (error) {
        console.error('更新学生失败:', error);
        res.status(500).json({ success: false, message: '更新失败' });
    }
});

// 删除学生
app.delete('/api/admin/students/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        const student = getRow('SELECT * FROM students WHERE id = ?', [id]);
        if (!student) {
            return res.status(404).json({ success: false, message: '学生不存在' });
        }
        
        runSQL('DELETE FROM students WHERE id = ?', [id]);
        runSQL('DELETE FROM class_students WHERE student_id = ?', [id]);
        
        res.json({ success: true, message: '删除成功' });
    } catch (error) {
        console.error('删除学生失败:', error);
        res.status(500).json({ success: false, message: '删除失败' });
    }
});

// 获取所有教师
app.get('/api/admin/teachers', async (req, res) => {
    try {
        const teachers = getAll('SELECT * FROM teachers ORDER BY created_at DESC');
        
        const teachersWithClasses = teachers.map(teacher => {
            const teacherClasses = getAll(
                'SELECT id, name FROM classes WHERE teacher_id = ?',
                [teacher.id]
            );
            
            return {
                id: teacher.id,
                username: teacher.username,
                name: teacher.name,
                email: teacher.email || '',
                phone: teacher.phone || '',
                subject: teacher.subject || '',
                createdAt: teacher.created_at,
                classIds: teacherClasses.map(c => c.id),
                classNames: teacherClasses.map(c => c.name)
            };
        });
        
        res.json({ success: true, teachers: teachersWithClasses });
    } catch (error) {
        console.error('获取教师列表失败:', error);
        res.status(500).json({ success: false, message: '获取失败' });
    }
});

// 添加教师
app.post('/api/admin/teachers', async (req, res) => {
    try {
        const { name, classIds, username, password, subject } = req.body;
        
        if (!name || !username || !password) {
            return res.status(400).json({ success: false, message: '缺少必要参数' });
        }
        
        const existingUser = getRow('SELECT * FROM teachers WHERE username = ?', [username]);
        if (existingUser) {
            return res.status(400).json({ success: false, message: '账号已存在' });
        }
        
        const newId = Date.now().toString();
        const now = new Date().toISOString();
        
        runSQL(
            `INSERT INTO teachers (id, username, password, name, subject, created_at, updated_at) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [newId, username, password, name, subject || null, now, now]
        );
        
        res.json({ success: true, message: '添加成功' });
    } catch (error) {
        console.error('添加教师失败:', error);
        res.status(500).json({ success: false, message: '添加失败' });
    }
});

// 更新教师
app.put('/api/admin/teachers/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, username, password, subject } = req.body;
        
        const teacher = getRow('SELECT * FROM teachers WHERE id = ?', [id]);
        if (!teacher) {
            return res.status(404).json({ success: false, message: '教师不存在' });
        }
        
        if (username && username !== teacher.username) {
            const existingUser = getRow('SELECT * FROM teachers WHERE username = ? AND id != ?', [username, id]);
            if (existingUser) {
                return res.status(400).json({ success: false, message: '账号已存在' });
            }
        }
        
        const now = new Date().toISOString();
        
        runSQL(
            `UPDATE teachers SET 
                username = COALESCE(?, username),
                name = COALESCE(?, name),
                subject = COALESCE(?, subject),
                updated_at = ?
             WHERE id = ?`,
            [username || null, name || null, subject || null, now, id]
        );
        
        if (password) {
            runSQL('UPDATE teachers SET password = ? WHERE id = ?', [password, id]);
        }
        
        res.json({ success: true, message: '更新成功' });
    } catch (error) {
        console.error('更新教师失败:', error);
        res.status(500).json({ success: false, message: '更新失败' });
    }
});

// 删除教师
app.delete('/api/admin/teachers/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        const teacher = getRow('SELECT * FROM teachers WHERE id = ?', [id]);
        if (!teacher) {
            return res.status(404).json({ success: false, message: '教师不存在' });
        }
        
        runSQL('DELETE FROM teachers WHERE id = ?', [id]);
        runSQL('UPDATE classes SET teacher_id = ? WHERE teacher_id = ?', ['', id]);
        
        res.json({ success: true, message: '删除成功' });
    } catch (error) {
        console.error('删除教师失败:', error);
        res.status(500).json({ success: false, message: '删除失败' });
    }
});

// 获取所有班级
app.get('/api/admin/classes', async (req, res) => {
    try {
        const classes = getAll('SELECT * FROM classes ORDER BY created_at DESC');
        
        const classesWithCount = classes.map(cls => {
            const studentCount = getRow(
                'SELECT COUNT(*) as count FROM class_students WHERE class_id = ?',
                [cls.id]
            );
            
            const teacher = getRow('SELECT name FROM teachers WHERE id = ?', [cls.teacher_id]);
            
            return {
                id: cls.id,
                name: cls.name,
                classCode: cls.class_code,
                teacherId: cls.teacher_id,
                teacherName: teacher ? teacher.name : '',
                createdAt: cls.created_at,
                studentCount: studentCount ? studentCount.count : 0
            };
        });
        
        res.json({ success: true, classes: classesWithCount });
    } catch (error) {
        console.error('获取班级列表失败:', error);
        res.status(500).json({ success: false, message: '获取失败' });
    }
});

// 添加班级
app.post('/api/admin/classes', async (req, res) => {
    try {
        const { name, classCode, teacherId } = req.body;
        
        if (!name || !classCode) {
            return res.status(400).json({ success: false, message: '缺少必要参数' });
        }
        
        const existingClass = getRow('SELECT * FROM classes WHERE class_code = ?', [classCode]);
        if (existingClass) {
            return res.status(400).json({ success: false, message: '班级代码已存在' });
        }
        
        const teacher = teacherId ? getRow('SELECT name FROM teachers WHERE id = ?', [teacherId]) : null;
        
        const newId = Date.now().toString();
        const now = new Date().toISOString();
        
        runSQL(
            `INSERT INTO classes (id, name, class_code, teacher_id, created_at) 
             VALUES (?, ?, ?, ?, ?)`,
            [newId, name, classCode, teacherId || '', now]
        );
        
        res.json({ 
            success: true, 
            message: '添加成功',
            class: {
                id: newId,
                name,
                classCode,
                teacherId: teacherId || '',
                teacherName: teacher ? teacher.name : ''
            }
        });
    } catch (error) {
        console.error('添加班级失败:', error);
        res.status(500).json({ success: false, message: '添加失败' });
    }
});

// 更新班级
app.put('/api/admin/classes/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, classCode, teacherId } = req.body;
        
        const cls = getRow('SELECT * FROM classes WHERE id = ?', [id]);
        if (!cls) {
            return res.status(404).json({ success: false, message: '班级不存在' });
        }
        
        if (classCode && classCode !== cls.class_code) {
            const existingClass = getRow('SELECT * FROM classes WHERE class_code = ? AND id != ?', [classCode, id]);
            if (existingClass) {
                return res.status(400).json({ success: false, message: '班级代码已存在' });
            }
        }
        
        runSQL(
            `UPDATE classes SET 
                name = COALESCE(?, name),
                class_code = COALESCE(?, class_code),
                teacher_id = COALESCE(?, teacher_id)
             WHERE id = ?`,
            [name || null, classCode || null, teacherId || null, id]
        );
        
        res.json({ success: true, message: '更新成功' });
    } catch (error) {
        console.error('更新班级失败:', error);
        res.status(500).json({ success: false, message: '更新失败' });
    }
});

// 删除班级
app.delete('/api/admin/classes/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        const cls = getRow('SELECT * FROM classes WHERE id = ?', [id]);
        if (!cls) {
            return res.status(404).json({ success: false, message: '班级不存在' });
        }
        
        runSQL('DELETE FROM classes WHERE id = ?', [id]);
        runSQL('DELETE FROM class_students WHERE class_id = ?', [id]);
        
        res.json({ success: true, message: '删除成功' });
    } catch (error) {
        console.error('删除班级失败:', error);
        res.status(500).json({ success: false, message: '删除失败' });
    }
});

// ==========================================
// 📝 作业发布 API
// ==========================================

// 教师发布作业
app.post('/api/homeworks', async (req, res) => {
    try {
        const { teacherId, teacherName, classId, className, title, content, deadline, fullScore, type } = req.body;
        
        if (!teacherId || !classId || !title) {
            return res.status(400).json({ success: false, message: '缺少必要参数' });
        }
        
        const newId = Date.now().toString();
        const now = new Date().toISOString();
        
        runSQL(
            `INSERT INTO homeworks (id, teacher_id, class_id, title, content, deadline, full_score, type, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [newId, teacherId, classId, title, content || '', deadline || null, fullScore || 50, type || 'composition', now, now]
        );
        
        res.json({ 
            success: true, 
            homework: {
                id: newId,
                teacherId,
                teacherName,
                classId,
                className,
                title,
                content: content || '',
                deadline: deadline || null,
                fullScore: fullScore || 50,
                type: type || 'composition',
                createdAt: now,
                updatedAt: now
            }, 
            message: '发布成功' 
        });
    } catch (error) {
        console.error('发布作业失败:', error);
        res.status(500).json({ success: false, message: '发布失败' });
    }
});

// ==========================================
// 🎯 客观题专用 API
// ==========================================

// 获取班级的客观题作业列表
app.get('/api/classes/:classId/objective-homeworks', async (req, res) => {
    try {
        const { classId } = req.params;
        
        const homeworks = getAll(
            `SELECT h.*, t.name as teacherName, c.name as className 
             FROM homeworks h 
             LEFT JOIN teachers t ON h.teacher_id = t.id 
             LEFT JOIN classes c ON h.class_id = c.id 
             WHERE h.class_id = ? AND h.type = 'objective'
             ORDER BY h.created_at DESC`,
            [classId]
        );
        
        const formattedHomeworks = homeworks.map(hw => ({
            id: hw.id,
            teacherId: hw.teacher_id,
            teacherName: hw.teacherName || '',
            classId: hw.class_id,
            className: hw.className || '',
            title: hw.title,
            content: hw.content,
            deadline: hw.deadline,
            fullScore: hw.full_score,
            type: hw.type,
            createdAt: hw.created_at,
            updatedAt: hw.updated_at
        }));
        
        res.json({ success: true, homeworks: formattedHomeworks });
    } catch (error) {
        console.error('获取作业列表失败:', error);
        res.status(500).json({ success: false, message: '获取失败' });
    }
});

// 获取班级的客观题提交列表
app.get('/api/classes/:classId/objective-submissions', async (req, res) => {
    try {
        const { classId } = req.params;
        
        const submissions = getAll(
            `SELECT os.*, st.name as studentName, h.title as homeworkTitle 
             FROM objective_submissions os 
             LEFT JOIN students st ON os.student_id = st.id 
             LEFT JOIN homeworks h ON os.homework_id = h.id 
             WHERE os.class_id = ?`,
            [classId]
        );
        
        const formattedSubmissions = submissions.map(s => ({
            id: s.id,
            studentId: s.student_id,
            studentName: s.studentName || '',
            classId: s.class_id,
            homeworkId: s.homework_id,
            homeworkTitle: s.homeworkTitle || '',
            answers: s.answers,
            submittedAt: s.submitted_at,
            graded: s.graded === 1,
            aiScore: s.ai_score,
            aiFeedback: s.ai_feedback,
            score: s.score,
            feedback: s.feedback,
            gradedAt: s.graded_at
        }));
        
        res.json({ success: true, submissions: formattedSubmissions });
    } catch (error) {
        console.error('获取作业提交失败:', error);
        res.status(500).json({ success: false, message: '获取失败' });
    }
});

// 批改客观题作业
app.post('/api/grade/objective/:submissionId', async (req, res) => {
    try {
        const { submissionId } = req.params;
        const { score, feedback } = req.body;
        
        if (!score || !feedback) {
            return res.status(400).json({ error: '分数和评语是必填项' });
        }
        
        const submission = getRow('SELECT * FROM objective_submissions WHERE id = ?', [submissionId]);
        if (!submission) {
            return res.status(404).json({ error: '作业不存在' });
        }
        
        const now = new Date().toISOString();
        runSQL(
            `UPDATE objective_submissions SET graded = 1, score = ?, feedback = ?, graded_at = ? WHERE id = ?`,
            [score, feedback, now, submissionId]
        );
        
        const updatedSubmission = getRow('SELECT * FROM objective_submissions WHERE id = ?', [submissionId]);
        
        res.json({ 
            success: true, 
            message: '批改成功', 
            submission: {
                id: updatedSubmission.id,
                studentId: updatedSubmission.student_id,
                classId: updatedSubmission.class_id,
                homeworkId: updatedSubmission.homework_id,
                graded: updatedSubmission.graded === 1,
                score: updatedSubmission.score,
                feedback: updatedSubmission.feedback,
                gradedAt: updatedSubmission.graded_at
            }
        });
    } catch (error) {
        console.error('批改作业失败:', error);
        res.status(500).json({ error: '批改作业失败' });
    }
});

// ==========================================
// 📝 普通作业 API
// ==========================================

// 获取教师的作业列表
app.get('/api/teachers/:teacherId/homeworks', async (req, res) => {
    try {
        const { teacherId } = req.params;
        const { classId } = req.query;
        
        let sql = `SELECT h.*, t.name as teacherName, c.name as className 
                   FROM homeworks h 
                   LEFT JOIN teachers t ON h.teacher_id = t.id 
                   LEFT JOIN classes c ON h.class_id = c.id 
                   WHERE h.teacher_id = ?`;
        const params = [teacherId];
        
        if (classId) {
            sql += ' AND h.class_id = ?';
            params.push(classId);
        }
        
        sql += ' ORDER BY h.created_at DESC';
        
        const homeworks = getAll(sql, params);
        
        const formattedHomeworks = homeworks.map(hw => ({
            id: hw.id,
            teacherId: hw.teacher_id,
            teacherName: hw.teacherName || '',
            classId: hw.class_id,
            className: hw.className || '',
            title: hw.title,
            content: hw.content,
            deadline: hw.deadline,
            fullScore: hw.full_score,
            type: hw.type,
            createdAt: hw.created_at,
            updatedAt: hw.updated_at
        }));
        
        res.json({ success: true, homeworks: formattedHomeworks });
    } catch (error) {
        console.error('获取作业列表失败:', error);
        res.status(500).json({ success: false, message: '获取失败' });
    }
});

// 获取班级的作业列表
app.get('/api/classes/:classId/homeworks', async (req, res) => {
    try {
        const { classId } = req.params;
        
        const homeworks = getAll(
            `SELECT h.*, t.name as teacherName, c.name as className 
             FROM homeworks h 
             LEFT JOIN teachers t ON h.teacher_id = t.id 
             LEFT JOIN classes c ON h.class_id = c.id 
             WHERE h.class_id = ?
             ORDER BY h.created_at DESC`,
            [classId]
        );
        
        const formattedHomeworks = homeworks.map(hw => ({
            id: hw.id,
            teacherId: hw.teacher_id,
            teacherName: hw.teacherName || '',
            classId: hw.class_id,
            className: hw.className || '',
            title: hw.title,
            content: hw.content,
            deadline: hw.deadline,
            fullScore: hw.full_score,
            type: hw.type,
            createdAt: hw.created_at,
            updatedAt: hw.updated_at
        }));
        
        res.json({ success: true, homeworks: formattedHomeworks });
    } catch (error) {
        console.error('获取作业列表失败:', error);
        res.status(500).json({ success: false, message: '获取失败' });
    }
});

// 更新作业
app.put('/api/homeworks/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { title, content, deadline, fullScore, type } = req.body;
        
        const homework = getRow('SELECT * FROM homeworks WHERE id = ?', [id]);
        if (!homework) {
            return res.status(404).json({ success: false, message: '作业不存在' });
        }
        
        const now = new Date().toISOString();
        
        runSQL(
            `UPDATE homeworks SET 
                title = COALESCE(?, title),
                content = COALESCE(?, content),
                deadline = COALESCE(?, deadline),
                full_score = COALESCE(?, full_score),
                type = COALESCE(?, type),
                updated_at = ?
             WHERE id = ?`,
            [title || null, content || null, deadline || null, fullScore || null, type || null, now, id]
        );
        
        const updatedHomework = getRow('SELECT * FROM homeworks WHERE id = ?', [id]);
        
        res.json({ 
            success: true, 
            homework: {
                id: updatedHomework.id,
                teacherId: updatedHomework.teacher_id,
                classId: updatedHomework.class_id,
                title: updatedHomework.title,
                content: updatedHomework.content,
                deadline: updatedHomework.deadline,
                fullScore: updatedHomework.full_score,
                type: updatedHomework.type,
                createdAt: updatedHomework.created_at,
                updatedAt: updatedHomework.updated_at
            }, 
            message: '更新成功' 
        });
    } catch (error) {
        console.error('更新作业失败:', error);
        res.status(500).json({ success: false, message: '更新失败' });
    }
});

// 删除作业
app.delete('/api/homeworks/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        const homework = getRow('SELECT * FROM homeworks WHERE id = ?', [id]);
        if (!homework) {
            return res.status(404).json({ success: false, message: '作业不存在' });
        }
        
        runSQL('DELETE FROM homeworks WHERE id = ?', [id]);
        
        res.json({ success: true, message: '删除成功' });
    } catch (error) {
        console.error('删除作业失败:', error);
        res.status(500).json({ success: false, message: '删除失败' });
    }
});

// 启动服务器
async function startServer() {
    try {
        await ensureDirectoryExists(HOMEWORK_DIR);
        
        app.listen(PORT, () => {
            console.log(`
==========================================
🔐 认证服务器启动成功！
==========================================
📡 服务器地址: http://localhost:${PORT}
🔍 健康检查: http://localhost:${PORT}/health
==========================================
            `);
        });
    } catch (error) {
        console.error('❌ 服务器启动失败:', error);
        process.exit(1);
    }
}

startServer();