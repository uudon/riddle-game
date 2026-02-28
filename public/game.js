// API 基础路径
const API_BASE = '/api/riddle';

// 游戏状态
let gameState = {
    userName: '',
    riddles: [],
    currentIndex: 0,
    answerRecords: [],
    correctCount: 0,
    wrongCount: 0,
    skippedCount: 0,
    timeLeft: 600,
    totalTime: 600,
    timer: null,
    isTimeout: false,
    timeUsed: 0,
    showHint: false
};

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
    // 检查是否有已完成的记录
    const completedName = localStorage.getItem('riddle_completed_name');

    if (completedName) {
        // 有已完成记录，显示成绩单
        showLoading();
        try {
            const res = await fetch(`${API_BASE}/user-attempt/${encodeURIComponent(completedName)}`);
            const result = await res.json();

            if (result.success) {
                // 直接显示成绩单
                showCompletedResult(result.data);
            } else {
                // 记录不存在或出错，清除缓存并显示输入框
                localStorage.removeItem('riddle_completed_name');
                document.getElementById('userNameModal').style.display = 'flex';
            }
        } catch (error) {
            console.error('获取答题记录失败:', error);
            localStorage.removeItem('riddle_completed_name');
            document.getElementById('userNameModal').style.display = 'flex';
        }
        hideLoading();
    } else {
        // 没有已完成记录，显示输入框
        document.getElementById('userNameModal').style.display = 'flex';
    }
    hideLoading();
});

// 显示/隐藏加载
function showLoading() { document.getElementById('loading').style.display = 'flex'; }
function hideLoading() { document.getElementById('loading').style.display = 'none'; }

// 提交用户名
async function submitUserName() {
    const userName = document.getElementById('userNameInput').value.trim();
    if (!userName) {
        alert('请输入您的名字');
        return;
    }

    showLoading();
    try {
        const res = await fetch(`${API_BASE}/check-name`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userName })
        });
        const result = await res.json();

        if (result.success && !result.exists) {
            // 名字未使用，可以开始游戏
            gameState.userName = userName;
            document.getElementById('userNameModal').style.display = 'none';
            initGame();
        } else {
            // 名字已使用，提示联系管理员
            alert('该名字已提交过成绩，每个名字只能玩一次。\n\n如果想重新玩游戏，请联系管理员清除记录。');
            // 清空输入框
            document.getElementById('userNameInput').value = '';
        }
    } catch (error) {
        console.error('检查名字失败:', error);
        alert('网络连接失败，请检查网络后重试');
    }
    hideLoading();
}

// 初始化游戏
async function initGame() {
    showLoading();
    try {
        const res = await fetch(`${API_BASE}/list?count=20`);
        const result = await res.json();

        if (result.success) {
            gameState.riddles = result.data.riddles;
            gameState.totalTime = result.data.totalGameTime || 600;
            gameState.timeLeft = gameState.totalTime;
            resetGameState();
            showRiddle();
            startTimer();
            document.getElementById('statusBar').style.display = 'flex';
            document.getElementById('riddleCard').style.display = 'block';
        } else {
            alert('获取题目失败: ' + result.errMsg);
        }
    } catch (error) {
        console.error('初始化失败:', error);
        alert('获取题目失败，请检查网络连接');
    }
    hideLoading();
}

// 重置游戏状态
function resetGameState() {
    gameState.currentIndex = 0;
    gameState.answerRecords = [];
    gameState.correctCount = 0;
    gameState.wrongCount = 0;
    gameState.skippedCount = 0;
    gameState.timeLeft = gameState.totalTime;
    gameState.isTimeout = false;
    gameState.timeUsed = 0;
    gameState.showHint = false;
    clearTimer();
}

