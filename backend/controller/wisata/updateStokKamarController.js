import TypeKamar from "../../models/hotel/typeKamarModel.js";
import Kamar from "../../models/hotel/kamarModel.js";

export const updateStokKamar = async (req, res) => {
  const { idTypeKamar, jumlahKamar, jumlahKamarTersedia } = req.body;

  // Pilih jumlah kamar yang akan digunakan
  const jumlahKamarToUse = jumlahKamar ?? jumlahKamarTersedia;
  const parsedJumlah = parseInt(jumlahKamarToUse);

  console.log("Data diterima:", {
    idTypeKamar,
    jumlahKamar,
    jumlahKamarTersedia,
    jumlahKamarToUse,
    parsedJumlah,
  });

  // Validasi input
  if (!idTypeKamar || isNaN(parsedJumlah) || parsedJumlah <= 0) {
    return res.status(400).json({
      msg: "ID Type Kamar dan jumlah kamar harus valid dan lebih dari 0",
    });
  }

  try {
    // Ambil data type kamar dari DB
    const typeKamar = await TypeKamar.findByPk(idTypeKamar);

    if (!typeKamar) {
      return res.status(404).json({ msg: "Type kamar tidak ditemukan" });
    }

    // Validasi stok awal
    const stokSaatIni = parseInt(typeKamar.jumlahKamarTersedia ?? 0);
    if (isNaN(stokSaatIni)) {
      return res.status(400).json({
        msg: "Stok saat ini pada database tidak valid atau belum diset.",
      });
    }

    const jumlahDigunakan = parsedJumlah;
    const stokBaru = Math.max(0, stokSaatIni - jumlahDigunakan);

    // Update stok
    await typeKamar.update({ jumlahKamarTersedia: stokBaru });

    // Update status kamar (semua kamar dengan idTypeKamar yang sama)
    const statusBaru = stokBaru > 0 ? "tersedia" : "tidak tersedia";

    const updateStatus = await Kamar.update(
      { statusKamar: statusBaru },
      { where: { idTypeKamar: idTypeKamar } }
    );

    console.log("Stok kamar berhasil diperbarui:", {
      stokAwal: stokSaatIni,
      jumlahDigunakan,
      stokBaru,
      statusKamar: statusBaru,
    });

    return res.json({
      msg: "Stok kamar berhasil diperbarui",
      idTypeKamar: typeKamar.idTypeKamar,
      namaTypeKamar: typeKamar.namaTypeKamar,
      stokAwal: stokSaatIni,
      jumlahDigunakan,
      stokBaru,
      statusKamar: statusBaru,
      updateStatus,
    });
  } catch (error) {
    console.error("Error saat mengupdate stok kamar:", error);
    return res.status(500).json({
      msg: "Terjadi kesalahan pada server",
      error: error.message,
    });
  }
};
