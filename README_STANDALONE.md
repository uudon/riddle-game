# 🧩 猜灯谜游戏系统

一个完整的元宵节猜灯谜游戏系统，包含前端游戏、管理后台和后端API。

## ✨ 功能特性

### 🎮 用户端
- 答题计时挑战（10分钟）
- 20道精选字谜题目
- 实时进度显示
- 提示功能
- 答题完成后显示详细成绩单
- 排行榜展示
- 成绩分享功能
- 一个名字只能玩一次
- 刷新后直接显示成绩单

### ⚙️ 管理后台
- 题目管理（增删改查）
- 答题记录查看
- 用户成绩统计
- 数据导出功能
- 数据删除功能（单条/清空）
- 实时统计数据

### 🔧 技术特性
- 纯文件存储（无需数据库）
- 自动初始化题目数据
- 响应式设计（支持手机/PC）
- RESTful API设计
- 简单认证机制

---

## 📦 快速开始

### 1. 解压部署包

```bash
tar xzf riddle-game-standalone-YYYYMMDD_HHMMSS.tar.gz
cd riddle-game
```

### 2. 安装依赖

```bash
npm install --production
```

### 3. 启动服务

```bash
# 直接启动
node server-file.js

# 或使用 PM2（推荐）
pm2 start server-file.js --name riddle-game
```

### 4. 访问系统

- **游戏页面**: http://localhost:3000/
- **管理后台**: http://localhost:3000/admin.html
- **API健康检查**: http://localhost:3000/api/health

---

## 🔑 默认配置

### 服务器配置
- **端口**: 3000
- **数据存储**: ./data/ 目录（自动创建）
- **存储格式**: JSON文件

### 管理员账号
- **用户名**: admin
- **密码**: admin123

⚠️ **首次登录后请立即修改密码！**

### 自动初始化
服务器首次启动时会自动：
1. 创建数据目录
2. 检测是否已有题目
3. 如果为空，自动初始化20道经典字谜

---

## 📁 项目结构

```
riddle-game/
├── server-file.js          # 主服务器文件
├── fileStore.js            # 文件存储工具
├── package.json            # 依赖配置
├── start-file.sh           # 快速启动脚本
├── DEPLOYMENT.md           # 详细部署文档
├── README.md               # 本说明文件
├── .env.example            # 环境变量模板
│
├── routes/                 # API 路由
│   ├── riddleFile.js       # 猜灯谜API
│   └── authFile.js         # 认证API
│
├── public/                 # 前端页面
│   ├── index.html          # 游戏首页
│   ├── game.js             # 游戏逻辑
│   ├── styles.css          # 游戏样式
│   ├── admin.html          # 管理后台
│   ├── admin.js            # 管理逻辑
│   └── admin.css           # 管理样式
│
└── data/                   # 数据目录（自动创建）
    ├── riddles.json        # 题目数据
    └── attempts.json       # 答题记录
```

---

## 🎯 核心功能说明

### 游戏流程

1. **输入名字**
   - 打开游戏页面
   - 输入用户名
   - 系统检查名字是否已使用

2. **答题阶段**
   - 10分钟倒计时
   - 依次回答20道题目
   - 可跳过或获取提示
   - 实时显示进度

3. **完成展示**
   - 显示详细成绩单
   - 答对/答错/跳过统计
   - 错题解析
   - 排行榜
   - 成绩分享

4. **再次访问**
   - 刷新浏览器
   - 自动显示上次成绩单
   - 无需重新答题

### 名字限制机制

**目的**：确保每个名字只能玩一次，防止重复刷分

**实现**：
- 后端检查名字是否已存在
- 已使用的名字会提示"想重玩请联系管理员"
- 刷新后直接显示成绩单，不重新开始游戏

**清除方法**：
- 管理员在后台删除该用户的答题记录
- 用户在浏览器清除本地缓存

---

## 🛠️ 管理功能

### 题目管理

**添加题目**：
1. 登录管理后台
2. 切换到"题目管理"标签
3. 点击"+ 添加题目"
4. 填写题目、答案、提示、解析等
5. 保存

**编辑题目**：
- 点击题目卡片上的"编辑"按钮
- 修改内容后保存

**启用/禁用**：
- 点击"启用"/"禁用"按钮切换状态
- 禁用的题目不会在游戏中出现

**删除题目**：
- 点击"删除"按钮
- 物理删除，不可恢复

### 答题记录管理

**查看记录**：
- 切换到"答题记录"标签
- 查看所有用户的成绩
- 点击记录查看详情

**删除记录**：
- 单条删除：点击记录上的"删除"按钮
- 清空全部：点击顶部的"清空所有"按钮

**导出数据**：
- 点击"导出记录"按钮
- 自动下载CSV文件

### 统计信息

