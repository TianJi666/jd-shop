const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const data = require('./data');

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

// Promisify helper
function run(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (err) {
            if (err) reject(err);
            else resolve(this);
        });
    });
}

function get(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });
}

function all(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
}

async function init() {
    // 1. Shops Table
    await run(`CREATE TABLE IF NOT EXISTS shops (
        id INTEGER PRIMARY KEY,
        name TEXT,
        logo TEXT,
        desc TEXT
    )`);

    // 2. Goods Table
    await run(`CREATE TABLE IF NOT EXISTS goods (
        id INTEGER PRIMARY KEY,
        title TEXT,
        price TEXT,
        url TEXT,
        topimage TEXT,
        details TEXT,
        shopId INTEGER
    )`);

    // 3. Cart Table
    await run(`CREATE TABLE IF NOT EXISTS carts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        token TEXT,
        goodsId INTEGER,
        title TEXT,
        price TEXT,
        image TEXT,
        num INTEGER,
        selected INTEGER
    )`);

    // 4. Orders Table
    await run(`CREATE TABLE IF NOT EXISTS orders (
        orderId TEXT PRIMARY KEY,
        token TEXT,
        items TEXT,
        totalPrice TEXT,
        status TEXT,
        createTime TEXT,
        trackingNumber TEXT,
        address TEXT
    )`);

    // Migration for existing table (idempotent)
    try {
        await run("ALTER TABLE orders ADD COLUMN address TEXT");
    } catch (e) {
        // Ignore error if column already exists or table doesn't exist (handled by CREATE)
    }

    // 5. Order Items Table - REMOVED for simplicity (storing items as JSON in orders table)
    // await run(`CREATE TABLE IF NOT EXISTS order_items ...`);
    
    // 6. Users Table (Admin & Mini Program Users)
    await run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE,
        password TEXT,
        openid TEXT UNIQUE,
        nickname TEXT,
        avatar TEXT,
        role TEXT DEFAULT 'user',
        createTime TEXT
    )`);

    // Migration: Add nickname and avatar columns if they don't exist
    try {
        await run("ALTER TABLE users ADD COLUMN nickname TEXT");
        await run("ALTER TABLE users ADD COLUMN avatar TEXT");
    } catch (e) {
        // Ignore if columns already exist
    }

    // 7. Address Table
    await run(`CREATE TABLE IF NOT EXISTS addresses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        openid TEXT,
        name TEXT,
        tel TEXT,
        address TEXT,
        isDefault INTEGER DEFAULT 0,
        createTime TEXT
    )`);

    // 8. Favorites Table
    await run(`CREATE TABLE IF NOT EXISTS favorites (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        openid TEXT,
        type TEXT, -- 'goods' or 'shop'
        targetId TEXT,
        extraInfo TEXT, -- JSON string for title, image, price, etc.
        createTime TEXT
    )`);

    // 9. Check if data needs seeding
    const shopCount = await get("SELECT count(*) as count FROM shops");
    if (shopCount.count === 0) {
        console.log("Seeding shops...");
        const stmt = db.prepare("INSERT INTO shops (id, name, logo, desc) VALUES (?, ?, ?, ?)");
        data.shops.forEach(shop => {
            stmt.run(shop.id, shop.name, shop.logo, shop.desc);
        });
        stmt.finalize();
    }

    // 10. Reviews Table
    await run(`CREATE TABLE IF NOT EXISTS reviews (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        orderId TEXT,
        goodsId INTEGER,
        openid TEXT,
        userInfo TEXT, -- JSON for avatar/nickname
        score INTEGER,
        content TEXT,
        images TEXT, -- JSON array
        createTime TEXT
    )`);

    const goodsCount = await get("SELECT count(*) as count FROM goods");
    if (goodsCount.count === 0) {
        console.log("Seeding goods...");
        const stmt = db.prepare("INSERT INTO goods (id, title, price, url, topimage, details, shopId) VALUES (?, ?, ?, ?, ?, ?, ?)");
        data.goods.forEach(item => {
            stmt.run(item.id, item.title, item.price, item.url, item.topimage, item.details, item.shopId);
        });
        stmt.finalize();
    }

    const adminUser = await get("SELECT * FROM users WHERE username = 'admin'");
    if (!adminUser) {
        console.log("Seeding admin user...");
        await run("INSERT INTO users (username, password, role, createTime) VALUES (?, ?, ?, ?)", ['admin', '123456', 'admin', new Date().toISOString()]);
    }

    // 11. Refunds Table
    await run(`CREATE TABLE IF NOT EXISTS refunds (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        orderId TEXT,
        openid TEXT,
        type TEXT, -- 'refund_only', 'return_goods'
        reason TEXT,
        description TEXT,
        images TEXT,
        status TEXT, -- 'pending', 'approved', 'rejected'
        auditTime TEXT,
        createTime TEXT
    )`);

    // 12. Messages Table (Chat)
    await run(`CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sender TEXT, -- 'user' or 'admin'
        openid TEXT, -- User's openid (even if sender is admin, this marks the conversation)
        content TEXT,
        type TEXT, -- 'text', 'image'
        read INTEGER DEFAULT 0,
        createTime TEXT
    )`);
}

// Initialize on load
init().catch(err => {
    console.error("Database initialization failed:", err);
});

module.exports = {
    db,
    run,
    get,
    all,
    init
};
