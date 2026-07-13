const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const XLSX = require('xlsx');
const db = require('./db');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件服务 - 上传的文件
const UPLOAD_DIR = path.join(__dirname, 'data', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}
app.use('/uploads', express.static(UPLOAD_DIR));

// multer 配置
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}_${Math.random().toString(36).substring(2, 8)}${ext}`);
  }
});
const upload = multer({ storage });

// =============================================
// 工具函数
// =============================================
const DEFAULT_USER_ID = 1;

function checkLogin(req) {
  const userId = req.headers['x-user-id'] || DEFAULT_USER_ID;
  return { code: 0, userId: parseInt(userId) };
}

// =============================================
// 商品相关 API (goodsInfoObj)
// =============================================

// 查找商品
app.post('/api/goods/findGoods', (req, res) => {
  const { code } = req.body;
  const loginRes = checkLogin(req);
  if (loginRes.code === -1) return res.json({ code: -1, msg: '未登录' });

  const goods = db.prepare('SELECT * FROM goods WHERE goods_sn = ? AND user_id = ?').get(code, loginRes.userId);
  if (goods) {
    res.json({
      code: 0,
      data: {
        _id: goods.id,
        goods_sn: goods.goods_sn,
        goods_name: goods.goods_name,
        goods_price: goods.goods_price,
        goods_num: goods.goods_num,
        goods_notes: goods.goods_notes,
        last_modify_date: goods.last_modify_date
      }
    });
  } else {
    res.json({ code: 1, msg: '商品不存在' });
  }
});

// 添加商品
app.post('/api/goods/addGoods', (req, res) => {
  const { goods_sn, goods_name, goods_price, goods_num, goods_notes } = req.body;
  const loginRes = checkLogin(req);
  if (loginRes.code === -1) return res.json({ code: -1, msg: '未登录' });

  try {
    const now = Date.now();
    const result = db.prepare(
      'INSERT INTO goods (goods_sn, goods_name, goods_price, goods_num, goods_notes, user_id, last_modify_date) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(goods_sn || '', goods_name, goods_price || 0, goods_num || 0, goods_notes || '', loginRes.userId, now);

    res.json({ code: 0, msg: '添加成功', data: { id: result.lastInsertRowid } });
  } catch (e) {
    if (e.message.includes('UNIQUE')) {
      res.json({ code: 1, msg: '商品已存在' });
    } else {
      res.json({ code: 1, msg: '添加失败: ' + e.message });
    }
  }
});

// 更新商品
app.post('/api/goods/updateGoods', (req, res) => {
  const { _id, goods_sn, goods_name, goods_price, goods_num, goods_notes } = req.body;
  const loginRes = checkLogin(req);
  if (loginRes.code === -1) return res.json({ code: -1, msg: '未登录' });

  try {
    db.prepare(
      'UPDATE goods SET goods_sn=?, goods_name=?, goods_price=?, goods_num=?, goods_notes=?, last_modify_date=? WHERE id=? AND user_id=?'
    ).run(goods_sn || '', goods_name, goods_price || 0, goods_num || 0, goods_notes || '', Date.now(), _id, loginRes.userId);

    res.json({ code: 0, msg: '更新成功' });
  } catch (e) {
    res.json({ code: 1, msg: '更新失败: ' + e.message });
  }
});

// 删除商品
app.post('/api/goods/removeGoods', (req, res) => {
  const { _id } = req.body;
  const loginRes = checkLogin(req);
  if (loginRes.code === -1) return res.json({ code: -1, msg: '未登录' });

  db.prepare('DELETE FROM goods WHERE id = ? AND user_id = ?').run(_id, loginRes.userId);
  res.json({ code: 0, msg: '删除成功' });
});

// 获取商品列表
app.post('/api/goods/getGoodsList', (req, res) => {
  const { page = 1, pageSize = 20 } = req.body;
  const loginRes = checkLogin(req);
  if (loginRes.code === -1) return res.json({ code: -1, msg: '未登录' });

  const offset = (page - 1) * pageSize;
  const goods = db.prepare(
    'SELECT * FROM goods WHERE user_id = ? ORDER BY last_modify_date DESC LIMIT ? OFFSET ?'
  ).all(loginRes.userId, pageSize, offset);

  const data = goods.map(g => ({
    _id: g.id,
    goods_sn: g.goods_sn,
    goods_name: g.goods_name,
    goods_price: g.goods_price,
    goods_num: g.goods_num,
    goods_notes: g.goods_notes,
    last_modify_date: g.last_modify_date
  }));

  res.json({ code: 0, data });
});

// 搜索商品
app.post('/api/goods/searchGoods', (req, res) => {
  const { keyword, page = 1, pageSize = 10 } = req.body;
  const loginRes = checkLogin(req);
  if (loginRes.code === -1) return res.json({ code: -1, msg: '未登录' });

  const offset = (page - 1) * pageSize;
  const likeKeyword = `%${keyword}%`;
  const goods = db.prepare(
    'SELECT * FROM goods WHERE user_id = ? AND (goods_name LIKE ? OR goods_sn LIKE ?) ORDER BY last_modify_date DESC LIMIT ? OFFSET ?'
  ).all(loginRes.userId, likeKeyword, likeKeyword, pageSize, offset);

  const data = goods.map(g => ({
    _id: g.id,
    goods_sn: g.goods_sn,
    goods_name: g.goods_name,
    goods_price: g.goods_price,
    goods_num: g.goods_num,
    goods_notes: g.goods_notes,
    last_modify_date: g.last_modify_date
  }));

  res.json({ code: 0, data });
});

// =============================================
// 导入导出 API (goodsExportImport)
// =============================================

// 导入商品
app.post('/api/goods/importGoods', (req, res) => {
  const { jsonData } = req.body;
  const loginRes = checkLogin(req);
  if (loginRes.code === -1) return res.json({ code: -1, msg: '未登录' });

  try {
    let imported = 0;
    let updated = 0;
    const insertStmt = db.prepare(
      'INSERT INTO goods (goods_sn, goods_name, goods_price, goods_num, goods_notes, user_id, last_modify_date) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    const updateBySn = db.prepare(
      'UPDATE goods SET goods_name=?, goods_price=?, goods_num=?, goods_notes=?, last_modify_date=? WHERE goods_sn=? AND user_id=?'
    );
    const updateByName = db.prepare(
      'UPDATE goods SET goods_price=?, goods_num=?, goods_notes=?, last_modify_date=? WHERE goods_name=? AND user_id=? AND (goods_sn IS NULL OR goods_sn = \'\')'
    );
    const findBySn = db.prepare('SELECT id FROM goods WHERE goods_sn = ? AND user_id = ?');
    const findByName = db.prepare('SELECT id FROM goods WHERE goods_name = ? AND user_id = ? AND (goods_sn IS NULL OR goods_sn = \'\')');

    const now = Date.now();
    const transaction = db.transaction(() => {
      for (const row of jsonData) {
        const goods_sn = row[0] || '';
        const goods_name = row[1] || '';
        const goods_price = row[2] || 0;
        const goods_num = row[3] || 0;
        const goods_notes = row[4] || '';

        if (!goods_name) continue;

        // 先按条形码查重
        if (goods_sn) {
          const existing = findBySn.get(goods_sn, loginRes.userId);
          if (existing) {
            updateBySn.run(goods_name, goods_price, goods_num, goods_notes, now, goods_sn, loginRes.userId);
            updated++;
            continue;
          }
        }
        // 再按名称查重
        const existingName = findByName.get(goods_name, loginRes.userId);
        if (existingName) {
          updateByName.run(goods_price, goods_num, goods_notes, now, goods_name, loginRes.userId);
          updated++;
          continue;
        }
        // 新增
        insertStmt.run(goods_sn, goods_name, goods_price, goods_num, goods_notes, loginRes.userId, now);
        imported++;
      }
    });
    transaction();

    res.json({ code: 200, message: `导入成功：新增${imported}条，更新${updated}条` });
  } catch (e) {
    res.json({ code: 500, message: '导入失败: ' + e.message });
  }
});

// 导出商品
app.post('/api/goods/exportGoods', (req, res) => {
  const loginRes = checkLogin(req);
  if (loginRes.code === -1) return res.json({ code: -1, msg: '未登录' });

  try {
    const goods = db.prepare('SELECT goods_sn, goods_name, goods_price, goods_num, goods_notes FROM goods WHERE user_id = ?').all(loginRes.userId);

    const wb = XLSX.utils.book_new();
    const header = ['商品条形码', '商品名称', '商品价格', '商品数量', '商品备注'];
    const data = [header, ...goods.map(g => [g.goods_sn, g.goods_name, g.goods_price, g.goods_num, g.goods_notes])];
    const ws = XLSX.utils.aoa_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, '商品数据');

    const filename = `导出商品_${new Date().toISOString().slice(0, 10)}.xlsx`;
    const filepath = path.join(UPLOAD_DIR, filename);
    XLSX.writeFile(wb, filepath);

    const downloadUrl = `http://localhost:${PORT}/uploads/${encodeURIComponent(filename)}`;
    res.json({ code: 200, downloadUrl });
  } catch (e) {
    res.json({ code: 500, message: '导出失败: ' + e.message });
  }
});