**题目统计**：
- 总题目数
- 已启用/已禁用数量
- 总使用次数

**答题统计**：
- 总记录数
- 平均分
- 平均正确率

---

## 🔄 更新维护

### 添加新题目

**方法一：管理后台添加**
1. 登录管理后台
2. 点击"添加题目"
3. 填写信息并保存

**方法二：直接编辑数据文件**
1. 编辑 `data/riddles.json`
2. 添加新题目对象
3. 重启服务器

### 修改管理员密码

编辑 `routes/authFile.js` 文件：

```javascript
// 默认账号: admin / admin123
const USERS = [
  { username: 'admin', password: 'your_new_password' }
];
```

### 数据备份

**自动备份**（推荐）：
```bash
# 创建备份脚本
crontab -e
# 添加：每天凌晨2点备份
0 2 * * * tar czf /backup/riddle-$(date +\%Y\%m\%d).tar.gz /path/to/data/
```

**手动备份**：
```bash
tar czf riddle-backup-$(date +%Y%m%d).tar.gz data/
```

---

## 🔧 高级配置

### 修改端口

编辑 `server-file.js` 文件：

```javascript
const PORT = process.env.PORT || 3000;  // 修改为其他端口
```

### 修改游戏时间

编辑 `routes/riddleFile.js` 文件：

```javascript
totalGameTime: 600  // 修改为其他秒数（600秒=10分钟）
```

### 修改题目数量

编辑 `public/game.js` 文件：

```javascript
const res = await fetch(`${API_BASE}/list?count=20`);  // 修改数量
```

---

## 🌐 生产环境部署

### 使用 PM2 管理

```bash
# 安装 PM2
npm install -g pm2

# 启动服务
pm2 start server-file.js --name riddle-game

# 设置开机自启
pm2 startup
pm2 save

# 查看状态
pm2 status
pm2 logs riddle-game
```

### 配置 Nginx 反向代理

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 配置 HTTPS

```bash
# 安装 Certbot
sudo apt-get install certbot python3-certbot-nginx

# 获取证书
sudo certbot --nginx -d your-domain.com
```

---

## 📊 API 文档

### 用户端 API

#### 获取题目列表
```
GET /api/riddle/list?count=20
```

#### 检查名字是否已使用
```
POST /api/riddle/check-name
Body: { "userName": "张三" }
```

#### 提交成绩
```
POST /api/riddle/submit
Body: { userName, answers, ... }
```

#### 获取排行榜
```
GET /api/riddle/rankings?limit=10&sortBy=score
```

#### 获取用户答题记录
```
GET /api/riddle/user-attempt/:userName
```

### 管理端 API

#### 登录
```
POST /api/auth/login
Body: { username, password }
```

#### 获取题目列表
```
GET /api/riddle/admin/riddles?pageSize=1000
Headers: Authorization: Bearer <token>
```

#### 添加题目
```
POST /api/riddle/admin/riddles
Headers: Authorization: Bearer <token>
```

#### 更新题目
```
PUT /api/riddle/admin/riddles/:riddleId
Headers: Authorization: Bearer <token>
```

#### 删除题目
```
DELETE /api/riddle/admin/riddles/:riddleId
Headers: Authorization: Bearer <token>
```

#### 获取答题记录
```
GET /api/riddle/admin/attempts
Headers: Authorization: Bearer <token>
```

#### 删除答题记录
```
DELETE /api/riddle/admin/attempts/:attemptId
Headers: Authorization: Bearer <token>
```

#### 清空所有答题记录
```
DELETE /api/riddle/admin/attempts
Headers: Authorization: Bearer <token>
```

---

## 🐛 故障排查

### 问题：端口被占用

```bash
# 查找占用进程
lsof -i :3000

# 杀死进程
kill -9 <PID>
```

### 问题：题目不显示

1. 检查 `data/riddles.json` 是否存在
2. 查看服务器日志
3. 重启服务器

### 问题：无法登录管理后台

1. 检查用户名密码是否正确
2. 清除浏览器缓存
3. 查看浏览器控制台错误信息

### 问题：名字验证失效

1. 检查 `data/attempts.json` 文件
2. 确认数据格式正确
3. 重启服务器

---

## 📞 技术支持

### 系统要求

- **Node.js**: >= 14.x
- **npm**: >= 6.x
- **磁盘空间**: 至少 100MB
- **内存**: 至少 256MB

### 常用命令

```bash
# 启动服务
node server-file.js

# 安装依赖
npm install --production

# 查看日志
tail -f server.log

# PM2 管理
pm2 start|stop|restart|status|logs riddle-game
```

---

## 📄 许可证

本项目为独立项目，可自由部署和使用。

---

## 🎉 致谢

感谢使用猜灯谜游戏系统！

如有问题或建议，欢迎反馈。

---

**🧩 祝您游戏愉快！**
