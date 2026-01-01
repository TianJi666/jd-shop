const db = require('./db');

console.log("Start checking DB...");

async function check() {
    try {
        // Wait for DB to be ready (simplistic approach)
        await new Promise(r => setTimeout(r, 1000));

        console.log("Querying messages...");
        const msgs = await db.all("SELECT * FROM messages");
        console.log("Messages count:", msgs.length);
        console.log("Messages:", JSON.stringify(msgs, null, 2));
        
        console.log("Querying users...");
        const users = await db.all("SELECT * FROM users");
        console.log("Users count:", users.length);
        console.log("Users:", JSON.stringify(users, null, 2));

    } catch (e) {
        console.error("Error:", e);
    }
}

check();
