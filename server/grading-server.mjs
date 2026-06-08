import express from 'express';
import cors from 'cors';
import axios from 'axios';
import fs from 'fs';
import path from 'path';

const app = express();
const PORT = 3001;

const QIANWEN_API_KEY = 'sk-xxxxxxxx';
const QIANWEN_VL_URL = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation';
const QIANWEN_TEXT_URL = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation';

app.use(cors());
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ extended: true, limit: '100mb' }));

app.get('/', (req, res) => {
    res.json({
        service: '智能作业批改服务器',
        version: '2.0.0',
        endpoints: {
            'GET /': 'API信息',
            'POST /api/grade': '批改作业（支持作文、主观题、客观题）',
            'POST /api/ocr': '图片OCR识别',
            'POST /api/generate-questions': '生成客观题',
            'POST /api/qianwen/image': '提交图片给千问',
            'POST /api/qianwen/text': '提交文本给千问',
            'GET /api/examples': '获取示例作文',
            'GET /api/health': '健康检查'
        },
        status: 'running',
        timestamp: new Date().toISOString()
    });
});

app.get('/api/health', (req, res) => {
    res.json({
        status: 'healthy',
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
    });
});

app.post('/api/grade', async (req, res) => {
    try {
        const { essay, type = 'composition', prompt, imageData, essayImages } = req.body;

        if (!essay && !imageData && (!essayImages || essayImages.length === 0)) {
            return res.status(400).json({ success: false, error: '内容不能为空' });
        }

        console.log(`收到批改请求，类型: ${type}`);

        let result;
        
        if (type === 'objective') {
            if (!imageData) {
                return res.status(400).json({ success: false, error: '客观题识别需要提供图片数据' });
            }
            console.log('客观题识别: 直接调用千问图片API');
            result = await gradeObjective(imageData, prompt);
        } else {
            let content = essay || '';

            if (imageData || (essayImages && essayImages.length > 0)) {
                console.log('检测到图片，先进行OCR识别');
                const imageToUse = imageData || essayImages[0];
                const ocrResult = await recognizeImage(imageToUse);
                content = ocrResult.text || '';
                console.log('OCR识别结果长度:', content.length);
            }

            if (type === 'composition') result = await gradeComposition(content, prompt);
            else if (type === 'subjective') result = await gradeSubjective(content, prompt);
            else result = await gradeComposition(content, prompt);
        }

        res.json({ success: true, ...result });

    } catch (error) {
        console.error('批改错误:', error);
        res.status(500).json({ success: false, error: '批改失败: ' + error.message });
    }
});

app.post('/api/ocr', async (req, res) => {
    try {
        const { imageData } = req.body;
        if (!imageData) return res.status(400).json({ success: false, error: '请提供图片数据' });
        const result = await recognizeImage(imageData);
        res.json({ success: true, text: result.text, confidence: result.confidence });
    } catch (error) {
        console.error('OCR错误:', error);
        res.status(500).json({ success: false, error: 'OCR失败' });
    }
});

// 生成客观题接口
app.post('/api/generate-questions', async (req, res) => {
    try {
        const { images } = req.body;
        
        console.log('[DEBUG] 收到生成题目请求，图片数量:', images ? images.length : 0);
        
        if (!images || images.length === 0) {
            return res.status(400).json({ success: false, error: '请提供图片数据' });
        }
        
        const questions = [];
        const prompt = '请分析以下选择题图片，提取每道题的题目内容、四个选项和正确答案。输出格式为JSON数组，每个元素包含content(题目内容)、options(包含A/B/C/D四个选项的对象)、answer(正确答案，单个字母)。例如：[{"content":"2+2等于多少？","options":{"A":"3","B":"4","C":"5","D":"6"},"answer":"B"}]';
        
        for (let i = 0; i < images.length; i++) {
            const imageData = images[i];
            console.log(`[DEBUG] 正在处理第 ${i + 1} 张图片`);
            
            const result = await callQianwenImageAPI(imageData, prompt);
            console.log('[DEBUG] 千问API返回结果前100字符:', result.substring(0, 100));
            
            try {
                const parsed = JSON.parse(result);
                console.log('[DEBUG] JSON解析成功，题目数量:', parsed.length);
                
                if (Array.isArray(parsed)) {
                    parsed.forEach((q, idx) => {
                        if (q.content && q.options && q.answer) {
                            questions.push({
                                content: String(q.content).trim(),
                                options: {
                                    A: String(q.options.A || '').trim(),
                                    B: String(q.options.B || '').trim(),
                                    C: String(q.options.C || '').trim(),
                                    D: String(q.options.D || '').trim()
                                },
                                answer: String(q.answer).toUpperCase().trim()
                            });
                        }
                    });
                }
            } catch (parseError) {
                console.error('[DEBUG] JSON解析失败:', parseError.message);
            }
        }
        
        console.log('[DEBUG] 最终题目数量:', questions.length);
        res.json({ success: true, questions });
    } catch (error) {
        console.error('[DEBUG] 生成题目错误:', error);
        res.status(500).json({ success: false, error: '生成题目失败: ' + error.message });
    }
});

