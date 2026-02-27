const express = require('express');
const { FileStore } = require('../fileStore');

const router = express.Router();

const adminStore = new FileStore('admins.json');
const riddleStore = new FileStore('riddles.json');
const attemptStore = new FileStore('attempts.json');
const crypto = require('crypto');

// 简单密码哈希
function hashPassword(password) {
    return crypto.createHash('sha256').update(password).digest('hex');
}

// 登录
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ success: false, errMsg: '用户名和密码不能为空' });
        }

        const admins = await adminStore.read();

        // 默认管理员
        if (admins.length === 0 && username === 'admin' && password === 'admin123') {
            const token = Buffer.from(`${username}:${Date.now()}`).toString('base64');
            return res.json({
                success: true,
                data: { token, username }
            });
        }

        const admin = admins.find(a => a.username === username);
        if (!admin) {
            return res.status(401).json({ success: false, errMsg: '用户名或密码错误' });
        }

        const hashedPassword = hashPassword(password);
        if (admin.password !== hashedPassword) {
            return res.status(401).json({ success: false, errMsg: '用户名或密码错误' });
        }

        const token = Buffer.from(`${username}:${Date.now()}`).toString('base64');

        res.json({
            success: true,
            data: { token, username }
        });
    } catch (error) {
        console.error('登录失败:', error);
        res.status(500).json({ success: false, errMsg: error.message });
    }
});

// 验证 token
router.post('/verify', async (req, res) => {
    try {
        const token = req.headers.authorization?.replace('Bearer ', '');

        if (!token) {
            return res.status(401).json({ success: false, errMsg: '未提供 token' });
        }

        // 简单验证：检查 token 格式
        const decoded = Buffer.from(token, 'base64').toString();
        const [username] = decoded.split(':');

        if (username) {
            res.json({ success: true, data: { username } });
        } else {
            res.status(401).json({ success: false, errMsg: 'token 无效' });
        }
    } catch (error) {
        res.status(401).json({ success: false, errMsg: 'token 无效' });
    }
});

module.exports = router;
