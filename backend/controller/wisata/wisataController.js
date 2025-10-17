import multer from "multer";
import path from "path";
import fs from "fs";
import Wisata from "../../models/wisata/wisataModel.js";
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

// Controller untuk menambahkan wisata baru dengan foto
export const createWisata = async (req, res) => {
  upload.single("fotoWisata")(req, res, async (err) => {
    if (err) {
      return res.status(500).json({ msg: "Gagal mengunggah gambar", error: err.message });
    }

    const { namaWisata, jenisWisata, deskripsiWisata, hargaWisata, statusKetersediaan, jumlahKetersediaan } = req.body;
    const fotoWisata = req.file ? `/uploads/${req.file.filename}`:null; // Simpan hanya nama file    // Path foto disimpan

    if (!namaWisata || !hargaWisata || !statusKetersediaan || !jumlahKetersediaan) {
      return res.status(400).json({ msg: "Semua field wajib diisi" });
    }

    try {
      // Otomatis generate ID jika tidak diinput manual
      const idWisata = req.body.idWisata || `W${Date.now()}`;

      const newWisata = await Wisata.create({
        idWisata,
        namaWisata,
        jenisWisata,
        deskripsiWisata,
        hargaWisata,
        fotoWisata,
        statusKetersediaan,
        jumlahKetersediaan,
      });

      res.status(201).json({ msg: "Wisata berhasil ditambahkan", newWisata });
    } catch (error) {
      console.error("Error saat menambahkan wisata:", error);
      res.status(500).json({ msg: "Terjadi kesalahan pada server" });
    }
  });
};

// Mendapatkan semua wisata
export const getWisata = async (req, res) => {
  try {
    const wisata = await Wisata.findAll({
      attributes: [
        "idWisata",
        "namaWisata",
        "jenisWisata",
        "deskripsiWisata",
        "hargaWisata",
        "fotoWisata",
        "statusKetersediaan",
        "jumlahKetersediaan"
      ],
      order: [["idWisata", "ASC"]],
    });

    if (!wisata || wisata.length === 0) {
      return res.status(404).json({ msg: "No wisata found" });
    }

    // Periksa query param wrapped
    if (req.query.wrapped === 'true') {
      return res.json({ success: true, data: wisata });
    }

    // Default: kirim array langsung (kompatibel dengan kode lama)
    return res.json(wisata);

  } catch (error) {
    console.error("Error fetching wisata:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};



// Mendapatkan wisata berdasarkan ID
export const getWisataById = async (req, res) => {
  const { id } = req.params;
  try {
    const wisata = await Wisata.findByPk(id);
    if (!wisata) {
      return res.status(404).json({ msg: "Wisata not found" });
    }
    res.json(wisata);
  } catch (error) {
    console.error("Error fetching wisata:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};

// Mencari wisata berdasarkan nama
export const searchWisata = async (req, res) => {
    const { q } = req.query;
    try {
      const wisata = await Wisata.findAll({
        where: q
          ? { namaWisata: { [Op.like]: `%${q}%` } }
          : {},
      });
      if (wisata.length === 0) {
        return res.status(404).json({ msg: "No wisata found" });
      }
      res.json(wisata);
    } catch (error) {
      console.error("Error searching wisata:", error);
      res.status(500).json({ msg: "Server error occurred" });
    }
  };




// Mengupdate wisata berdasarkan ID
export const updateWisata = async (req, res) => {
  upload.single("fotoWisata")(req, res, async (err) => {
    if (err) {
      return res.status(500).json({ msg: "Gagal mengunggah gambar", error: err.message });
    }

    const { id } = req.params;
    const { namaWisata, jenisWisata, deskripsiWisata, hargaWisata, statusKetersediaan, jumlahKetersediaan } = req.body;
    const fotoWisata = req.file ? `/uploads/${req.file.filename}` : undefined; // Ambil path foto jika ada unggahan baru

    try {
      const wisata = await Wisata.findByPk(id);
      if (!wisata) {
        return res.status(404).json({ msg: "Wisata tidak ditemukan" });
      }

      await wisata.update({
        namaWisata,
        jenisWisata,
        deskripsiWisata,
        hargaWisata,
        fotoWisata: fotoWisata || wisata.fotoWisata, // Pakai foto lama jika tidak ada unggahan baru
        statusKetersediaan,
        jumlahKetersediaan,
      });

      res.json({ msg: "Wisata berhasil diperbarui" });
    } catch (error) {
      console.error("Error saat memperbarui wisata:", error);
      res.status(500).json({ msg: "Terjadi kesalahan pada server" });
    }
  });
};

// Menghapus wisata berdasarkan ID
export const deleteWisata = async (req, res) => {
  const { id } = req.params;
  try {
    const wisata = await Wisata.findByPk(id);
    if (!wisata) {
      return res.status(404).json({ msg: "Wisata not found" });
    }
    await wisata.destroy();
    res.json({ msg: "Wisata deleted successfully" });
  } catch (error) {
    console.error("Error deleting wisata:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};

// Controller untuk mengupdate stok tiket wisata
export const updateStokTiket = async (req, res) => {
  const { idWisata, jumlahTiket } = req.body;
  
  // Validasi input
  if (!idWisata || !jumlahTiket || isNaN(parseInt(jumlahTiket))) {
    return res.status(400).json({ msg: "ID Wisata dan jumlah tiket harus valid" });
  }

  try {
    // Cari wisata berdasarkan ID
    const wisata = await Wisata.findByPk(idWisata);
    
    if (!wisata) {
      return res.status(404).json({ msg: "Wisata tidak ditemukan" });
    }
    
    // Ambil jumlah ketersediaan saat ini
    const stokSaatIni = parseInt(wisata.jumlahKetersediaan);
    const jumlahDibeli = parseInt(jumlahTiket);
    
    // Hitung stok baru (pastikan tidak menjadi negatif)
    const stokBaru = Math.max(0, stokSaatIni - jumlahDibeli);
    
    // Update status ketersediaan jika stok habis
    const statusBaru = stokBaru > 0 ? 'tersedia' : 'tidak tersedia';
    
    // Update wisata
    await wisata.update({
      jumlahKetersediaan: stokBaru,
      statusKetersediaan: statusBaru
    });
    
    res.json({ 
      msg: "Stok tiket berhasil diperbarui", 
      idWisata: wisata.idWisata,
      namaWisata: wisata.namaWisata,
      stokAwal: stokSaatIni,
      jumlahDibeli: jumlahDibeli,
      stokBaru: stokBaru,
      statusKetersediaan: statusBaru
    });
    
  } catch (error) {
    console.error("Error saat mengupdate stok tiket:", error);
    res.status(500).json({ msg: "Terjadi kesalahan pada server" });
  }
};