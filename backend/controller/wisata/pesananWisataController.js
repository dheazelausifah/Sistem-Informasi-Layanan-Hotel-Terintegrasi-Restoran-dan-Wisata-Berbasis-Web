import PesananWisata from "../../models/wisata/pesananWisataModel.js";
import DetailPesananWisata from "../../models/wisata/detailPesananWisataModel.js";
import Wisata from "../../models/wisata/wisataModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import Petugas from "../../models/umum/petugasModel.js";
import db from "../../config/database.js";

// Generate ID for Pelanggan automatically (PLGxxx)
const generateIdPelanggan = async () => {
  const lastPelanggan = await Pelanggan.findOne({
    order: [['idPelanggan', 'DESC']],
  });
  const lastId = lastPelanggan ? parseInt(lastPelanggan.idPelanggan.substring(3)) : 0;
  const newId = `PLG${(lastId + 1).toString().padStart(3, '0')}`;
  return newId;
};

// Generate ID for Petugas automatically (PTGxxx)
const generateIdPetugas = async () => {
  const lastPetugas = await Petugas.findOne({
    order: [['idPetugas', 'DESC']],
  });
  const lastId = lastPetugas ? parseInt(lastPetugas.idPetugas.substring(3)) : 0;
  const newId = `PTG${(lastId + 1).toString().padStart(3, '0')}`;
  return newId;
};

// Generate unique ID for DetailPesananWisata with index
const generateIdDetailPesanan = (index = 0) => {
  const currentDate = new Date();
  const year = currentDate.getFullYear();
  const month = (currentDate.getMonth() + 1).toString().padStart(2, "0");
  const day = currentDate.getDate().toString().padStart(2, "0");
  const hours = currentDate.getHours().toString().padStart(2, "0");
  const minutes = currentDate.getMinutes().toString().padStart(2, "0");
  const seconds = currentDate.getSeconds().toString().padStart(2, "0");
  const millis = currentDate.getMilliseconds().toString().padStart(3, "0");

  return `DPWL${year}${month}${day}${hours}${minutes}${seconds}${millis}${index}`;
};

// Create Pesanan Wisata (Order with details)
export const createPesananWisata = async (req, res) => {
  const t = await db.transaction(); // Start transaction

  try {
    const { 
      idPesananWisata,
      idPelanggan,
      idPetugas,
      detailPesanan,
      tanggalPesan,
      tanggalKunjungan,
      jamMulaiKunjungan,
      jamSelesaiKunjungan,
      totalTiketKeseluruhan,
      totalBayar,
      jenisPesanan 
    } = req.body;

    // Generate IDs if not provided
    const pelangganId = idPelanggan || await generateIdPelanggan();
    const petugasId = idPetugas || await generateIdPetugas();

    // Create Pesanan Wisata
    const pesanan = await PesananWisata.create({
      idPesananWisata,
      idPelanggan: pelangganId,
      idPetugas: petugasId,
      tanggalPesan,
      tanggalKunjungan,
      jamMulaiKunjungan,
      jamSelesaiKunjungan,
      totalTiketKeseluruhan,
      totalBayar,
      jenisPesanan,
    }, { transaction: t });

    // Tambah detail pesanan dengan ID unik per item
    for (let i = 0; i < detailPesanan.length; i++) {
      const item = detailPesanan[i];
      const uniqueDetailId = generateIdDetailPesanan(i); // gunakan index untuk pastikan unik

      await DetailPesananWisata.create({
        idDetailPesanan: uniqueDetailId,
        idPesananWisata: pesanan.idPesananWisata,
        idWisata: item.idWisata,
        hargaPertiket: item.hargaPertiket,
        VerifyTiket : item.VerifyTiket,
        jumlahTiket: item.jumlahTiket,
        subtotalBayar: item.subtotalBayar,
      }, { transaction: t });
    }

    await t.commit();
    res.status(201).json({
      msg: "Pesanan Wisata dan Detail Pesanan Wisata berhasil ditambahkan",
      data: { pesanan, detailPesanan },
    });
  } catch (error) {
    await t.rollback();
    console.error(error);
    res.status(500).json({ msg: "Terjadi kesalahan saat membuat pesanan wisata", error });
  }
};



