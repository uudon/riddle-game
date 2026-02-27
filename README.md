# 猜灯谜系统 - 服务器部署指南

## 📦 部署包信息

- **文件名**: `riddle-server-YYYYMMDD_HHMMSS.tar.gz`
- **文件大小**: 约 24KB
- **部署目录**: `/var/www/riddle-server` (可自定义)

---

## 🚀 快速部署

### 方法一：使用自动化脚本（推荐）

```bash
# 1. 上传部署包到服务器
scp riddle-server-*.tar.gz user@your-server:/tmp/

# 2. 登录服务器
ssh user@your-server

# 3. 解压并部署
cd /var/www/
tar xzf /tmp/riddle-server-*.tar.gz
cd riddle-server

# 4. 安装依赖
npm install --production

# 5. 启动服务
node server-file.js
```

### 方法二：手动部署

```bash
# 1. 创建部署目录
mkdir -p /var/www/riddle-server
cd /var/www/riddle-server

# 2. 上传所有文件到该目录

# 3. 安装依赖
npm install --production

# 4. 启动服务
node server-file.js
```

---

## 🔧 详细部署步骤

### 1. 环境准备

#### 1.1 安装 Node.js

**Ubuntu/Debian**:
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

**CentOS/RHEL**:
```bash
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs
```

**验证安装**:
```bash
node -v  # 应显示 v18.x.x 或更高
npm -v   # 应显示 9.x.x 或更高
```

#### 1.2 开放端口

**Ubuntu/Debian (UFW)**:
```bash
sudo ufw allow 3000/tcp
sudo ufw reload
```

**CentOS/RHEL (firewalld)**:
```bash
sudo firewall-cmd --permanent --add-port=3000/tcp
sudo firewall-cmd --reload
```

**阿里云/腾讯云**:
在安全组规则中添加入站规则：
- 协议：TCP
- 端口：3000
- 授权对象：0.0.0.0/0

### 2. 部署应用

```bash
# 2.1 创建部署目录
sudo mkdir -p /var/www/riddle-server
sudo chown $USER:$USER /var/www/riddle-server
cd /var/www/riddle-server

# 2.2 解压部署包
tar xzf /path/to/riddle-server-*.tar.gz

# 2.3 安装依赖
npm install --production

# 2.4 创建数据目录
mkdir -p data

# 2.5 测试启动
node server-file.js
```

### 3. 使用 PM2 管理进程

PM2 是 Node.js 进程管理器，推荐在生产环境使用。

#### 3.1 安装 PM2

```bash
sudo npm install -g pm2
```

#### 3.2 启动应用

```bash
cd /var/www/riddle-server
pm2 start server-file.js --name riddle-server
```

#### 3.3 设置开机自启

```bash
# 保存当前 PM2 进程列表
pm2 save

# 生成开机启动脚本
pm2 startup
# 按照提示执行输出的命令
```

#### 3.4 PM2 常用命令

```bash
# 查看状态
pm2 status

# 查看日志
pm2 logs riddle-server

# 查看实时日志
pm2 logs riddle-server --lines 100

# 重启应用
pm2 restart riddle-server

# 停止应用
pm2 stop riddle-server

# 删除应用
pm2 delete riddle-server

# 监控
pm2 monit
```

---

## 🌐 配置 Nginx 反向代理

使用 Nginx 可以提供更好的性能和安全性。

### 4.1 安装 Nginx

**Ubuntu/Debian**:
```bash
sudo apt-get update
sudo apt-get install -y nginx
```

**CentOS/RHEL**:
```bash
sudo yum install -y nginx
```

### 4.2 配置反向代理

创建配置文件：

```bash
sudo nano /etc/nginx/sites-available/riddle-server
```

添加以下内容：

```nginx
server {
    listen 80;
    server_name your-domain.com;  # 修改为你的域名

    # 日志
    access_log /var/log/nginx/riddle-server-access.log;
    error_log /var/log/nginx/riddle-server-error.log;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;

        # 超时设置
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # 静态文件缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        proxy_pass http://localhost:3000;
        expires 7d;
        add_header Cache-Control "public, immutable";
    }
}
```

### 4.3 启用配置

