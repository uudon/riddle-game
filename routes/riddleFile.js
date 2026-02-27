const express = require('express');
const { FileStore } = require('../fileStore');

const router = express.Router();

// 初始化存储
const riddleStore = new FileStore('riddles.json');
const attemptStore = new FileStore('attempts.json');

// 初始题目数据
const INITIAL_RIDDLES = [
  { question: "一点一横长，一撇到南洋，南洋有个人，只有一寸长。", answer: "府", hint: "这是一个会意字，由几个简单的笔画组成", explanation: "点、横、撇、人、寸，组合起来就是'府'字", type: "字谜", difficulty: 2 },
  { question: "山上还有山。", answer: "出", hint: "两个相同的山叠在一起", explanation: "两个'山'字叠在一起就是'出'字", type: "字谜", difficulty: 1 },
  { question: "十张口，一颗心。", answer: "思", hint: "上面是数字，下面是身体器官", explanation: "上面是'十'，下面是'心'，中间有个'口'，组合成'思'字", type: "字谜", difficulty: 2 },
  { question: "七十二小时。", answer: "晶", hint: "想想三天是什么意思", explanation: "七十二小时就是三天，三个'日'叠起来就是'晶'字", type: "字谜", difficulty: 3 },
  { question: "一字十三点，难在如何点。", answer: "汁", hint: "看看这个字有多少个点", explanation: "'十'加三点水，一共十三画（或者说十三个点）", type: "字谜", difficulty: 3 },
  { question: "一来就有徒弟。", answer: "师", hint: "加上一横就有了徒弟", explanation: "'帅'字加一横就变成'师'字", type: "字谜", difficulty: 2 },
  { question: "人人都走横道线。", answer: "丛", hint: "很多人走在一条线上", explanation: "'人'加'人'在'一'上，就是'丛'字", type: "字谜", difficulty: 2 },
  { question: "两只小鸟一棵树。", answer: "棵", hint: "想想木字旁加什么", explanation: "'果'字加'木'字旁就是'棵'字", type: "字谜", difficulty: 1 },
  { question: "九十九。", answer: "白", hint: "比一百少多少？", explanation: "'百'减'一'就是'白'字", type: "字谜", difficulty: 2 },
  { question: "四面都是山，山山皆相连。", answer: "田", hint: "看看四个山是怎么连的", explanation: "四个'山'的轮廓连在一起就是'田'字", type: "字谜", difficulty: 2 },
  { question: "一口咬掉牛尾巴。", answer: "告", hint: "把牛字的尾巴去掉，加上口", explanation: "'牛'去掉下面一竖，加上'口'字，就是'告'字", type: "字谜", difficulty: 2 },
  { question: "多出一半。", answer: "岁", hint: "'多'字的一半加上'出'字的一部分", explanation: "'多'的一半是'夕'，加上'山'的部分，组合成'岁'字", type: "字谜", difficulty: 3 },
  { question: "远看像字，近看像画，画的是字，写的是画。", answer: "图", hint: "想一想什么字跟图画有关", explanation: "'囗'加'冬'的简化，表示图画之意", type: "字谜", difficulty: 3 },
  { question: "两人土上谈心。", answer: "坐", hint: "两个人在土上做什么？", explanation: "两个'人'在'土'上，就是'坐'字", type: "字谜", difficulty: 1 },
  { question: "一人一张口，口下长只手。", answer: "拿", hint: "上面是人和口，下面是手", explanation: "'合'字加'手'字底就是'拿'字", type: "字谜", difficulty: 2 },
  { question: "需要一半，留下一半。", answer: "雷", hint: "'需'的一半和'留'的一半", explanation: "'需'的上半部分加'留'的下半部分，组成'雷'字", type: "字谜", difficulty: 3 },
  { question: "一边是红，一边是绿，一边喜风，一边喜雨。", answer: "秋", hint: "想一想什么季节有红有绿", explanation: "左边是'禾'（绿），右边是'火'（红），就是'秋'字", type: "字谜", difficulty: 3 },
  { question: "介字一人中间坐。", answer: "茶", hint: "'介'字中间加上人和草木", explanation: "'人'在'艹'和'木'中间，组成'茶'字", type: "字谜", difficulty: 2 },
  { question: "十五天。", answer: "胖", hint: "半个月是多少天？", explanation: "十五天就是半个月，'半'加'月'就是'胖'字", type: "字谜", difficulty: 2 },
  { question: "一月七日。", answer: "脂", hint: "把月份和日期组合起来", explanation: "'月'加'七'加'日'，组合成'脂'字", type: "字谜", difficulty: 3 }
];

