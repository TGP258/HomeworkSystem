// seed-test-data.mjs - 测试数据填充脚本
import { initDB, getDB, transaction } from './database.js';
import { initSchema } from './init.js';

initDB();
initSchema();

console.log('🌱 开始填充测试数据...\n');

// ==================== 教师 ====================
const teachers = [
  { id: 't3', username: 'chenlaoshi', password: '123456', name: '陈老师', subject: '英语', email: 'chen@school.cn' },
  { id: 't4', username: 'liulaoshi', password: '123456', name: '刘老师', subject: '物理', email: 'liu@school.cn' },
  { id: 't5', username: 'zhaolaoshi', password: '123456', name: '赵老师', subject: '历史', email: 'zhao@school.cn' },
  { id: 't6', username: 'sunlaoshi', password: '123456', name: '孙老师', subject: '化学', email: 'sun@school.cn' },
];

// ==================== 学生 ====================
const students = [];
const suffixes = ['一','二','三','四','五','六','七','八','九','十','十一','十二','十三','十四'];
for (let i = 0; i < 14; i++) {
  students.push({
    id: `s${i + 7}`,
    student_id: `20240${String(i + 7).padStart(2, '0')}`,
    username: `stu${String(i + 7).padStart(2, '0')}`,
    password: '123456',
    name: `学生${suffixes[i]}`,
  });
}

// ==================== 班级 ====================
const classes = [
  { id: 'c4', name: '高一(3)班', class_code: 'G103', teacher_id: 't3' },
  { id: 'c5', name: '高二(2)班', class_code: 'G202', teacher_id: 't2' },
  { id: 'c6', name: '高三(1)班', class_code: 'G301', teacher_id: 't4' },
  { id: 'c7', name: '高一(4)班', class_code: 'G104', teacher_id: 't5' },
  { id: 'c8', name: '高二(3)班', class_code: 'G203', teacher_id: 't6' },
];

// 班级-学生分配 (每个班级5-8名学生)
const classStudents = {
  'c1': ['s1','s2','s3','s7','s8','s9'],          // 高一(1)班 - 6人
  'c2': ['s4','s5','s6','s10','s11','s12','s13'],  // 高一(2)班 - 7人
  'c3': ['s1','s4','s14','s15','s16'],              // 高二(1)班 - 5人
  'c4': ['s2','s5','s17','s7','s18','s19'],         // 高一(3)班 - 6人
  'c5': ['s3','s6','s9','s20','s11'],               // 高二(2)班 - 5人
  'c6': ['s10','s12','s14','s15','s16','s17','s18'],// 高三(1)班 - 7人
  'c7': ['s8','s13','s19','s20','s1','s6'],         // 高一(4)班 - 6人
  'c8': ['s2','s3','s4','s7','s14','s18'],          // 高二(3)班 - 6人
};

// ==================== 作业 ====================
const now = new Date();
const daysAgo = (n) => new Date(now - n * 86400000).toISOString();
const daysLater = (n) => new Date(now.getTime() + n * 86400000).toISOString();