// 显示题目
function showRiddle() {
    const riddle = gameState.riddles[gameState.currentIndex];
    document.getElementById('questionNum').textContent = gameState.currentIndex + 1;
    document.getElementById('progress').textContent = `${gameState.currentIndex + 1} / ${gameState.riddles.length}`;
    document.getElementById('riddleType').textContent = riddle.type || '字谜';
    document.getElementById('questionText').textContent = riddle.question;
    document.getElementById('answerInput').value = '';
    document.getElementById('hintSection').style.display = 'none';
    document.getElementById('hintBtnContainer').style.display = 'block';
    gameState.showHint = false;
}

// 显示提示
function showHint() {
    const riddle = gameState.riddles[gameState.currentIndex];
    document.getElementById('hintText').textContent = riddle.hint;
    document.getElementById('hintSection').style.display = 'block';
    document.getElementById('hintBtnContainer').style.display = 'none';
    gameState.showHint = true;
}

// 提交答案
function submitAnswer() {
    const userAnswer = document.getElementById('answerInput').value.trim();
    const riddle = gameState.riddles[gameState.currentIndex];

    if (!userAnswer) {
        alert('请填写答案或点击跳过按钮');
        return;
    }

    // 后端数据中没有 answer 字段，不做前端验证
    // 直接记录用户答案，由后端验证
    gameState.answerRecords.push({
        riddleId: riddle.riddleId,
        question: riddle.question,
        userAnswer: userAnswer,
        isCorrect: false,  // 默认为false，后端会重新计算
        isSkipped: false
    });

    // 不更新前端计数，完全由后端计算
    // document.getElementById('correctCount').textContent = gameState.correctCount;

    nextRiddle();
}

// 跳过题目
function skipQuestion() {
    const riddle = gameState.riddles[gameState.currentIndex];

    gameState.answerRecords.push({
        riddleId: riddle.riddleId,
        question: riddle.question,
        userAnswer: '',
        isCorrect: false,
        isSkipped: true
    });

    gameState.skippedCount++;

    // 更新跳过计数显示
    document.getElementById('skippedCount').textContent = gameState.skippedCount;

    nextRiddle();
}

// 下一题
function nextRiddle() {
    if (gameState.currentIndex + 1 >= gameState.riddles.length) {
        showResult();
        return;
    }

    gameState.currentIndex++;
    showRiddle();
}

// 计时器
function startTimer() {
    clearTimer();
    gameState.timer = setInterval(() => {
        gameState.timeLeft--;

        if (gameState.timeLeft <= 0) {
            handleTimeout();
        } else {
            document.getElementById('timer').textContent = formatTime(gameState.timeLeft);

            if (gameState.timeLeft === 60) {
                alert('还剩1分钟！');
            }
        }
    }, 1000);
}

function clearTimer() {
    if (gameState.timer) {
        clearInterval(gameState.timer);
        gameState.timer = null;
    }
}

