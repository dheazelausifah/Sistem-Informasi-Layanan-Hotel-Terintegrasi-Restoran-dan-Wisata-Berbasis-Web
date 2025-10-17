import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";
import bodyParser from "body-parser";
import db from "./config/database.js";
import router from "./routes/index.js";
import fs from "fs";
import morgan from "morgan";
import chalk from "chalk";
import path from "path";
import mysql from "mysql2/promise";
// Contoh yaa
// CTRL + S

// Load .env
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Fungsi bantu untuk parsing nama constraint (opsional)
function getConstraintName(msg) {
  const match = msg.match(/'(.*?)'/);
  return match ? match[1] : "constraint_tidak_diketahui";
}

// Inisialisasi database dari file SQL dan koneksi Sequelize
async function initializeDatabase() {
  try {
    const sqlFilePath = path.join(process.cwd(), "database", "sistemugul.sql");
    const sql = fs.readFileSync(sqlFilePath, "utf8");

    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASS,
      port: process.env.DB_PORT || 3306,
      multipleStatements: true,
    });

    // Buat database jika belum ada
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\`;`
    );
    console.log(
      chalk.green(`✅ Database '${process.env.DB_NAME}' dipastikan ada`)
    );

    await connection.changeUser({ database: process.env.DB_NAME });

    // Pisahkan dan jalankan query SQL satu per satu
    const queries = sql
      .split(/;\s*$/m)
      .map((q) => q.trim())
      .filter((q) => q.length > 0);

    for (const query of queries) {
      try {
        await connection.query(query);
      } catch (err) {
        const msg = err.message;

        // Tangani error umum dengan log custom atau skip
        if (msg.includes("Duplicate foreign key constraint name")) {
          console.log(chalk.yellow("⚠️  Foreign key sudah ada, dilewati."));
        } else if (msg.includes("Multiple primary key defined")) {
          console.log(chalk.yellow("⚠️  Primary key ganda, dilewati."));
        } else if (msg.includes("already exists")) {
          console.log(
            chalk.yellow(
              "⚠️  Objek (table/index/constraint) sudah ada, dilewati."
            )
          );
        } else {
          console.error(chalk.red("❌ Query gagal:"), msg);
          console.error(chalk.red("   ⤷ Query:"), query);
        }
      }
    }

    await connection.end();
    console.log(chalk.green("✅ SQL seed berhasil dijalankan"));

    await db.authenticate();
    console.log(chalk.green("✅ Sequelize berhasil terkoneksi ke DB"));
    app.set("sequelize", db);
  } catch (error) {
    console.error(chalk.red("❌ Gagal menginisialisasi database:"), error);
  }
}

// Panggil initialize
await initializeDatabase();

// Morgan + Chalk untuk logging yang lebih menarik
morgan.token("statusColor", (req, res) => {
  const status = res.statusCode;
  if (status >= 500) return chalk.red(status);
  if (status >= 400) return chalk.yellow(status);
  if (status >= 300) return chalk.cyan(status);
  if (status >= 200) return chalk.green(status);
  return status;
});

app.use(
  morgan((tokens, req, res) => {
    return [
      chalk.gray(`[${tokens.date(req, res, "iso")}]`),
      chalk.magenta(tokens.method(req, res)),
      chalk.blue(tokens.url(req, res)),
      tokens.statusColor(req, res),
      chalk.white(`${tokens["response-time"](req, res)} ms`),
    ].join(" ");
  })
);

// Middleware
app.use(bodyParser.json({ limit: "10mb" }));
app.use(
  cors({
    credentials: true,
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
  })
);
app.use(cookieParser());
app.use(express.json());
app.use("/uploads", express.static("uploads"));
app.use(router);

// Test route
app.get("/", (req, res) => {
  res.send("✅ Server & database siap digunakan");
});

// Jalankan server
app.listen(PORT, (error) => {
  if (!error) {
    const appUrl = process.env.APP_URL || `http://localhost:${PORT}`;
    console.log(`🚀 Server running on ${appUrl} (localhost:${PORT})`);
  } else {
    console.log("❌ Server error:", error);
  }
});
// Contoh yaa kalo ubah2 kode
// CTRL + S
// balik lagi ke file zillanya
