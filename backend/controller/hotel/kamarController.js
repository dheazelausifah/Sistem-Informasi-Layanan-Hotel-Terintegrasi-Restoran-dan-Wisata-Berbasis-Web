import { Sequelize } from "sequelize";
import Kamar from "../../models/hotel/kamarModel.js";
import TypeKamar from "../../models/hotel/typeKamarModel.js";
import db from "../../config/database.js"; // Import database untuk transaction


export const getAllKamarPelanggan = async (req, res) => {
  try {
    const kamars = await Kamar.findAll({
      include: [{ model: TypeKamar, as: "typeKamar" }],
    });
    res.json(kamars);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// **1. CREATE KAMAR**
export const createKamar = async (req, res) => {
  const transaction = await db.transaction();
  try {
    console.log("📥 Data diterima dari frontend:", req.body);

    let { idTypeKamar, statusKamar, nomorKamar } = req.body;

    // Validasi field yang wajib
    if (!idTypeKamar) {
      throw new Error("Tipe kamar harus diisi");
    }

    // Jika statusKamar dan nomorKamar tidak ada, beri nilai default
    statusKamar = statusKamar || null;
    nomorKamar = nomorKamar || null;

    const typeKamar = await TypeKamar.findByPk(idTypeKamar, { transaction });
    if (!typeKamar) throw new Error("Tipe kamar tidak ditemukan");

// Generate ID Kamar jika idKamar tidak diberikan
let newIdKamar = "KMR001";

const lastKamar = await Kamar.findOne({
  attributes: [[Sequelize.fn("MAX", Sequelize.col("idKamar")), "lastId"]],
  raw: true, // langsung ambil nilai, bukan instance Sequelize
  transaction,
});

if (lastKamar && lastKamar.lastId) {
  const numberPart = lastKamar.lastId.match(/\d+/); // cari angka di string
  const lastNumber = numberPart ? parseInt(numberPart[0], 10) : 0;
  newIdKamar = `KMR${String(lastNumber + 1).padStart(3, "0")}`;
}

    let finalNomorKamar;
    if (nomorKamar) {
      // Jika nomor kamar diinput manual, cek apakah sudah ada
      const existingKamar = await Kamar.findOne({
        where: { nomorKamar: parseInt(nomorKamar) },
        transaction,
      });

      if (existingKamar) {
        throw new Error(`Nomor kamar ${nomorKamar} sudah digunakan`);
      }

      finalNomorKamar = parseInt(nomorKamar);
    } else {
      // Auto generate nomor kamar berdasarkan tipe
      const typePrefix = parseInt(idTypeKamar.replace(/\D/g, "")) || 1;

      const lastNomorKamar = await Kamar.findOne({
        where: {
          idTypeKamar,
          nomorKamar: {
            [Sequelize.Op.between]: [typePrefix * 100, (typePrefix + 1) * 100 - 1],
          },
        },
        order: [["nomorKamar", "DESC"]],
        transaction,
      });

      finalNomorKamar = typePrefix * 100 + 1;
      if (lastNomorKamar) {
        finalNomorKamar = lastNomorKamar.nomorKamar + 1;
      }
    }

    const newKamar = await Kamar.create(
      {
        idKamar: newIdKamar,
        idTypeKamar,
        nomorKamar: finalNomorKamar,
        statusKamar,  // Akan null jika tidak ada input
      },
      { transaction }
    );

    await transaction.commit();
    console.log("✅ Kamar berhasil dibuat:", newKamar);
    res.status(201).json({ msg: "Kamar berhasil dibuat", data: newKamar });
  } catch (error) {
    await transaction.rollback();
    console.error("❌ ERROR SAAT MENAMBAHKAN KAMAR:", error.message);
  res.status(400).json({ msg: error.message, details: error.errors });
  }
};


// **2. GET ALL KAMAR**
export const getAllKamar = async (req, res) => {
  try {
    const rooms = await Kamar.findAll({
      include: [{ model: TypeKamar, as: "typeKamar", attributes: ["idTypeKamar"] }],
    });

    const formattedRooms = rooms.map((room) => ({
      ...room.toJSON(),
    }));

    res.json({ msg: "Data kamar ditemukan", data: formattedRooms });
  } catch (error) {
    res.status(500).json({ msg: "Terjadi kesalahan pada server" });
  }
};

// **3. GET KAMAR BY ID**
export const getKamarById = async (req, res) => {
  try {
    const kamar = await Kamar.findByPk(req.params.id, {
      include: [{ model: TypeKamar, as: "typeKamar", attributes: ["idTypeKamar"] }],
    });

    if (!kamar) return res.status(404).json({ msg: "Kamar tidak ditemukan" });

    res.json({ msg: "Data kamar ditemukan", data: kamar });
  } catch (error) {
    res.status(500).json({ msg: "Terjadi kesalahan pada server" });
  }
};

// **4. UPDATE KAMAR**
export const updateKamar = async (req, res) => {
  const transaction = await db.transaction();
  try {
    const kamar = await Kamar.findByPk(req.params.id, { transaction });
    if (!kamar) throw new Error("Kamar tidak ditemukan");

    const { nomorKamar } = req.body;
    if (nomorKamar && nomorKamar !== kamar.nomorKamar) {
      const existingKamar = await Kamar.findOne({ where: { nomorKamar }, transaction });
      if (existingKamar) throw new Error("Nomor kamar sudah digunakan");
    }

    await kamar.update(req.body, { transaction });
    await transaction.commit();
    res.json({ msg: "Kamar berhasil diperbarui", data: kamar });
  } catch (error) {
    await transaction.rollback();
    console.error("❌ Error updating kamar:", error.message);
    res.status(400).json({ msg: error.message });
  }
};

// **5. DELETE KAMAR**
export const deleteKamar = async (req, res) => {
  try {
    const kamar = await Kamar.findByPk(req.params.id);
    if (!kamar) return res.status(404).json({ msg: "Kamar tidak ditemukan" });

    await kamar.destroy();
    res.json({ msg: "Kamar berhasil dihapus" });
  } catch (error) {
    console.error("❌ Error deleting kamar:", error.message);
    res.status(500).json({ msg: "Terjadi kesalahan pada server" });
  }
};
