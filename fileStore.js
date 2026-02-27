const fs = require('fs').promises;
const path = require('path');

// 数据目录
const DATA_DIR = path.join(__dirname, 'data');

// 确保数据目录存在
async function ensureDataDir() {
    try {
        await fs.mkdir(DATA_DIR, { recursive: true });
    } catch (error) {
        // 忽略错误
    }
}

// 文件存储辅助类
class FileStore {
    constructor(filename) {
        this.filepath = path.join(DATA_DIR, filename);
    }

    async read() {
        try {
            const data = await fs.readFile(this.filepath, 'utf-8');
            const parsed = JSON.parse(data);
            return Array.isArray(parsed) ? parsed : [];
        } catch (error) {
            return [];
        }
    }

    async write(data) {
        await ensureDataDir();
        await fs.writeFile(this.filepath, JSON.stringify(data, null, 2));
    }

    async append(item) {
        const data = await this.read();
        data.push(item);
        await this.write(data);
        return item;
    }

    async find(predicate) {
        const data = await this.read();
        if (!predicate) return data;
        if (typeof predicate === 'function') {
            return data.filter(predicate);
        } else if (typeof predicate === 'object') {
            return data.filter(item => {
                return Object.keys(predicate).every(key => item[key] === predicate[key]);
            });
        }
        return data;
    }

    async findOne(predicate) {
        const data = await this.read();
        if (typeof predicate === 'function') {
            return data.find(predicate);
        } else if (typeof predicate === 'object') {
            return data.find(item => {
                return Object.keys(predicate).every(key => item[key] === predicate[key]);
            });
        }
        return undefined;
    }

    async update(predicate, updates) {
        const data = await this.read();
        let found = false;
        const newData = data.map(item => {
            let match = false;
            if (typeof predicate === 'function') {
                match = predicate(item);
            } else if (typeof predicate === 'object') {
                match = Object.keys(predicate).every(key => item[key] === predicate[key]);
            }
            if (match) {
                found = true;
                return { ...item, ...updates };
            }
            return item;
        });
        if (found) {
            await this.write(newData);
        }
        return found;
    }

    async count(predicate) {
        const data = await this.read();
        if (!predicate) return data.length;
        if (typeof predicate === 'function') {
            return data.filter(predicate).length;
        } else if (typeof predicate === 'object') {
            return data.filter(item => {
                return Object.keys(predicate).every(key => item[key] === predicate[key]);
            }).length;
        }
        return data.length;
    }

    async delete(predicate) {
        const data = await this.read();
        let found = false;
        const newData = data.filter(item => {
            let match = false;
            if (typeof predicate === 'function') {
                match = predicate(item);
            } else if (typeof predicate === 'object') {
                match = Object.keys(predicate).every(key => item[key] === predicate[key]);
            }
            if (match) {
                found = true;
                return false;
            }
            return true;
        });
        if (found) {
            await this.write(newData);
        }
        return found;
    }

    async clear() {
        await this.write([]);
    }
}

module.exports = { FileStore, ensureDataDir };