const homeworks = [
  // ---- 高一(1)班 ---- (teacher t1, class c1)
  { id: 'hw1', teacher_id: 't1', class_id: 'c1', title: '《荷塘月色》读后感', content: '阅读朱自清《荷塘月色》，写一篇800字读后感。要求：1.分析作者的情感变化 2.赏析文中优美的句子 3.谈谈自己的感受', deadline: daysLater(7), full_score: 50, type: 'composition', created_at: daysAgo(10) },
  { id: 'hw2', teacher_id: 't1', class_id: 'c1', title: '文言文实词测验', content: '{"questions":[{"q":"下列划线词解释正确的是：","options":["A. 沛公军霸上（军队）","B. 旦日飨士卒（犒劳）","C. 素善留侯张良（善良）","D. 项伯乃夜驰之沛公军（的）"],"answer":"B"},{"q":"\"之\"字用法与其他三项不同的是：","options":["A. 项伯乃夜驰之沛公军","B. 吾属今为之虏矣","C. 今者有小人之言","D. 不如因善遇之"],"answer":"A"},{"q":"下列句子中不含通假字的是：","options":["A. 距关，毋内诸侯","B. 张良出，要项伯","C. 秋毫不敢有所近","D. 旦日不可不蚤自来谢项王"],"answer":"C"},{"q":"\"沛公军霸上\"中\"军\"的正确解释是：","options":["A. 军队","B. 驻扎","C. 军营","D. 进军"],"answer":"B"},{"q":"下列各项中，表现刘邦机敏有谋的是：","options":["A. 沛公大惊","B. 君王为人不忍","C. 沛公默然","D. 君安与项伯有故"],"answer":"A"}]}', deadline: daysAgo(3), full_score: 25, type: 'objective', created_at: daysAgo(8) },
  { id: 'hw3', teacher_id: 't1', class_id: 'c1', title: '期末考试作文练习', content: '以\"我的梦想\"为题，写一篇不少于800字的作文。', deadline: daysAgo(20), full_score: 60, type: 'composition', created_at: daysAgo(30) },

  // ---- 高一(2)班 ---- (teacher t1, class c2)
  { id: 'hw4', teacher_id: 't1', class_id: 'c2', title: '《茶馆》人物分析', content: '观看话剧《茶馆》，分析王利发这个人物的性格特点及其时代意义。不少于600字。', deadline: daysLater(5), full_score: 50, type: 'composition', created_at: daysAgo(6) },
  { id: 'hw5', teacher_id: 't1', class_id: 'c2', title: '古诗词默写与赏析', content: '默写《登高》全诗，并写200字赏析。', deadline: daysAgo(1), full_score: 30, type: 'composition', created_at: daysAgo(5) },

  // ---- 高二(1)班 ---- (teacher t2/李老师, class c3)
  { id: 'hw6', teacher_id: 't2', class_id: 'c3', title: '三角函数综合练习', content: '完成课本第156-158页习题。包含：正弦定理、余弦定理应用，三角恒等变换。', deadline: daysLater(3), full_score: 100, type: 'subjective', created_at: daysAgo(4) },
  { id: 'hw7', teacher_id: 't2', class_id: 'c3', title: '数列极限测验', content: '{"questions":[{"q":"下列数列中收敛的是：","options":["A. {(-1)^n}","B. {n}","C. {1/n}","D. {n^2}"],"answer":"C"},{"q":"lim(n→∞) (1+1/n)^n 的值为：","options":["A. 1","B. e","C. 2","D. ∞"],"answer":"B"},{"q":"数列{1/2^n}的和为：","options":["A. 1","B. 0.5","C. 2","D. ∞"],"answer":"A"}]}', deadline: daysAgo(2), full_score: 15, type: 'objective', created_at: daysAgo(7) },
  { id: 'hw8', teacher_id: 't2', class_id: 'c3', title: '期中考试复习卷', content: '完成复习卷全部题目，包括选择题、填空题和解答题三大板块。', deadline: daysAgo(15), full_score: 150, type: 'subjective', created_at: daysAgo(25) },

  // ---- 高一(3)班 ---- (teacher t3/陈老师, class c4)
  { id: 'hw9', teacher_id: 't3', class_id: 'c4', title: 'My Favorite Sport', content: 'Write an essay about your favorite sport. Include: 1) What sport is it? 2) Why do you like it? 3) How often do you play it? At least 150 words.', deadline: daysLater(4), full_score: 40, type: 'composition', created_at: daysAgo(3) },
  { id: 'hw10', teacher_id: 't3', class_id: 'c4', title: '英语语法选择题', content: '{"questions":[{"q":"She ___ to school every day.","options":["A. go","B. goes","C. going","D. gone"],"answer":"B"},{"q":"I have ___ finished my homework.","options":["A. yet","B. already","C. still","D. ever"],"answer":"B"},{"q":"There ___ a book and two pens on the desk.","options":["A. is","B. are","C. be","D. have"],"answer":"A"},{"q":"The man ___ is standing there is my uncle.","options":["A. which","B. who","C. whom","D. whose"],"answer":"B"},{"q":"If I ___ you, I would study harder.","options":["A. am","B. was","C. were","D. be"],"answer":"C"}]}', deadline: daysAgo(4), full_score: 25, type: 'objective', created_at: daysAgo(9) },

  // ---- 高二(2)班 ---- (teacher t2/李老师, class c5)
  { id: 'hw11', teacher_id: 't2', class_id: 'c5', title: '导数应用练习', content: '1. 求f(x)=x³-3x²+2的极值点和极值。\n2. 证明不等式 eˣ ≥ x+1 (x≥0)\n3. 求曲线y=x²在点(1,1)处的切线方程。', deadline: daysLater(2), full_score: 80, type: 'subjective', created_at: daysAgo(2) },
  { id: 'hw12', teacher_id: 't2', class_id: 'c5', title: '函数单调性测验', content: '{"questions":[{"q":"函数y=x²在(-∞,0)上的单调性是：","options":["A. 单调递增","B. 单调递减","C. 先增后减","D. 常数"],"answer":"B"},{"q":"函数y=-x+3的单调性是：","options":["A. 在R上单调递增","B. 在R上单调递减","C. 不单调","D. 无法确定"],"answer":"B"},{"q":"函数y=sin x在[0,π]上的单调区间是：","options":["A. [0,π/2]递增,[π/2,π]递减","B. [0,π]递增","C. [0,π]递减","D. [0,π]不单调"],"answer":"A"}]}', deadline: daysAgo(6), full_score: 15, type: 'objective', created_at: daysAgo(11) },

  // ---- 高三(1)班 ---- (teacher t4/刘老师, class c6)
  { id: 'hw13', teacher_id: 't4', class_id: 'c6', title: '牛顿运动定律综合题', content: '1. 质量为2kg的物体在5N水平拉力作用下运动，求加速度。\n2. 一个物体从10m高处自由落下，求落地速度（g=10m/s²）。\n3. 分析斜面上物体受力情况并列出方程。', deadline: daysLater(6), full_score: 100, type: 'subjective', created_at: daysAgo(1) },
  { id: 'hw14', teacher_id: 't4', class_id: 'c6', title: '力学基础选择题', content: '{"questions":[{"q":"物体的惯性大小取决于：","options":["A. 速度大小","B. 质量大小","C. 加速度大小","D. 受力大小"],"answer":"B"},{"q":"作用力与反作用力的关系是：","options":["A. 大小相等方向相同","B. 大小不等方向相反","C. 大小相等方向相反","D. 大小相等作用在同一物体上"],"answer":"C"},{"q":"一个物体静止放在水平面上，下列说法正确的是：","options":["A. 物体不受摩擦力","B. 物体受到静摩擦力","C. 物体受到滑动摩擦力","D. 无法判断"],"answer":"A"},{"q":"F=ma这个公式表明：","options":["A. 力与速度成正比","B. 力与质量成反比","C. 力与加速度成正比","D. 加速度与质量成正比"],"answer":"C"}]}', deadline: daysAgo(5), full_score: 20, type: 'objective', created_at: daysAgo(10) },
  { id: 'hw15', teacher_id: 't4', class_id: 'c6', title: '高考模拟物理卷', content: '模拟高考物理试卷，包含选择题、实验题、计算题。时间90分钟。', deadline: daysAgo(30), full_score: 110, type: 'subjective', created_at: daysAgo(40) },

  // ---- 高一(4)班 ---- (teacher t5/赵老师, class c7)
  { id: 'hw16', teacher_id: 't5', class_id: 'c7', title: '秦始皇统一六国的影响', content: '分析秦始皇统一六国对中国历史发展的影响。从政治、经济、文化三个方面论述，不少于500字。', deadline: daysLater(5), full_score: 50, type: 'composition', created_at: daysAgo(3) },
  { id: 'hw17', teacher_id: 't5', class_id: 'c7', title: '中国近代史选择题', content: '{"questions":[{"q":"鸦片战争爆发的年份是：","options":["A. 1839年","B. 1840年","C. 1842年","D. 1856年"],"answer":"B"},{"q":"《南京条约》中开放的通商口岸不包括：","options":["A. 广州","B. 厦门","C. 上海","D. 天津"],"answer":"D"},{"q":"洋务运动的口号是：","options":["A. 师夷长技以制夷","B. 自强、求富","C. 变法维新","D. 民主共和"],"answer":"B"}]}', deadline: daysAgo(2), full_score: 15, type: 'objective', created_at: daysAgo(7) },

  // ---- 高二(3)班 ---- (teacher t6/孙老师, class c8)
  { id: 'hw18', teacher_id: 't6', class_id: 'c8', title: '化学反应速率实验报告', content: '完成实验：探究温度对化学反应速率的影响。记录实验数据，分析结果，写不少于400字的实验报告。', deadline: daysLater(7), full_score: 40, type: 'composition', created_at: daysAgo(2) },
  { id: 'hw19', teacher_id: 't6', class_id: 'c8', title: '化学元素周期表测验', content: '{"questions":[{"q":"下列元素中属于碱金属的是：","options":["A. Mg","B. Na","C. Al","D. Fe"],"answer":"B"},{"q":"水的化学式是：","options":["A. H2O","B. CO2","C. NaCl","D. O2"],"answer":"A"},{"q":"下列物质中属于酸的是：","options":["A. NaOH","B. HCl","C. NaCl","D. CaO"],"answer":"B"},{"q":"氧化还原反应的本质是：","options":["A. 化合价变化","B. 电子转移","C. 物质变化","D. 能量变化"],"answer":"B"},{"q":"常温下呈液态的非金属单质是：","options":["A. 硫","B. 溴","C. 碘","D. 磷"],"answer":"B"}]}', deadline: daysAgo(3), full_score: 25, type: 'objective', created_at: daysAgo(8) },
  { id: 'hw20', teacher_id: 't6', class_id: 'c8', title: '有机化学基础练习', content: '1. 写出甲烷和氯气光照反应的化学方程式。\n2. 比较烷烃、烯烃、炔烃的化学性质差异。\n3. 简述苯的结构特征。', deadline: daysLater(10), full_score: 60, type: 'subjective', created_at: daysAgo(1) },
];

