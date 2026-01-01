const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const multer = require('multer');
const path = require('path');
const data = require('./data'); // Keep for static data (banner, category map)
const db = require('./db');

const axios = require('axios'); // Add axios for WeChat API

const app = express();
const PORT = 3001;

// WeChat Mini Program Credentials (Placeholders - User should replace these)
const WX_APP_ID = 'your_app_id';
const WX_APP_SECRET = 'your_app_secret';

// Middleware to check Admin Login
const adminAuth = (req, res, next) => {
    // Simple check for x-admin-token header or query param
    const token = req.headers['x-admin-token'] || req.query.adminToken;
    if (token === 'admin-session-token') { // In real app, verify against DB/Session
        next();
    } else {
        res.status(401).json({ status: 401, msg: "Unauthorized" });
    }
};

// Config static files
app.use(express.static('public'));
app.use('/uploads', express.static('public/uploads'));

// Config multer
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'public/uploads/')
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
        cb(null, uniqueSuffix + path.extname(file.originalname))
    }
});
const upload = multer({ storage: storage });

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// --- Admin APIs ---

// Admin Login
app.post('/api/admin/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await db.get("SELECT * FROM users WHERE username = ? AND password = ? AND role = 'admin'", [username, password]);
        if (user) {
            // Return a simple session token (mock)
            res.json({ status: 200, msg: "登录成功", data: { token: 'admin-session-token' } });
        } else {
            res.json({ status: 401, msg: "用户名或密码错误" });
        }
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Upload (Protect this if needed, but for now open)
app.post('/api/upload', upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.json({ status: 400, msg: "未上传文件" });
    }
    const fileUrl = `http://localhost:${PORT}/uploads/${req.file.filename}`;
    res.json({
        status: 200,
        msg: "上传成功",
        data: { url: fileUrl }
    });
});

