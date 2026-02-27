const express = require('express');
const cors = require('cors');
const path = require('path');

// 使用文件存储版本（不需要 MongoDB）
const riddleRoutes = require('./routes/riddleFile');
const authRoutes = require('./routes/authFile');

const app = express();

// 中间件
app.use(cors({ origin: '*' }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 自动初始化题目数据
async function autoInitRiddles() {
    try {
        const { FileStore } = require('./fileStore');
        const riddleStore = new FileStore('riddles.json');
        const riddles = await riddleStore.read();

        if (riddles.length === 0) {
            console.log('🎲 检测到数据库为空，自动初始化题目数据...');
            // 调用初始化逻辑（需要导入初始数据）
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

            const data = INITIAL_RIDDLES.map((r, i) => ({
                riddleId: `riddle_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                ...r,
                isActive: true,
                usageCount: 0,
                correctRate: 0,
                createdAt: new Date().toISOString()
            }));

            await riddleStore.write(data);
            console.log('✅ 自动初始化完成，已添加 ' + data.length + ' 道题目');
        } else {
            console.log('✅ 数据库已有 ' + riddles.length + ' 道题目');
        }
    } catch (error) {
        console.error('⚠️  自动初始化失败:', error.message);
    }
}

// 健康检查
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString(), storage: 'file' });
});

// 路由
app.use('/api/riddle', riddleRoutes);
app.use('/api/auth', authRoutes);

// SPA fallback
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 错误处理
app.use((err, req, res, next) => {
    console.error('错误:', err);
    res.status(500).json({ success: false, errMsg: '服务器错误' });
});

const PORT = process.env.PORT || 3000;

// 启动服务器
app.listen(PORT, async () => {
    console.log('='.repeat(50));
    console.log('🧩 猜灯谜服务器已启动 (文件存储模式)');
    console.log('='.repeat(50));
    console.log(`📍 地址: http://localhost:${PORT}`);
    console.log(`🔧 API: http://localhost:${PORT}/api`);
    console.log(`🎮 游戏: http://localhost:${PORT}/`);
    console.log(`⚙️  管理: http://localhost:${PORT}/admin.html`);
    console.log('='.repeat(50));
    console.log('');
    console.log('默认管理员账号: admin / admin123');
    console.log('='.repeat(50));

    // 自动初始化题目数据
    await autoInitRiddles();
});

module.exports = app;
