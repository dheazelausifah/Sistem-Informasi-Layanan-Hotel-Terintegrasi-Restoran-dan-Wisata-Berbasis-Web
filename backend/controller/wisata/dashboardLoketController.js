// controllers/statistikController.js
import Pembayaran from "../../models/umum/pembayaranModel.js";
import PesananWisata from "../../models/wisata/pesananWisataModel.js";
import DetailPembayaran from "../../models/umum/detailPembayaranModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import Petugas from "../../models/umum/petugasModel.js";
import DetailPesananWisata from "../../models/wisata/detailPesananWisataModel.js";
import Wisata from "../../models/wisata/wisataModel.js";
import { Op } from "sequelize";

// Helper function untuk mendapatkan tanggal hari ini dalam timezone Jakarta
const getTodayInJakarta = () => {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
};

// Jumlah pengunjung loket HARI INI
export const getJumlahPengunjungLoket = async (req, res) => {
  try {
    const today = getTodayInJakarta();
    
    const result = await Pembayaran.findAll({
      where: {
        statusPembayaran: "selesai",
        idPesananWisata: {
          [Op.ne]: null, // hanya data yang berkaitan dengan wisata
        },
      },
      include: [
        {
          model: PesananWisata,
          as: "pesananWisata",
          where: {
            jenisPesanan: "loket",
            tanggalPesan: today, // Filter berdasarkan tanggal hari ini
          },
          attributes: ["totalTiketKeseluruhan"],
        },
      ],
    });

    // Jumlahkan totalTiketKeseluruhan
    const totalPengunjung = result.reduce((total, item) => {
      return total + (item.pesananWisata?.totalTiketKeseluruhan || 0);
    }, 0);

    res.json({ jumlahPengunjung: totalPengunjung });
  } catch (error) {
    console.error("Gagal mengambil jumlah pengunjung:", error);
    res.status(500).json({ message: "Gagal mengambil data jumlah pengunjung" });
  }
};

// Jumlah Pesanan Wisata dengan statusPembayaran = 'selesai' HARI INI
export const getJumlahPesananWisataSelesai = async (req, res) => {
  try {
    const today = getTodayInJakarta();
    
    const result = await PesananWisata.findAll({
      where: {
        tanggalPesan: today, // Filter berdasarkan tanggal hari ini
      },
      include: [
        {
          model: Pembayaran,
          as: "pembayarans",
          where: {
            statusPembayaran: "selesai",
            idPesananWisata: {
              [Op.ne]: null,
            },
          },
          attributes: ["idPembayaran"], // cukup ID
          required: true, // Inner join - hanya pesanan yang ada pembayaran selesai
        },
      ],
      attributes: ["idPesananWisata"], // cukup ID pesanan
    });

    res.json({ jumlahPesananWisata: result.length });
  } catch (error) {
    console.error("Gagal mengambil jumlah pesanan wisata:", error);
    res.status(500).json({ message: "Gagal mengambil data pesanan wisata" });
  }
};

// Fungsi untuk menghitung pendapatan harian dari pesanan wisata
export const getPendapatanHarianWisata = async (req, res) => {
  try {
    const today = getTodayInJakarta();

    const result = await Pembayaran.findAll({
      where: {
        statusPembayaran: "selesai",
        idPesananWisata: {
          [Op.ne]: null,
        },
      },
      include: [
        {
          model: PesananWisata,
          as: "pesananWisata",
          where: {
            tanggalPesan: today,
          },
          attributes: ["totalBayar"],
        },
      ],
    });

    // Jumlahkan totalBayar dari pesananWisata yang valid
    const totalPendapatan = result.reduce((total, item) => {
      return total + parseFloat(item.pesananWisata?.totalBayar || 0);
    }, 0);

    res.json({ pendapatanHariIni: totalPendapatan });
  } catch (error) {
    console.error("Gagal mengambil pendapatan harian:", error);
    res.status(500).json({ message: "Gagal mengambil data pendapatan" });
  }
};

export const getPesananBaruWisataHariIni = async (req, res) => {
  try {
    const today = getTodayInJakarta();

    const data = await PesananWisata.findAll({
      attributes: [
        'idPesananWisata',
        'tanggalKunjungan',
      ],
      where: {
        tanggalPesan: today,
      },
      include: [
        {
          model: Pelanggan,
          as: 'pelanggan',
          attributes: ['namaPelanggan']
        },
        {
          model: DetailPesananWisata,
          as: 'detailPesanan',
          attributes: ['jumlahTiket'],
          include: [
            {
              model: Wisata,
              as: 'wisata',
              attributes: ['namaWisata']
            }
          ]
        },
        {
          model: Pembayaran,
          as: 'pembayarans',
          attributes: ['statusPembayaran'],
          where: {
            statusPembayaran: 'selesai'
          },
          include: [
            {
              model: DetailPembayaran,
              as: 'detailPembayaran',
              attributes: ['statusBayar']
            }
          ]
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.status(200).json(data);
  } catch (error) {
    console.error("Gagal mengambil pesanan wisata hari ini:", error);
    res.status(500).json({ message: "Gagal mengambil pesanan wisata hari ini" });
  }
};