// ==================== 普通作业提交 ====================
const submissions = [];

// 辅助函数：随机日期
const randomDaysAgo = (min, max) => new Date(now - (min + Math.random() * (max - min)) * 86400000).toISOString();

// ---- 作业内容库 ----
const essayTemplates = [
  '荷塘月色是朱自清先生的经典散文。文章以细腻的笔触描绘了月下荷塘的美丽景色，表达了作者对自然之美的热爱和对自由生活的向往。作者运用了比喻、拟人等多种修辞手法，将静态的景物写得生动形象。读完这篇文章，我深深地被作者的文字功底所折服。\n\n首先，文章开篇就以\"这几天心里颇不宁静\"引出，为全文奠定了略带忧思的情感基调。接着作者详细描绘了月光下的荷塘，荷叶\"像亭亭的舞女的裙\"，荷花\"有袅娜地开着的，有羞涩地打着朵儿的\"，这些描写既生动又富有诗意。\n\n在情感表达方面，作者通过对自然景物的描写，委婉地传达了自己内心的孤独和对现实的不满。文章末尾写到\"热闹是它们的，我什么也没有\"，将全文的情感推向了高潮。这种寓情于景的写作手法值得我们深入学习。\n\n通过阅读这篇文章，我不仅欣赏到了优美的文字，也学会了一些写作技巧。在今后的学习中，我会更加注重观察生活中的细节，用细腻的笔触去描绘身边的人和事。',
  '茶馆是老舍先生的代表作，通过一个茶馆的兴衰，反映了从清末到民国时期中国社会的巨大变迁。其中最让我印象深刻的是掌柜王利发这个人物。\n\n王利发是一个精明能干但又不失善良的生意人。他苦心经营茶馆几十年，为了生存不得不周旋于各种势力之间。他对有权有势的人低声下气，对普通茶客热情周到，展现了小人物在乱世中的生存智慧。\n\n从性格上看，王利发既有商人的精明算计，也有普通人的善良和无奈。他想要过安稳的日子，但时代的风浪一次次冲击着他的生活。最终茶馆倒闭，王利发的一生也随之落幕，令人唏嘘。\n\n通过王利发这个人物，老舍先生展示了小人物在历史洪流中的无奈与挣扎。这让我深刻体会到，个人的命运往往与时代紧密相连。',
  '我的梦想是成为一名优秀的教师。从小到大，我遇到了许多好老师，他们不仅教会了我知识，更教会了我做人的道理。\n\n记得小学的时候，我的班主任张老师对每个学生都特别关心。有同学生病了，她会亲自去家里看望；有同学成绩落后了，她会利用课余时间补课。她总说：\"每一个孩子都是一颗种子，只要用心浇灌，总有一天会开花结果。\"\n\n上了初中，语文老师让我爱上了文学。她讲课生动有趣，从来不照本宣科，而是引导我们自己去思考和发现。在她的影响下，我开始大量阅读，也尝试着写一些小文章。写作让我找到了表达自己的方式。\n\n我希望将来也能成为一名这样的老师，用自己的知识和爱心去影响和帮助更多的学生。我知道这个梦想需要付出很多努力，但我愿意为之奋斗。我相信，只要坚持，梦想一定会实现。',
  'Football is my favorite sport. I started playing football when I was ten years old, and since then it has become an important part of my life.\n\nI love football because it is a team sport that requires cooperation and strategy. Every player on the field has a specific role, and success depends on how well the team works together. This has taught me the importance of teamwork in all areas of life.\n\nI play football with my friends almost every weekend at the school playground. We usually play for about two hours, and it is always a great way to relax after a busy week. Playing football not only keeps me physically fit, but also helps me make new friends.\n\nThrough football, I have learned that practice and persistence are the keys to improvement. When I first started, I was not very good at controlling the ball. But after months of practice, I became much better. I believe this lesson applies to everything in life.',
  '秦始皇统一六国是中国历史上具有划时代意义的事件，其影响深远而复杂。\n\n在政治方面，秦始皇废除了分封制，推行郡县制，建立了中国历史上第一个中央集权的统一国家。这种制度打破了诸侯割据的局面，加强了中央对地方的控制，为后世的行政管理体系奠定了基础。同时，他统一了文字、货币和度量衡，促进了各地之间的经济文化交流。\n\n在经济方面，统一货币和度量衡极大地便利了商业活动。修建驰道和灵渠等交通工程，促进了全国各地的物资流通。这些措施为汉代的经济发展和丝绸之路的开辟创造了条件。\n\n在文化方面，秦始皇推行\"书同文\"政策，以小篆作为标准文字，这对中华文化的统一和传承起到了重要作用。虽然焚书坑儒受到了后世的批评，但从历史发展的角度看，统一思想在当时也有其历史必然性。\n\n总的来说，秦始皇统一六国的历史贡献是巨大的。他开创的统一多民族国家的政治模式，影响了此后两千年中国历史的发展方向。',
  'The experiment on temperature and chemical reaction rate was very interesting. I conducted the experiment using hydrochloric acid and sodium thiosulfate solution.\n\nFirst, I prepared three beakers with the same concentration of reactants. Then I heated them to different temperatures: 20°C, 40°C, and 60°C. At each temperature, I measured the time it took for the solution to become cloudy.\n\nThe results clearly showed that higher temperature led to faster reaction rates. At 60°C, the reaction completed in just 15 seconds, while at 20°C it took over 2 minutes. This confirms the collision theory: higher temperature means faster molecular motion and more frequent collisions between reactant molecules.\n\nI also noticed that the relationship between temperature and reaction rate was not perfectly linear. This indicates that other factors such as activation energy also play a role. Overall, this experiment helped me understand the practical application of chemical kinetics theory.',
  '函数是数学中最重要的概念之一。通过这学期的学习，我对函数的单调性有了更深入的理解。\n\n单调性是函数的一个重要性质。一个函数如果在某个区间内随着自变量的增大而增大，我们就说它在这个区间内单调递增。比如y=x²在[0,+∞)上单调递增，在(-∞,0]上单调递减。\n\n判断函数单调性的方法有很多。对于简单的函数，我们可以通过图像直接观察；对于复杂的函数，我们可以利用导数的符号来判断。如果导数恒大于零，函数就单调递增；如果导数恒小于零，函数就单调递减。\n\n在实际应用中，函数的单调性可以帮助我们解决很多问题。比如在经济学中，可以用单调函数来分析供需关系；在物理学中，可以用单调性来分析物体的运动规律。',
  '茶馆里的人物众多，除了王利发之外，常四爷这个人物也给我留下了深刻的印象。\n\n常四爷是一个正直刚烈的旗人。他说话直来直去，从不拐弯抹角，在那个动荡的年代里显得格外与众不同。他因为说了一句\"大清国要完了\"就被抓进监狱，这充分体现了那个时代的黑暗和荒谬。\n\n出狱后，常四爷靠卖菜为生，虽然日子清贫，但他始终保持着自己的骨气。他不向权贵低头，也不随波逐流。这种品格在当时的茶馆里是非常难得的。\n\n常四爷这个人物代表了那个时代中坚守良知和原则的一类人。虽然他们可能无法改变时代的洪流，但他们的存在让我们看到了人性的光辉。老舍先生通过这个人物，向读者传达了一种不屈不挠的精神。',
  '牛顿运动定律是经典力学的基石，它揭示了力与运动之间的基本规律。\n\n牛顿第一定律（惯性定律）指出：物体在不受外力作用时，将保持静止或匀速直线运动状态。这个定律告诉我们，力是改变物体运动状态的原因，而不是维持运动的原因。\n\n牛顿第二定律F=ma是力学中最基本的公式。它定量地描述了力、质量和加速度之间的关系。在实际应用中，我们可以通过这个公式来计算物体在已知力作用下的运动状态。\n\n牛顿第三定律（作用力与反作用力定律）指出：两个物体之间的作用力和反作用力总是大小相等、方向相反，作用在同一条直线上。这个定律解释了很多日常现象，比如人走路时脚对地面的力和地面对人的反作用力。',
];