app.post('/api/qianwen/image', async (req, res) => {
    try {
        const { imageData, question = '请分析这张图片' } = req.body;
        if (!imageData) return res.status(400).json({ success: false, error: '缺少图片' });
        const result = await callQianwenImageAPI(imageData, question);
        res.json({ success: true, response: result });
    } catch (err) {
        console.error('千问图片API错误:', err);
        res.status(500).json({ success: false, error: '调用失败' });
    }
});

app.post('/api/qianwen/text', async (req, res) => {
    try {
        const { text, prompt } = req.body;
        if (!text) return res.status(400).json({ success: false, error: '缺少文本' });
        const result = await callQianwenTextAPI(text, prompt);
        res.json({ success: true, response: result });
    } catch (err) {
        console.error('千问文本API错误:', err);
        res.status(500).json({ success: false, error: '调用失败' });
    }
});

app.get('/api/examples', (req, res) => {
    res.json({
        success: true, count: 3, examples: [
            { id: 1, title: '我的梦想', content: '...', grade: '初中', wordCount: 298 },
            { id: 2, title: '我的家乡', content: '...', grade: '小学', wordCount: 318 },
            { id: 3, title: '人工智能与未来', content: '...', grade: '高中', wordCount: 420 }
        ]
    });
});

async function gradeComposition(essay, customPrompt) {
    const charCount = essay.replace(/\s/g, '').length;
    const wordCount = essay.split(/\s+/).filter(w => w).length;
    const sentences = essay.split(/[。！？.!?]/).filter(s => s.trim().length > 0);
    const paragraphs = essay.split(/\n+/).filter(p => p.trim().length > 0);

    const contentScore = calculateContentScore(essay);
    const structureScore = calculateStructureScore();
    const grammarScore = calculateGrammarScore();
    const vocabularyScore = calculateVocabularyScore();
    const totalScore = Math.round(contentScore + structureScore + grammarScore + vocabularyScore);

    const feedback = generateFeedback(totalScore);
    const suggestions = generateSuggestions();

    let aiFeedback = '';
    let aiScore = totalScore;
    
    if (QIANWEN_API_KEY && essay.length > 0) {
        try {
            const defaultPrompt = `你是一位专业的全科老师，需要根据作业内容自动识别科目并进行评分。`;
            const fullPrompt = customPrompt || defaultPrompt;
            aiFeedback = await callQianwenTextAPI(essay, fullPrompt);
            
            const scoreMatch = aiFeedback.match(/分数\s*[：:]\s*(\d{1,3})/);
            if (scoreMatch) {
                aiScore = Math.min(100, Math.max(0, parseInt(scoreMatch[1])));
            }
        } catch (e) {
            console.log('千问调用失败，使用本地评分');
        }
    }

    return {
        essay: essay.substring(0, 500) + (essay.length > 500 ? '...' : ''),
        score: { total: aiScore, content: contentScore, structure: structureScore, grammar: grammarScore, vocabulary: vocabularyScore },
        feedback: aiFeedback || feedback,
        basicInfo: { charCount, wordCount, sentenceCount: sentences.length, paragraphCount: paragraphs.length },
        suggestions,
        type: 'composition'
    };
}

async function gradeSubjective(answer, prompt) {
    const wordCount = answer.split(/\s+/).filter(w => w).length;
    let score = Math.min(100, Math.round(30 + (wordCount / 20) * 30));
    let feedback = generateSubjectiveFeedback(score);
    return { score: { total: score }, feedback, type: 'subjective' };
}

async function gradeObjective(content, prompt) {
    if (!QIANWEN_API_KEY) {
        console.log('客观题识别: API Key未配置');
        return { score: { total: 0 }, feedback: '{"questions": []}', type: 'objective' };
    }
    
    const defaultPrompt = prompt || '请分析以下选择题图片，提取每道题的题目内容、四个选项和正确答案。输出格式为JSON数组，每个元素包含content(题目内容)、options(包含A/B/C/D四个选项的对象)、answer(正确答案，单个字母)。';
    
    try {
        console.log('客观题识别: 调用千问图片API...');
        const result = await callQianwenImageAPI(content, defaultPrompt);
        console.log('客观题识别结果前100字符:', result.substring(0, 100));
        
        return { 
            score: { total: 100 }, 
            feedback: result, 
            type: 'objective' 
        };
    } catch (error) {
        console.error('客观题识别失败:', error.message);
        return { score: { total: 0 }, feedback: '{"questions": []}', type: 'objective' };
    }
}

