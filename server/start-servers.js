// start-servers.js
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🚀 正在启动智能作文批改系统...\n');

// 检查必要的目录是否存在
async function ensureDirectories() {
    const directories = [
        'data/homework',
        'data/logs',
        'uploads',
        'processed'
    ];

    for (const dir of directories) {
        try {
            await fs.access(dir);
        } catch {
            await fs.mkdir(dir, { recursive: true });
            console.log(`📁 创建目录: ${dir}`);
        }
    }
}

// 服务器配置
const servers = [
    {
        name: 'OCR服务',
        script: './server/ocr-server.cjs',  // 修正路径和文件名
        port: 3000,
        color: '\x1b[36m',
        started: false
    },
    {
        name: 'AI评分服务',
        script: './server/grading-server.mjs',  // 修正路径和文件名
        port: 3001,
        color: '\x1b[35m',
        started: false
    },
    {
        name: '认证与班级管理服务',
        script: './server/auth-server.cjs',  // 修正路径和文件名
        port: 3002,
        color: '\x1b[33m',
        started: false
    }
];

// 启动所有服务器
let processes = [];
let allStarted = false;

function startServer(server) {
    return new Promise((resolve, reject) => {
        const process = spawn('node', [server.script], {
            cwd: path.dirname(__dirname),
            stdio: ['pipe', 'pipe', 'pipe']
        });

        processes.push({ ...server, process });

        process.stdout.on('data', (data) => {
            const output = data.toString();

            // 检查服务器启动成功的消息
            if (output.includes('服务器已启动') || output.includes('running') || output.includes('listening')) {
                server.started = true;
                console.log(`${server.color}[${server.name}]\x1b[0m 已启动 (端口: ${server.port})`);
                resolve();
            }

            // 输出普通日志
            if (output.trim()) {
                console.log(`${server.color}[${server.name}]\x1b[0m ${output}`);
            }
        });

        process.stderr.on('data', (data) => {
            const error = data.toString();
            console.error(`${server.color}[${server.name} ERROR]\x1b[0m ${error}`);
        });

        process.on('close', (code) => {
            if (code !== 0 && !allStarted) {
                console.error(`${server.color}[${server.name}] 进程退出，代码: ${code}\x1b[0m`);
                // 如果服务器启动失败，停止其他服务器
                stopAllServers();
            }
        });

        process.on('error', (err) => {
            console.error(`${server.color}[${server.name} 启动错误]\x1b[0m ${err.message}`);
            reject(err);
        });
    });
}

function stopAllServers() {
    console.log('\n🛑 正在停止所有服务器...');
    processes.forEach(server => {
        if (server.process && !server.process.killed) {
            server.process.kill('SIGTERM');
        }
    });
    setTimeout(() => {
        console.log('所有服务器已停止');
        process.exit(1);
    }, 1000);
}

async function startAllServers() {
    try {
        // 确保目录存在
        await ensureDirectories();

        console.log('==========================================');
        console.log('🚀 正在启动服务...');
        servers.forEach(server => {
            console.log(`  ${server.name}: http://localhost:${server.port}`);
        });
        console.log('==========================================\n');

        // 启动所有服务器
        await Promise.all(servers.map(server => startServer(server)));

        allStarted = true;

        // 等待所有服务器完成启动
        setTimeout(() => {
            console.log('\n==========================================');
            console.log('🎉 所有服务器启动完成！');
            console.log('==========================================');
            console.log('请访问以下地址：');
            console.log(`👨‍🏫 教师端: http://localhost:5173/teacher`);
            console.log(`👨‍🎓 学生端: http://localhost:5173/student`);
            console.log('==========================================');
            console.log('服务器状态:');
            servers.forEach(server => {
                if (server.started) {
                    console.log(`  ${server.name}: \x1b[32m✓\x1b[0m http://localhost:${server.port}`);
                } else {
                    console.log(`  ${server.name}: \x1b[31m✗\x1b[0m 启动失败`);
                }
            });
            console.log('==========================================');
            console.log('按 Ctrl+C 停止所有服务器');
            console.log('==========================================\n');
        }, 3000);

    } catch (error) {
        console.error('\n❌ 启动服务器时出错:', error.message);
        stopAllServers();
    }
}

// 捕获退出信号
process.on('SIGINT', () => {
    console.log('\n🛑 收到退出信号');
    stopAllServers();
});

process.on('SIGTERM', () => {
    console.log('\n🛑 收到终止信号');
    stopAllServers();
});

// 启动所有服务器
startAllServers();