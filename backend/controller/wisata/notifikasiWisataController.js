import PesananWisata from "../../models/wisata/pesananWisataModel.js";
import DetailPesananWisata from "../../models/wisata/detailPesananWisataModel.js";
import Pembayaran from "../../models/umum/pembayaranModel.js";
import DetailPembayaran from "../../models/umum/detailPembayaranModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import Wisata from "../../models/wisata/wisataModel.js";
import Petugas from "../../models/umum/petugasModel.js";

// Get notifications for hotel and reservasi with payment status
export const getHotelAndReservasiNotifications = async (req, res) => {
  try {
    // Get filter parameters from query (optional)
    const { statusPembayaran } = req.query;
    
    // Build where clause for jenisPesanan (always filter by hotel and reservasi)
    const whereClause = {
      jenisPesanan: ['hotel', 'reservasi']
    };
    
    // Find all pesanan with jenisPesanan hotel and reservasi
    const pesananList = await PesananWisata.findAll({
      where: whereClause,
      include: [
        {
          model: Pelanggan,
          as: "pelanggan",
          attributes: ['idPelanggan', 'namaPelanggan']
        },
        {
          model: Petugas,
          as: "petugas",
          attributes: ['idPetugas', 'namaPetugas']
        },
        {
          model: DetailPesananWisata,
          as: "detailPesanan",
          include: [
            {
              model: Wisata,
              as: "wisata",
              attributes: ['idWisata', 'namaWisata', 'deskripsiWisata']
            }
          ]
        },
        {
          model: Pembayaran,
          as: "pembayarans", // Menggunakan huruf kecil sesuai definisi model
          where: statusPembayaran ? { statusPembayaran } : undefined,
          required: false, // Penting: jangan jadikan required agar data pesanan tetap muncul meskipun belum ada pembayaran
          include: [
            {
              model: DetailPembayaran,
              as: "detailPembayaran",
              attributes: ['idDetailPembayaran', 'metodePembayaran', 'nominalBayar', 'statusBayar']
            }
          ]
        }
      ],
      order: [['tanggalPesan', 'DESC']]
    });
    
    // Format the data for notifications
    const notifikasi = pesananList.map(pesanan => {
      const pesananData = pesanan.toJSON();
      
      // Get payment status
      let statusPembayaran = "pending";
      if (pesananData.pembayarans && pesananData.pembayarans.length > 0) {
        statusPembayaran = pesananData.pembayarans[0].statusPembayaran;
      }
      
      // Get details from detail pesanan
      let detailWisata = [];
      if (pesananData.detailPesanan && pesananData.detailPesanan.length > 0) {
        detailWisata = pesananData.detailPesanan.map(detail => ({
          idDetailPesanan: detail.idDetailPesanan,
          idWisata: detail.idWisata,
          namaWisata: detail.wisata?.namaWisata || 'Unknown',
          jumlahTiket: detail.jumlahTiket,
          hargaPertiket: detail.hargaPertiket,
          subtotalBayar: detail.subtotalBayar,
          status: detail.status
        }));
      }
      
      // Format the notification object
      return {
        id: pesananData.idPesananWisata,
        title: `Pesanan ${pesananData.jenisPesanan} #${pesananData.idPesananWisata}`,
        refId: pesananData.idPesananWisata,
        idPesananWisata: pesananData.idPesananWisata,
        tanggalPemesanan: pesananData.tanggalPesan,
        tanggalKunjungan: pesananData.tanggalKunjungan,
        waktuKunjungan: {
          mulai: pesananData.jamMulaiKunjungan,
          selesai: pesananData.jamSelesaiKunjungan
        },
        namaPelanggan: pesananData.pelanggan?.namaPelanggan || 'Unknown',
        jenisPesanan: pesananData.jenisPesanan,
        status: statusPembayaran,
        petugas: pesananData.petugas?.namaPetugas || 'Unknown',
        totalTiket: pesananData.totalTiketKeseluruhan,
        totalBayar: pesananData.totalBayar,
        detailPesanan: detailWisata,
        pembayaran: pesananData.pembayarans?.map(pembayaran => ({
          idPembayaran: pembayaran.idPembayaran,
          tanggalPembayaran: pembayaran.tanggalPembayaran,
          jenisPembayaran: pembayaran.jenisPembayaran,
          totalTagihan: pembayaran.totalTagihan,
          statusPembayaran: pembayaran.statusPembayaran,
          sisaBayar: pembayaran.sisaBayar,
          detailPembayaran: pembayaran.detailPembayaran?.map(detail => ({
            idDetailPembayaran: detail.idDetailPembayaran,
            metodePembayaran: detail.metodePembayaran,
            nominalBayar: detail.nominalBayar,
            statusBayar: detail.statusBayar
          })) || []
        })) || []
      };
    });
    
    res.json(notifikasi);
  } catch (error) {
    console.error("Error in getHotelAndReservasiNotifications:", error);
    res.status(500).json({ msg: error.message });
  }
};