const imageUrls = [
  '/images/submission_sample_1.png',
  '/images/submission_sample_2.png',
  '/images/submission_sample_3.png',
  null, null, null, // 一些没有图片的
];

// 生成普通作业提交
const submissionDefs = [
  // hw1 - 《荷塘月色》读后感 (未批改)
  { homework_id: 'hw1', class_id: 'c1', student_id: 's1', graded: false, daysAgo: 4 },
  { homework_id: 'hw1', class_id: 'c1', student_id: 's2', graded: false, daysAgo: 3 },
  { homework_id: 'hw1', class_id: 'c1', student_id: 's3', graded: false, daysAgo: 5 },

  // hw3 - 期末考试作文 (已批改)
  { homework_id: 'hw3', class_id: 'c1', student_id: 's1', graded: true, score: 48, feedback: '文章结构完整，语言流畅，情感真挚。注意加强结尾的感染力。', daysAgo: 19 },
  { homework_id: 'hw3', class_id: 'c1', student_id: 's2', graded: true, score: 42, feedback: '内容比较充实，但在细节描写方面还可以更加丰富。', daysAgo: 18 },
  { homework_id: 'hw3', class_id: 'c1', student_id: 's9', graded: true, score: 52, feedback: '非常优秀的作文！立意新颖，语言优美。', daysAgo: 17 },

  // hw4 - 《茶馆》人物分析 (部分批改)
  { homework_id: 'hw4', class_id: 'c2', student_id: 's4', graded: false, daysAgo: 3 },
  { homework_id: 'hw4', class_id: 'c2', student_id: 's5', graded: false, daysAgo: 2 },
  { homework_id: 'hw4', class_id: 'c2', student_id: 's10', graded: true, score: 45, feedback: '人物分析到位，能结合时代背景进行深入分析。建议增加与其他角色的对比。', daysAgo: 4 },

  // hw5 - 古诗词默写 (已批改)
  { homework_id: 'hw5', class_id: 'c2', student_id: 's4', graded: true, score: 25, feedback: '默写全部正确，赏析部分稍显简单。', daysAgo: 1 },
  { homework_id: 'hw5', class_id: 'c2', student_id: 's6', graded: true, score: 28, feedback: '字迹工整，赏析深入，非常好！', daysAgo: 1 },
  { homework_id: 'hw5', class_id: 'c2', student_id: 's13', graded: true, score: 20, feedback: '默写有一个错字，赏析部分需要加强。', daysAgo: 1 },

  // hw6 - 三角函数 (未批改)
  { homework_id: 'hw6', class_id: 'c3', student_id: 's1', graded: false, daysAgo: 2 },
  { homework_id: 'hw6', class_id: 'c3', student_id: 's14', graded: false, daysAgo: 1 },
  { homework_id: 'hw6', class_id: 'c3', student_id: 's16', graded: false, daysAgo: 2 },

  // hw8 - 期中考试 (已批改)
  { homework_id: 'hw8', class_id: 'c3', student_id: 's1', graded: true, score: 132, feedback: '整体表现优秀！解答题过程完整，但最后一问推导有瑕疵。', daysAgo: 14 },
  { homework_id: 'hw8', class_id: 'c3', student_id: 's4', graded: true, score: 118, feedback: '选择题全对，填空题有一题失误，解答题逻辑清晰。', daysAgo: 14 },
  { homework_id: 'hw8', class_id: 'c3', student_id: 's15', graded: true, score: 95, feedback: '需要加强解答题的规范性，计算有错误。', daysAgo: 14 },

  // hw9 - My Favorite Sport (未批改)
  { homework_id: 'hw9', class_id: 'c4', student_id: 's2', graded: false, daysAgo: 2 },
  { homework_id: 'hw9', class_id: 'c4', student_id: 's5', graded: false, daysAgo: 1 },

  // hw11 - 导数应用 (未批改)
  { homework_id: 'hw11', class_id: 'c5', student_id: 's3', graded: false, daysAgo: 1 },
  { homework_id: 'hw11', class_id: 'c5', student_id: 's9', graded: false, daysAgo: 2 },

  // hw13 - 牛顿运动定律 (未批改)
  { homework_id: 'hw13', class_id: 'c6', student_id: 's10', graded: false, daysAgo: 1 },
  { homework_id: 'hw13', class_id: 'c6', student_id: 's12', graded: false, daysAgo: 1 },
  { homework_id: 'hw13', class_id: 'c6', student_id: 's16', graded: false, daysAgo: 1 },

  // hw15 - 高考模拟 (已批改)
  { homework_id: 'hw15', class_id: 'c6', student_id: 's10', graded: true, score: 95, feedback: '选择题全对，实验题设计合理，计算略有小错。', daysAgo: 29 },
  { homework_id: 'hw15', class_id: 'c6', student_id: 's14', graded: true, score: 78, feedback: '总体不错，实验题需要加强分析能力，计算题步骤不够详细。', daysAgo: 28 },
  { homework_id: 'hw15', class_id: 'c6', student_id: 's17', graded: true, score: 102, feedback: '表现优秀！特别是计算题步骤完整，思路清晰。', daysAgo: 29 },

  // hw16 - 秦始皇 (未批改)
  { homework_id: 'hw16', class_id: 'c7', student_id: 's8', graded: false, daysAgo: 2 },
  { homework_id: 'hw16', class_id: 'c7', student_id: 's19', graded: false, daysAgo: 1 },
  { homework_id: 'hw16', class_id: 'c7', student_id: 's1', graded: false, daysAgo: 3 },

  // hw18 - 化学反应实验 (未批改)
  { homework_id: 'hw18', class_id: 'c8', student_id: 's2', graded: false, daysAgo: 1 },
  { homework_id: 'hw18', class_id: 'c8', student_id: 's14', graded: false, daysAgo: 2 },

  // hw20 - 有机化学 (未批改)
  { homework_id: 'hw20', class_id: 'c8', student_id: 's3', graded: false, daysAgo: 1 },
];

