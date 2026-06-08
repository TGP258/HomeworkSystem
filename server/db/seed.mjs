// 重置并插入测试数据的脚本
import { initDB, runSQL, getAll, closeDB, exec } from './database.js'

initDB()

// 清空所有表数据
console.log('清空现有数据...')
exec('DELETE FROM objective_submissions')
exec('DELETE FROM submissions')
exec('DELETE FROM class_students')
exec('DELETE FROM homeworks')
exec('DELETE FROM classes')
exec('DELETE FROM students')
exec('DELETE FROM teachers')
exec('DELETE FROM admins')

console.log('开始插入测试数据...')

// 插入教师
runSQL(`INSERT INTO teachers (id, username, password, name, subject) VALUES ('t1', 'teacher1', '123456', '王老师', '语文')`)
runSQL(`INSERT INTO teachers (id, username, password, name, subject) VALUES ('t2', 'teacher2', '123456', '李老师', '数学')`)

// 插入班级
runSQL(`INSERT INTO classes (id, name, class_code, teacher_id) VALUES ('c1', '高一(1)班', 'CLS001', 't1')`)
runSQL(`INSERT INTO classes (id, name, class_code, teacher_id) VALUES ('c2', '高一(2)班', 'CLS002', 't1')`)
runSQL(`INSERT INTO classes (id, name, class_code, teacher_id) VALUES ('c3', '高二(1)班', 'CLS003', 't2')`)

// 插入学生
runSQL(`INSERT INTO students (id, student_id, username, password, name) VALUES ('s1', '2024001', 'student1', '123456', '张三')`)
runSQL(`INSERT INTO students (id, student_id, username, password, name) VALUES ('s2', '2024002', 'student2', '123456', '李四')`)
runSQL(`INSERT INTO students (id, student_id, username, password, name) VALUES ('s3', '2024003', 'student3', '123456', '王五')`)
runSQL(`INSERT INTO students (id, student_id, username, password, name) VALUES ('s4', '2024004', 'student4', '123456', '赵六')`)
runSQL(`INSERT INTO students (id, student_id, username, password, name) VALUES ('s5', '2024005', 'student5', '123456', '孙七')`)
runSQL(`INSERT INTO students (id, student_id, username, password, name) VALUES ('s6', '2024006', 'student6', '123456', '周八')`)

// 学生加入班级
runSQL(`INSERT INTO class_students (id, class_id, student_id) VALUES ('cs1', 'c1', 's1')`)
runSQL(`INSERT INTO class_students (id, class_id, student_id) VALUES ('cs2', 'c1', 's2')`)
runSQL(`INSERT INTO class_students (id, class_id, student_id) VALUES ('cs3', 'c1', 's3')`)
runSQL(`INSERT INTO class_students (id, class_id, student_id) VALUES ('cs4', 'c2', 's4')`)
runSQL(`INSERT INTO class_students (id, class_id, student_id) VALUES ('cs5', 'c2', 's5')`)
runSQL(`INSERT INTO class_students (id, class_id, student_id) VALUES ('cs6', 'c3', 's6')`)
runSQL(`INSERT INTO class_students (id, class_id, student_id) VALUES ('cs7', 'c3', 's1')`)