function handleTimeout() {
    clearTimer();
    gameState.isTimeout = true;
    gameState.timeUsed = gameState.totalTime;
    submitAnswer();
}

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// 显示结果
async function showResult() {
    clearTimer();
    showLoading();

    gameState.timeUsed = gameState.totalTime - gameState.timeLeft;

    // 用于显示的答案记录（从后端获取）
    let displayAnswers = gameState.answerRecords;
    let backendStats = null;

    // 提交成绩
    try {
        const res = await fetch(`${API_BASE}/submit`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                userName: gameState.userName,
                answers: gameState.answerRecords,
                totalQuestions: gameState.riddles.length,
                correctCount: gameState.correctCount,
                wrongCount: gameState.wrongCount,
                skippedCount: gameState.skippedCount,
                score: gameState.correctCount * 10,
                accuracy: gameState.answerRecords.filter(a => !a.isSkipped).length > 0
                    ? Math.round((gameState.correctCount / gameState.answerRecords.filter(a => !a.isSkipped).length) * 100)
                    : 0,
                timeUsed: gameState.timeUsed,
                isTimeout: gameState.isTimeout
            })
        });

        const result = await res.json();

        if (result.success) {
            // 使用后端返回的验证后的答案（包含正确答案）
            if (result.data.verifiedAnswers) {
                displayAnswers = result.data.verifiedAnswers;
            }

            // 计算实际的统计数据
            const actualCorrect = displayAnswers.filter(a => a.isCorrect && !a.isSkipped).length;
            const actualWrong = displayAnswers.filter(a => !a.isCorrect && !a.isSkipped).length;
            const actualSkipped = displayAnswers.filter(a => a.isSkipped).length;

            backendStats = {
                correctCount: actualCorrect,
                wrongCount: actualWrong,
                skippedCount: actualSkipped
            };

            if (result.data.rank) {
                document.getElementById('finalRank').textContent = `排名：第 ${result.data.rank} 名`;
                document.getElementById('finalRank').style.display = 'inline';
            }
        }
    } catch (error) {
        console.error('提交成绩失败:', error);
    }

    // 加载排行榜
    try {
        const res = await fetch(`${API_BASE}/rankings?limit=10`);
        const result = await res.json();

        if (result.success) {
            showRankings(result.data.rankings);
        }
    } catch (error) {
        console.error('加载排行榜失败:', error);
    }

    // 使用后端验证后的统计数据（如果有的话），否则使用前端数据
    const finalStats = backendStats || {
        correctCount: gameState.correctCount,
        wrongCount: gameState.wrongCount,
        skippedCount: gameState.skippedCount
    };

    // 显示结果
    document.getElementById('resultHeader').className = gameState.isTimeout ? 'modal-header timeout' : 'modal-header';
    document.getElementById('resultTitle').textContent = gameState.isTimeout ? '⏰ 时间到' : '🏆 答题完成';
    document.getElementById('finalScore').textContent = `${finalStats.correctCount} / ${gameState.riddles.length}`;
    document.getElementById('statCorrect').textContent = finalStats.correctCount;
    document.getElementById('statWrong').textContent = finalStats.wrongCount;
    document.getElementById('statSkipped').textContent = finalStats.skippedCount;
    document.getElementById('statTime').textContent = formatTime(gameState.timeUsed);

    // 错题
    const wrongAnswers = displayAnswers.filter(a => !a.isCorrect && !a.isSkipped);
    if (wrongAnswers.length > 0) {
        document.getElementById('wrongSection').style.display = 'block';
        document.getElementById('wrongList').innerHTML = wrongAnswers.map(a => `
            <div class="answer-item wrong">
                <div class="answer-question">${a.question}</div>
                <div class="answer-detail">
                    <span class="user-answer wrong">你的答案：${a.userAnswer}</span>
                    <span class="correct-answer">正确答案：${a.correctAnswer || '未知'}</span>
                </div>
            </div>
        `).join('');
    }

    // 跳过题目
    const skippedAnswers = displayAnswers.filter(a => a.isSkipped);
    if (skippedAnswers.length > 0) {
        document.getElementById('skippedSection').style.display = 'block';
        document.getElementById('skippedList').innerHTML = skippedAnswers.map(a => `
            <div class="answer-item skipped">
                <div class="answer-question">${a.question}</div>
                <div class="answer-detail">
                    <span class="correct-answer">正确答案：${a.correctAnswer || '未知'}</span>
                </div>
            </div>
        `).join('');
    }

    document.getElementById('resultModal').style.display = 'flex';
    document.getElementById('statusBar').style.display = 'none';
    document.getElementById('riddleCard').style.display = 'none';

    // 保存已完成标记，刷新后直接显示成绩单
    localStorage.setItem('riddle_completed_name', gameState.userName);

    hideLoading();
}