// ==================== 客观题提交 ====================
const objSubmissionDefs = [
  // hw2 - 文言文测验
  { homework_id: 'hw2', class_id: 'c1', student_id: 's1', answers: '["B","A","C","B","A"]', graded: true, score: 25, feedback: '全部答对，非常好！', daysAgo: 2 },
  { homework_id: 'hw2', class_id: 'c1', student_id: 's2', answers: '["B","A","C","D","A"]', graded: true, score: 20, feedback: '第4题答错，注意\"军\"在这里是\"驻扎\"的意思。', daysAgo: 3 },
  { homework_id: 'hw2', class_id: 'c1', student_id: 's3', answers: '["C","A","C","B","A"]', graded: true, score: 20, feedback: '第1题答错，\"素善留侯张良\"中的\"善\"是\"与...交好\"的意思。', daysAgo: 2 },
  { homework_id: 'hw2', class_id: 'c1', student_id: 's8', answers: '["B","A","C","B","A"]', graded: true, score: 25, feedback: '满分！文言文基础扎实。', daysAgo: 3 },

  // hw7 - 数列极限测验
  { homework_id: 'hw7', class_id: 'c3', student_id: 's1', answers: '["C","B","A"]', graded: true, score: 15, feedback: '全对！', daysAgo: 2 },
  { homework_id: 'hw7', class_id: 'c3', student_id: 's4', answers: '["C","B","A"]', graded: true, score: 15, feedback: '全对！', daysAgo: 2 },
  { homework_id: 'hw7', class_id: 'c3', student_id: 's16', answers: '["C","A","A"]', graded: true, score: 10, feedback: '第2题答错，极限e的定义要牢记。', daysAgo: 2 },

  // hw10 - 英语语法
  { homework_id: 'hw10', class_id: 'c4', student_id: 's2', answers: '["B","B","A","B","C"]', graded: true, score: 25, feedback: '全对！语法掌握得很好。', daysAgo: 3 },
  { homework_id: 'hw10', class_id: 'c4', student_id: 's19', answers: '["B","B","B","B","C"]', graded: false, score: null, feedback: null, daysAgo: 4 },
  { homework_id: 'hw10', class_id: 'c4', student_id: 's7', answers: '["A","B","A","B","C"]', graded: true, score: 20, feedback: '第1题和第3题答错，注意第三人称单数和there be句型。', daysAgo: 3 },

  // hw12 - 函数单调性
  { homework_id: 'hw12', class_id: 'c5', student_id: 's3', answers: '["B","B","A"]', graded: true, score: 15, feedback: '满分！', daysAgo: 5 },
  { homework_id: 'hw12', class_id: 'c5', student_id: 's11', answers: '["B","B","A"]', graded: false, score: null, feedback: null, daysAgo: 6 },
  { homework_id: 'hw12', class_id: 'c5', student_id: 's20', answers: '["A","B","A"]', graded: false, score: null, feedback: null, daysAgo: 6 },

  // hw14 - 力学基础
  { homework_id: 'hw14', class_id: 'c6', student_id: 's10', answers: '["B","C","A","C"]', graded: true, score: 20, feedback: '满分！', daysAgo: 4 },
  { homework_id: 'hw14', class_id: 'c6', student_id: 's12', answers: '["B","C","B","C"]', graded: true, score: 15, feedback: '第3题答错，静止在水平面上的物体不受摩擦力。', daysAgo: 4 },
  { homework_id: 'hw14', class_id: 'c6', student_id: 's15', answers: '["B","C","A","C"]', graded: false, score: null, feedback: null, daysAgo: 5 },

  // hw17 - 中国近代史
  { homework_id: 'hw17', class_id: 'c7', student_id: 's8', answers: '["B","D","B"]', graded: true, score: 15, feedback: '满分！历史知识掌握牢固。', daysAgo: 2 },
  { homework_id: 'hw17', class_id: 'c7', student_id: 's20', answers: '["B","D","C"]', graded: false, score: null, feedback: null, daysAgo: 2 },

  // hw19 - 化学元素周期表
  { homework_id: 'hw19', class_id: 'c8', student_id: 's2', answers: '["B","A","B","B","B"]', graded: true, score: 25, feedback: '满分！化学基础扎实。', daysAgo: 3 },
  { homework_id: 'hw19', class_id: 'c8', student_id: 's4', answers: '["B","A","B","A","B"]', graded: true, score: 20, feedback: '第4题答错，氧化还原反应的本质是电子转移。', daysAgo: 3 },
  { homework_id: 'hw19', class_id: 'c8', student_id: 's7', answers: '["A","A","B","B","B"]', graded: false, score: null, feedback: null, daysAgo: 3 },
];