// Admin: Get all goods
app.get('/api/admin/goods', adminAuth, async (req, res) => {
    try {
        const goods = await db.all("SELECT * FROM goods ORDER BY id DESC");
        res.json({ status: 200, data: goods });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Admin: Add goods
app.post('/api/admin/goods', adminAuth, async (req, res) => {
    try {
        const { title, price, url, topimage, details, shopId } = req.body;
        const id = Date.now();
        await db.run(
            "INSERT INTO goods (id, title, price, url, topimage, details, shopId) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [id, title, price, url, topimage, details, shopId]
        );
        res.json({ status: 200, msg: "添加成功", data: { id, ...req.body } });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Admin: Update goods
app.put('/api/admin/goods/:id', adminAuth, async (req, res) => {
    try {
        const id = req.params.id;
        const { title, price, url, topimage, details, shopId } = req.body;
        
        const existing = await db.get("SELECT * FROM goods WHERE id = ?", [id]);
        if (!existing) return res.json({ status: 404, msg: "商品未找到" });

        await db.run(
            "UPDATE goods SET title = ?, price = ?, url = ?, topimage = ?, details = ?, shopId = ? WHERE id = ?",
            [
                title || existing.title,
                price || existing.price,
                url || existing.url,
                topimage || existing.topimage,
                details || existing.details,
                shopId || existing.shopId,
                id
            ]
        );
        res.json({ status: 200, msg: "更新成功", data: { id, ...req.body } });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Admin: Delete goods
app.delete('/api/admin/goods/:id', adminAuth, async (req, res) => {
    try {
        const id = req.params.id;
        const result = await db.run("DELETE FROM goods WHERE id = ?", [id]);
        // sqlite3 run returns context with changes property, but here we just assume success if no error
        res.json({ status: 200, msg: "删除成功" });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Admin: Get all shops
app.get('/api/admin/shops', adminAuth, async (req, res) => {
    try {
        const shops = await db.all("SELECT * FROM shops");
        res.json({ status: 200, data: shops });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Admin: Add shop
app.post('/api/admin/shops', adminAuth, async (req, res) => {
    try {
        const { name, logo, desc } = req.body;
        const id = Date.now();
        await db.run(
            "INSERT INTO shops (id, name, logo, desc) VALUES (?, ?, ?, ?)",
            [id, name, logo, desc]
        );
        res.json({ status: 200, msg: "添加成功", data: { id, ...req.body } });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Admin: Update shop
app.put('/api/admin/shops/:id', adminAuth, async (req, res) => {
    try {
        const id = req.params.id;
        const { name, logo, desc } = req.body;
        
        const existing = await db.get("SELECT * FROM shops WHERE id = ?", [id]);
        if (!existing) return res.json({ status: 404, msg: "店铺未找到" });

        await db.run(
            "UPDATE shops SET name = ?, logo = ?, desc = ? WHERE id = ?",
            [name || existing.name, logo || existing.logo, desc || existing.desc, id]
        );
        res.json({ status: 200, msg: "更新成功", data: { id, ...req.body } });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Admin: Delete shop
app.delete('/api/admin/shops/:id', adminAuth, async (req, res) => {
    try {
        const id = req.params.id;
        await db.run("DELETE FROM shops WHERE id = ?", [id]);
        res.json({ status: 200, msg: "删除成功" });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Admin: Get all users
app.get('/api/admin/users', adminAuth, async (req, res) => {
    try {
        const users = await db.all("SELECT * FROM users WHERE role != 'admin' ORDER BY createTime DESC");
        res.json({ status: 200, data: users });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Admin: Get all refunds
app.get('/api/admin/refunds', adminAuth, async (req, res) => {
    try {
        const refunds = await db.all("SELECT * FROM refunds ORDER BY createTime DESC");
        
        // Enrich with order info
        const result = [];
        for (const refund of refunds) {
            const order = await db.get("SELECT * FROM orders WHERE orderId = ?", [refund.orderId]);
            if (order) {
                let orderItems = [];
                try {
                    orderItems = order.items ? JSON.parse(order.items) : [];
                } catch (e) {
                    orderItems = [{ title: "商品数据异常", price: order.totalPrice/100, num: 1, url: "" }];
                }

                result.push({
                    ...refund,
                    images: refund.images ? JSON.parse(refund.images) : [],
                    orderItems: orderItems,
                    totalPrice: order.totalPrice
                });
            } else {
                 // Order might be deleted, still show refund record
                 result.push({
                    ...refund,
                    images: refund.images ? JSON.parse(refund.images) : [],
                    orderItems: [],
                    totalPrice: 0
                });
            }
        }
        res.json({ status: 200, data: result });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Admin: Audit refund
app.post('/api/admin/refund/audit', adminAuth, async (req, res) => {
    try {
        const { orderId, action } = req.body; // action: 'approve' or 'reject'
        
        const refund = await db.get("SELECT * FROM refunds WHERE orderId = ? AND status = 'pending'", [orderId]);
        if (!refund) return res.json({ status: 404, msg: "未找到待审核的售后申请" });

        const newStatus = action === 'approve' ? 'approved' : 'rejected';
        const orderStatus = action === 'approve' ? 'refunded' : 'refund_rejected';

        await db.run("UPDATE refunds SET status = ?, auditTime = ? WHERE id = ?", [newStatus, new Date().toISOString(), refund.id]);
        await db.run("UPDATE orders SET status = ? WHERE orderId = ?", [orderStatus, orderId]);

        res.json({ status: 200, msg: action === 'approve' ? "已同意退款" : "已拒绝退款" });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Chat: Send
app.post('/api/message/send', async (req, res) => {
    try {
        const { token, content, type } = req.body;
        // If token starts with "admin", it's admin sending to a user (user's openid passed in query or body?)
        // For simplicity: Admin sends to specific openid
        
        let sender = 'user';
        let openid = getOpenidFromToken(token);
        
        if (token === 'admin-session-token') {
            sender = 'admin';
            openid = req.body.toOpenid; // Admin must specify recipient
        }

        if (!openid) return res.json({ status: 401, msg: "请先登录" });

        await db.run(
            "INSERT INTO messages (sender, openid, content, type, createTime) VALUES (?, ?, ?, ?, ?)",
            [sender, openid, content, type, new Date().toISOString()]
        );
        res.json({ status: 200, msg: "发送成功" });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Chat: History (For User)
app.get('/api/message/history', async (req, res) => {
    try {
        const { token } = req.query;
        const openid = getOpenidFromToken(token);
        if (!openid) return res.json({ status: 401, msg: "请先登录" });

        const messages = await db.all("SELECT * FROM messages WHERE openid = ? ORDER BY createTime ASC", [openid]);
        res.json({ status: 200, data: messages });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Chat: Conversations (For Admin)
app.get('/api/admin/conversations', adminAuth, async (req, res) => {
    try {
        // Group by openid to find latest message
        // This is complex in SQLite without window functions in older versions, but we can do simple distinct
        const users = await db.all("SELECT DISTINCT openid FROM messages");
        
        const conversations = [];
        for (const u of users) {
            const lastMsg = await db.get("SELECT * FROM messages WHERE openid = ? ORDER BY createTime DESC LIMIT 1", [u.openid]);
            // Get user info if possible (from users table)
            const userInfo = await db.get("SELECT username FROM users WHERE openid = ?", [u.openid]);
            
            conversations.push({
                openid: u.openid,
                username: (userInfo && userInfo.username) ? userInfo.username : '用户 ' + u.openid.substr(-4),
                lastMessage: lastMsg.content,
                lastTime: lastMsg.createTime,
                unread: 0 // TODO: implement read status logic
            });
        }
        
        // Sort by last active
        conversations.sort((a, b) => new Date(b.lastTime) - new Date(a.lastTime));
        
        res.json({ status: 200, data: conversations });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Chat: History (For Admin)
app.get('/api/admin/messages', adminAuth, async (req, res) => {
    try {
        const { openid } = req.query;
        const messages = await db.all("SELECT * FROM messages WHERE openid = ? ORDER BY createTime ASC", [openid]);
        res.json({ status: 200, data: messages });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Banner (Static from data.js)
app.get('/api/banner', (req, res) => {
    res.json({
        status: 200,
        data: {
            result: data.banner
        }
    });
});

// Goods list (mock pagination)
app.get('/api/goods', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        // In real app: OFFSET (page-1)*limit LIMIT limit
        const goods = await db.all("SELECT * FROM goods");
        res.json({
            status: 200,
            data: {
                result: goods
            },
            msg: page > 1 ? "没有更多数据了" : "" 
        });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Keywords (Static)
app.get('/api/keywords', (req, res) => {
    res.json({
        status: 200,
        data: {
            result: data.hotSearch
        }
    });
});

// Search
app.get('/api/goods/search', async (req, res) => {
    try {
        const search = req.query.search;
        let query = "SELECT * FROM goods";
        let params = [];
        if (search) {
            query += " WHERE title LIKE ?";
            params.push(`%${search}%`);
        }
        const result = await db.all(query, params);
        res.json({
            status: 200,
            data: result,
            msg: result.length === 0 ? "暂无相关商品" : ""
        });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Shop Details
app.get('/api/shop/details', async (req, res) => {
    try {
        const shopId = req.query.shopId;
        const shop = await db.get("SELECT * FROM shops WHERE id = ?", [shopId]);
        
        if (shop) {
            const shopGoods = await db.all("SELECT * FROM goods WHERE shopId = ?", [shopId]);
            res.json({
                status: 200,
                data: {
                    info: shop,
                    goods: shopGoods
                }
            });
        } else {
            res.json({ status: 404, msg: "店铺不存在" });
        }
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Goods Details
app.get('/api/goods/details', async (req, res) => {
    try {
        const id = req.query.id;
        const goods = await db.get("SELECT * FROM goods WHERE id = ?", [id]);
        
        if (goods) {
            const shop = await db.get("SELECT * FROM shops WHERE id = ?", [goods.shopId]);
            res.json({
                status: 200,
                data: [{
                    ...goods,
                    shop: shop || { name: "自营店铺", logo: "", id: 0 }
                }]
            });
        } else {
            res.json({ status: 404, msg: "商品不存在" });
        }
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Login (WeChat Real Login + Mock Fallback)
app.post('/api/login', async (req, res) => {
    const { code, userInfo } = req.body;
    if (!code) return res.json({ status: 400, msg: "Code is required" });

    try {
        let openid;
        
        // 1. Try Real WeChat Login
        if (WX_APP_ID !== 'your_app_id') {
            try {
                const wxRes = await axios.get(`https://api.weixin.qq.com/sns/jscode2session?appid=${WX_APP_ID}&secret=${WX_APP_SECRET}&js_code=${code}&grant_type=authorization_code`);
                if (wxRes.data.openid) {
                    openid = wxRes.data.openid;
                } else {
                    console.error("WeChat API Error:", wxRes.data);
                }
            } catch (wxErr) {
                console.error("WeChat Network Error:", wxErr.message);
            }
        }

        // 2. Fallback for Dev/Mock
        if (!openid) {
             // Generate a consistent mock openid based on code (so same user stays same)
             // or just random if code is ephemeral.
             // For testing, if code is short, treat it as user ID suffix
             openid = "mock_openid_" + (code.length < 20 ? code : Date.now());
        }

        // 3. Find or Create User
        let user = await db.get("SELECT * FROM users WHERE openid = ?", [openid]);
        const nickname = userInfo ? userInfo.nickName : null;
        const avatar = userInfo ? userInfo.avatarUrl : null;

        if (!user) {
            await db.run(
                "INSERT INTO users (openid, role, nickname, avatar, createTime) VALUES (?, 'user', ?, ?, ?)", 
                [openid, nickname, avatar, new Date().toISOString()]
            );
            user = await db.get("SELECT * FROM users WHERE openid = ?", [openid]);
        } else if (nickname || avatar) {
            // Update user info if provided
             await db.run(
                "UPDATE users SET nickname = ?, avatar = ? WHERE openid = ?", 
                [nickname || user.nickname, avatar || user.avatar, openid]
            );
            user.nickname = nickname || user.nickname;
            user.avatar = avatar || user.avatar;
        }

        // 4. Generate Token (Simple session token using openid)
        const token = "token_" + openid;
        
        res.json({
            status: 200,
            msg: "登录成功",
            data: { token, openid, userInfo: user }
        });

    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

function getOpenidFromToken(token) {
    if (!token || !token.startsWith('token_')) return null;
    return token.replace('token_', '');
}

// Address: Get List
app.get('/api/address', async (req, res) => {
    try {
        const token = req.query.token;
        const openid = getOpenidFromToken(token);
        if (!openid) return res.json({ status: 401, msg: "请先登录" });
        
        const addresses = await db.all("SELECT * FROM addresses WHERE openid = ? ORDER BY isDefault DESC, createTime DESC", [openid]);
        res.json({ status: 200, data: addresses });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Address: Add
app.post('/api/address', async (req, res) => {
    try {
        const { name, tel, address, isDefault, token } = req.body;
        const openid = getOpenidFromToken(token);
        if (!openid) return res.json({ status: 401, msg: "请先登录" });
        
        // If set as default, unset others
        if (isDefault) {
            await db.run("UPDATE addresses SET isDefault = 0 WHERE openid = ?", [openid]);
        }
        
        // If this is the first address, make it default automatically
        const count = await db.get("SELECT count(*) as count FROM addresses WHERE openid = ?", [openid]);
        const finalIsDefault = (count.count === 0) ? 1 : (isDefault ? 1 : 0);

        await db.run(
            "INSERT INTO addresses (openid, name, tel, address, isDefault, createTime) VALUES (?, ?, ?, ?, ?, ?)",
            [openid, name, tel, address, finalIsDefault, new Date().toISOString()]
        );
        res.json({ status: 200, msg: "添加成功" });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Address: Update
app.put('/api/address', async (req, res) => {
     try {
        const { id, name, tel, address, isDefault, token } = req.body;
        const openid = getOpenidFromToken(token);
        if (!openid) return res.json({ status: 401, msg: "请先登录" });

        if (isDefault) {
             await db.run("UPDATE addresses SET isDefault = 0 WHERE openid = ?", [openid]);
        }

        await db.run(
            "UPDATE addresses SET name = ?, tel = ?, address = ?, isDefault = ? WHERE id = ? AND openid = ?",
            [name, tel, address, isDefault ? 1 : 0, id, openid]
        );
        res.json({ status: 200, msg: "更新成功" });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Address: Delete
app.delete('/api/address', async (req, res) => {
    try {
        const id = req.query.id || req.body.id;
        const token = req.query.token || req.body.token;
        
        const openid = getOpenidFromToken(token);
        if (!openid) return res.json({ status: 401, msg: "请先登录" });

        await db.run("DELETE FROM addresses WHERE id = ? AND openid = ?", [id, openid]);
        res.json({ status: 200, msg: "删除成功" });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});


// Cart: Get
app.get('/api/cart', async (req, res) => {
    try {
        const token = req.query.token;
        if (!token) return res.json({ status: 401, msg: "请先登录" });
        
        const cartItems = await db.all("SELECT * FROM carts WHERE token = ?", [token]);
        // Convert boolean/int back if needed, but SQLite stores 0/1 for boolean usually or user handles it.
        // Frontend likely expects `selected` as boolean.
        const result = cartItems.map(item => ({
            ...item,
            selected: !!item.selected
        }));
        
        res.json({ status: 200, data: result });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Cart: Add
app.get('/api/cart/add', async (req, res) => {
    try {
        const { title, price, image, currentID, token } = req.query;
        if (!token) return res.json({ status: 401, msg: "请先登录" });
        
        const existing = await db.get("SELECT * FROM carts WHERE token = ? AND goodsId = ?", [token, currentID]);
        
        if (existing) {
            await db.run("UPDATE carts SET num = num + 1 WHERE id = ?", [existing.id]);
        } else {
            await db.run(
                "INSERT INTO carts (token, goodsId, title, price, image, num, selected) VALUES (?, ?, ?, ?, ?, ?, ?)",
                [token, currentID, title, price, image, 1, 1]
            );
        }
        res.json({ status: 200, msg: "添加成功" });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Cart: Delete
app.get('/api/cart/del', async (req, res) => {
    try {
        const { currentID, token } = req.query;
        if (!token) return res.json({ status: 401, msg: "请先登录" });
        
        // currentID in request is the cart item ID (based on cart table structure `id INTEGER PRIMARY KEY`)
        // The frontend passes `data-id="{{ item.id }}"` which is the cart ID.
        
        await db.run("DELETE FROM carts WHERE token = ? AND id = ?", [token, currentID]);
        res.json({ status: 200, msg: "删除成功" });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Cart: Update Num
app.get('/api/cart/update', async (req, res) => {
    try {
        const { id, num, token } = req.query;
        if (!token) return res.json({ status: 401, msg: "请先登录" });
        
        // id here is likely the cart item id or goods id?
        // data.js: `item.id == id`. In data.js cart item id is the goods ID.
        // So we update by goodsId.
        
        await db.run("UPDATE carts SET num = ? WHERE token = ? AND goodsId = ?", [num, token, id]);
        res.json({ status: 200, msg: "更新成功" });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Buy (Single item info)
app.get('/api/buy', async (req, res) => {
    try {
        const id = req.query.id;
        const result = await db.all("SELECT * FROM goods WHERE id = ?", [id]);
        res.json({ status: 200, data: result });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Category (Partially hybrid)
app.get('/api/category', async (req, res) => {
    try {
        const tag = req.query.tag || "热门推荐";
        const shopIds = data.categoryShopMap[tag] || [];
        
        if (shopIds.length === 0) return res.json({ status: 200, data: [] });

        // Build "IN" clause
        const placeholders = shopIds.map(() => '?').join(',');
        const shops = await db.all(`SELECT * FROM shops WHERE id IN (${placeholders})`, shopIds);
        
        const result = shops.map(shop => ({
            tag: shop.name,
            image: shop.logo,
            shopId: shop.id
        }));
        
        res.json({ status: 200, data: result });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Order: Create
app.post('/api/order/create', async (req, res) => {
    try {
        const { items, totalPrice, token } = req.body;
        if (!token) return res.json({ status: 401, msg: "请先登录" });
        
        const orderId = Date.now().toString();
        const createTime = new Date().toISOString();
        const itemsJson = JSON.stringify(items); // Store items as JSON string

        await db.run(
            "INSERT INTO orders (orderId, token, items, totalPrice, status, createTime) VALUES (?, ?, ?, ?, ?, ?)",
            [orderId, token, itemsJson, totalPrice, 'pending', createTime]
        );
        
        res.json({
            status: 200,
            msg: "订单创建成功",
            data: { orderId }
        });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Order: Pay
app.post('/api/order/pay', async (req, res) => {
    try {
        const { orderId, token } = req.body;
        if (!token) return res.json({ status: 401, msg: "请先登录" });
        
        await db.run("UPDATE orders SET status = 'paid' WHERE orderId = ? AND token = ?", [orderId, token]);
        res.json({ status: 200, msg: "支付成功" });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Order: Ship
app.post('/api/order/ship', async (req, res) => {
    try {
        const { orderId, token } = req.body;
        if (!token) return res.json({ status: 401, msg: "请先登录" });
        
        const trackingNumber = 'SF' + Date.now();
        await db.run(
            "UPDATE orders SET status = 'shipped', trackingNumber = ? WHERE orderId = ? AND token = ?",
            [trackingNumber, orderId, token]
        );
        
        res.json({
            status: 200,
            msg: "发货成功",
            data: { trackingNumber }
        });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Order: List
app.get('/api/order/list', async (req, res) => {
    try {
        const token = req.query.token;
        if (!token) return res.json({ status: 401, msg: "请先登录" });
        
        const orders = await db.all("SELECT * FROM orders WHERE token = ? ORDER BY createTime DESC", [token]);
        
        // Parse items JSON
        const result = orders.map(order => ({
            ...order,
            items: order.items ? JSON.parse(order.items) : [],
            address: order.address ? JSON.parse(order.address) : null
        }));
        
        res.json({ status: 200, data: result });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Order: Confirm
app.post('/api/order/confirm', async (req, res) => {
    try {
        const { orderId, token } = req.body;
        if (!token) return res.json({ status: 401, msg: "请先登录" });
        
        await db.run("UPDATE orders SET status = 'completed' WHERE orderId = ? AND token = ?", [orderId, token]);
        res.json({ status: 200, msg: "确认收货成功" });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Order: Delete
app.post('/api/order/delete', async (req, res) => {
    try {
        const { orderId, token } = req.body;
        if (!token) return res.json({ status: 401, msg: "请先登录" });
        
        const order = await db.get("SELECT status FROM orders WHERE orderId = ? AND token = ?", [orderId, token]);
        if (!order) return res.json({ status: 404, msg: "订单不存在" });
        
        if (order.status !== 'completed') {
            return res.json({ status: 403, msg: "只能删除已完成的订单" });
        }
        
        await db.run("DELETE FROM orders WHERE orderId = ? AND token = ?", [orderId, token]);
        res.json({ status: 200, msg: "删除成功" });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Order: Refund Apply
app.post('/api/order/refund/apply', async (req, res) => {
    try {
        const { orderId, token, type, reason, description, images } = req.body;
        const openid = getOpenidFromToken(token);
        if (!openid) return res.json({ status: 401, msg: "请先登录" });
        
        // 1. Check if already applied
        const existing = await db.get("SELECT * FROM refunds WHERE orderId = ? AND status = 'pending'", [orderId]);
        if (existing) return res.json({ status: 400, msg: "售后申请审核中，请勿重复提交" });

        // 2. Insert into refunds
        await db.run(
            "INSERT INTO refunds (orderId, openid, type, reason, description, images, status, createTime) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [orderId, openid, type, reason, description, JSON.stringify(images || []), 'pending', new Date().toISOString()]
        );

        // 3. Update order status
        await db.run("UPDATE orders SET status = 'refund_pending' WHERE orderId = ? AND token = ?", [orderId, token]);
        
        res.json({ status: 200, msg: "售后申请已提交，等待审核" });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Order: Refund Audit (Mock)
app.post('/api/order/refund/audit', async (req, res) => {
    try {
        const { orderId, action, token } = req.body; // action: 'approve' or 'reject'
        // In real app, check admin token. Here just proceed.
        
        const refund = await db.get("SELECT * FROM refunds WHERE orderId = ? AND status = 'pending'", [orderId]);
        if (!refund) return res.json({ status: 404, msg: "未找到待审核的售后申请" });

        const newStatus = action === 'approve' ? 'approved' : 'rejected';
        const orderStatus = action === 'approve' ? 'refunded' : 'refund_rejected';

        await db.run("UPDATE refunds SET status = ?, auditTime = ? WHERE id = ?", [newStatus, new Date().toISOString(), refund.id]);
        await db.run("UPDATE orders SET status = ? WHERE orderId = ?", [orderStatus, orderId]);

        res.json({ status: 200, msg: action === 'approve' ? "已同意退款" : "已拒绝退款" });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Order: Refund List
app.get('/api/refund/list', async (req, res) => {
    try {
        const { token } = req.query;
        const openid = getOpenidFromToken(token);
        if (!openid) return res.json({ status: 401, msg: "请先登录" });

        const refunds = await db.all("SELECT * FROM refunds WHERE openid = ? ORDER BY createTime DESC", [openid]);
        
        // Also fetch order info for each refund
        const result = [];
        for (const refund of refunds) {
            const order = await db.get("SELECT * FROM orders WHERE orderId = ?", [refund.orderId]);
            if (order) {
                let orderItems = [];
                try {
                    orderItems = order.items ? JSON.parse(order.items) : [];
                } catch (e) {
                    console.error("Parse items failed", e);
                    // Mock item for corrupted data
                    orderItems = [{ title: "商品数据异常", price: order.totalPrice/100, num: 1, url: "" }];
                }

                result.push({
                    ...refund,
                    images: refund.images ? JSON.parse(refund.images) : [],
                    orderItems: orderItems,
                    totalPrice: order.totalPrice
                });
            }
        }

        res.json({ status: 200, data: result });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Keep data.categoryShopMap endpoint structure (duplicate of above but specific implementation details checked)
// The previous implementation of /api/category was already hybrid.

// Favorites: List
app.get('/api/favorite/list', async (req, res) => {
    try {
        const { token, type } = req.query;
        const openid = getOpenidFromToken(token);
        if (!openid) return res.json({ status: 401, msg: "请先登录" });
        
        let sql = "SELECT * FROM favorites WHERE openid = ?";
        let params = [openid];
        
        if (type) {
            sql += " AND type = ?";
            params.push(type);
        }
        
        sql += " ORDER BY createTime DESC";
        
        const favorites = await db.all(sql, params);
        const result = favorites.map(item => ({
            ...item,
            extraInfo: item.extraInfo ? JSON.parse(item.extraInfo) : {}
        }));
        
        res.json({ status: 200, data: result });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Favorites: Check status
app.get('/api/favorite/check', async (req, res) => {
    try {
        const { token, type, targetId } = req.query;
        const openid = getOpenidFromToken(token);
        if (!openid) return res.json({ status: 401, msg: "请先登录" });
        
        const exists = await db.get(
            "SELECT id FROM favorites WHERE openid = ? AND type = ? AND targetId = ?",
            [openid, type, targetId]
        );
        
        res.json({ status: 200, isFavorite: !!exists });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Favorites: Add
app.post('/api/favorite/add', async (req, res) => {
    try {
        const { token, type, targetId, extraInfo } = req.body;
        const openid = getOpenidFromToken(token);
        if (!openid) return res.json({ status: 401, msg: "请先登录" });
        
        const exists = await db.get(
            "SELECT id FROM favorites WHERE openid = ? AND type = ? AND targetId = ?",
            [openid, type, targetId]
        );
        
        if (exists) return res.json({ status: 200, msg: "已收藏" });
        
        await db.run(
            "INSERT INTO favorites (openid, type, targetId, extraInfo, createTime) VALUES (?, ?, ?, ?, ?)",
            [openid, type, targetId, JSON.stringify(extraInfo || {}), new Date().toISOString()]
        );
        
        res.json({ status: 200, msg: "收藏成功" });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Favorites: Delete
app.post('/api/favorite/delete', async (req, res) => {
    try {
        const { token, type, targetId } = req.body;
        const openid = getOpenidFromToken(token);
        if (!openid) return res.json({ status: 401, msg: "请先登录" });
        
        await db.run(
            "DELETE FROM favorites WHERE openid = ? AND type = ? AND targetId = ?",
            [openid, type, targetId]
        );
        
        res.json({ status: 200, msg: "取消收藏成功" });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// --- Reviews APIs ---

// Review: Add
app.post('/api/review/add', async (req, res) => {
    try {
        const { token, orderId, goodsId, score, content, images, userInfo } = req.body;
        const openid = getOpenidFromToken(token);
        if (!openid) return res.json({ status: 401, msg: "请先登录" });

        await db.run(
            "INSERT INTO reviews (orderId, goodsId, openid, userInfo, score, content, images, createTime) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [orderId, goodsId, openid, JSON.stringify(userInfo), score, content, JSON.stringify(images || []), new Date().toISOString()]
        );

        // Update order status to 'completed' if not already (logic depends on if review is per item or per order)
        // Here we assume review is done after 'completed' or triggers completion? 
        // Usually review is AFTER confirmation.
        
        res.json({ status: 200, msg: "评价成功" });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Review: List by Goods
app.get('/api/review/goods', async (req, res) => {
    try {
        const { goodsId } = req.query;
        const reviews = await db.all("SELECT * FROM reviews WHERE goodsId = ? ORDER BY createTime DESC", [goodsId]);
        
        const result = reviews.map(item => ({
            ...item,
            userInfo: item.userInfo ? JSON.parse(item.userInfo) : {},
            images: item.images ? JSON.parse(item.images) : []
        }));
        
        res.json({ status: 200, data: result });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// --- Order Process APIs ---

// Order: Cancel
app.post('/api/order/cancel', async (req, res) => {
    try {
        const { orderId, token } = req.body;
        const openid = getOpenidFromToken(token);
        if (!openid) return res.json({ status: 401, msg: "请先登录" });

        const order = await db.get("SELECT status FROM orders WHERE orderId = ? AND token = ?", [orderId, token]);
        if (!order) return res.json({ status: 404, msg: "订单不存在" });

        if (order.status === 'shipped' || order.status === 'completed' || order.status === 'refunded') {
            return res.json({ status: 400, msg: "当前状态无法取消订单" });
        }

        await db.run("UPDATE orders SET status = 'cancelled' WHERE orderId = ? AND token = ?", [orderId, token]);
        res.json({ status: 200, msg: "订单已取消" });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

// Order: Logistics
app.get('/api/order/logistics', async (req, res) => {
    try {
        const { orderId, token } = req.query;
        // Mock data
        const logistics = [
            { time: new Date().toLocaleString(), status: "已签收", desc: "您的订单已由本人签收" },
            { time: new Date(Date.now() - 3600000).toLocaleString(), status: "派送中", desc: "快递员正在为您派件" },
            { time: new Date(Date.now() - 86400000).toLocaleString(), status: "运输中", desc: "快件已到达【北京转运中心】" },
            { time: new Date(Date.now() - 172800000).toLocaleString(), status: "已发货", desc: "包裹已揽收" }
        ];
        res.json({ status: 200, data: logistics });
    } catch (e) {
        res.json({ status: 500, msg: e.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});