// 检查登录
app.post('/api/goods/checkLogin', (req, res) => {
  const loginRes = checkLogin(req);
  res.json(loginRes);
});

// =============================================
// 用户相关 API
// =============================================

// 获取用户信息
app.get('/api/user/info', (req, res) => {
  const userId = parseInt(req.query.userId) || DEFAULT_USER_ID;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (user) {
    res.json({
      code: 0,
      data: {
        _id: user.id,
        nickname: user.nickname,
        avatar_file: user.avatar_file
      }
    });
  } else {
    res.json({ code: 1, msg: '用户不存在' });
  }
});

// 更新昵称
app.post('/api/user/updateNickname', (req, res) => {
  const { nickname, userId } = req.body;
  const uid = userId || DEFAULT_USER_ID;
  db.prepare('UPDATE users SET nickname = ? WHERE id = ?').run(nickname, uid);
  res.json({ code: 0, msg: '昵称更新成功' });
});

// 上传头像
app.post('/api/user/uploadAvatar', upload.single('avatar'), (req, res) => {
  if (!req.file) {
    return res.json({ code: 1, msg: '上传失败' });
  }
  const userId = parseInt(req.body.userId) || DEFAULT_USER_ID;
  const avatarUrl = `http://localhost:${PORT}/uploads/${req.file.filename}`;
  db.prepare('UPDATE users SET avatar_file = ? WHERE id = ?').run(avatarUrl, userId);
  res.json({ code: 0, msg: '头像更新成功', data: { url: avatarUrl } });
});

