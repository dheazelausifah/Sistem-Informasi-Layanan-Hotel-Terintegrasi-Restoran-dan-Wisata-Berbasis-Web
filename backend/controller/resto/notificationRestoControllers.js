import { Op } from "sequelize";
import PesananResto from "../../models/resto/pesananRestoModel.js";
import DetailPesananResto from "../../models/resto/detailPesananRestoModel.js";
import Pembayaran from "../../models/umum/pembayaranModel.js";
import DetailPembayaran from "../../models/umum/detailPembayaranModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import Petugas from "../../models/umum/petugasModel.js";
import Meja from "../../models/resto/mejaModel.js";
import Menu from "../../models/resto/menuModel.js";
import { sendNotificationToResto } from "./sseDapurController.js";
// import { broadcastNotifPeringatanPesanan } from "./sseKasirController.js";


// Get notifications untuk polling
export const getNotificationsAllLayanan = async (req, res) => {
  try {
    const pesananBaru = await PesananResto.findAll({
      where: {
        statusPesananResto: 'menunggu konfirmasi',
        jenisPesanan: {
          [Op.in]: [
            'layanan wisata (Take away)',
            'layanan wisata (Dine in)',
            'layanan hotel (Room service)',
            'layanan hotel (Dine in)'
          ]
        }
      },
      include: [
        { model: Pelanggan, as: "pelanggan" },
        { model: Meja, as: "meja" },
        {
          model: Pembayaran,
          where: {
            jenisTransaksi: "resto",
            statusPembayaran: "selesai" // ✅ Tambahan penting
          },
          required: true, // ✅ Pastikan hanya ambil pesanan yang sudah dibayar
          include: [
            {
              model: DetailPembayaran,
              as: "detailPembayaran",
              attributes: ["nominalBayar"]
            }
          ]
        },
        {
          model: DetailPesananResto,
          as: "detailPesananResto",
          include: [
            { model: Menu, as: "menu" }
          ]
        }
      ],
      order: [["tanggalPesanResto", "DESC"]],
      limit: 10
    });

    const notifikasi = pesananBaru.map((pesanan) => {
      const pembayaran = pesanan.pembayarans?.[0];
      const detailBayar = pembayaran?.detailPembayaran?.[0];

      return {
        id: pesanan.idPesananResto,
        type: 'new_order',
        title: 'Pesanan Baru',
        message: `Pesanan baru dari ${pesanan.pelanggan?.namaPelanggan || 'Customer'}`,
        timestamp: pesanan.tanggalPesanResto,
        data: {
          idPesanan: pesanan.idPesananResto,
          namaPelanggan: pesanan.pelanggan?.namaPelanggan || "-",
          jenisPesanan: pesanan.jenisPesanan,
          noMeja: pesanan.meja?.nomorMeja || "-",
          qty: pesanan.jumlahPesan,
          total: pesanan.totalBayar,
          statusPembayaran: pembayaran?.statusPembayaran || "pending",
          nominalBayar: parseFloat(detailBayar?.nominalBayar || 0),
          items: pesanan.detailPesananResto?.map(detail => ({
            namaMenu: detail.menu?.namaMenu || "-",
            qty: detail.qtyPesan,
            harga: detail.hargaTotal
          })) || []
        }
      };
    });

    res.json({
      success: true,
      data: notifikasi,
      count: notifikasi.length
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Gagal mengambil notifikasi",
      error: error.message
    });
  }
};
// Konfirmasi pesanan
export const confirmOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { statusPesananResto = 'dijadwalkan' } = req.body;

    // Cari pesanan
    const pesanan = await PesananResto.findByPk(orderId);
    
    if (!pesanan) {
      return res.status(404).json({
        success: false,
        message: "Pesanan tidak ditemukan"
      });
    }

    // Update status pesanan
    await pesanan.update({
      statusPesananResto: statusPesananResto,
      tanggalKonfirmasi: new Date()
    });

    // Ambil data pesanan yang sudah diupdate
    const pesananUpdated = await PesananResto.findByPk(orderId, {
      include: [
        { model: Pelanggan, as: "pelanggan" },
        { model: Meja, as: "meja" },
        {
          model: DetailPesananResto,
          as: "detailPesananResto",
          include: [
            { model: Menu, as: "menu" }
          ]
        }
      ]
    });

     sendNotificationToResto({
          idPesanan: pesananUpdated.idPesananResto,
          status: statusPesananResto,
          namaPelanggan: pesananUpdated.pelanggan?.namaPelanggan || "-",
          noMeja: pesananUpdated.meja?.nomorMeja || "-",
          jumlahItem: pesananUpdated.detailPesananResto?.length || 0,
          keterangan: "Ada pesanan baru masuk dapur"
        });

    res.json({
      success: true,
      message: "Pesanan berhasil dikonfirmasi",
      data: {
        idPesanan: pesananUpdated.idPesananResto,
        statusPesananResto: pesananUpdated.statusPesananResto,
        tanggalKonfirmasi: pesananUpdated.tanggalKonfirmasi,
        namaPelanggan: pesananUpdated.pelanggan?.namaPelanggan,
        noMeja: pesananUpdated.meja?.nomorMeja
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Gagal mengkonfirmasi pesanan",
      error: error.message
    });
  }
};

