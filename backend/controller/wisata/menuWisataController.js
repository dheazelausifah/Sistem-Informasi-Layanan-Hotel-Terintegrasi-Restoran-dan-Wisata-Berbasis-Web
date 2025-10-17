import Wisata from "../../models/wisata/wisataModel.js";

// Mendapatkan semua wisata
export const getWisataLoket = async (req, res) => {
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
  
      res.json(wisata);
    } catch (error) {
      console.error("Error fetching wisata:", error);
      res.status(500).json({ msg: "Server error occurred" });
    }
  };
  