// 生成唯一ID
const generateId = () => `riddle_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

// 获取用户答题记录
router.get('/user-attempt/:userName', async (req, res) => {
    try {
        const { userName } = req.params;
        const trimmedName = userName.trim();

        const attempts = await attemptStore.find({ userName: trimmedName });

        if (attempts.length === 0) {
            return res.status(404).json({ success: false, errMsg: '未找到该用户的答题记录' });
        }

        // 返回最新的记录
        const latestAttempt = attempts.sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))[0];

        res.json({
            success: true,
            data: latestAttempt
        });
    } catch (error) {
        console.error('获取用户答题记录失败:', error);
        res.status(500).json({ success: false, errMsg: error.message });
    }
});

// 检查名字是否已使用
router.post('/check-name', async (req, res) => {
    try {
        const { userName } = req.body;

        if (!userName || !userName.trim()) {
            return res.json({ success: false, errMsg: '用户名不能为空' });
        }

        const trimmedName = userName.trim();
        const existingAttempt = await attemptStore.findOne({ userName: trimmedName });

        if (existingAttempt) {
            return res.json({
                success: false,
                exists: true,
                errMsg: '该名字已提交过成绩，每个名字只能玩一次。如果想重新玩游戏，请联系管理员清除记录。'
            });
        }

        res.json({ success: true, exists: false });
    } catch (error) {
        console.error('检查名字失败:', error);
        res.status(500).json({ success: false, errMsg: error.message });
    }
});

// 初始化题目
router.post('/init', async (req, res) => {
    try {
        const riddles = await riddleStore.read();
        if (riddles.length > 0) {
            return res.json({ success: true, message: `题目已初始化，当前有 ${riddles.length} 道题目`, count: riddles.length });
        }

        const data = INITIAL_RIDDLES.map((r, i) => ({
            riddleId: generateId(),
            ...r,
            isActive: true,
            usageCount: 0,
            correctRate: 0,
            createdAt: new Date().toISOString()
        }));

        await riddleStore.write(data);

        res.json({ success: true, message: '初始化完成', count: data.length });
    } catch (error) {
        console.error('初始化失败:', error);
        res.status(500).json({ success: false, errMsg: error.message });
    }
});

// 获取题目
router.get('/list', async (req, res) => {
    try {
        const { count = 20 } = req.query;

        const riddles = await riddleStore.find(r => r.isActive);
        const filtered = riddles.map(r => ({
            riddleId: r.riddleId,
            question: r.question,
            hint: r.hint,
            type: r.type,
            difficulty: r.difficulty
        }));

        // 随机打乱
        const shuffled = filtered.sort(() => Math.random() - 0.5);
        const selected = shuffled.slice(0, Math.min(parseInt(count), shuffled.length));

        // 更新使用次数
        const riddleIds = selected.map(r => r.riddleId);
        for (const riddleId of riddleIds) {
            await riddleStore.update(
                { riddleId },
                { usageCount: (await riddleStore.findOne({ riddleId }))?.usageCount + 1 || 1 }
            );
        }

        res.json({
            success: true,
            data: {
                riddles: selected,
                totalGameTime: 600
            }
        });
    } catch (error) {
        console.error('获取题目失败:', error);
        res.status(500).json({ success: false, errMsg: error.message });
    }
});

// 提交成绩
router.post('/submit', async (req, res) => {
    try {
        const { userName, answers, totalQuestions, correctCount, wrongCount, skippedCount, score, accuracy, timeUsed, isTimeout } = req.body;

        if (!userName) {
            return res.status(400).json({ success: false, errMsg: '请输入用户名' });
        }

        // 后端验证答案
        const riddleIds = answers.map(a => a.riddleId);
        const riddles = await riddleStore.find(r => riddleIds.includes(r.riddleId));
        const riddlesMap = {};
        riddles.forEach(r => { riddlesMap[r.riddleId] = r; });

        let verifiedCorrectCount = 0;
        const verifiedAnswers = answers.map(answer => {
            const riddle = riddlesMap[answer.riddleId];
            const isCorrect = riddle && answer.userAnswer.toLowerCase() === riddle.answer.toLowerCase();
            if (isCorrect) verifiedCorrectCount++;

            // 更新正确率
            if (riddle) {
                const newUsageCount = (riddle.usageCount || 0) + 1;
                const correctCount = Math.round((riddle.correctRate || 0) * (riddle.usageCount || 1)) + (isCorrect ? 1 : 0);
                const newCorrectRate = Math.round((correctCount / newUsageCount) * 100) / 100;

                riddleStore.update(
                    { riddleId: riddle.riddleId },
                    { usageCount: newUsageCount, correctRate: newCorrectRate }
                );
            }

            return {
                ...answer,
                correctAnswer: riddle ? riddle.answer : '',
                isCorrect
            };
        });

        const finalScore = verifiedCorrectCount * 10;
        const finalAccuracy = answers.filter(a => !a.isSkipped).length > 0
            ? Math.round((verifiedCorrectCount / answers.filter(a => !a.isSkipped).length) * 100)
            : 0;

        const attempt = {
            attemptId: `attempt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            userName: userName.trim(),
            answers: verifiedAnswers,
            totalQuestions,
            correctCount: verifiedCorrectCount,
            wrongCount: totalQuestions - verifiedCorrectCount - skippedCount,
            skippedCount,
            score: finalScore,
            accuracy: finalAccuracy,
            timeUsed,
            isTimeout: isTimeout || false,
            createdAt: new Date().toISOString(),
            completedAt: new Date().toISOString()
        };

        await attemptStore.append(attempt);

        // 计算排名
        const allAttempts = await attemptStore.read();
        const betterCount = allAttempts.filter(a =>
            a.score > finalScore || (a.score === finalScore && a.timeUsed < timeUsed)
        ).length;

        const rank = betterCount + 1;

        res.json({
            success: true,
            data: {
                attemptId: attempt.attemptId,
                rank,
                totalParticipants: allAttempts.length,
                verifiedAnswers  // 返回验证后的答案（包含正确答案）
            }
        });
    } catch (error) {
        console.error('提交成绩失败:', error);
        res.status(500).json({ success: false, errMsg: error.message });
    }
});

