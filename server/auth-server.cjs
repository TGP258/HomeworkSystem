// auth-server.js
const express = require('express');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = 3002;
const HOMEWORK_DIR = 'D:/homework';

// 确保作业目录存在
async function ensureDirectoryExists(dirPath) {
    try {
        await fs.access(dirPath);
    } catch (error) {
        await fs.mkdir(dirPath, { recursive: true });
    }
}

// 数据文件路径
const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const CLASSES_FILE = path.join(DATA_DIR, 'classes.json');
const SUBMISSIONS_FILE = path.join(DATA_DIR, 'submissions.json');
const HOMEWORKS_FILE = path.join(DATA_DIR, 'homeworks.json');
const OBJECTIVE_HOMEWORKS_FILE = path.join(DATA_DIR, 'objective_homeworks.json');
const OBJECTIVE_SUBMISSIONS_FILE = path.join(DATA_DIR, 'objective_submissions.json');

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

// 初始化数据目录
async function initDataDirectory() {
    try {
        await fs.mkdir(DATA_DIR, { recursive: true });

        // 初始化用户文件
        try {
            await fs.access(USERS_FILE);
        } catch {
            await fs.writeFile(USERS_FILE, JSON.stringify({
                teachers: [],
                students: [],
                users: []
            }, null, 2));
        }

        // 初始化班级文件
        try {
            await fs.access(CLASSES_FILE);
        } catch {
            await fs.writeFile(CLASSES_FILE, JSON.stringify({
                classes: []
            }, null, 2));
        }

        // 初始化提交记录文件
        try {
            await fs.access(SUBMISSIONS_FILE);
        } catch {
            await fs.writeFile(SUBMISSIONS_FILE, JSON.stringify({
                submissions: []
            }, null, 2));
        }

        // 初始化作业发布文件
        try {
            await fs.access(HOMEWORKS_FILE);
        } catch {
            await fs.writeFile(HOMEWORKS_FILE, JSON.stringify({
                homeworks: []
            }, null, 2));
        }

        console.log('✅ 数据目录初始化完成');
        return true;
    } catch (error) {
        console.error('❌ 初始化数据目录失败:', error);
        return false;
    }
}

// 健康检查
app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: '认证与班级管理服务' });
});

