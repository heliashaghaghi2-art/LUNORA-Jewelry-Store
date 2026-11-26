
const sql = require("mssql/msnodesqlv8");

const config = {
    server: "localhost",
    database: "LunoraDB",

    options: {
        trustedConnection: true,
        trustServerCertificate: true
    }
};

async function connectDB() {
    try {
        await sql.connect(config);

        console.log("Connected to LunoraDB successfully!");

    } catch (error) {
        console.log("Database connection failed:");
        console.log(error.message);
    }
}

module.exports = {
    sql,
    connectDB
};