async function recognizeImage(imageData) {
    if (!QIANWEN_API_KEY) {
        console.log('OCR: API Key未配置，返回模拟数据');
        return { text: '模拟OCR结果', confidence: 0.9 };
    }
    
    if (!imageData) {
        console.log('OCR: 图片数据为空');
        return { text: '图片数据为空', confidence: 0.0 };
    }
    
    let base64Image = imageData;
    
    if (!imageData.startsWith('data:image/')) {
        console.log('OCR: 图片数据不是base64，尝试作为URL处理');
        try {
            const response = await axios.get(imageData, { responseType: 'arraybuffer' });
            const buffer = Buffer.from(response.data, 'binary');
            const mimeType = response.headers['content-type'] || 'image/png';
            base64Image = `data:${mimeType};base64,${buffer.toString('base64')}`;
        } catch (urlError) {
            console.error('OCR: 无法从URL获取图片:', urlError.message);
            return { text: '无法获取图片', confidence: 0.0 };
        }
    }
    
    try {
        console.log('OCR: 开始调用千问VL API...');
        
        const res = await axios.post(QIANWEN_VL_URL, {
            model: "qwen-vl-max",
            input: {
                messages: [{
                    role: "user",
                    content: [
                        { type: "image", image: base64Image },
                        { type: "text", text: "请提取图片中的所有文字内容" }
                    ]
                }]
            },
            parameters: {
                max_new_tokens: 2048
            }
        }, {
            headers: { 
                Authorization: `Bearer ${QIANWEN_API_KEY}`,
                'Content-Type': 'application/json'
            }
        });
        
        console.log('OCR: API响应成功');
        
        if (res.data.output && res.data.output.choices && res.data.output.choices[0]) {
            const content = res.data.output.choices[0].message.content;
            if (Array.isArray(content)) {
                const textItem = content.find(item => item.type === 'text');
                const text = textItem ? textItem.text : (content[0]?.text || content[0]);
                return { text: text || '未识别到文字', confidence: 1.0 };
            } else if (typeof content === 'string') {
                return { text: content, confidence: 1.0 };
            }
        }
        
        return { text: '未识别到文字', confidence: 0.5 };
    } catch (e) {
        console.error('OCR调用失败:', e.message);
        console.error('OCR错误详情:', e.response?.status, e.response?.data);
        return { text: 'OCR识别失败', confidence: 0.0 };
    }
}

async function callQianwenImageAPI(imageData, question) {
    try {
        const res = await axios.post(QIANWEN_VL_URL, {
            model: "qwen-vl-max",
            input: {
                messages: [{
                    role: "user",
                    content: [
                        { type: "image", image: imageData },
                        { type: "text", text: question }
                    ]
                }]
            }
        }, { headers: { Authorization: `Bearer ${QIANWEN_API_KEY}` } });

        let result = res.data.output.choices[0].message.content[0].text || '无返回';
        
        // 去除 markdown 代码块标记
        result = result.trim();
        if (result.startsWith('```json')) {
            result = result.replace(/^```json\s*/i, '').replace(/\s*```$/, '');
        } else if (result.startsWith('```')) {
            result = result.replace(/^```\s*/i, '').replace(/\s*```$/, '');
        }
        
        return result;
    } catch (e) {
        console.error('图片API错误:', e.message);
        return '调用失败';
    }
}

async function callQianwenTextAPI(text, prompt) {
    if (!QIANWEN_API_KEY) return '';
    try {
        const res = await axios.post(QIANWEN_TEXT_URL, {
            model: "qwen-turbo",
            input: { prompt: prompt + '\n' + text.substring(0, 2000) },
            parameters: { temperature: 0.7, max_tokens: 2048 }
        }, {
            headers: {
                'Authorization': `Bearer ${QIANWEN_API_KEY}`,
                'Content-Type': 'application/json'
            }
        });
        return res.data.output.text || '';
    } catch (error) {
        console.error('千问调用失败:', error.response?.status || error.message);
        return '';
    }
}

function calculateContentScore(essay) { return Math.min(40, Math.round(essay.length / 20)); }
function calculateStructureScore() { return 20; }
function calculateGrammarScore() { return 20; }
function calculateVocabularyScore() { return 15; }
function generateFeedback(s) { return s >= 80 ? '优秀' : s >= 70 ? '良好' : '需要改进'; }
function generateSubjectiveFeedback(s) { return s >= 80 ? '回答完整' : '需要补充'; }
function generateSuggestions() { return ['内容完整', '结构清晰']; }

app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ success: false, error: '服务器错误' });
});

app.use((req, res) => {
    res.status(404).json({ success: false, error: '接口不存在' });
});

app.listen(PORT, () => {
    console.log(`✅ 批改服务运行在 http://localhost:${PORT}`);
});