// 插入作业（主观题+客观题）
runSQL(`INSERT INTO homeworks (id, teacher_id, class_id, title, content, deadline, full_score, type) VALUES ('hw1', 't1', 'c1', '春日随笔', '请以"春天"为主题写一篇不少于500字的作文', '2026-06-15', 100, 'composition')`)
runSQL(`INSERT INTO homeworks (id, teacher_id, class_id, title, content, deadline, full_score, type) VALUES ('hw2', 't1', 'c1', '古诗词鉴赏', '请分析李白的《静夜思》，不少于300字', '2026-06-20', 100, 'composition')`)
runSQL(`INSERT INTO homeworks (id, teacher_id, class_id, title, content, deadline, full_score, type) VALUES ('hw3', 't1', 'c2', '读后感', '阅读《红楼梦》第一回，写一篇读后感', '2026-06-18', 100, 'composition')`)
runSQL(`INSERT INTO homeworks (id, teacher_id, class_id, title, content, deadline, full_score, type) VALUES ('hw4', 't2', 'c3', '函数与导数', '完成课本P45页的练习题1-5', '2026-06-16', 100, 'subjective')`)
runSQL(`INSERT INTO homeworks (id, teacher_id, class_id, title, content, deadline, full_score, type) VALUES ('hw5', 't1', 'c1', '语文基础知识测验', '[{"content":"下列哪个字是形声字？","options":{"A":"日","B":"明","C":"人","D":"大"},"answer":"B"},{"content":""春眠不觉晓"的作者是？","options":{"A":"李白","B":"杜甫","C":"孟浩然","D":"王维"},"answer":"C"},{"content":""但愿人长久"的下一句是？","options":{"A":"千里共婵娟","B":"对影成三人","C":"低头思故乡","D":"明月几时有"},"answer":"A"},{"content":"《红楼梦》的作者是？","options":{"A":"罗贯中","B":"施耐庵","C":"曹雪芹","D":"吴承恩"},"answer":"C"},{"content":""学而不思则罔"的下一句是？","options":{"A":"思而不学则殆","B":"温故而知新","C":"三人行必有我师","D":"不耻下问"},"answer":"A"}]', '2026-06-12', 100, 'objective')`)

// 插入作业提交（部分已批改，部分未批改）
runSQL(`INSERT INTO submissions (id, student_id, homework_id, class_id, essay_content, submitted_at, graded, score, feedback) VALUES ('sub1', 's1', 'hw1', 'c1', '春天来了，万物复苏。小草从泥土中探出头来，树枝上冒出了嫩绿的新芽。花儿竞相开放，蝴蝶在花丛中翩翩起舞。我走在乡间的小路上，感受着春天的气息，心中充满了希望和喜悦。春天是一个新的开始，让我们珍惜这美好的时光。', '2026-06-08 10:30:00', 1, 85, '文笔流畅，描写生动，但结尾略显仓促')`)
runSQL(`INSERT INTO submissions (id, student_id, homework_id, class_id, essay_content, submitted_at, graded) VALUES ('sub2', 's2', 'hw1', 'c1', '春天的脚步轻轻走来，带来了温暖的阳光和和煦的微风。田野里，农民伯伯开始忙碌起来，播种着希望的种子。校园里，同学们脱下了厚重的冬装，换上了轻便的春装。春天是播种的季节，也是希望的季节。', '2026-06-08 11:20:00', 0)`)
runSQL(`INSERT INTO submissions (id, student_id, homework_id, class_id, essay_content, submitted_at, graded) VALUES ('sub3', 's3', 'hw1', 'c1', '当第一缕春风吹过大地，沉睡了一整个冬天的世界开始苏醒。河边的柳树抽出了嫩绿的枝条，桃花、杏花争相开放。小鸟在枝头欢快地歌唱，仿佛在迎接春天的到来。', '2026-06-08 14:05:00', 0)`)
runSQL(`INSERT INTO submissions (id, student_id, homework_id, class_id, essay_content, submitted_at, graded, score, feedback) VALUES ('sub4', 's1', 'hw2', 'c1', '李白的《静夜思》是中国古典诗歌中最著名的思乡之作。"床前明月光，疑是地上霜。举头望明月，低头思故乡。"短短二十个字，却道尽了游子的思乡之情。诗中"疑"字用得极妙，将月光比作秋霜，既写出了月光的皎洁，又暗示了诗人内心的凄凉。', '2026-06-09 09:15:00', 1, 90, '分析深入，论述清晰')`)
runSQL(`INSERT INTO submissions (id, student_id, homework_id, class_id, essay_content, submitted_at, graded) VALUES ('sub5', 's2', 'hw2', 'c1', '《静夜思》是唐代诗人李白的代表作之一。这首诗以明月为媒介，表达了诗人对故乡的深切思念。全诗语言朴素自然，却意境深远，令人回味无穷。', '2026-06-09 10:00:00', 0)`)
runSQL(`INSERT INTO submissions (id, student_id, homework_id, class_id, essay_content, submitted_at, graded) VALUES ('sub6', 's4', 'hw3', 'c2', '《红楼梦》第一回以神话开篇，甄士隐梦幻识通灵，贾雨村风尘怀闺秀。作者以"假语村言"的方式，将真事隐去，用神话故事引出了整个小说的宏大叙事。', '2026-06-09 16:40:00', 0)`)
runSQL(`INSERT INTO submissions (id, student_id, homework_id, class_id, essay_content, submitted_at, graded) VALUES ('sub7', 's5', 'hw3', 'c2', '读完《红楼梦》第一回，我被其中的神话色彩深深吸引。女娲补天遗留下的那块顽石，竟成了贯穿全书的重要线索。作者将现实与虚幻巧妙结合，令人叹服。', '2026-06-09 17:20:00', 0)`)
runSQL(`INSERT INTO submissions (id, student_id, homework_id, class_id, essay_content, submitted_at, graded) VALUES ('sub8', 's6', 'hw4', 'c3', '1. 求函数f(x)=x³-3x²+2的极值点\n解：f''(x)=3x²-6x=3x(x-2)\n令f''(x)=0，得x=0或x=2\nf(0)=2为极大值，f(2)=-2为极小值\n\n2. 计算定积分∫₀¹ x²dx = [x³/3]₀¹ = 1/3', '2026-06-08 20:10:00', 0)`)
runSQL(`INSERT INTO submissions (id, student_id, homework_id, class_id, essay_content, submitted_at, graded) VALUES ('sub9', 's1', 'hw4', 'c3', '1. f(x)=x³-3x²+2, f''(x)=3x²-6x\n令f''(x)=0得x=0,2\n经检验x=0为极大值点，x=2为极小值点', '2026-06-08 21:30:00', 0)`)
runSQL(`INSERT INTO submissions (id, student_id, homework_id, class_id, essay_content, submitted_at, graded) VALUES ('sub10', 's2', 'hw4', 'c3', '第一题：先求导数f''(x)=3x²-6x，令其等于0，解得x=0和x=2。利用二阶导数判别法，f''''(x)=6x-6，f''''(0)=-6<0为极大值，f''''(2)=6>0为极小值。', '2026-06-09 08:00:00', 0)`)