// =============================================
// 反馈 API
// =============================================

app.post('/api/feedback/add', (req, res) => {
  const { content, mobile, userId } = req.body;
  const uid = userId || DEFAULT_USER_ID;
  try {
    db.prepare('INSERT INTO feedback (user_id, content, mobile, create_date) VALUES (?, ?, ?, ?)').run(uid, content, mobile, Date.now());
    res.json({ code: 0, msg: '反馈提交成功' });
  } catch (e) {
    res.json({ code: 1, msg: '提交失败' });
  }
});

// =============================================
// 上传 Excel 文件
// =============================================

app.post('/api/upload/excel', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.json({ code: 1, msg: '上传失败' });
  }

  try {
    const workbook = XLSX.readFile(req.file.path);
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    jsonData.shift(); // 移除表头

    // 验证数据
    const hasNonNumericPrice = jsonData.some(row => {
      const price = row[2];
      return !(typeof price === 'number' && !isNaN(price) && Number(price) >= 0);
    });
    const hasEmptyName = jsonData.some(row => {
      const name = row[1];
      return !name || name.trim() === '';
    });
    const hasNum = jsonData.some(row => {
      const num = row[3];
      return !(num === '' || num === null || num === undefined || (typeof num === 'number' && !isNaN(num) && Number(num) >= 0));
    });

    if (hasNonNumericPrice) {
      return res.json({ code: 500, message: '价格列包含非数字或者负数,请修改后重新上传' });
    }
    if (hasEmptyName) {
      return res.json({ code: 500, message: '商品名称不能为空' });
    }
    if (hasNum) {
      return res.json({ code: 500, message: '数量列包含非数字或者负数,请修改后重新上传' });
    }

    res.json({ code: 200, data: jsonData, message: '文件解析成功' });
  } catch (e) {
    res.json({ code: 500, message: '文件解析失败: ' + e.message });
  }
});

// 下载模板
app.get('/api/download/template', (req, res) => {
  const wb = XLSX.utils.book_new();
  const header = ['商品条形码', '商品名称', '商品价格', '商品数量', '商品备注'];
  const ws = XLSX.utils.aoa_to_sheet([header]);
  XLSX.utils.book_append_sheet(wb, ws, '商品数据');

  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Disposition', 'attachment; filename=ImportModel.xlsx');
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buf);
});

app.listen(PORT, () => {
  console.log(`本地服务已启动: http://localhost:${PORT}`);
});