// 注册用户
app.post('/api/register', async (req, res) => {
    try {
        const { name, studentId, role, password } = req.body;

        if (!name || !role || !password) {
            return res.status(400).json({ error: '姓名、角色和密码是必填项' });
        }

        if (role === 'student' && !studentId) {
            return res.status(400).json({ error: '学生必须提供学号' });
        }

        const data = JSON.parse(await fs.readFile(USERS_FILE, 'utf8'));

        // 检查用户是否已存在
        const existingUser = data.users.find(u =>
            (role === 'student' && u.studentId === studentId) ||
            (role === 'teacher' && u.name === name && u.role === 'teacher')
        );

        if (existingUser) {
            return res.status(409).json({ error: '用户已存在' });
        }

        const newUser = {
            id: Date.now().toString(),
            name,
            studentId: role === 'student' ? studentId : null,
            role,
            password, // 注意：实际项目中应该加密存储
            createdAt: new Date().toISOString(),
            classes: role === 'student' ? [] : null
        };

        data.users.push(newUser);
        if (role === 'teacher') {
            data.teachers.push(newUser);
        } else {
            data.students.push(newUser);
        }

        await fs.writeFile(USERS_FILE, JSON.stringify(data, null, 2));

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

        const data = JSON.parse(await fs.readFile(USERS_FILE, 'utf8'));

        let user;
        if (role === 'student') {
            if (!studentId && !username) {
                return res.status(400).json({ error: '学号或用户名是必填项' });
            }
            user = data.users.find(u =>
                u.role === 'student' && 
                (u.studentId === studentId || u.username === username) && 
                u.password === password
            );
        } else {
            if (!username) {
                return res.status(400).json({ error: '账号是必填项' });
            }
            user = data.users.find(u =>
                u.role === 'teacher' && u.username === username && u.password === password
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
                role: user.role,
                studentId: user.studentId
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

        const data = JSON.parse(await fs.readFile(CLASSES_FILE, 'utf8'));
        const users = JSON.parse(await fs.readFile(USERS_FILE, 'utf8'));

        const teacher = users.teachers.find(t => t.id === teacherId);
        if (!teacher) {
            return res.status(404).json({ error: '教师不存在' });
        }

        const classCode = Math.random().toString(36).substring(2, 8).toUpperCase();

        const newClass = {
            id: Date.now().toString(),
            name,
            teacherId,
            teacherName: teacher.name,
            classCode,
            description: description || '',
            students: [],
            createdAt: new Date().toISOString()
        };

        data.classes.push(newClass);
        await fs.writeFile(CLASSES_FILE, JSON.stringify(data, null, 2));

        res.json({
            success: true,
            message: '班级创建成功',
            classInfo: newClass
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

        const classesData = JSON.parse(await fs.readFile(CLASSES_FILE, 'utf8'));
        const usersData = JSON.parse(await fs.readFile(USERS_FILE, 'utf8'));

        const targetClass = classesData.classes.find(c => c.classCode.toUpperCase() === classCode.toUpperCase());
        if (!targetClass) {
            return res.status(404).json({ error: '班级不存在' });
        }

        // 检查学生是否已在班级中
        if (targetClass.students.some(s => s.studentId === studentId)) {
            return res.status(409).json({ error: '学生已在班级中' });
        }

        // 添加学生到班级
        targetClass.students.push({
            studentId,
            studentName,
            joinedAt: new Date().toISOString()
        });

        // 更新用户信息
        const student = usersData.users.find(u => u.role === 'student' && u.studentId === studentId);
        if (student) {
            if (!student.classes) student.classes = [];
            student.classes.push(targetClass.id);
        }

        await fs.writeFile(CLASSES_FILE, JSON.stringify(classesData, null, 2));
        await fs.writeFile(USERS_FILE, JSON.stringify(usersData, null, 2));

        res.json({
            success: true,
            message: '加入班级成功',
            classInfo: {
                id: targetClass.id,
                name: targetClass.name,
                teacherName: targetClass.teacherName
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
        const data = JSON.parse(await fs.readFile(CLASSES_FILE, 'utf8'));

        const teacherClasses = data.classes.filter(c => c.teacherId === teacherId);

        res.json({
            success: true,
            classes: teacherClasses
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
        const data = JSON.parse(await fs.readFile(CLASSES_FILE, 'utf8'));

        const classInfo = data.classes.find(c => c.id === classId);
        if (!classInfo) {
            return res.status(404).json({ error: '班级不存在' });
        }

        res.json({
            success: true,
            classInfo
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

        // 根据是否为客观题选择对应的文件
        const SUBMISSION_FILE_TO_USE = isObjective ? OBJECTIVE_SUBMISSIONS_FILE : SUBMISSIONS_FILE;
        const submissionsData = JSON.parse(await fs.readFile(SUBMISSION_FILE_TO_USE, 'utf8'));
        const classesData = JSON.parse(await fs.readFile(CLASSES_FILE, 'utf8'));

        // 验证班级和学生
        const classInfo = classesData.classes.find(c => c.id === classId);
        if (!classInfo) {
            return res.status(404).json({ error: '班级不存在' });
        }

        if (!classInfo.students.some(s => s.studentId === studentId)) {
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

        const submission = {
            id: Date.now().toString(),
            studentId,
            studentName,
            classId,
            className: classInfo.name,
            homeworkId: homeworkId || null,
            homeworkTitle: homeworkTitle || '',
            imageData: imageData || null,
            essayContent: essayContent || '',
            essayImages: savedImagePaths,
            submittedAt: new Date().toISOString(),
            graded: isObjective ? true : false,
            aiScore: aiScore || null,
            aiFeedback: aiFeedback || '',
            score: isObjective ? aiScore : 0,
            feedback: isObjective ? aiFeedback : '',
            gradedAt: isObjective ? new Date().toISOString() : null
        };

        // 如果单个图片数据存在，也保存到文件
        if (imageData) {
            const imageName = `${studentId}_${Date.now()}.png`;
            const imagePath = path.join(HOMEWORK_DIR, imageName);
            const base64Data = imageData.replace(/^data:image\/\w+;base64,/, '');
            await fs.writeFile(imagePath, Buffer.from(base64Data, 'base64'));
            submission.imagePath = `/images/${imageName}`;
        }

        submissionsData.submissions.push(submission);
        await fs.writeFile(SUBMISSION_FILE_TO_USE, JSON.stringify(submissionsData, null, 2));

        res.json({
            success: true,
            message: '作业提交成功',
            submissionId: submission.id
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
        const data = JSON.parse(await fs.readFile(SUBMISSIONS_FILE, 'utf8'));

        const classSubmissions = data.submissions.filter(s => s.classId === classId);

        res.json({
            success: true,
            submissions: classSubmissions
        });
    } catch (error) {
        console.error('获取作业提交失败:', error);
        res.status(500).json({ error: '获取作业提交失败' });
    }
});

// 获取单个作业详情（同时查找普通作业和客观题作业）
app.get('/api/homeworks/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        // 先从普通作业中查找
        let homeworkData = JSON.parse(await fs.readFile(HOMEWORKS_FILE, 'utf8'));
        let homework = homeworkData.homeworks.find(h => h.id === id);
        
        // 如果没找到，从客观题作业中查找
        if (!homework) {
            const objectiveHomeworkData = JSON.parse(await fs.readFile(OBJECTIVE_HOMEWORKS_FILE, 'utf8'));
            homework = objectiveHomeworkData.homeworks.find(h => h.id === id);
        }

        if (!homework) {
            return res.status(404).json({ success: false, error: '作业不存在' });
        }

        res.json({
            success: true,
            homework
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
        const data = JSON.parse(await fs.readFile(SUBMISSIONS_FILE, 'utf8'));

        const homeworkSubmissions = data.submissions.filter(s => s.homeworkId === homeworkId);

        res.json({
            success: true,
            submissions: homeworkSubmissions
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

        // 先尝试从客观题提交文件查找
        const objectiveData = JSON.parse(await fs.readFile(OBJECTIVE_SUBMISSIONS_FILE, 'utf8'));
        let submission = objectiveData.submissions.find(s => s.id === submissionId);
        let fileToWrite = OBJECTIVE_SUBMISSIONS_FILE;
        let dataToWrite = objectiveData;

        // 如果没找到，尝试从普通提交文件查找
        if (!submission) {
            const normalData = JSON.parse(await fs.readFile(SUBMISSIONS_FILE, 'utf8'));
            submission = normalData.submissions.find(s => s.id === submissionId);
            fileToWrite = SUBMISSIONS_FILE;
            dataToWrite = normalData;
        }

        if (!submission) {
            return res.status(404).json({ error: '作业不存在' });
        }

        submission.graded = true;
        submission.score = score;
        submission.feedback = feedback;
        submission.gradedAt = new Date().toISOString();

        await fs.writeFile(fileToWrite, JSON.stringify(dataToWrite, null, 2));

        res.json({
            success: true,
            message: '批改成功',
            submission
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

        // 读取普通作业提交
        const submissionsData = JSON.parse(await fs.readFile(SUBMISSIONS_FILE, 'utf8'));
        let studentSubmissions = submissionsData.submissions.filter(s => s.studentId === studentId);

        // 读取客观题作业提交
        const objectiveSubmissionsData = JSON.parse(await fs.readFile(OBJECTIVE_SUBMISSIONS_FILE, 'utf8'));
        const objectiveSubmissions = objectiveSubmissionsData.submissions.filter(s => s.studentId === studentId);

        // 合并两个列表
        studentSubmissions = [...studentSubmissions, ...objectiveSubmissions];

        // 按提交时间倒序排列
        studentSubmissions.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));

        res.json({
            success: true,
            submissions: studentSubmissions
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
    const usersData = JSON.parse(await fs.readFile(USERS_FILE, 'utf8'));
    const classesData = JSON.parse(await fs.readFile(CLASSES_FILE, 'utf8'));

    // 找到学生
    const student = usersData.students.find(s => s.studentId === studentId);
    
    let studentClasses;
    // 优先使用学生自己的 classes 数组
    if (student && student.classes && student.classes.length > 0) {
      studentClasses = student.classes
        .map(classId => classesData.classes.find(c => c.id === classId))
        .filter(Boolean);
    } else {
      // 如果没有，则从班级数据中查找
      studentClasses = classesData.classes.filter(c => 
        c.students.some(s => s.studentId === studentId)
      );
    }

    res.json({
      success: true,
      classes: studentClasses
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
        
        if (username === 'admin' && password === 'admin123') {
            const admin = { id: 'admin001', username: 'admin', name: '超级管理员' };
            const token = 'admin_token_' + Date.now();
            
            res.json({
                success: true,
                admin,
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
        const data = JSON.parse(await fs.readFile(USERS_FILE, 'utf8'));
        const classesData = JSON.parse(await fs.readFile(CLASSES_FILE, 'utf8'));
        
        const studentsWithClass = data.students.map(student => {
            // 优先使用学生自己的 classes 数组，如果没有则从班级数据中查找
            let classIds = student.classes || [];
            if (!classIds || classIds.length === 0) {
                const studentClasses = classesData.classes.filter(c => c.students.some(s => s.studentId === student.studentId));
                classIds = studentClasses.map(c => c.id);
            }
            
            const studentClasses = classIds.map(id => classesData.classes.find(c => c.id === id)).filter(Boolean);
            
            return {
                ...student,
                className: studentClasses.length > 0 ? studentClasses[0].name : '',
                classId: studentClasses.length > 0 ? studentClasses[0].id : '',
                classIds: classIds,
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
        
        const data = JSON.parse(await fs.readFile(USERS_FILE, 'utf8'));
        
        if (data.students.some(s => s.studentId === studentId)) {
            return res.status(400).json({ success: false, message: '学号已存在' });
        }
        
        if (data.users.some(u => u.username === username)) {
            return res.status(400).json({ success: false, message: '账号已存在' });
        }
        
        const student = {
            id: Date.now().toString(),
            studentId,
            name,
            username,
            password,
            role: 'student',
            classes: classIds || []
        };
        
        data.students.push(student);
        data.users.push({ 
            id: student.id, 
            username, 
            password, 
            role: 'student', 
            studentId,
            name,
            classes: classIds || []
        });

        await fs.writeFile(USERS_FILE, JSON.stringify(data, null, 2));
        
        if (classIds && classIds.length > 0) {
            const classesData = JSON.parse(await fs.readFile(CLASSES_FILE, 'utf8'));
            classIds.forEach(classId => {
                const cls = classesData.classes.find(c => c.id === classId);
                if (cls) {
                    cls.students.push({ 
                        studentId, 
                        studentName: name,
                        joinedAt: new Date().toISOString()
                    });
                }
            });
            await fs.writeFile(CLASSES_FILE, JSON.stringify(classesData, null, 2));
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
        
        const data = JSON.parse(await fs.readFile(USERS_FILE, 'utf8'));
        const index = data.students.findIndex(s => s.id === id);
        
        if (index === -1) {
            return res.status(404).json({ success: false, message: '学生不存在' });
        }
        
        if (studentId && studentId !== data.students[index].studentId) {
            if (data.students.some(s => s.studentId === studentId)) {
                return res.status(400).json({ success: false, message: '学号已存在' });
            }
        }
        
        if (username && username !== data.students[index].username) {
            if (data.users.some(u => u.username === username)) {
                return res.status(400).json({ success: false, message: '账号已存在' });
            }
        }
        
        // 更新学生信息
        data.students[index] = {
            ...data.students[index],
            ...(studentId && { studentId }),
            ...(name && { name }),
            ...(username && { username }),
            ...(password && { password }),
            ...(classIds && { classes: classIds })
        };
        
        const userIndex = data.users.findIndex(u => u.id === id);
        if (userIndex !== -1) {
            data.users[userIndex] = {
                ...data.users[userIndex],
                ...(studentId && { studentId }),
                ...(name && { name }),
                ...(username && { username }),
                ...(password && { password }),
                ...(classIds && { classes: classIds })
            };
        }
        
        await fs.writeFile(USERS_FILE, JSON.stringify(data, null, 2));
        
        // 更新班级信息
        if (classIds && Array.isArray(classIds)) {
            const classesData = JSON.parse(await fs.readFile(CLASSES_FILE, 'utf8'));
            
            // 先从所有班级移除学生
            classesData.classes.forEach(cls => {
                const studentIndex = cls.students.findIndex(s => s.studentId === data.students[index].studentId);
                if (studentIndex !== -1) {
                    cls.students.splice(studentIndex, 1);
                }
            });
            
            // 再添加到指定班级
            classIds.forEach(classId => {
                const targetClass = classesData.classes.find(c => c.id === classId);
                if (targetClass) {
                    targetClass.students.push({ 
                        studentId: data.students[index].studentId, 
                        studentName: data.students[index].name,
                        joinedAt: new Date().toISOString()
                    });
                }
            });
            
            await fs.writeFile(CLASSES_FILE, JSON.stringify(classesData, null, 2));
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
        
        const data = JSON.parse(await fs.readFile(USERS_FILE, 'utf8'));
        const student = data.students.find(s => s.id === id);
        
        if (!student) {
            return res.status(404).json({ success: false, message: '学生不存在' });
        }
        
        data.students = data.students.filter(s => s.id !== id);
        data.users = data.users.filter(u => u.id !== id);
        
        await fs.writeFile(USERS_FILE, JSON.stringify(data, null, 2));
        
        const classesData = JSON.parse(await fs.readFile(CLASSES_FILE, 'utf8'));
        classesData.classes.forEach(cls => {
            cls.students = cls.students.filter(s => s.studentId !== student.studentId);
        });
        await fs.writeFile(CLASSES_FILE, JSON.stringify(classesData, null, 2));
        
        res.json({ success: true, message: '删除成功' });
    } catch (error) {
        console.error('删除学生失败:', error);
        res.status(500).json({ success: false, message: '删除失败' });
    }
});

// 获取所有教师
app.get('/api/admin/teachers', async (req, res) => {
    try {
        const data = JSON.parse(await fs.readFile(USERS_FILE, 'utf8'));
        const classesData = JSON.parse(await fs.readFile(CLASSES_FILE, 'utf8'));
        
        const teachersWithClasses = data.teachers.map(teacher => {
            const teacherClasses = classesData.classes.filter(c => c.teacherId === teacher.id);
            return {
                ...teacher,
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
        const { name, classIds, username, password } = req.body;
        
        if (!name || !username || !password) {
            return res.status(400).json({ success: false, message: '缺少必要参数' });
        }
        
        const data = JSON.parse(await fs.readFile(USERS_FILE, 'utf8'));
        
        if (data.users.some(u => u.username === username)) {
            return res.status(400).json({ success: false, message: '账号已存在' });
        }
        
        const teacher = {
            id: Date.now().toString(),
            name,
            username,
            password,
            role: 'teacher'
        };
        
        data.teachers.push(teacher);
        data.users.push({ id: teacher.id, username, password, role: 'teacher', name });

        await fs.writeFile(USERS_FILE, JSON.stringify(data, null, 2));
        
        if (classIds && Array.isArray(classIds)) {
            const classesData = JSON.parse(await fs.readFile(CLASSES_FILE, 'utf8'));
            classIds.forEach(classId => {
                const cls = classesData.classes.find(c => c.id === classId);
                if (cls) {
                    cls.teacherId = teacher.id;
                    cls.teacherName = name;
                }
            });
            await fs.writeFile(CLASSES_FILE, JSON.stringify(classesData, null, 2));
        }
        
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
        const { name, classIds, username, password } = req.body;
        
        const data = JSON.parse(await fs.readFile(USERS_FILE, 'utf8'));
        const index = data.teachers.findIndex(t => t.id === id);
        
        if (index === -1) {
            return res.status(404).json({ success: false, message: '教师不存在' });
        }
        
        if (username && username !== data.teachers[index].username) {
            if (data.users.some(u => u.username === username)) {
                return res.status(400).json({ success: false, message: '账号已存在' });
            }
        }
        
        data.teachers[index] = {
            ...data.teachers[index],
            ...(name && { name }),
            ...(username && { username }),
            ...(password && { password })
        };
        
        const userIndex = data.users.findIndex(u => u.id === id);
        if (userIndex !== -1) {
            data.users[userIndex] = {
                ...data.users[userIndex],
                ...(username && { username }),
                ...(password && { password })
            };
        }
        
        await fs.writeFile(USERS_FILE, JSON.stringify(data, null, 2));
        
        if (classIds && Array.isArray(classIds)) {
            const classesData = JSON.parse(await fs.readFile(CLASSES_FILE, 'utf8'));
            
            classesData.classes.forEach(cls => {
                if (cls.teacherId === id) {
                    cls.teacherId = '';
                    cls.teacherName = '';
                }
            });
            
            classIds.forEach(classId => {
                const cls = classesData.classes.find(c => c.id === classId);
                if (cls) {
                    cls.teacherId = id;
                    cls.teacherName = data.teachers[index].name;
                }
            });
            
            await fs.writeFile(CLASSES_FILE, JSON.stringify(classesData, null, 2));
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
        
        const data = JSON.parse(await fs.readFile(USERS_FILE, 'utf8'));
        const teacher = data.teachers.find(t => t.id === id);
        
        if (!teacher) {
            return res.status(404).json({ success: false, message: '教师不存在' });
        }
        
        data.teachers = data.teachers.filter(t => t.id !== id);
        data.users = data.users.filter(u => u.id !== id);
        
        await fs.writeFile(USERS_FILE, JSON.stringify(data, null, 2));
        
        const classesData = JSON.parse(await fs.readFile(CLASSES_FILE, 'utf8'));
        classesData.classes.forEach(cls => {
            if (cls.teacherId === id) {
                cls.teacherId = '';
                cls.teacherName = '';
            }
        });
        await fs.writeFile(CLASSES_FILE, JSON.stringify(classesData, null, 2));
        
        res.json({ success: true, message: '删除成功' });
    } catch (error) {
        console.error('删除教师失败:', error);
        res.status(500).json({ success: false, message: '删除失败' });
    }
});

// 获取所有班级
app.get('/api/admin/classes', async (req, res) => {
    try {
        const data = JSON.parse(await fs.readFile(CLASSES_FILE, 'utf8'));
        
        const classesWithCount = data.classes.map(cls => ({
            ...cls,
            studentCount: cls.students.length
        }));
        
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
        
        const data = JSON.parse(await fs.readFile(CLASSES_FILE, 'utf8'));
        
        if (data.classes.some(c => c.classCode === classCode)) {
            return res.status(400).json({ success: false, message: '班级代码已存在' });
        }
        
        const usersData = JSON.parse(await fs.readFile(USERS_FILE, 'utf8'));
        const teacher = usersData.teachers.find(t => t.id === teacherId);
        
        const cls = {
            id: Date.now().toString(),
            name,
            classCode,
            teacherId: teacherId || '',
            teacherName: teacher?.name || '',
            students: []
        };
        
        data.classes.push(cls);
        await fs.writeFile(CLASSES_FILE, JSON.stringify(data, null, 2));
        
        res.json({ success: true, message: '添加成功' });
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
        
        const data = JSON.parse(await fs.readFile(CLASSES_FILE, 'utf8'));
        const index = data.classes.findIndex(c => c.id === id);
        
        if (index === -1) {
            return res.status(404).json({ success: false, message: '班级不存在' });
        }
        
        if (classCode && classCode !== data.classes[index].classCode) {
            if (data.classes.some(c => c.classCode === classCode)) {
                return res.status(400).json({ success: false, message: '班级代码已存在' });
            }
        }
        
        const usersData = JSON.parse(await fs.readFile(USERS_FILE, 'utf8'));
        const teacher = usersData.teachers.find(t => t.id === teacherId);
        
        data.classes[index] = {
            ...data.classes[index],
            ...(name && { name }),
            ...(classCode && { classCode }),
            ...(teacherId && { teacherId }),
            ...(teacher && { teacherName: teacher.name })
        };
        
        await fs.writeFile(CLASSES_FILE, JSON.stringify(data, null, 2));
        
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
        
        const data = JSON.parse(await fs.readFile(CLASSES_FILE, 'utf8'));
        const cls = data.classes.find(c => c.id === id);
        
        if (!cls) {
            return res.status(404).json({ success: false, message: '班级不存在' });
        }
        
        data.classes = data.classes.filter(c => c.id !== id);
        await fs.writeFile(CLASSES_FILE, JSON.stringify(data, null, 2));
        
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
        
        const homework = {
            id: Date.now().toString(),
            teacherId,
            teacherName,
            classId,
            className,
            title,
            content: content || '',
            deadline: deadline || null,
            fullScore: fullScore || 50,
            type: type || 'composition',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        // 根据作业类型保存到不同文件
        if (type === 'objective') {
            const data = JSON.parse(await fs.readFile(OBJECTIVE_HOMEWORKS_FILE, 'utf8'));
            data.homeworks.push(homework);
            await fs.writeFile(OBJECTIVE_HOMEWORKS_FILE, JSON.stringify(data, null, 2));
        } else {
            const data = JSON.parse(await fs.readFile(HOMEWORKS_FILE, 'utf8'));
            data.homeworks.push(homework);
            await fs.writeFile(HOMEWORKS_FILE, JSON.stringify(data, null, 2));
        }
        
        res.json({ success: true, homework, message: '发布成功' });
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
        
        const homeworkData = JSON.parse(await fs.readFile(OBJECTIVE_HOMEWORKS_FILE, 'utf8'));
        const classData = JSON.parse(await fs.readFile(CLASSES_FILE, 'utf8'));
        
        let homeworks = homeworkData.homeworks.filter(h => h.classId === classId);
        
        const classInfo = classData.classes.find(c => c.id === classId);
        if (classInfo) {
            homeworks = homeworks.map(hw => ({
                ...hw,
                className: hw.className || classInfo.name
            }));
        }
        
        homeworks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        
        res.json({ success: true, homeworks });
    } catch (error) {
        console.error('获取作业列表失败:', error);
        res.status(500).json({ success: false, message: '获取失败' });
    }
});

// 获取班级的客观题提交列表
app.get('/api/classes/:classId/objective-submissions', async (req, res) => {
    try {
        const { classId } = req.params;
        const data = JSON.parse(await fs.readFile(OBJECTIVE_SUBMISSIONS_FILE, 'utf8'));
        
        const classSubmissions = data.submissions.filter(s => s.classId === classId);
        
        res.json({ success: true, submissions: classSubmissions });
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
        
        const data = JSON.parse(await fs.readFile(OBJECTIVE_SUBMISSIONS_FILE, 'utf8'));
        
        const submission = data.submissions.find(s => s.id === submissionId);
        if (!submission) {
            return res.status(404).json({ error: '作业不存在' });
        }
        
        submission.graded = true;
        submission.score = score;
        submission.feedback = feedback;
        submission.gradedAt = new Date().toISOString();
        
        await fs.writeFile(OBJECTIVE_SUBMISSIONS_FILE, JSON.stringify(data, null, 2));
        
        res.json({ success: true, message: '批改成功', submission });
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
        
        const data = JSON.parse(await fs.readFile(HOMEWORKS_FILE, 'utf8'));
        let homeworks = data.homeworks.filter(h => h.teacherId === teacherId);
        
        if (classId) {
            homeworks = homeworks.filter(h => h.classId === classId);
        }
        
        // 按创建时间倒序排列
        homeworks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        
        res.json({ success: true, homeworks });
    } catch (error) {
        console.error('获取作业列表失败:', error);
        res.status(500).json({ success: false, message: '获取失败' });
    }
});

// 获取班级的作业列表（包含普通作业和客观题作业）
app.get('/api/classes/:classId/homeworks', async (req, res) => {
    try {
        const { classId } = req.params;
        
        const homeworkData = JSON.parse(await fs.readFile(HOMEWORKS_FILE, 'utf8'));
        const objectiveHomeworkData = JSON.parse(await fs.readFile(OBJECTIVE_HOMEWORKS_FILE, 'utf8'));
        const classData = JSON.parse(await fs.readFile(CLASSES_FILE, 'utf8'));
        
        // 获取普通作业
        let homeworks = homeworkData.homeworks.filter(h => h.classId === classId);
        
        // 获取客观题作业
        const objectiveHomeworks = objectiveHomeworkData.homeworks.filter(h => h.classId === classId);
        
        // 合并作业列表
        homeworks = [...homeworks, ...objectiveHomeworks];
        
        // 确保每个作业都有 className
        const classInfo = classData.classes.find(c => c.id === classId);
        if (classInfo) {
            homeworks = homeworks.map(hw => ({
                ...hw,
                className: hw.className || classInfo.name
            }));
        }
        
        // 按创建时间倒序排列
        homeworks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        
        res.json({ success: true, homeworks });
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
        
        const data = JSON.parse(await fs.readFile(HOMEWORKS_FILE, 'utf8'));
        const index = data.homeworks.findIndex(h => h.id === id);
        
        if (index === -1) {
            return res.status(404).json({ success: false, message: '作业不存在' });
        }
        
        data.homeworks[index] = {
            ...data.homeworks[index],
            ...(title && { title }),
            ...(content !== undefined && { content }),
            ...(deadline !== undefined && { deadline }),
            ...(fullScore && { fullScore }),
            ...(type && { type }),
            updatedAt: new Date().toISOString()
        };
        
        await fs.writeFile(HOMEWORKS_FILE, JSON.stringify(data, null, 2));
        
        res.json({ success: true, homework: data.homeworks[index], message: '更新成功' });
    } catch (error) {
        console.error('更新作业失败:', error);
        res.status(500).json({ success: false, message: '更新失败' });
    }
});

// 删除作业
app.delete('/api/homeworks/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        const data = JSON.parse(await fs.readFile(HOMEWORKS_FILE, 'utf8'));
        data.homeworks = data.homeworks.filter(h => h.id !== id);
        
        await fs.writeFile(HOMEWORKS_FILE, JSON.stringify(data, null, 2));
        
        res.json({ success: true, message: '删除成功' });
    } catch (error) {
        console.error('删除作业失败:', error);
        res.status(500).json({ success: false, message: '删除失败' });
    }
});

// 启动服务器
async function startServer() {
    const initialized = await initDataDirectory();
    if (!initialized) {
        console.error('❌ 数据目录初始化失败');
        process.exit(1);
    }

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
}

startServer();