// 插入客观题提交
runSQL(`INSERT INTO objective_submissions (id, student_id, homework_id, class_id, answers, submitted_at, graded, score, feedback) VALUES ('osub1', 's1', 'hw5', 'c1', '["B","C","A","C","A"]', '2026-06-10 09:00:00', 1, 80, '答对4题，第5题错误')`)
runSQL(`INSERT INTO objective_submissions (id, student_id, homework_id, class_id, answers, submitted_at, graded) VALUES ('osub2', 's2', 'hw5', 'c1', '["B","C","A","C","B"]', '2026-06-10 09:30:00', 0)`)
runSQL(`INSERT INTO objective_submissions (id, student_id, homework_id, class_id, answers, submitted_at, graded) VALUES ('osub3', 's3', 'hw5', 'c1', '["A","C","A","C","A"]', '2026-06-10 10:00:00', 0)`)

// 插入管理员
runSQL(`INSERT INTO admins (id, username, password, name) VALUES ('admin1', 'admin', 'admin123', '系统管理员')`)

console.log('测试数据插入完成！')
console.log('')
console.log('教师账号: teacher1/123456 (王老师), teacher2/123456 (李老师)')
console.log('学生账号: student1/123456 (张三), student2/123456 (李四), student3/123456 (王五)')
console.log('学生账号: student4/123456 (赵六), student5/123456 (孙七), student6/123456 (周八)')
console.log('管理员: admin/admin123')
console.log('')
console.log('班级: 高一(1)班, 高一(2)班, 高二(1)班')
console.log('作业: 春日随笔, 古诗词鉴赏, 读后感, 函数与导数, 语文基础知识测验(客观题)')

closeDB()
