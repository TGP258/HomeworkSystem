 // ocr-server/server.js
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { createWorker } = require('tesseract.js');

const app = express();

// 配置
const config = {
    port: 3000,
    uploadDir: './uploads',
    maxFileSize: 10 * 1024 * 1024, // 10MB
    ocrLang: 'chi_sim+eng',
    supportedFormats: ['.jpg', '.jpeg', '.png', '.bmp', '.gif', '.tiff', '.webp']
};

// 确保上传目录存在
if (!fs.existsSync(config.uploadDir)) {
    fs.mkdirSync(config.uploadDir, { recursive: true });
}

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static(config.uploadDir));

// 文件上传配置
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, config.uploadDir);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const name = Date.now() + '_' + Math.random().toString(36).substr(2, 9) + ext;
        cb(null, name);
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: config.maxFileSize },
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        if (config.supportedFormats.includes(ext)) {
            cb(null, true);
        } else {
            cb(new Error(`不支持的文件格式: ${ext}。支持: ${config.supportedFormats.join(', ')}`));
        }
    }
});

// OCR处理函数
async function processOCR(imagePath, lang = config.ocrLang) {
    console.log(`开始OCR处理: ${imagePath}, 语言: ${lang}`);

    try {
        const worker = await createWorker(lang);
        const { data } = await worker.recognize(imagePath);
        await worker.terminate();

        return {
            success: true,
            text: data.text || '',
            confidence: data.confidence || 0,
            language: lang,
            stats: {
                charCount: data.text ? data.text.replace(/\s/g, '').length : 0,
                wordCount: data.text ? data.text.split(/\s+/).filter(w => w).length : 0,
                lineCount: data.lines ? data.lines.length : 0,
                paragraphCount: data.paragraphs ? data.paragraphs.length : 0
            }
        };
    } catch (error) {
        console.error('OCR处理失败:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

// API路由
app.get('/', (req, res) => {
    res.json({
        service: '智能作文OCR服务',
        version: '1.0.0',
        endpoints: {
            'GET /': 'API信息',
            'POST /api/ocr': 'OCR识别单张图片',
            'POST /api/ocr/batch': '批量OCR识别',
            'GET /api/languages': '支持的语言列表'
        }
    });
});

// 获取支持的语言
app.get('/api/languages', (req, res) => {
    res.json({
        languages: [
            { code: 'chi_sim', name: '简体中文' },
            { code: 'chi_tra', name: '繁体中文' },
            { code: 'eng', name: '英文' },
            { code: 'jpn', name: '日文' },
            { code: 'kor', name: '韩文' }
        ],
        default: 'chi_sim+eng'
    });
});

// OCR识别
app.post('/api/ocr', upload.single('image'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: '请上传图片文件' });
        }

        const { lang = config.ocrLang } = req.body;
        const result = await processOCR(req.file.path, lang);

        if (result.success) {
            res.json({
                success: true,
                file: {
                    filename: req.file.filename,
                    originalname: req.file.originalname,
                    size: req.file.size,
                    mimetype: req.file.mimetype
                },
                ...result
            });
        } else {
            res.status(500).json(result);
        }
    } catch (error) {
        console.error('OCR处理错误:', error);
        res.status(500).json({ error: error.message });
    }
});

// 批量OCR识别
app.post('/api/ocr/batch', upload.array('images', 5), async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ error: '请上传图片文件' });
        }

        const { lang = config.ocrLang } = req.body;
        const results = [];

        for (const file of req.files) {
            console.log(`处理文件: ${file.originalname}`);
            const result = await processOCR(file.path, lang);
            results.push({
                filename: file.originalname,
                success: result.success,
                ...result
            });
        }

        res.json({
            success: true,
            count: results.length,
            results: results
        });
    } catch (error) {
        console.error('批量OCR处理错误:', error);
        res.status(500).json({ error: error.message });
    }
});

// 错误处理
app.use((err, req, res, next) => {
    console.error('请求错误:', err);

    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: '文件太大，最大10MB' });
        }
    }

    res.status(500).json({ error: err.message || '服务器错误' });
});

// 启动服务器
app.listen(config.port, () => {
    console.log(`
🚀 OCR服务器启动成功！
📡 地址: http://localhost:${config.port}
📁 上传目录: ${path.resolve(config.uploadDir)}
⏰ 时间: ${new Date().toLocaleString()}
  `);
});