// 获取排行榜
router.get('/rankings', async (req, res) => {
    try {
        const { limit = 50, sortBy = 'score' } = req.query;

        let rankings = await attemptStore.read();

        // 排序
        if (sortBy === 'score') {
            rankings.sort((a, b) => b.score - a.score || a.timeUsed - b.timeUsed);
        } else if (sortBy === 'time') {
            rankings.sort((a, b) => a.timeUsed - b.timeUsed || b.score - a.score);
        } else {
            rankings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        }

        const selected = rankings.slice(0, parseInt(limit));

        res.json({
            success: true,
            data: {
                rankings: selected.map((r, index) => ({
                    rank: index + 1,
                    userName: r.userName,
                    score: r.score,
                    correctCount: r.correctCount,
                    timeUsed: r.timeUsed,
                    accuracy: r.accuracy,
                    date: new Date(r.completedAt).toLocaleDateString()
                })),
                total: rankings.length
            }
        });
    } catch (error) {
        console.error('获取排行榜失败:', error);
        res.status(500).json({ success: false, errMsg: error.message });
    }
});

// ==================== 管理端路由 ====================

// 简单认证中间件
const authMiddleware = (req, res, next) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
        return res.status(401).json({ success: false, errMsg: '未提供认证 token' });
    }
    // 简单验证：检查 token 格式
    try {
        const decoded = Buffer.from(token, 'base64').toString();
        const [username] = decoded.split(':');
        if (username) {
            return next();
        }
        res.status(401).json({ success: false, errMsg: 'token 无效' });
    } catch (error) {
        res.status(401).json({ success: false, errMsg: 'token 无效' });
    }
};

// 获取题目列表（管理端）
router.get('/admin/riddles', authMiddleware, async (req, res) => {
    try {
        const { pageNum = 1, pageSize = 20, type, difficulty, isActive } = req.query;

        let riddles = await riddleStore.read();

        // 过滤
        if (type) {
            riddles = riddles.filter(r => r.type === type);
        }
        if (difficulty !== undefined) {
            riddles = riddles.filter(r => r.difficulty === parseInt(difficulty));
        }
        if (isActive !== undefined) {
            riddles = riddles.filter(r => r.isActive === (isActive === 'true'));
        }

        const total = riddles.length;
        const list = riddles
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice((pageNum - 1) * pageSize, pageNum * pageSize);

        const allRiddles = await riddleStore.read();
        const stats = {
            total: allRiddles.length,
            activeCount: allRiddles.filter(r => r.isActive).length,
            inactiveCount: allRiddles.filter(r => !r.isActive).length,
            totalUsage: allRiddles.reduce((sum, r) => sum + (r.usageCount || 0), 0)
        };

        res.json({
            success: true,
            data: {
                list,
                total,
                stats
            }
        });
    } catch (error) {
        console.error('获取题目列表失败:', error);
        res.status(500).json({ success: false, errMsg: error.message });
    }
});

