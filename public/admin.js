// API 基础路径
const API_BASE = '/api';

// 状态
let state = {
    token: localStorage.getItem('admin_token') || null,
    currentTab: 'riddles',
    editingRiddle: null
};

// 检查登录状态
function checkAuth() {
    if (state.token) {
        document.getElementById('loginPage').style.display = 'none';
        document.getElementById('adminPage').style.display = 'block';
        loadRiddleList();
    }
}

// 登录
async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    showLoading();
    try {
        const res = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const result = await res.json();

        if (result.success) {
            state.token = result.data.token;
            localStorage.setItem('admin_token', state.token);
            document.getElementById('loginPage').style.display = 'none';
            document.getElementById('adminPage').style.display = 'block';
            loadRiddleList();
        } else {
            alert(result.errMsg || '登录失败');
        }
    } catch (error) {
        console.error('登录失败:', error);
        alert('登录失败，请检查网络连接');
    }
    hideLoading();
}

// 退出登录
function handleLogout() {
    state.token = null;
    localStorage.removeItem('admin_token');
    document.getElementById('adminPage').style.display = 'none';
    document.getElementById('loginPage').style.display = 'block';
}

// 切换 Tab
function switchTab(tab) {
    state.currentTab = tab;

    document.querySelectorAll('.tab-item').forEach(el => {
        el.classList.toggle('active', el.dataset.tab === tab);
    });

    document.getElementById('riddlesTab').style.display = tab === 'riddles' ? 'block' : 'none';
    document.getElementById('attemptsTab').style.display = tab === 'attempts' ? 'block' : 'none';

    if (tab === 'riddles') {
        loadRiddleList();
    } else {
        loadAttemptList();
    }
}

// API 请求封装
async function apiRequest(url, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        ...(state.token && { 'Authorization': `Bearer ${state.token}` })
    };

    const res = await fetch(url, { ...options, headers });
    const result = await res.json();

    if (!result.success && result.errMsg === '未提供认证 token') {
        handleLogout();
        throw new Error('未授权');
    }

    return result;
}

// 显示/隐藏加载
function showLoading() { document.getElementById('loading').style.display = 'flex'; }
function hideLoading() { document.getElementById('loading').style.display = 'none'; }

// 题目管理
async function loadRiddleList() {
    showLoading();
    try {
        // 获取所有题目，设置大的pageSize
        const result = await apiRequest(`${API_BASE}/riddle/admin/riddles?pageSize=1000`);
        if (result.success) {
            renderRiddleList(result.data);
        }
    } catch (error) {
        console.error('加载失败:', error);
    }
    hideLoading();
}

function renderRiddleList(data) {
    const { list, stats } = data;

    // 统计
    document.getElementById('riddleStats').innerHTML = `
        <div class="stat-item">
            <span class="stat-value">${stats.total || 0}</span>
            <span class="stat-label">总题目</span>
        </div>
        <div class="stat-item">
            <span class="stat-value active">${stats.activeCount || 0}</span>
            <span class="stat-label">已启用</span>
        </div>
        <div class="stat-item">
            <span class="stat-value">${stats.totalUsage || 0}</span>
            <span class="stat-label">总使用次数</span>
        </div>
    `;

    // 列表
    const html = list.map(r => `
        <div class="list-item">
            <div class="item-header">
                <span class="question-text">${r.question}</span>
                <div class="tags">
                    <span class="tag type">${r.type}</span>
                    <span class="tag difficulty">${r.difficulty}</span>
                    <span class="tag ${r.isActive ? 'active' : 'inactive'}">
                        ${r.isActive ? '已启用' : '已禁用'}
                    </span>
                </div>
            </div>
            <div class="item-body">
                <div class="info-row">
                    <span class="label">答案：</span>
                    <span class="value answer">${r.answer}</span>
                </div>
                ${r.hint ? `
                <div class="info-row">
                    <span class="label">提示：</span>
                    <span class="value">${r.hint}</span>
                </div>
                ` : ''}
                <div class="info-row stats">
                    <span class="label">统计：</span>
                    <span class="value">使用 ${r.usageCount || 0} 次 · 正确率 ${r.correctRate || 0}%</span>
                </div>
            </div>
            <div class="item-actions">
                <button class="btn btn-small" onclick="editRiddle('${r.riddleId}')">编辑</button>
                <button class="btn btn-small ${r.isActive ? 'btn-warning' : 'btn-success'}"
                        onclick="toggleRiddleStatus('${r.riddleId}', ${r.isActive})">
                    ${r.isActive ? '禁用' : '启用'}
                </button>
                <button class="btn btn-small btn-danger" onclick="deleteRiddle('${r.riddleId}')">删除</button>
            </div>
        </div>
    `).join('');

    document.getElementById('riddleList').innerHTML = html || '<div class="empty-state">暂无题目数据</div>';
}