```bash
# 创建符号链接
sudo ln -s /etc/nginx/sites-available/riddle-server /etc/nginx/sites-enabled/

# 测试配置
sudo nginx -t

# 重载 Nginx
sudo systemctl reload nginx
```

---

## 🔒 配置 HTTPS（SSL 证书）

### 使用 Let's Encrypt 免费证书

```bash
# 安装 Certbot
sudo apt-get install -y certbot python3-certbot-nginx

# 获取证书并自动配置 Nginx
sudo certbot --nginx -d your-domain.com

# 测试自动续期
sudo certbot renew --dry-run
```

Certbot 会自动修改 Nginx 配置，添加 SSL 设置。

---

## 📁 目录结构

部署后的目录结构：

```
/var/www/riddle-server/
├── server-file.js          # 主服务器文件
├── fileStore.js            # 文件存储工具
├── package.json            # 依赖配置
├── start-file.sh           # 快速启动脚本
├── data/                   # 数据目录（自动创建）
│   ├── riddles.json        # 题目数据
│   └── attempts.json       # 答题记录
├── routes/                 # API 路由
│   ├── riddleFile.js       # 猜灯谜API
│   └── authFile.js         # 认证API
└── public/                 # 前端页面
    ├── index.html          # 游戏首页
    ├── game.js             # 游戏逻辑
    ├── styles.css          # 游戏样式
    ├── admin.html          # 管理后台
    ├── admin.js            # 管理逻辑
    └── admin.css           # 管理样式
```

---

## 🔑 默认配置

### 服务器配置

- **端口**: 3000
- **访问地址**: http://your-server:3000
- **数据存储**: 文件存储（JSON格式）

### 管理员账号

- **用户名**: admin
- **密码**: admin123

⚠️ **首次登录后请立即修改密码！**

### 自动初始化

服务器首次启动时会自动：
1. 检测数据库是否为空
2. 如果为空，自动初始化20道灯谜题目
3. 创建管理员账号

---

## 🧪 测试部署

### 1. 检查服务状态

```bash
# 检查 PM2 状态
pm2 status

# 检查端口监听
netstat -tlnp | grep 3000

# 或使用 ss 命令
ss -tlnp | grep 3000
```

### 2. 测试 API

```bash
# 测试健康检查
curl http://localhost:3000/api/health

# 应返回：
# {"status":"ok","timestamp":"...","storage":"file"}
```

### 3. 测试访问

在浏览器中访问：
- **游戏页面**: http://your-domain.com
- **管理后台**: http://your-domain.com/admin.html
- **API健康检查**: http://your-domain.com/api/health

---

## 📊 监控和日志

### PM2 监控

```bash
# 实时监控
pm2 monit

# 查看日志
pm2 logs riddle-server

# 查看最近100行日志
pm2 logs riddle-server --lines 100
```

### 服务器日志

```bash
# PM2 日志
~/.pm2/logs/riddle-server-out.log
~/.pm2/logs/riddle-server-error.log

# 应用日志（如果使用）
tail -f /var/www/riddle-server/server.log
```

### Nginx 日志

```bash
# 访问日志
sudo tail -f /var/log/nginx/riddle-server-access.log

# 错误日志
sudo tail -f /var/log/nginx/riddle-server-error.log
```

---

## 💾 数据备份

### 自动备份脚本

创建备份脚本：

```bash
sudo nano /var/www/riddle-server/backup.sh
```

添加以下内容：

```bash
#!/bin/bash

# 备份目录
BACKUP_DIR="/var/backups/riddle-server"
DATA_DIR="/var/www/riddle-server/data"
DATE=$(date +%Y%m%d_%H%M%S)

# 创建备份目录
mkdir -p $BACKUP_DIR

# 备份数据文件
tar czf $BACKUP_DIR/riddle-data-$DATE.tar.gz -C $DATA_DIR .

# 删除30天前的备份
find $BACKUP_DIR -name "riddle-data-*.tar.gz" -mtime +30 -delete

echo "备份完成: riddle-data-$DATE.tar.gz"
```

添加执行权限并设置定时任务：

```bash
# 添加执行权限
sudo chmod +x /var/www/riddle-server/backup.sh

# 编辑 crontab
crontab -e

# 添加每天凌晨2点自动备份
0 2 * * * /var/www/riddle-server/backup.sh
```

