import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import { Op } from "sequelize"; 
import Petugas from "../../models/umum/petugasModel.js";


dotenv.config();

const getRoleName = (idHakAkses) => {
  const roleMap = {
    'HA01': 'Pelanggan',
    'HA02': 'Admin Wisata',
    'HA03': 'Admin Hotel',
    'HA04': 'Admin Resto',
    'HA05': 'Loket Wisata',
    'HA06': 'Resepsionis Hotel',
    'HA07': 'Pelayan Resto',
    'HA08': 'Kasir Resto',
    'HA09': 'Operator Dapur Resto',
    'HA10': 'Petugas Pintu Masuk Wahana',
  };
  return roleMap[idHakAkses] || 'Petugas';
};

// LOGIN
export const loginPetugasResto = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ msg: "Email dan password diperlukan" });
    }
    const petugas = await Petugas.findOne({
      where: {
        email,
        idHakAkses: {
          [Op.in]: ['HA04', 'HA07', 'HA08', 'HA09']
        }
      }
    });

    if (!petugas) {
      return res.status(404).json({ msg: "Email tidak ditemukan atau Anda tidak memiliki akses ke aplikasi Resto" });
    }

    const match = await bcrypt.compare(password, petugas.password);
    if (!match) {
      return res.status(400).json({ msg: "Password salah" });
    }

    const accessToken = jwt.sign(
      {
        idPetugas: petugas.idPetugas,
        email: petugas.email,
        idHakAkses: petugas.idHakAkses
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_ACCESS_EXPIRES }
    );

    const refreshToken = jwt.sign(
      { idPetugas: petugas.idPetugas },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRES }
    );

    await Petugas.update({ refreshToken }, { where: { idPetugas: petugas.idPetugas } });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 hari
    });

    const roleName = getRoleName(petugas.idHakAkses);

    res.json({
      accessToken,
      userData: {
        idPetugas: petugas.idPetugas,
        email: petugas.email,
        role: roleName,
        namaPetugas: petugas.namaPetugas
      }
      
    });
  } catch (error) {
    console.error("Error during login resto:", error);
    res.status(500).json({ msg: "Server error occurred", details: error.message });
  }
};
  
//login petugas wisata
export const loginPetugasWisata = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ msg: "Email and password are required" });
    }

    // Cek apakah Petugas ada dengan email yang diberikan
    const petugas = await Petugas.findOne({ 
      where: { 
        email,
        // Filter untuk petugas wisata (Admin Wisata, Loket Wisata)
        idHakAkses: ['HA02', 'HA05', 'HA10']
      } 
    });
    
    if (!petugas) return res.status(404).json({ 
      msg: "Email tidak ditemukan atau Anda tidak memiliki akses ke aplikasi Wisata" 
    });

    // Bandingkan password yang diberikan dengan password yang tersimpan
    const match = await bcrypt.compare(password, petugas.password);
    if (!match) return res.status(400).json({ msg: "Password Salah" });

    // Buat access token dan refresh token
    const accessToken = jwt.sign(
      { 
        idPetugas: petugas.idPetugas, 
        email: petugas.email,
        idHakAkses: petugas.idHakAkses
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_ACCESS_EXPIRES || "15m" }
    );

    const refreshToken = jwt.sign(
      { 
        idPetugas: petugas.idPetugas, 
        email: petugas.email,
        idHakAkses: petugas.idHakAkses
      },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRES || "7d" }
    );

    // Hapus refresh token yang lama dan update dengan yang baru
    await Petugas.update({ refreshToken }, { where: { idPetugas: petugas.idPetugas } });

    // Hapus cookie refresh token yang lama
    res.clearCookie("refreshToken");

    // Setel cookie dengan refresh token yang baru
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production", // Gunakan cookie yang aman di produksi (HTTPS)
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 hari
    });

    // Kirim access token dan pesan login berhasil
    res.json({
      msg: "Login berhasil",
      accessToken,
      userData: {
        idPetugas: petugas.idPetugas,
        namaPetugas: petugas.namaPetugas,
        email: petugas.email,
        idHakAkses: petugas.idHakAkses,
        role: getRoleName(petugas.idHakAkses)
      }
    });
  } catch (error) {
    console.error("Error during login wisata:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};


export const loginPetugasHotel = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ msg: "Email dan password diperlukan" });
    }

    // Cek apakah Petugas ada dengan email yang diberikan
    const petugas = await Petugas.findOne({
      where: {
        email,
        // Filter untuk petugas hotel (Manager Hotel, Admin Hotel, Resepsionis, Resepsionis Hotel)
        idHakAkses: {
          [Op.in]: ['HA03', 'HA06']
        }
      }
    });

    if (!petugas) {
      return res.status(404).json({ msg: "Email tidak ditemukan atau Anda tidak memiliki akses ke sistem Hotel" });
    }

    // Bandingkan password plain text
    // if (password !== petugas.password) {
    //   return res.status(400).json({ msg: "Password salah" });
    // }
    const isMatch = await bcrypt.compare(password, petugas.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: "Password salah" });
    }
    const accessToken = jwt.sign(
      {
        idPetugas: petugas.idPetugas,
        email: petugas.email,
        idHakAkses: petugas.idHakAkses
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_ACCESS_EXPIRES }
    );

    const refreshToken = jwt.sign(
      { idPetugas: petugas.idPetugas },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRES }
    );

    await Petugas.update({ refreshToken }, { where: { idPetugas: petugas.idPetugas } });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 hari
    });

    const roleName = getRoleName(petugas.idHakAkses);

    res.json({
      accessToken,
      userData: {
        idPetugas: petugas.idPetugas,
        email: petugas.email,
        role: roleName,
        namaPetugas: petugas.namaPetugas
      }
    });
  } catch (error) {
    console.error("Error during login hotel:", error);
    res.status(500).json({ msg: "Server error occurred", details: error.message });
  }
};



// REFRESH TOKEN
export const refreshToken = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) return res.sendStatus(401);

    const petugas = await Petugas.findOne({ where: { refreshToken } });
    if (!petugas) return res.sendStatus(403);

    jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET, (err, decoded) => {
      if (err || decoded.idPetugas !== petugas.idPetugas) {
        return res.sendStatus(403);
      }

      const accessToken = jwt.sign(
        {
          idPetugas: petugas.idPetugas,
          email: petugas.email,
          idHakAkses: petugas.idHakAkses
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_ACCESS_EXPIRES }
      );

      res.json({ accessToken });
    });

  } catch (error) {
    console.error("Error during token refresh:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};

// LOGOUT
export const logoutPetugas = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) return res.sendStatus(204);

    const petugas = await Petugas.findOne({ where: { refreshToken } });
    if (!petugas) {
      res.clearCookie("refreshToken", {
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production"
      });
      return res.sendStatus(204);
    }

    await Petugas.update({ refreshToken: null }, { where: { idPetugas: petugas.idPetugas } });

    res.clearCookie("refreshToken", {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production"
    });

    res.json({ msg: "Logout successful" });

  } catch (error) {
    console.error("Error during logout:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }

};