// Mengambil Semua PesananWisata
export const getAllPesananWisata = async (req, res) => {
  try {
    const pesananWisatas = await PesananWisata.findAll({
      include: [
        {
          model: Pelanggan,
          as: "pelanggan",
        },
        {
          model: Petugas,
          as: "petugas",
        },
        {
          model: DetailPesananWisata,
          as: "detailPesanan",
          include: [
            {
              model: Wisata,
              as: "wisata",
            },
          ],
        },
      ],
    });
    res.json(pesananWisatas);
  } catch (error) {
    res.status(500).json({ msg: error.message });
  }
};

// Mengambil PesananWisata Berdasarkan ID
export const getPesananWisataById = async (req, res) => {
  try {
    const pesananWisata = await PesananWisata.findByPk(req.params.id, {
      include: [
        {
          model: Pelanggan,
          as: "pelanggan",
        },
        {
          model: Petugas,
          as: "petugas",
        },
        {
          model: DetailPesananWisata,
          as: "detailPesanan",
          include: [
            {
              model: Wisata,
              as: "wisata",
            },
          ],
        },
      ],
    });

    if (!pesananWisata) {
      return res.status(404).json({ msg: "Pesanan tidak ditemukan" });
    }

    res.json({ msg: "Pesanan ditemukan", data: pesananWisata });
  } catch (error) {
    res.status(500).json({ msg: error.message });
  }
};

// Mengupdate PesananWisata dan DetailPesananWisata
export const updatePesananWisata = async (req, res) => {
  const { idPesananWisata, detailPesanan } = req.body;
  const t = await db.transaction();

  try {
    const pesananWisata = await PesananWisata.findByPk(idPesananWisata);
    if (!pesananWisata) return res.status(404).json({ msg: "Pesanan tidak ditemukan" });

    // Mengupdate PesananWisata
    await pesananWisata.update(req.body, { transaction: t });

    // Hapus DetailPesananWisata lama sebelum menambah yang baru
    await DetailPesananWisata.destroy({ where: { idPesananWisata }, transaction: t });

    // Tambahkan DetailPesananWisata baru
    for (const item of detailPesanan) {
      if (!item.idDetailPesanan) {
        return res.status(400).json({ msg: "Setiap detail pesanan harus memiliki idDetailPesanan" });
      }

      await DetailPesananWisata.create(
        {
          idDetailPesanan: item.idDetailPesanan, // Menggunakan ID dari request
          idPesananWisata,
          idWisata: item.idWisata,
          hargaPertiket: item.hargaPertiket,
          jumlahTiket: item.jumlahTiket,
          subtotalBayar: item.subtotalBayar,
        },
        { transaction: t }
      );
    }

    await t.commit();
    res.json({ msg: "Pesanan Wisata berhasil diperbarui", pesananWisata });
  } catch (error) {
    await t.rollback();
    res.status(500).json({ msg: "Terjadi kesalahan saat mengupdate pesanan", error });
  }
};

// Menghapus PesananWisata dan DetailPesananWisata
export const deletePesananWisata = async (req, res) => {
  const { id } = req.params;

  const t = await db.transaction();

  try {
    const pesananWisata = await PesananWisata.findByPk(id);
    if (!pesananWisata) return res.status(404).json({ msg: "Pesanan tidak ditemukan" });

    // Menghapus DetailPesananWisata terkait
    await DetailPesananWisata.destroy({ where: { idPesananWisata: pesananWisata.idPesananWisata }, transaction: t });

    // Menghapus PesananWisata
    await pesananWisata.destroy({ transaction: t });

    await t.commit();
    res.json({ msg: "Pesanan Wisata berhasil dihapus" });
  } catch (error) {
    await t.rollback();
    res.status(500).json({ msg: "Terjadi kesalahan saat menghapus pesanan" });
  }
};
