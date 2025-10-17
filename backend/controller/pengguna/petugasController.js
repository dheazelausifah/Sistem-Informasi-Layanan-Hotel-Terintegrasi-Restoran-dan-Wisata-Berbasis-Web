import Petugas from "../../models/umum/petugasModel.js";
import HakAkses from "../../models/umum/hakAksesModel.js";
import bcrypt from "bcrypt";
import { Sequelize } from "sequelize";

export const getAllPetugasResto = async (req, res) => {
  try {
    const petugasResto = await Petugas.findAll({
      where: { jenisPetugas: "resto" }, // Filter hanya untuk jenisPetugas = "resto"
      include: [{ model: HakAkses, as: "hakAkses", attributes: ["role"] }],
    });

    res.json(petugasResto);
  } catch (error) {
    console.error("Error fetching petugas resto:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
}

export const getAllPetugasHotel = async (req, res) => {
  try {
    const petugasHotel = await Petugas.findAll({
      where: { jenisPetugas: "hotel" }, // Filter hanya untuk jenisPetugas = "hotel"
      include: [{ model: HakAkses, as: "hakAkses", attributes: ["role"] }],
    });

    res.json(petugasHotel);
  } catch (error) {
    console.error("Error fetching petugas hotel:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
}


// Get all petugas
export const getAllPetugas = async (req, res) => {
  try {
    const petugas = await Petugas.findAll({
      include: [{ model: HakAkses, as: "hakAkses", attributes: ["idHakAkses", "role"] }],
    });
    res.json(petugas);
  } catch (error) {
    console.error("Error fetching petugas:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};
export const getAllPetugasWisata = async (req, res) => {
  try {
    const petugasWisata = await Petugas.findAll({
      where: { jenisPetugas: "wisata" },
      include: [{ model: HakAkses, as: "hakAkses", attributes: ["role"] }],
    });
    res.json(petugasWisata);
  } catch (error) {
    console.error("Error fetching petugas:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};
// Get petugas by ID
export const getPetugasById = async (req, res) => {
  try {
    const petugas = await Petugas.findByPk(req.params.id, {
      include: [{ model: HakAkses, as: "hakAkses", attributes: ["idHakAkses", "role"] }],
    });
    if (!petugas) return res.status(404).json({ msg: "Petugas not found" });
    res.json(petugas);
  } catch (error) {
    console.error("Error fetching petugas:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};

// Create new petugas
export const createPetugas = async (req, res) => {
  const { idPetugas, idHakAkses, namaPetugas, nomorTelepon, email, password, jenisPetugas, statusPetugas } = req.body;

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);
  try {
    await Petugas.create({
      idPetugas,
      idHakAkses,
      namaPetugas,
      nomorTelepon,
      email,
      password: hashedPassword,
      jenisPetugas, 
      statusPetugas,// Tidak ada hashing
    });

    res.status(201).json({ msg: "Petugas created successfully" });
  } catch (error) {
    console.error("Error creating petugas:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};

// Update petugas
export const updatePetugas = async (req, res) => {
  const {
    namaPetugas,
    nomorTelepon,
    email,
    password,
    statusPetugas,
    idHakAkses,
  } = req.body;

  try {
    const petugas = await Petugas.findByPk(req.params.id);
    if (!petugas) {
      return res.status(404).json({ msg: "Petugas tidak ditemukan" });
    }


    let hashedPassword = petugas.password; // default: pakai yang lama

    // Jika password baru diisi, maka hash password baru
    if (password && password.trim() !== "") {
      const salt = await bcrypt.genSalt();
      hashedPassword = await bcrypt.hash(password, salt);
    }


    await Petugas.update(
      {
        namaPetugas,
        nomorTelepon,
        email,
        password: hashedPassword,
        statusPetugas,
        idHakAkses,
      },
      {
        where: {
          idPetugas: req.params.id,
        },
      }
    );

    res.json({ msg: "Petugas berhasil diperbarui" });
  } catch (error) {
    console.error("Error updating petugas:", error);
    res.status(500).json({ msg: "Terjadi kesalahan pada server" });
  }
};

// Delete petugas
export const deletePetugas = async (req, res) => {
  try {
    await Petugas.destroy({ where: { idPetugas: req.params.id } });
    res.json({ msg: "Petugas deleted successfully" });
  } catch (error) {
    console.error("Error deleting petugas:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};

// Get all hak akses (untuk dropdown di frontend)
export const getAllHakAkses = async (req, res) => {
  try {
    const hakAkses = await HakAkses.findAll({
      attributes: ["idHakAkses", "role"],
    });
    res.json(hakAkses);
  } catch (error) {
    console.error("Error fetching hak akses:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};
