import * as fsSync from 'fs';
import path from 'path';
import { getDB, transaction } from './database.js';

const dataDir = path.join(process.cwd(), 'server/data');

export async function migrateData() {
  console.log('🔄 检查是否需要数据迁移...');

  try {
    // 检查数据库是否已有数据，如果有则跳过迁移
    const db = getDB();
    const teacherCount = db.prepare('SELECT COUNT(*) as count FROM teachers').get();
    if (teacherCount.count > 0) {
      console.log('✅ 数据库已有数据，跳过迁移');
      return true;
    }

    console.log('🔄 开始数据迁移...');

    // 先读取 users.json 构建 studentId → UUID 映射
    const usersPath = path.join(dataDir, 'users.json');
    const usersContent = fsSync.readFileSync(usersPath, { encoding: 'utf8' });
    const usersJSON = JSON.parse(usersContent);

    // 构建映射：studentId (学号) → student.id (UUID)
    const studentIdToUUID = {};
    if (usersJSON.students) {
      for (const student of usersJSON.students) {
        studentIdToUUID[student.studentId] = student.id;
      }
    }
    console.log(`📋 构建学号映射: ${Object.keys(studentIdToUUID).length}名学生`);

    await transaction(() => {
      // 迁移管理员
      const adminStmt = getDB().prepare(
        'INSERT OR REPLACE INTO admins (id, username, password, name) VALUES (?, ?, ?, ?)'
      );
      adminStmt.run('admin', 'admin', 'admin123', '管理员');
      console.log('✅ 管理员账户已创建');

      // 迁移用户数据
      migrateUsers(usersJSON, studentIdToUUID);

      // 迁移班级数据
      migrateClasses(studentIdToUUID);

      // 迁移作业数据
      migrateHomeworks();

      // 迁移提交数据
      migrateSubmissions(studentIdToUUID);
    });

    console.log('✅ 数据迁移完成');
    return true;
  } catch (err) {
    console.error('❌ 迁移出错:', err);
    throw err;
  }
}