// ==================== 执行插入 ====================
try {
  transaction(() => {
    const db = getDB();

    // 插入教师
    const teacherStmt = db.prepare(
      'INSERT OR IGNORE INTO teachers (id, username, password, name, subject, email, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    for (const t of teachers) {
      teacherStmt.run(t.id, t.username, t.password, t.name, t.subject, t.email, new Date().toISOString());
    }
    console.log(`✅ 新增 ${teachers.length} 名教师`);

    // 插入学生
    const studentStmt = db.prepare(
      'INSERT OR IGNORE INTO students (id, student_id, username, password, name, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    );
    for (const s of students) {
      studentStmt.run(s.id, s.student_id, s.username, s.password, s.name, new Date().toISOString());
    }
    console.log(`✅ 新增 ${students.length} 名学生`);

    // 插入班级
    const classStmt = db.prepare(
      'INSERT OR IGNORE INTO classes (id, name, class_code, teacher_id, created_at) VALUES (?, ?, ?, ?, ?)'
    );
    for (const c of classes) {
      classStmt.run(c.id, c.name, c.class_code, c.teacher_id, new Date().toISOString());
    }
    console.log(`✅ 新增 ${classes.length} 个班级`);

    // 插入班级-学生关联
    const csStmt = db.prepare(
      'INSERT OR IGNORE INTO class_students (id, class_id, student_id, joined_at) VALUES (?, ?, ?, ?)'
    );
    let csCount = 0;
    for (const [classId, studentIds] of Object.entries(classStudents)) {
      for (const studentId of studentIds) {
        csStmt.run(`${classId}-${studentId}`, classId, studentId, new Date().toISOString());
        csCount++;
      }
    }
    console.log(`✅ 新增 ${csCount} 条班级-学生关联`);

    // 插入作业
    const hwStmt = db.prepare(
      'INSERT OR IGNORE INTO homeworks (id, teacher_id, class_id, title, content, deadline, full_score, type, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    for (const hw of homeworks) {
      hwStmt.run(hw.id, hw.teacher_id, hw.class_id, hw.title, hw.content, hw.deadline, hw.full_score, hw.type, hw.created_at, hw.created_at);
    }
    console.log(`✅ 新增 ${homeworks.length} 个作业`);

    // 插入普通提交
    const subStmt = db.prepare(
      'INSERT OR IGNORE INTO submissions (id, student_id, homework_id, class_id, essay_content, image_data, essay_images, submitted_at, graded, score, feedback, graded_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    for (const def of submissionDefs) {
      const id = `sub_${def.homework_id}_${def.student_id}`;
      const essayIdx = Math.floor(Math.random() * essayTemplates.length);
      const essay = essayTemplates[essayIdx];
      const image = imageUrls[Math.floor(Math.random() * imageUrls.length)];
      const submittedAt = randomDaysAgo(def.daysAgo - 0.5, def.daysAgo + 0.5);
      const gradedAt = def.graded ? randomDaysAgo(def.daysAgo - 1, def.daysAgo) : null;

      subStmt.run(
        id, def.student_id, def.homework_id, def.class_id,
        essay, image, image ? JSON.stringify([image]) : null,
        submittedAt, def.graded ? 1 : 0,
        def.score || null, def.feedback || null, gradedAt
      );
    }
    console.log(`✅ 新增 ${submissionDefs.length} 条普通作业提交`);

    // 插入客观题提交
    const objStmt = db.prepare(
      'INSERT OR IGNORE INTO objective_submissions (id, student_id, homework_id, class_id, answers, submitted_at, graded, score, feedback, graded_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    for (const def of objSubmissionDefs) {
      const id = `obj_${def.homework_id}_${def.student_id}`;
      const submittedAt = randomDaysAgo(def.daysAgo - 0.5, def.daysAgo + 0.5);
      const gradedAt = def.graded ? randomDaysAgo(def.daysAgo - 1, def.daysAgo) : null;

      objStmt.run(
        id, def.student_id, def.homework_id, def.class_id,
        def.answers, submittedAt,
        def.graded ? 1 : 0, def.score || null, def.feedback || null, gradedAt
      );
    }
    console.log(`✅ 新增 ${objSubmissionDefs.length} 条客观题提交`);
  });

  console.log('\n🎉 测试数据填充完成！\n');
} catch (err) {
  console.error('❌ 填充数据失败:', err);
  process.exit(1);
}

process.exit(0);