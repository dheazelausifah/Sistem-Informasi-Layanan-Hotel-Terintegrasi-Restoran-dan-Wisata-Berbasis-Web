import Meja from "../../models/resto/mejaModel.js";


// Mendapatkan semua meja
export const getMeja = async (req, res) => {
  try {
    const meja = await Meja.findAll();
    res.json(meja);
  } catch (error) {
    console.error("Error fetching meja:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};

// Mendapatkan meja berdasarkan ID
export const getMejaById = async (req, res) => {
  const { id } = req.params;
  try {
    const meja = await Meja.findByPk(id);
    if (!meja) {
      return res.status(404).json({ msg: "Meja not found" });
    }
    res.json(meja);
  } catch (error) {
    console.error("Error fetching meja:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};

// Menambahkan meja baru
export const createMeja = async (req, res) => {
  const { idMeja, nomorMeja, statusMeja } = req.body;
  try {
    const newMeja = await Meja.create({
      idMeja,
      nomorMeja,
      statusMeja,
    });
    res.status(201).json({ msg: "Meja created successfully", newMeja });
  } catch (error) {
    console.error("Error creating meja:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};

// Mengupdate meja berdasarkan ID
export const updateMeja = async (req, res) => {
  const { id } = req.params;
  const { nomorMeja, statusMeja } = req.body;
  try {
    const meja = await Meja.findByPk(id);
    if (!meja) {
      return res.status(404).json({ msg: "Meja not found" });
    }
    await meja.update({
      nomorMeja,
      statusMeja,
    });
    res.json({ msg: "Meja updated successfully" });
  } catch (error) {
    console.error("Error updating meja:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};

// Menghapus meja berdasarkan ID
export const deleteMeja = async (req, res) => {
  const { id } = req.params;
  try {
    const meja = await Meja.findByPk(id);
    if (!meja) {
      return res.status(404).json({ msg: "Meja not found" });
    }
    await meja.destroy();
    res.json({ msg: "Meja deleted successfully" });
  } catch (error) {
    console.error("Error deleting meja:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};

// Mengupdate meja berdasarkan ID
export const pelayanUpdateMeja = async (req, res) => {
  const { id } = req.params;
  const { statusMeja } = req.body;
  try {
    const meja = await Meja.findByPk(id);
    if (!meja) {
      return res.status(404).json({ msg: "Meja not found" });
    }
    await meja.update({
      statusMeja,
    });
    res.json({ msg: "Meja updated successfully" });
  } catch (error) {
    console.error("Error updating meja:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};