// 添加题目（管理端）
router.post('/admin/riddles', authMiddleware, async (req, res) => {
    try {
        const { question, answer, hint, explanation, type, difficulty } = req.body;

        if (!question || !answer) {
            return res.status(400).json({ success: false, errMsg: '题目和答案不能为空' });
        }

        const riddle = {
            riddleId: generateId(),
            question: question.trim(),
            answer: answer.trim(),
            hint: hint ? hint.trim() : '',
            explanation: explanation ? explanation.trim() : '',
            type: type || '字谜',
            difficulty: difficulty || 2,
            isActive: true,
            usageCount: 0,
            correctRate: 0,
            createdAt: new Date().toISOString()
        };

        await riddleStore.append(riddle);

        res.json({ success: true, data: { riddleId: riddle.riddleId } });
    } catch (error) {
        console.error('添加题目失败:', error);
        res.status(500).json({ success: false, errMsg: error.message });
    }
});

// 更新题目（管理端）
router.put('/admin/riddles/:riddleId', authMiddleware, async (req, res) => {
    try {
        const { riddleId } = req.params;
        const { question, answer, hint, explanation, type, difficulty, isActive } = req.body;

        const updates = { updatedAt: new Date().toISOString() };
        if (question !== undefined) updates.question = question.trim();
        if (answer !== undefined) updates.answer = answer.trim();
        if (hint !== undefined) updates.hint = hint.trim();
        if (explanation !== undefined) updates.explanation = explanation.trim();
        if (type !== undefined) updates.type = type;
        if (difficulty !== undefined) updates.difficulty = difficulty;
        if (isActive !== undefined) updates.isActive = isActive;

        const found = await riddleStore.update({ riddleId }, updates);

        if (found) {
            res.json({ success: true });
        } else {
            res.status(404).json({ success: false, errMsg: '题目不存在' });
        }
    } catch (error) {
        console.error('更新题目失败:', error);
        res.status(500).json({ success: false, errMsg: error.message });
    }
});

// 删除题目（管理端）
router.delete('/admin/riddles/:riddleId', authMiddleware, async (req, res) => {
    try {
        const { riddleId } = req.params;

        // 使用物理删除，而不是软删除
        const found = await riddleStore.delete({ riddleId });

        if (found) {
            res.json({ success: true });
        } else {
            res.status(404).json({ success: false, errMsg: '题目不存在' });
        }
    } catch (error) {
        console.error('删除题目失败:', error);
        res.status(500).json({ success: false, errMsg: error.message });
    }
});

// 获取答题记录（管理端）
router.get('/admin/attempts', authMiddleware, async (req, res) => {
    try {
        const { pageNum = 1, pageSize = 20, userName, minScore, startDate, endDate } = req.query;

        let attempts = await attemptStore.read();

        // 过滤
        if (userName) {
            const regex = new RegExp(userName, 'i');
            attempts = attempts.filter(a => regex.test(a.userName));
        }
        if (minScore) {
            attempts = attempts.filter(a => a.score >= parseInt(minScore));
        }
        if (startDate || endDate) {
            attempts = attempts.filter(a => {
                const date = new Date(a.completedAt);
                if (startDate && date < new Date(startDate)) return false;
                if (endDate && date > new Date(endDate)) return false;
                return true;
            });
        }

        const total = attempts.length;
        const list = attempts
            .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))
            .slice((pageNum - 1) * pageSize, pageNum * pageSize);

        const allAttempts = await attemptStore.read();
        const stats = {
            total: allAttempts.length,
            avgScore: allAttempts.length > 0 ? Math.round(allAttempts.reduce((sum, a) => sum + a.score, 0) / allAttempts.length) : 0,
            avgAccuracy: allAttempts.length > 0 ? Math.round(allAttempts.reduce((sum, a) => sum + a.accuracy, 0) / allAttempts.length) : 0
        };

        res.json({
            success: true,
            data: {
                list,
                total,
                stats
            }
        });
    } catch (error) {
        console.error('获取答题记录失败:', error);
        res.status(500).json({ success: false, errMsg: error.message });
    }
});

// 删除单条答题记录（管理端）
router.delete('/admin/attempts/:attemptId', authMiddleware, async (req, res) => {
    try {
        const { attemptId } = req.params;

        const found = await attemptStore.delete({ attemptId });

        if (found) {
            res.json({ success: true });
        } else {
            res.status(404).json({ success: false, errMsg: '记录不存在' });
        }
    } catch (error) {
        console.error('删除答题记录失败:', error);
        res.status(500).json({ success: false, errMsg: error.message });
    }
});

// 清空所有答题记录（管理端）
router.delete('/admin/attempts', authMiddleware, async (req, res) => {
    try {
        await attemptStore.clear();
        res.json({ success: true });
    } catch (error) {
        console.error('清空答题记录失败:', error);
        res.status(500).json({ success: false, errMsg: error.message });
    }
});

module.exports = router;