// Get detail pesanan
export const getOrderDetailNotif = async (req, res) => {
  try {
    const { orderId } = req.params;

    console.log('🔍 Fetching order detail for ID:', orderId);

    const pesanan = await PesananResto.findByPk(orderId, {
      include: [
        { 
          model: Pelanggan, 
          as: "pelanggan",
          required: false
        },
        { 
          model: Meja, 
          as: "meja",
          required: false
        },
        {
          model: Pembayaran,
          as: "pembayarans",
          where: {
            jenisTransaksi: {
              [Op.in]: ["resto", "layanan tambahan"]
            }
          },
          required: false,
          attributes: ["idPembayaran", "statusPembayaran"],
          include: [
            {
              model: DetailPembayaran,
              as: "detailPembayaran",
              required: false,
              attributes: ["nominalBayar", "metodePembayaran"]
            }
          ]
        },
        {
          model: DetailPesananResto,
          as: "detailPesananResto",
          required: false,
          attributes: ["jumlahItemPesan","subtotalBayar"],
          include: [
            { 
              model: Menu, 
              as: "menu",
              required: false,
              attributes: ["namaMenu", "hargaMenu", "kategoriMenu" ]
            }
          ]
        }
      ]
    });

    if (!pesanan) {
      return res.status(404).json({
        success: false,
        message: "Pesanan tidak ditemukan"
      });
    }

    let pembayaran = pesanan.pembayarans?.[0] || null;
    let detailBayar = pembayaran?.detailPembayaran?.[0] || null;

    if (!pembayaran) {
      // Fallback ke query terpisah jika include gagal
      const pembayaranSeparate = await Pembayaran.findOne({
        where: { 
          idPesananResto: orderId,
          jenisTransaksi: "resto"
        },
        attributes: ["idPembayaran", "statusPembayaran"],
        include: [
          {
            model: DetailPembayaran,
            as: "detailPembayaran",
            required: false,
            attributes: ["nominalBayar", "metodePembayaran"]
          }
        ]
      });

      if (pembayaranSeparate) {
        pembayaran = pembayaranSeparate;
        detailBayar = pembayaranSeparate.detailPembayaran?.[0] || null;
      }
    }

    const detailPesanan = {
      idPesanan: pesanan.idPesananResto,
      tanggalPesanan: pesanan.tanggalPesanResto,
      tanggalKehadiran: pesanan.tanggalKehadiran,
      statusPesananResto: pesanan.statusPesananResto,
      pelanggan: {
        nama: pesanan.pelanggan?.namaPelanggan || "-",
        telepon: pesanan.pelanggan?.teleponPelanggan || "-"
      },
      meja: {
        nomor: pesanan.meja?.nomorMeja || "-"
      },
      jenisPesanan: pesanan.jenisPesanan,
      totalQty: pesanan.jumlahPesan,
      totalBayar: pesanan.totalBayar,
      pembayaran: {
        status: pembayaran?.statusPembayaran || "pending",
        nominal: parseFloat(detailBayar?.nominalBayar || 0),
        metode: detailBayar?.metodePembayaran || "-"
      },
      items: pesanan.detailPesananResto?.map(detail => ({
        namaMenu: detail.menu?.namaMenu || "-",
        kategori: detail.menu?.kategoriMenu || "-",
        hargaSatuan: detail.menu?.hargaMenu || 0,
        qty: detail.qtyPesan,
        subtotal: detail.subtotalBayar,
        jumlahItemPesan: detail.jumlahItemPesan,
        statusMakanan: detail.statusMakanan,
        catatanPesanan: detail.catatanPesanan || "-"
      })) || []
    };

    res.json({
      success: true,
      data: detailPesanan
    });
  } catch (error) {
    console.error('❌ Error in getOrderDetailNotif:', error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil detail pesanan",
      error: error.message
    });
  }
};



