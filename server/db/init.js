import { exec } from './database.js';

export function initSchema() {
  const schema = `
    CREATE TABLE IF NOT EXISTS admins (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      name TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS teachers (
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

    CREATE TABLE IF NOT EXISTS students (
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

    CREATE TABLE IF NOT EXISTS classes (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      class_code TEXT NOT NULL UNIQUE,
      teacher_id TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(teacher_id) REFERENCES teachers(id)
    );

    CREATE TABLE IF NOT EXISTS class_students (
      id TEXT PRIMARY KEY,
      class_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(class_id, student_id),
      FOREIGN KEY(class_id) REFERENCES classes(id),
      FOREIGN KEY(student_id) REFERENCES students(id)
    );

    CREATE TABLE IF NOT EXISTS homeworks (
      id TEXT PRIMARY KEY,
      teacher_id TEXT NOT NULL,
      class_id TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT,
      deadline TEXT,
      full_score INTEGER DEFAULT 100,
      type TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(teacher_id) REFERENCES teachers(id),
      FOREIGN KEY(class_id) REFERENCES classes(id)
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      homework_id TEXT NOT NULL,
      class_id TEXT NOT NULL,
      essay_content TEXT,
      image_data TEXT,
      essay_images TEXT,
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

    CREATE TABLE IF NOT EXISTS objective_submissions (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      homework_id TEXT NOT NULL,
      class_id TEXT NOT NULL,
      answers TEXT,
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
  `;

  exec(schema);
  console.log('✅ SQLite 数据库初始化完成');
}
