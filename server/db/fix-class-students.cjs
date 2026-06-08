const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, '../../homework.db');
const dataDir = path.join(__dirname, '../../server/data');

const db = new Database(dbPath);
db.pragma('foreign_keys = OFF'); // 暂时禁用外键约束

// 清空class_students表
db.exec('DELETE FROM class_students');

// 读取JSON数据
const usersData = JSON.parse(fs.readFileSync(path.join(dataDir, 'users.json'), 'utf8'));
const classesData = JSON.parse(fs.readFileSync(path.join(dataDir, 'classes.json'), 'utf8'));

// 创建studentId到id的映射
const studentIdToId = {};
for (const student of usersData.students) {
  studentIdToId[student.studentId] = student.id;
}

console.log('Student ID映射:', studentIdToId);

// 插入班级学生关联 - 从classes.json中
const insertStmt = db.prepare(
  'INSERT OR IGNORE INTO class_students (id, class_id, student_id, joined_at) VALUES (?, ?, ?, ?)'
);

for (const cls of classesData.classes) {
  if (cls.students && Array.isArray(cls.students)) {
    for (const student of cls.students) {
      const actualStudentId = studentIdToId[student.studentId];
      if (actualStudentId) {
        try {
          insertStmt.run(
            `${cls.id}-${actualStudentId}`,
            cls.id,
            actualStudentId,
            new Date().toISOString()
          );
          console.log(`✅ 添加: 班级 ${cls.name} - 学生 ${student.name} (ID: ${actualStudentId})`);
        } catch (e) {
          console.warn(`⚠️ 跳过: ${student.studentId} - ${e.message}`);
        }
      } else {
        console.warn(`⚠️ 未找到学生: ${student.studentId}`);
      }
    }
  }
}

// 也从users.json中的classIds插入
console.log('\n从 users.json 的 classIds 插入:');
for (const student of usersData.students) {
  if (student.classIds && Array.isArray(student.classIds)) {
    for (const classId of student.classIds) {
      try {
        insertStmt.run(
          `${classId}-${student.id}`,
          classId,
          student.id,
          new Date().toISOString()
        );
        console.log(`✅ 添加: 班级 ${classId} - 学生 ${student.name} (ID: ${student.id})`);
      } catch (e) {
        // 忽略重复插入
      }
    }
  }
}

db.pragma('foreign_keys = ON'); // 重新启用外键约束

// 验证结果
console.log('\n验证结果:');
const classStudents = db.prepare('SELECT cs.*, s.name as studentName, c.name as className FROM class_students cs LEFT JOIN students s ON cs.student_id = s.id LEFT JOIN classes c ON cs.class_id = c.id').all();
console.log('班级学生关联:');
classStudents.forEach(cs => {
  console.log(`  - ${cs.className}: ${cs.studentName}`);
});

db.close();
console.log('\n✅ 修复完成！');