async function initRiddles() {
    if (!confirm('确定要初始化题目数据吗？')) return;

    showLoading();
    try {
        const result = await apiRequest(`${API_BASE}/riddle/init`, { method: 'POST' });
        alert(result.message || '初始化完成');
        loadRiddleList();
    } catch (error) {
        console.error('初始化失败:', error);
    }
    hideLoading();
}

function showAddRiddleModal() {
    state.editingRiddle = null;
    document.getElementById('modalTitle').textContent = '添加题目';
    document.getElementById('editQuestion').value = '';
    document.getElementById('editAnswer').value = '';
    document.getElementById('editHint').value = '';
    document.getElementById('editExplanation').value = '';
    document.getElementById('editType').value = '字谜';
    document.getElementById('editDifficulty').value = '2';
    document.getElementById('riddleModal').style.display = 'flex';
}

async function editRiddle(riddleId) {
    showLoading();
    try {
        const result = await apiRequest(`${API_BASE}/riddle/admin/riddles`);
        const riddle = result.data.list.find(r => r.riddleId === riddleId);

        if (riddle) {
            state.editingRiddle = riddle;
            document.getElementById('modalTitle').textContent = '编辑题目';
            document.getElementById('editQuestion').value = riddle.question;
            document.getElementById('editAnswer').value = riddle.answer;
            document.getElementById('editHint').value = riddle.hint || '';
            document.getElementById('editExplanation').value = riddle.explanation || '';
            document.getElementById('editType').value = riddle.type;
            document.getElementById('editDifficulty').value = riddle.difficulty;
            document.getElementById('riddleModal').style.display = 'flex';
        }
    } catch (error) {
        console.error('加载题目失败:', error);
    }
    hideLoading();
}

function hideRiddleModal() {
    document.getElementById('riddleModal').style.display = 'none';
}

async function saveRiddle() {
    const data = {
        question: document.getElementById('editQuestion').value.trim(),
        answer: document.getElementById('editAnswer').value.trim(),
        hint: document.getElementById('editHint').value.trim(),
        explanation: document.getElementById('editExplanation').value.trim(),
        type: document.getElementById('editType').value,
        difficulty: parseInt(document.getElementById('editDifficulty').value)
    };

    if (!data.question || !data.answer) {
        alert('题目和答案不能为空');
        return;
    }

    showLoading();
    try {
        let url = `${API_BASE}/riddle/admin/riddles`;
        let method = 'POST';

        if (state.editingRiddle) {
            url += `/${state.editingRiddle.riddleId}`;
            method = 'PUT';
        }

        const result = await apiRequest(url, {
            method,
            body: JSON.stringify(data)
        });

        if (result.success) {
            alert(state.editingRiddle ? '更新成功' : '添加成功');
            hideRiddleModal();
            loadRiddleList();
        }
    } catch (error) {
        console.error('保存失败:', error);
    }
    hideLoading();
}

async function toggleRiddleStatus(riddleId, isActive) {
    showLoading();
    try {
        const result = await apiRequest(`${API_BASE}/riddle/admin/riddles/${riddleId}`, {
            method: 'PUT',
            body: JSON.stringify({ isActive: !isActive })
        });

        if (result.success) {
            loadRiddleList();
        }
    } catch (error) {
        console.error('更新失败:', error);
    }
    hideLoading();
}

async function deleteRiddle(riddleId) {
    if (!confirm('确定要删除这道题目吗？')) return;

    showLoading();
    try {
        const result = await apiRequest(`${API_BASE}/riddle/admin/riddles/${riddleId}`, {
            method: 'DELETE'
        });

        if (result.success) {
            alert('已删除');
            loadRiddleList();
        }
    } catch (error) {
        console.error('删除失败:', error);
    }
    hideLoading();
}

// 答题记录
async function loadAttemptList() {
    showLoading();
    try {
        const result = await apiRequest(`${API_BASE}/riddle/admin/attempts`);
        if (result.success) {
            renderAttemptList(result.data);
        }
    } catch (error) {
        console.error('加载失败:', error);
    }
    hideLoading();
}