### 手动备份

```bash
# 备份整个应用
tar czf riddle-server-backup-$(date +%Y%m%d).tar.gz /var/www/riddle-server

# 仅备份数据
tar czf riddle-data-backup-$(date +%Y%m%d).tar.gz /var/www/riddle-server/data
```

---

## 🔄 更新应用

### 更新步骤

```bash
# 1. 备份当前版本
cd /var/www
tar czf riddle-server-backup-$(date +%Y%m%d_%H%M%S).tar.gz riddle-server

# 2. 停止服务
pm2 stop riddle-server

# 3. 上传新版本部署包
# 使用 scp 或其他方式上传

# 4. 解压新版本（保留数据目录）
cd /var/www/riddle-server
tar xzf /path/to/new-riddle-server.tar.gz --skip-old-files

# 5. 重新安装依赖
npm install --production

# 6. 重启服务
pm2 restart riddle-server

# 7. 检查状态
pm2 status
pm2 logs riddle-server --lines 50
```

---

## 🛠️ 故障排查

### 问题1：端口被占用

```bash
# 查找占用端口的进程
sudo lsof -i :3000

# 杀死进程
sudo kill -9 <PID>

# 或使用 PM2 停止
pm2 stop riddle-server
```

### 问题2：无法访问网站

```bash
# 1. 检查服务是否运行
pm2 status

# 2. 检查端口是否监听
netstat -tlnp | grep 3000

# 3. 检查防火墙
sudo ufw status
sudo firewall-cmd --list-ports

# 4. 检查 Nginx 配置
sudo nginx -t
sudo systemctl status nginx

# 5. 查看日志
pm2 logs riddle-server --lines 100
```

### 问题3：数据丢失

```bash
# 从备份恢复
cd /var/www/riddle-server
tar xzf /var/backups/riddle-server/riddle-data-YYYYMMDD.tar.gz -C data/
pm2 restart riddle-server
```

### 问题4：内存不足

```bash
# 查看内存使用
free -h

# 查看 PM2 进程资源使用
pm2 monit

# 重启应用释放内存
pm2 restart riddle-server
```

---

## 🔐 安全建议

1. **修改默认密码**
   - 首次登录后立即修改管理员密码

2. **配置防火墙**
   - 只开放必要的端口（80, 443）
   - 限制管理后台的访问IP

3. **启用 HTTPS**
   - 使用 Let's Encrypt 免费证书
   - 强制 HTTPS 重定向

4. **定期备份**
   - 设置自动备份任务
   - 定期测试备份恢复

5. **更新依赖**
   ```bash
   npm update
   npm audit fix
   ```

6. **限制访问**（可选）
   - 在 Nginx 中限制管理后台IP访问
   - 添加 Basic Auth 认证

---

## 📞 技术支持

### 常用命令速查

```bash
# 启动/停止/重启
pm2 start riddle-server
pm2 stop riddle-server
pm2 restart riddle-server

# 查看日志
pm2 logs riddle-server
pm2 logs riddle-server --lines 100

# 查看状态
pm2 status
pm2 monit

# 备份数据
tar czf backup-$(date +%Y%m%d).tar.gz data/

# 测试API
curl http://localhost:3000/api/health
```

### 联系方式

- **部署文档**: DEPLOYMENT.md
- **API文档**: 参考 `routes/` 目录中的代码注释

---

## ✅ 部署检查清单

部署完成后，请检查以下项目：

- [ ] Node.js 已安装（版本 >= 14.x）
- [ ] 依赖已安装（`npm install --production`）
- [ ] PM2 已安装并配置开机自启
- [ ] 应用已启动（`pm2 status`）
- [ ] 端口 3000 可访问
- [ ] 防火墙已开放端口
- [ ] Nginx 已配置反向代理（可选）
- [ ] HTTPS 已配置（推荐）
- [ ] 数据目录已创建
- [ ] 自动备份已设置
- [ ] 管理员密码已修改
- [ ] 游戏页面可正常访问
- [ ] 管理后台可正常访问
- [ ] API 健康检查通过

---

**部署完成后，访问 http://your-domain.com 开始使用猜灯谜系统！**
