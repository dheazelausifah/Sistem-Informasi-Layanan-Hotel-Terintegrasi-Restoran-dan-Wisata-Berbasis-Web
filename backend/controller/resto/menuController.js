import multer from "multer";
import path from "path";
import fs from "fs";
import Menu from "../../models/resto/menuModel.js";
import { Op } from "sequelize";

// Pastikan folder uploads ada, jika tidak buat otomatis
const uploadDir = "./uploads";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// Konfigurasi multer untuk menyimpan file di folder uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir); // Simpan di folder uploads
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname)); // Nama unik untuk file
  },
});

const upload = multer({ storage });

// Controller untuk menambahkan menu baru dengan foto
export const createMenu = async (req, res) => {
  upload.single("fotoMenu")(req, res, async (err) => {
    if (err) {
      return res.status(500).json({ msg: "Gagal mengunggah gambar", error: err.message });
    }

    const { idMenu, namaMenu, kategoriMenu, jenisMenu, hargaMenu, deskripsiMenu, statusKetersediaan } = req.body;
    const fotoMenu = req.file ? `/uploads/${req.file.filename}` : null; // Path foto disimpan

    try {
      const newMenu = await Menu.create({
        idMenu,
        namaMenu,
        kategoriMenu,
        jenisMenu,
        hargaMenu,
        deskripsiMenu,
        statusKetersediaan,
        fotoMenu,
      });

      res.status(201).json({ msg: "Menu berhasil ditambahkan", newMenu });
    } catch (error) {
      console.error("Error saat menambahkan menu:", error);
      res.status(500).json({ msg: "Terjadi kesalahan pada server" });
    }
  });
};

// Mengupdate menu berdasarkan ID
export const updateMenu = async (req, res) => {
  upload.single("fotoMenu")(req, res, async (err) => {
    if (err) {
      return res.status(500).json({ msg: "Gagal mengunggah gambar", error: err.message });
    }

    const { id } = req.params;
    const { namaMenu, kategoriMenu, jenisMenu, hargaMenu, deskripsiMenu, statusKetersediaan } = req.body;
    const fotoMenu = req.file ? `/uploads/${req.file.filename}` : undefined; // Ambil path foto jika ada unggahan baru

    try {
      const menu = await Menu.findByPk(id);
      if (!menu) {
        return res.status(404).json({ msg: "Menu tidak ditemukan" });
      }

      // Jika ada gambar baru, hapus gambar lama
      if (fotoMenu && menu.fotoMenu) {
        const oldImagePath = path.join("uploads", path.basename(menu.fotoMenu));
        if (fs.existsSync(oldImagePath)) {
          fs.unlinkSync(oldImagePath);
        }
      }

      // Update data menu di database
      await menu.update({
        namaMenu,
        kategoriMenu,
        jenisMenu,
        hargaMenu,
        deskripsiMenu,
        statusKetersediaan,
        fotoMenu: fotoMenu || menu.fotoMenu, // Pakai foto lama jika tidak ada unggahan baru
      });

      res.json({ msg: "Menu berhasil diperbarui", data: menu });
    } catch (error) {
      console.error("Error saat memperbarui menu:", error);
      res.status(500).json({ msg: "Terjadi kesalahan pada server" });
    }
  });
};
// Mendapatkan semua menu
export const getMenu = async (req, res) => {
  try {
    const menu = await Menu.findAll();
    res.json(menu);
  } catch (error) {
    console.error("Error fetching menu:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};

// Mendapatkan menu berdasarkan ID
export const getMenuById = async (req, res) => {
  const { id } = req.params;
  try {
    const menu = await Menu.findByPk(id);
    if (!menu) {
      return res.status(404).json({ msg: "Menu not found" });
    }
    res.json(menu);
  } catch (error) {
    console.error("Error fetching menu:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};

// Pencarian menu berdasarkan nama
export const searchMenuByName = async (req, res) => {
    const { q } = req.query; // Mengambil parameter pencarian dari query
  
    try {
      const menu = await Menu.findAll({
        where: {
          namaMenu: q ? { [Op.like]: `%${q}%` } : {}, // Perbaikan pada penggunaan Op.like
        },
      });
  
      if (menu.length === 0) {
        return res.status(404).json({ msg: "No menu found" });
      }
  
      res.json(menu);
    } catch (error) {
      console.error("Error searching menu:", error);
      res.status(500).json({ msg: "Server error occurred" });
    }
  };
    


// Menghapus menu berdasarkan ID
export const deleteMenu = async (req, res) => {
  const { id } = req.params;
  try {
    const menu = await Menu.findByPk(id);
    if (!menu) {
      return res.status(404).json({ msg: "Menu not found" });
    }
    await menu.destroy();
    res.json({ msg: "Menu deleted successfully" });
  } catch (error) {
    console.error("Error deleting menu:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};