import HakAkses from "../../models/umum/hakAksesModel.js";

// Get all Hak Akses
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

// Get Hak Akses by ID
export const getHakAksesById = async (req, res) => {
  try {
    const hakAkses = await HakAkses.findByPk(req.params.id, {
      attributes: ["idHakAkses", "role"],
    });
    if (!hakAkses) return res.status(404).json({ msg: "Hak akses tidak ditemukan" });
    res.json(hakAkses);
  } catch (error) {
    console.error("Error fetching hak akses:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};

// Create new Hak Akses
export const createHakAkses = async (req, res) => {
  const { idHakAkses, role } = req.body;

  try {
    await HakAkses.create({ idHakAkses, role });
    res.status(201).json({ msg: "Hak akses berhasil ditambahkan" });
  } catch (error) {
    console.error("Error creating hak akses:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};

// Update Hak Akses
export const updateHakAkses = async (req, res) => {
  const { role } = req.body;

  try {
    const hakAkses = await HakAkses.findByPk(req.params.id);
    if (!hakAkses) return res.status(404).json({ msg: "Hak akses tidak ditemukan" });

    await HakAkses.update({ role }, { where: { idHakAkses: req.params.id } });
    res.json({ msg: "Hak akses berhasil diperbarui" });
  } catch (error) {
    console.error("Error updating hak akses:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};

// Delete Hak Akses
export const deleteHakAkses = async (req, res) => {
  try {
    await HakAkses.destroy({ where: { idHakAkses: req.params.id } });
    res.json({ msg: "Hak akses berhasil dihapus" });
  } catch (error) {
    console.error("Error deleting hak akses:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};
