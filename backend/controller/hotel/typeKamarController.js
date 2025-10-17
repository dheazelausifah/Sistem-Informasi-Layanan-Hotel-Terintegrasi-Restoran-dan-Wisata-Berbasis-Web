import multer from "multer";
import path from "path";
import fs from "fs";
import TypeKamar from "../../models/hotel/typeKamarModel.js";
import Kamar from "../../models/hotel/kamarModel.js"; 

// Pastikan folder uploads ada
const uploadDir = "./uploads";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Konfigurasi multer untuk menyimpan file
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({ storage }).single("imageTypeKamar");

// **1. CREATE TYPE KAMAR**
export const createTypeKamar = async (req, res) => {
  upload(req, res, async (err) => {
    if (err) return res.status(500).json({ msg: "Gagal mengunggah gambar", error: err.message });

    const { idTypeKamar, namaTypeKamar, fasilitasKamar, kapasitasKamar, hargaKamar,  jumlahKamarTersedia, } = req.body;

    if (!idTypeKamar || !namaTypeKamar || !fasilitasKamar || !kapasitasKamar || !hargaKamar || !jumlahKamarTersedia) {
      return res.status(400).json({ msg: "Semua field harus diisi" });
    }

    const parsedKapasitasKamar = parseInt(kapasitasKamar);
    const parsedHargaKamar = parseFloat(hargaKamar);
    const parsedjumlahKamarTersedia = parseInt(jumlahKamarTersedia);

    if (isNaN(parsedKapasitasKamar) || parsedKapasitasKamar <= 0) {
      return res.status(400).json({ msg: "Kapasitas kamar harus berupa angka yang valid" });
    }

    if (isNaN(parsedHargaKamar) || parsedHargaKamar <= 0) {
      return res.status(400).json({ msg: "Harga kamar harus berupa angka yang valid" });
    }

    const imageTypeKamar = req.file ? `/uploads/${req.file.filename}` : null;

    try {
      const newTypeKamar = await TypeKamar.create({
        idTypeKamar,
        namaTypeKamar,
        fasilitasKamar,
        kapasitasKamar: parsedKapasitasKamar,
        hargaKamar: parsedHargaKamar,
        jumlahKamarTersedia: parsedjumlahKamarTersedia,
        imageTypeKamar,
      });

      res.status(201).json({ msg: "Tipe kamar berhasil dibuat", newTypeKamar });
    } catch (error) {
      console.error("Error saat menambahkan tipe kamar:", error);
      res.status(500).json({ msg: "Terjadi kesalahan pada server" });
    }
  });
};



// **2. GET ALL TYPE KAMAR**
export const getAllTypeKamar = async (req, res) => {
  try {
    const typeKamar = await TypeKamar.findAll();

    // Pastikan hargaKamar dikonversi ke float dan kapasitasKamar ditambahkan 'orang' sebelum dikirim ke frontend
    const formattedTypeKamar = typeKamar.map((room) => ({
      ...room.toJSON(),
      hargaKamar: parseFloat(room.hargaKamar),
      kapasitasKamar: room.kapasitasKamar + " orang", // Menambahkan kata 'orang'
    }));

    console.log("Data tipe kamar dari database:", formattedTypeKamar);
    res.json(formattedTypeKamar);
  } catch (error) {
    console.error("Error fetching type kamar:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};




// **3. GET TYPE KAMAR BY ID**
export const getTypeKamarById = async (req, res) => {
  try {
    const typeKamar = await TypeKamar.findByPk(req.params.id);
    if (!typeKamar) return res.status(404).json({ msg: "Type kamar tidak ditemukan" });

    // Konversi hargaKamar ke float sebelum mengirim respons
    res.json({ ...typeKamar.toJSON(), hargaKamar: parseFloat(typeKamar.hargaKamar) });
  } catch (error) {
    console.error("Error fetching type kamar:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};


// **4. UPDATE TYPE KAMAR (PAKE MULTER)**
export const updateTypeKamar = async (req, res) => {
  upload(req, res, async (err) => {
    if (err) return res.status(500).json({ msg: "Gagal mengunggah gambar", error: err.message });

    const { namaTypeKamar, fasilitasKamar, kapasitasKamar, hargaKamar } = req.body;

    try {
      const typeKamar = await TypeKamar.findByPk(req.params.id);
      if (!typeKamar) {
        return res.status(404).json({ msg: "Type kamar tidak ditemukan" });
      }

      let imageTypeKamar = typeKamar.imageTypeKamar;
      if (req.file) {
        if (imageTypeKamar && fs.existsSync("." + imageTypeKamar)) {
          fs.unlinkSync("." + imageTypeKamar);
        }
        imageTypeKamar = `/uploads/${req.file.filename}`;
      }

      const parsedKapasitasKamar = parseInt(kapasitasKamar);
      const parsedHargaKamar = parseFloat(hargaKamar);

      if (isNaN(parsedKapasitasKamar) || parsedKapasitasKamar <= 0) {
        return res.status(400).json({ msg: "Kapasitas kamar harus berupa angka yang valid" });
      }

      if (isNaN(parsedHargaKamar) || parsedHargaKamar <= 0) {
        return res.status(400).json({ msg: "Harga kamar harus berupa angka yang valid" });
      }

      await typeKamar.update({
        namaTypeKamar,
        fasilitasKamar,
        kapasitasKamar: parsedKapasitasKamar,
        hargaKamar: parsedHargaKamar,
        imageTypeKamar,
      });

      res.json({ msg: "Type kamar berhasil diperbarui" });
    } catch (error) {
      console.error("Error updating type kamar:", error);
      res.status(500).json({ msg: "Terjadi kesalahan pada server" });
    }
  });
};




// **5. DELETE TYPE KAMAR (FIX BUG HAPUS GAMBAR)**
export const deleteTypeKamar = async (req, res) => {
  try {
    const { id } = req.params;

    // Cek apakah typeKamar ada
    const typeKamar = await TypeKamar.findByPk(id);
    if (!typeKamar) {
      return res.status(404).json({ msg: "Type kamar tidak ditemukan" });
    }

    // Hapus semua kamar yang masih menggunakan idTypeKamar
    await Kamar.destroy({ where: { idTypeKamar: id } });

    // Hapus gambar jika ada
    if (typeKamar.imageTypeKamar) {
      const imagePath = path.join(process.cwd(), typeKamar.imageTypeKamar);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
        console.log(`Gambar ${imagePath} berhasil dihapus`);
      }
    }

    // Hapus typeKamar setelah semua kamar terkait dihapus
    await typeKamar.destroy();

    res.json({ msg: "Type kamar berhasil dihapus beserta kamar terkait" });
  } catch (error) {
    console.error("Error deleting type kamar:", error);
    res.status(500).json({ msg: "Terjadi kesalahan pada server" });
  }
};
