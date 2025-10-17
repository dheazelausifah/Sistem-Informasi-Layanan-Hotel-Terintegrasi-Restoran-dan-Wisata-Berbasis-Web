import { Sequelize } from "sequelize";
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config(); // Load variabel dari .env ke process.env

// Ambil konfigurasi dari .env
const databaseName = process.env.DB_NAME;
const user = process.env.DB_USER;
const password = process.env.DB_PASS;
const host = process.env.DB_HOST;
// const timezone = process.env.DB_TIMEZONE || "+07:00"; // default kalau belum diisi

// Membuat database jika belum ada
const connection = await mysql.createConnection({ host, user, password });
await connection.query(`CREATE DATABASE IF NOT EXISTS \`${databaseName}\`;`);
await connection.end();

// Inisialisasi Sequelize
const db = new Sequelize(databaseName, user, password, {
  host,
  dialect: "mysql",
  timezone: "+07:00",
  dialectOptions: {
     
    // Sesuaikan jika kamu pakai datetime/timestamp khusus
  },
  logging: false,
});

export default db;