// Fungsi scheduler peringatan pesanan
export function startSchedulerPeringatanPesanan() {
  setInterval(async () => {
    try {
      const now = new Date();
      const satuJamDepan = new Date(now.getTime() + 60 * 60 * 1000);
      const tigaJamDepan = new Date(now.getTime() + 3 * 60 * 60 * 1000);
      
      // Cari pesanan yang akan datang sekitar +/-1 menit dari 1 jam dan 3 jam ke depan
      const pesananPeringatanTerjadwal = await PesananResto.findAll({
        where: {
          statusPesananResto: 'dijadwalkan',
          jenisPesanan: { [Op.in]: ['prasmanan', 'layanan wisata (Take away)','layanan wisata (Dine in)', 'layanan hotel (Room service)', 'layanan hotel (Dine in)'] },
          tanggalKehadiran: {
            [Op.or]: [
              { [Op.between]: [new Date(satuJamDepan.getTime() - 60000), new Date(satuJamDepan.getTime() + 60000)] },
              { [Op.between]: [new Date(tigaJamDepan.getTime() - 60000), new Date(tigaJamDepan.getTime() + 60000)] }
            ]
          }
        }
      });

      // TAMBAHAN: Cari pesanan yang tanggal kehadirannya kurang dari 1 jam dari sekarang
      const pesananUrgent = await PesananResto.findAll({
        where: {
          statusPesananResto: 'dijadwalkan',
          jenisPesanan: { [Op.in]: ['prasmanan', 'layanan wisata (Take away)','layanan wisata (Dine in)', 'layanan hotel (Room service)', 'layanan hotel (Dine in)'] },
          tanggalKehadiran: {
            [Op.and]: [
              { [Op.gte]: now }, // Tanggal kehadiran masih di masa depan (belum lewat)
              { [Op.lt]: satuJamDepan } // Tanggal kehadiran kurang dari 1 jam dari sekarang
            ]
          }
        }
      });

      // Kirim notifikasi untuk pesanan terjadwal (1 jam dan 3 jam)
      pesananPeringatanTerjadwal.forEach(pesanan => {
        const waktuSisa = new Date(pesanan.tanggalKehadiran) - now;
        const jamSisa = Math.round(waktuSisa / (60 * 60 * 1000));
        
        broadcastNotifPeringatanPesanan({
          idPesanan: pesanan.idPesananResto,
          jenisPesanan: pesanan.jenisPesanan,
          tanggalKehadiran: pesanan.tanggalKehadiran,
          pesan: `Pesanan ${pesanan.jenisPesanan} akan dimulai dalam ${jamSisa} jam.`,
        });
      });

      // Kirim notifikasi untuk pesanan urgent (kurang dari 1 jam)
      pesananUrgent.forEach(pesanan => {
        const waktuSisa = new Date(pesanan.tanggalKehadiran) - now;
        const menitSisa = Math.round(waktuSisa / (60 * 1000));
        
        broadcastNotifPeringatanPesanan({
          idPesanan: pesanan.idPesananResto,
          jenisPesanan: pesanan.jenisPesanan,
          tanggalKehadiran: pesanan.tanggalKehadiran,
          pesan: `🚨 URGENT: Pesanan ${pesanan.jenisPesanan} akan dimulai dalam ${menitSisa} menit!`,
        });
      });

      // Log untuk debugging
      if (pesananPeringatanTerjadwal.length > 0 || pesananUrgent.length > 0) {
        console.log(`Peringatan dikirim: ${pesananPeringatanTerjadwal.length} terjadwal, ${pesananUrgent.length} urgent`);
      }

    } catch (err) {
      console.error("Error scheduler notifikasi peringatan pesanan:", err);
    }
  }, 60 * 1000); // tiap 1 menit
};