function migrateUsers(usersJSON, studentIdToUUID) {
  const db = getDB();

  // 迁移教师
  if (usersJSON.teachers) {
    const teacherStmt = db.prepare(
      `INSERT OR REPLACE INTO teachers (id, username, password, name, email, phone, subject, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const teacher of usersJSON.teachers) {
      let username = teacher.username || teacher.name;
      if (teacher.email && !teacher.username) {
        username = teacher.email.split('@')[0];
      }
      teacherStmt.run(
        teacher.id,
        username,
        teacher.password,
        teacher.name,
        teacher.email || null,
        teacher.phone || null,
        teacher.subject || null,
        teacher.createdAt || new Date().toISOString()
      );
    }
    console.log(`✅ 迁移${usersJSON.teachers.length}名教师`);
  }

  // 迁移学生
  if (usersJSON.students) {
    const studentStmt = db.prepare(
      `INSERT OR REPLACE INTO students (id, student_id, username, password, name, email, phone, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const classStudentStmt = db.prepare(
      `INSERT OR IGNORE INTO class_students (id, class_id, student_id, joined_at)
       VALUES (?, ?, ?, ?)`
    );
    
    for (const student of usersJSON.students) {
      let username = student.username || student.studentId;
      if (student.email && !student.username) {
        username = student.email.split('@')[0];
      }
      studentStmt.run(
        student.id,
        student.studentId,
        username,
        student.password,
        student.name,
        student.email || null,
        student.phone || null,
        student.createdAt || new Date().toISOString()
      );
      
      // 迁移学生的classIds关联 (使用UUID)
      if (student.classIds && Array.isArray(student.classIds)) {
        for (const classId of student.classIds) {
          try {
            classStudentStmt.run(
              `${classId}-${student.id}`,
              classId,
              student.id,  // 使用 student.id (UUID)
              new Date().toISOString()
            );
          } catch (e) {
            // 忽略重复
          }
        }
      }
    }
    console.log(`✅ 迁移${usersJSON.students.length}名学生`);
  }
}

function migrateClasses(studentIdToUUID) {
  const classesFile = path.join(dataDir, 'classes.json');
  const classesContent = fsSync.readFileSync(classesFile, { encoding: 'utf8' });
  const classesJSON = JSON.parse(classesContent);
  const db = getDB();

  if (classesJSON.classes) {
    const classStmt = db.prepare(
      `INSERT OR REPLACE INTO classes (id, name, class_code, teacher_id, created_at)
       VALUES (?, ?, ?, ?, ?)`
    );
    const classStudentStmt = db.prepare(
      `INSERT OR IGNORE INTO class_students (id, class_id, student_id, joined_at)
       VALUES (?, ?, ?, ?)`
    );

    for (const cls of classesJSON.classes) {
      classStmt.run(
        cls.id,
        cls.name,
        cls.classCode,
        cls.teacherId,
        cls.createdAt || new Date().toISOString()
      );

      // 插入班级学生关联 (使用UUID)
      if (cls.students && Array.isArray(cls.students)) {
        for (const student of cls.students) {
          const uuid = studentIdToUUID[student.studentId];
          if (!uuid) {
            console.warn(`⚠️ 未找到学生映射: ${student.studentId} (${student.name})`);
            continue;
          }
          try {
            classStudentStmt.run(
              `${cls.id}-${uuid}`,
              cls.id,
              uuid,  // 使用 student.id (UUID)
              new Date().toISOString()
            );
          } catch (e) {
            console.warn(`⚠️ 插入班级关联失败: ${cls.name} - ${student.name} - ${e.message}`);
          }
        }
      }
    }
    console.log(`✅ 迁移${classesJSON.classes.length}个班级及学生关联`);
  }
}

function migrateHomeworks() {
  const db = getDB();
  const homeworkStmt = db.prepare(
    `INSERT OR REPLACE INTO homeworks (id, teacher_id, class_id, title, content, deadline, full_score, type, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  // 迁移普通作业
  const homeworksFile = path.join(dataDir, 'homeworks.json');
  const homeworksContent = fsSync.readFileSync(homeworksFile, { encoding: 'utf8' });
  const homeworksJSON = JSON.parse(homeworksContent);
  if (homeworksJSON.homeworks) {
    for (const hw of homeworksJSON.homeworks) {
      homeworkStmt.run(
        hw.id,
        hw.teacherId,
        hw.classId,
        hw.title,
        hw.content,
        hw.deadline,
        hw.fullScore,
        hw.type,
        hw.createdAt,
        hw.updatedAt
      );
    }
    console.log(`✅ 迁移${homeworksJSON.homeworks.length}个普通作业`);
  }

  // 迁移客观题作业
  const objHomeworksFile = path.join(dataDir, 'objective_homeworks.json');
  const objHomeworksContent = fsSync.readFileSync(objHomeworksFile, { encoding: 'utf8' });
  const objHomeworksJSON = JSON.parse(objHomeworksContent);
  if (objHomeworksJSON.homeworks) {
    for (const hw of objHomeworksJSON.homeworks) {
      homeworkStmt.run(
        hw.id,
        hw.teacherId,
        hw.classId,
        hw.title,
        hw.content,
        hw.deadline,
        hw.fullScore,
        hw.type,
        hw.createdAt,
        hw.updatedAt
      );
    }
    console.log(`✅ 迁移${objHomeworksJSON.homeworks.length}个客观题作业`);
  }
}

function migrateSubmissions(studentIdToUUID) {
  const db = getDB();
  const submissionStmt = db.prepare(
    `INSERT OR REPLACE INTO submissions (id, student_id, homework_id, class_id, essay_content, image_data, essay_images, submitted_at, graded, ai_score, ai_feedback, score, feedback, graded_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const objSubmissionStmt = db.prepare(
    `INSERT OR REPLACE INTO objective_submissions (id, student_id, homework_id, class_id, answers, submitted_at, graded, ai_score, ai_feedback, score, feedback, graded_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  // 迁移普通作业提交
  const submissionsFile = path.join(dataDir, 'submissions.json');
  const submissionsContent = fsSync.readFileSync(submissionsFile, { encoding: 'utf8' });
  const submissionsJSON = JSON.parse(submissionsContent);
  if (submissionsJSON.submissions) {
    for (const sub of submissionsJSON.submissions) {
      if (!sub.homeworkId) {
        console.warn(`⚠️ 跳过缺少作业ID的提交: ${sub.id}`);
        continue;
      }
      const studentUUID = studentIdToUUID[sub.studentId];
      if (!studentUUID) {
        console.warn(`⚠️ 跳过未找到学生的提交: ${sub.id} (studentId: ${sub.studentId})`);
        continue;
      }
      try {
        submissionStmt.run(
          sub.id,
          studentUUID,  // 使用 student.id (UUID)
          sub.homeworkId,
          sub.classId,
          sub.essayContent,
          sub.imageData || null,
          sub.essayImages ? JSON.stringify(sub.essayImages) : null,
          sub.submittedAt,
          sub.graded ? 1 : 0,
          sub.aiScore || null,
          sub.aiFeedback || null,
          sub.score || null,
          sub.feedback || null,
          sub.gradedAt || null
        );
      } catch (e) {
        console.warn(`⚠️ 跳过无效的提交: ${sub.id} - ${e.message}`);
      }
    }
    console.log(`✅ 迁移${submissionsJSON.submissions.length}个普通作业提交`);
  }

  // 迁移客观题提交
  const objSubmissionsFile = path.join(dataDir, 'objective_submissions.json');
  const objSubmissionsContent = fsSync.readFileSync(objSubmissionsFile, { encoding: 'utf8' });
  const objSubmissionsJSON = JSON.parse(objSubmissionsContent);
  if (objSubmissionsJSON.submissions) {
    for (const sub of objSubmissionsJSON.submissions) {
      if (!sub.homeworkId) {
        console.warn(`⚠️ 跳过缺少作业ID的客观题提交: ${sub.id}`);
        continue;
      }
      const studentUUID = studentIdToUUID[sub.studentId];
      if (!studentUUID) {
        console.warn(`⚠️ 跳过未找到学生的客观题提交: ${sub.id} (studentId: ${sub.studentId})`);
        continue;
      }
      try {
        const answers = sub.answers || sub.essayContent || null;
        objSubmissionStmt.run(
          sub.id,
          studentUUID,  // 使用 student.id (UUID)
          sub.homeworkId,
          sub.classId,
          answers,
          sub.submittedAt,
          sub.graded ? 1 : 0,
          sub.aiScore || null,
          sub.aiFeedback || null,
          sub.score || null,
          sub.feedback || null,
          sub.gradedAt || null
        );
      } catch (e) {
        console.warn(`⚠️ 跳过无效的客观题提交: ${sub.id} - ${e.message}`);
      }
    }
    console.log(`✅ 迁移${objSubmissionsJSON.submissions.length}个客观题提交`);
  }
}