require("dotenv").config();

const mysql = require("mysql2");

// A pool reconnects on its own and handles several requests at once.
// dateStrings keeps DATE columns as "YYYY-MM-DD", so a birthday never shifts by a day across time zones.
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: true
});

pool.getConnection((err, conn) => {
    if (err) {
        console.error("MySQL connection failed:", err.code || err.message);
        console.error("Check the DB_* values in your .env file and that MySQL is running.");
        return;
    }
    console.log("MySQL connected");
    conn.release();
});

module.exports = pool.promise();