// 显示已完成的答题成绩单（用于刷新后直接显示）
async function showCompletedResult(attempt) {
    showLoading();

    // 加载排行榜
    try {
        const res = await fetch(`${API_BASE}/rankings?limit=10`);
        const result = await res.json();

        if (result.success) {
            showRankings(result.data.rankings);
        }
    } catch (error) {
        console.error('加载排行榜失败:', error);
    }

    // 显示结果
    const isTimeout = attempt.isTimeout || false;
    document.getElementById('resultHeader').className = isTimeout ? 'modal-header timeout' : 'modal-header';
    document.getElementById('resultTitle').textContent = isTimeout ? '⏰ 时间到' : '🏆 答题完成';
    document.getElementById('finalScore').textContent = `${attempt.correctCount} / ${attempt.totalQuestions}`;

    // 显示排名（如果有）
    if (attempt.rank) {
        document.getElementById('finalRank').textContent = `排名：第 ${attempt.rank} 名`;
        document.getElementById('finalRank').style.display = 'inline';
    } else {
        document.getElementById('finalRank').style.display = 'none';
    }

    document.getElementById('statCorrect').textContent = attempt.correctCount;
    document.getElementById('statWrong').textContent = attempt.wrongCount;
    document.getElementById('statSkipped').textContent = attempt.skippedCount;
    document.getElementById('statTime').textContent = formatTime(attempt.timeUsed);

    // 显示错题
    const wrongAnswers = attempt.answers.filter(a => !a.isCorrect && !a.isSkipped);
    if (wrongAnswers.length > 0) {
        document.getElementById('wrongSection').style.display = 'block';
        document.getElementById('wrongList').innerHTML = wrongAnswers.map(a => `
            <div class="answer-item wrong">
                <div class="answer-question">${a.question}</div>
                <div class="answer-detail">
                    <span class="user-answer wrong">你的答案：${a.userAnswer}</span>
                    <span class="correct-answer">正确答案：${a.correctAnswer || '未知'}</span>
                </div>
            </div>
        `).join('');
    } else {
        document.getElementById('wrongSection').style.display = 'none';
    }

    // 显示跳过题目
    const skippedAnswers = attempt.answers.filter(a => a.isSkipped);
    if (skippedAnswers.length > 0) {
        document.getElementById('skippedSection').style.display = 'block';
        document.getElementById('skippedList').innerHTML = skippedAnswers.map(a => `
            <div class="answer-item skipped">
                <div class="answer-question">${a.question}</div>
                <div class="answer-detail">
                    <span class="correct-answer">正确答案：${a.correctAnswer || '未知'}</span>
                </div>
            </div>
        `).join('');
    } else {
        document.getElementById('skippedSection').style.display = 'none';
    }

    document.getElementById('resultModal').style.display = 'flex';
    document.getElementById('statusBar').style.display = 'none';
    document.getElementById('riddleCard').style.display = 'none';

    hideLoading();
}

// 显示排行榜
function showRankings(rankings) {
    const html = rankings.map((r, i) => `
        <div class="ranking-item ${i === 0 ? 'first' : i === 1 ? 'second' : i === 2 ? 'third' : ''}">
            <div class="ranking-number">${i + 1}</div>
            <div class="ranking-info">
                <span class="ranking-name">${r.userName}</span>
                <span class="ranking-score">${r.score}分</span>
                <span class="ranking-detail">对${r.correctCount}题 · 用时${r.timeUsed >= 60 ? Math.floor(r.timeUsed/60) + '分' + (r.timeUsed%60) + '秒' : r.timeUsed + '秒'}</span>
            </div>
        </div>
    `).join('');
    document.getElementById('rankingsList').innerHTML = html;
}

// 重新开始
function restartGame() {
    document.getElementById('resultModal').style.display = 'none';
    resetGameState();
    initGame();
}

// 分享
function shareResult() {
    const text = `${gameState.userName}在元宵猜灯谜中答对${gameState.correctCount}/${gameState.riddles.length}题，用时${formatTime(gameState.timeUsed)}！快来挑战我吧！`;

    if (navigator.share) {
        navigator.share({
            title: '元宵猜灯谜',
            text: text,
            url: window.location.href
        });
    } else {
        navigator.clipboard.writeText(text).then(() => {
            alert('成绩已复制到剪贴板！');
        });
    }
}
