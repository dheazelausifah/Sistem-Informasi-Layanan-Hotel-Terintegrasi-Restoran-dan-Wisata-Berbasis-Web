import Pelanggan from "../../models/umum/pelangganModel.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import { Op } from "sequelize";

dotenv.config();

const getRoleName = (idHakAkses) => {
  const roleMap = {
    'HA01': 'Pelanggan' 
  };
  return roleMap[idHakAkses] || 'Pelanggan';
};

// Login Pelanggan
export const loginPelanggan = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validasi input
    if (!email || !password) {
      return res.status(400).json({ msg: "Email dan password diperlukan" });
    }

    // Validasi format email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ msg: "Format email tidak valid" });
    }

    // Cari pelanggan berdasarkan email dan hak akses
    const pelanggan = await Pelanggan.findOne({
      where: {
        email: email.toLowerCase().trim(), // Normalize email
        idHakAkses: {
          [Op.in]: ['HA01'] // Hak akses untuk pelanggan
        }
      }
    });

    if (!pelanggan) {
      return res.status(401).json({ msg: "Email atau password salah" }); // Jangan beri info spesifik
    }

    // Cek apakah akun aktif (jika ada field status)
    // if (pelanggan.status !== 'ACTIVE') {
    //   return res.status(403).json({ msg: "Akun Anda tidak aktif. Silakan hubungi admin" });
    // }

    // Verify password
    const match = await bcrypt.compare(password, pelanggan.password);
    if (!match) {
      return res.status(401).json({ msg: "Email atau password salah" }); // Jangan beri info spesifik
    }

    // Generate tokens
    const accessToken = jwt.sign(
      {
        idPelanggan: pelanggan.idPelanggan,
        email: pelanggan.email,
        idHakAkses: pelanggan.idHakAkses,
        namaPelanggan: pelanggan.namaPelanggan
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m' } // Default 15 menit
    );

    const refreshToken = jwt.sign(
      { 
        idPelanggan: pelanggan.idPelanggan,
        email: pelanggan.email,
        type: 'refresh' // Tambahkan type untuk keamanan
      },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d' } // Default 7 hari
    );

    // Update refresh token di database
    await Pelanggan.update(
      { 
        refreshToken,
        lastLogin: new Date() // Track last login jika ada field
      }, 
      { where: { idPelanggan: pelanggan.idPelanggan } }
    );

    // Set cookie dengan security yang lebih baik
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 hari
      // domain: process.env.NODE_ENV === "production" ? ".yourdomain.com" : undefined
    });

    // Log successful login (opsional untuk audit)
    console.log(`Successful login for pelanggan: ${pelanggan.email} at ${new Date()}`);

    // Response sukses
    res.json({
      success: true,
      accessToken,
      userData: {
        idPelanggan: pelanggan.idPelanggan,
        email: pelanggan.email,
        idHakAkses: pelanggan.idHakAkses,
        namaPelanggan: pelanggan.namaPelanggan,
        // Jangan kirim data sensitif seperti password, refreshToken, dll
      },
      msg: "Login berhasil"
    });

  } catch (error) {
    console.error("Error during login pelanggan:", error);
    
    // Jangan expose detail error ke client di production
    if (process.env.NODE_ENV === "production") {
      res.status(500).json({ msg: "Terjadi kesalahan server" });
    } else {
      res.status(500).json({ 
        msg: "Server error occurred", 
        details: error.message 
      });
    }
  }
};

export const refreshTokenPelanggan = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) return res.sendStatus(401);

    const pelanggan = await Pelanggan.findOne({ where: { refreshToken } });
    if (!pelanggan) return res.sendStatus(403);

    jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET, (err, decoded) => {
      if (err || decoded.idPelanggan !== pelanggan.idPelanggan) {
        return res.sendStatus(403);
      }

      const accessToken = jwt.sign(
        {
          idPelanggan: pelanggan.idPelanggan,
          email: pelanggan.email,
          idHakAkses: pelanggan.idHakAkses
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_ACCESS_EXPIRES }
      );

      res.json({ accessToken });
    });

  } catch (error) {
    console.error("Error during token refresh pelanggan:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};

export const logoutPelanggan = async (req, res) => {
  try {
    console.log("Logout request received");
    console.log("Cookies:", req.cookies);
    
    const refreshToken = req.cookies?.refreshToken;
    
    if (!refreshToken) {
      console.log("No refresh token found in cookies");
      return res.sendStatus(204);
    }

    console.log("Found refresh token:", refreshToken);

    const pelanggan = await Pelanggan.findOne({ 
      where: { refreshToken: refreshToken } 
    });
    
    if (!pelanggan) {
      console.log("No pelanggan found with this refresh token");
      
      // Clear cookie meski user tidak ditemukan
      res.clearCookie("refreshToken", {
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        path: "/",
      });
      
      return res.sendStatus(204);
    }

    console.log("Found pelanggan:", pelanggan.idPelanggan);

    // Update refresh token menjadi null
    const updateResult = await Pelanggan.update(
      { refreshToken: null }, 
      { 
        where: { idPelanggan: pelanggan.idPelanggan },
        returning: true // untuk PostgreSQL, opsional untuk MySQL
      }
    );

    console.log("Update result:", updateResult);

    // Verify update berhasil
    const updatedPelanggan = await Pelanggan.findOne({
      where: { idPelanggan: pelanggan.idPelanggan }
    });
    
    console.log("Updated pelanggan refresh token:", updatedPelanggan.refreshToken);

    // Clear cookie dengan semua opsi yang sama dengan saat set
    res.clearCookie("refreshToken", {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      domain: process.env.NODE_ENV === "production" ? ".yourdomain.com" : undefined
    });

    console.log("Logout successful for pelanggan:", pelanggan.idPelanggan);
    
    res.status(200).json({ 
      msg: "Logout successful",
      success: true 
    });

  } catch (error) {
    console.error("Error during logout pelanggan:", error);
    res.status(500).json({ 
      msg: "Server error occurred",
      error: error.message 
    });
  }
};