function renderAttemptList(data) {
    const { list, stats } = data;

    // 统计
    document.getElementById('attemptStats').innerHTML = `
        <div class="stat-item">
            <span class="stat-value">${stats.total || 0}</span>
            <span class="stat-label">总记录数</span>
        </div>
        <div class="stat-item">
            <span class="stat-value">${Math.round(stats.avgScore || 0)}</span>
            <span class="stat-label">平均分</span>
        </div>
        <div class="stat-item">
            <span class="stat-value">${Math.round(stats.avgAccuracy || 0)}%</span>
            <span class="stat-label">平均正确率</span>
        </div>
    `;

    // 列表
    const html = list.map(a => `
        <div class="list-item attempt">
            <div class="item-header">
                <span class="user-name">${a.userName}</span>
                <span class="score">${a.score}分</span>
            </div>
            <div class="item-body" onclick="showAttemptDetail('${a.attemptId}')">
                <div class="info-row">
                    <span class="label">答对：</span>
                    <span class="value">${a.correctCount} 题</span>
                    <span class="label" style="margin-left: 15px;">正确率：</span>
                    <span class="value">${a.accuracy}%</span>
                </div>
                <div class="info-row">
                    <span class="label">用时：</span>
                    <span class="value">${a.timeUsed} 秒</span>
                    <span class="label" style="margin-left: 15px;">时间：</span>
                    <span class="value">${new Date(a.completedAt).toLocaleString()}</span>
                </div>
            </div>
            <div class="item-footer">
                <button class="btn-delete-attempt" onclick="deleteAttempt('${a.attemptId}', event)">删除</button>
                <span class="tap-hint">点击查看详情</span>
            </div>
        </div>
    `).join('');

    document.getElementById('attemptList').innerHTML = html || '<div class="empty-state">暂无答题记录</div>';
}

async function showAttemptDetail(attemptId) {
    showLoading();
    try {
        const result = await apiRequest(`${API_BASE}/riddle/admin/attempts`);
        const attempt = result.data.list.find(a => a.attemptId === attemptId);

        if (attempt) {
            const html = `
                <div class="detail-section">
                    <h3>基本信息</h3>
                    <div class="info-grid">
                        <div class="info-row"><span class="label">用户名：</span><span class="value">${attempt.userName}</span></div>
                        <div class="info-row"><span class="label">总分：</span><span class="value score">${attempt.score} 分</span></div>
                        <div class="info-row"><span class="label">答对：</span><span class="value">${attempt.correctCount} 题</span></div>
                        <div class="info-row"><span class="label">答错：</span><span class="value">${attempt.wrongCount} 题</span></div>
                        <div class="info-row"><span class="label">跳过：</span><span class="value">${attempt.skippedCount} 题</span></div>
                        <div class="info-row"><span class="label">正确率：</span><span class="value">${attempt.accuracy}%</span></div>
                        <div class="info-row"><span class="label">用时：</span><span class="value">${attempt.timeUsed} 秒</span></div>
                    </div>
                </div>
                <div class="detail-section">
                    <h3>答题记录</h3>
                    <div class="answer-list">
                        ${attempt.answers.map(a => `
                            <div class="answer-item ${a.isCorrect ? 'correct' : a.isSkipped ? 'skipped' : 'wrong'}">
                                <div class="answer-question">${a.question}</div>
                                <div class="answer-detail">
                                    <span class="user-answer">你的答案：${a.userAnswer || '未作答'}</span>
                                    <span class="correct-answer">正确答案：${a.correctAnswer}</span>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;

            document.getElementById('detailContent').innerHTML = html;
            document.getElementById('detailModal').style.display = 'flex';
        }
    } catch (error) {
        console.error('加载详情失败:', error);
    }
    hideLoading();
}

function hideDetailModal() {
    document.getElementById('detailModal').style.display = 'none';
}

async function exportAttempts() {
    showLoading();
    try {
        const result = await apiRequest(`${API_BASE}/riddle/admin/attempts`);

        if (result.success) {
            const list = result.data.list;

            let csv = '用户名,总分,答对题数,正确率,用时(秒),完成时间\n';
            list.forEach(a => {
                csv += `${a.userName},${a.score},${a.correctCount},${a.accuracy}%,${a.timeUsed},${new Date(a.completedAt).toLocaleString()}\n`;
            });

            const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `答题记录_${new Date().toISOString().slice(0, 10)}.csv`;
            link.click();
        }
    } catch (error) {
        console.error('导出失败:', error);
    }
    hideLoading();
}

// 删除单条答题记录
async function deleteAttempt(attemptId, event) {
    event.stopPropagation();

    if (!confirm('确定要删除这条答题记录吗？')) return;

    showLoading();
    try {
        const result = await apiRequest(`${API_BASE}/riddle/admin/attempts/${attemptId}`, {
            method: 'DELETE'
        });

        if (result.success) {
            alert('删除成功');
            loadAttemptList();
        }
    } catch (error) {
        console.error('删除失败:', error);
    }
    hideLoading();
}

// 清空所有答题记录
async function clearAllAttempts() {
    if (!confirm('确定要清空所有答题记录吗？此操作不可恢复！')) return;

    showLoading();
    try {
        const result = await apiRequest(`${API_BASE}/riddle/admin/attempts`, {
            method: 'DELETE'
        });

        if (result.success) {
            alert('清空成功');
            loadAttemptList();
        }
    } catch (error) {
        console.error('清空失败:', error);
    }
    hideLoading();
}

// 初始化
checkAuth();
