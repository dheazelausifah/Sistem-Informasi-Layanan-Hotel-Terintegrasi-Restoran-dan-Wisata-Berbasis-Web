// import Petugas from "../../models/umum/petugasModel.js";
// import HakAkses from "../../models/umum/hakAksesModel.js";
import { Op, Sequelize } from "sequelize";
import PesananResto from "../../models/resto/pesananRestoModel.js";
import DetailPesananResto from "../../models/resto/detailPesananRestoModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import Petugas from "../../models/umum/petugasModel.js";
import HakAkses from "../../models/umum/hakAksesModel.js";
import Meja from "../../models/resto/mejaModel.js";
import Pembayaran from "../../models/umum/pembayaranModel.js";
import DetailPembayaran from "../../models/umum/detailPembayaranModel.js";
import Menu from "../../models/resto/menuModel.js";
import Booking from "../../models/hotel/bookingModel.js";
import DetailBooking from "../../models/hotel/detailBookingModel.js";
import TypeKamar from "../../models/hotel/typeKamarModel.js";
import Kamar from "../../models/hotel/kamarModel.js";
// belum ingin digunakan
// Get all active orders for waitstaff
export const getPelayanDaftarPesanan = async (req, res) => {
  const { tanggalPesanAwal, tanggalPesanAkhir, tanggalKehadiranAwal, tanggalKehadiranAkhir } = req.query;

  const whereClause = {
    statusPesananResto: {
      [Op.in]: ["menunggu", "sedang dibuat","Komplit"]
    }
  };

  if (tanggalPesanAwal && tanggalPesanAkhir) {
    whereClause.tanggalPesanResto = {
      [Op.between]: [new Date(tanggalPesanAwal), new Date(tanggalPesanAkhir)]
    };
  }

  if (tanggalKehadiranAwal && tanggalKehadiranAkhir) {
    whereClause.tanggalKehadiran = {
      [Op.between]: [new Date(tanggalKehadiranAwal), new Date(tanggalKehadiranAkhir)]
    };
  } else {
    const today = new Date();
    const startOfDay = new Date(today.setHours(0, 0, 0, 0));
    const endOfDay = new Date(today.setHours(23, 59, 59, 999));

    whereClause.tanggalKehadiran = {
      [Op.between]: [startOfDay, endOfDay]
    };
  }

  try {
    // Query utama
    const daftarPesanan = await PesananResto.findAll({
      where: whereClause,
      include: [
        { model: Pelanggan, as: "pelanggan" },
        {
          model: Petugas,
          as: "petugas",
          required: false,
          include: {
            model: HakAkses,
            as: "hakAkses",
            required: false
          }
        },
        { model: Meja, as: "meja" },
        {
          model: Pembayaran,
          // PERBAIKAN: Tidak ada filter, tampilkan semua pembayaran yang berelasi
          required: false
        },
        {
          model: DetailPesananResto,
          as: "detailPesananResto",
          include: ["menu"]
        }
      ],
      order: [["tanggalKehadiran", "ASC"]],
    });

    // Ambil semua idBooking yang ada
    const bookingIds = [];
    daftarPesanan.forEach(pesanan => {
      pesanan.pembayarans.forEach(pembayaran => {
        if (pembayaran.idBooking) {
          bookingIds.push(pembayaran.idBooking);
        }
      });
    });

    // Query booking dan kamar secara terpisah jika ada booking
    let bookingData = {};
    if (bookingIds.length > 0) {
      const bookings = await Booking.findAll({
        where: { 
          idBooking: { [Op.in]: bookingIds } 
        },
        include: [
          {
            model: DetailBooking,
            as: "detailBooking",
            required: false,
            include: [
              {
                model: TypeKamar,
                as: "typeKamar",
                attributes: ['idTypeKamar', 'namaTypeKamar'],
                required: false
              }
            ]
          }
        ]
      });

      // Ambil data TypeKamar yang ada untuk query Kamar
      const typeKamarIds = [];
      bookings.forEach(booking => {
        booking.detailBooking?.forEach(detail => {
          if (detail.typeKamar?.idTypeKamar) {
            typeKamarIds.push(detail.typeKamar.idTypeKamar);
          }
        });
      });

      // Query Kamar berdasarkan TypeKamar
      let kamarData = {};
      if (typeKamarIds.length > 0) {
        const kamars = await Kamar.findAll({
          where: {
            idTypeKamar: { [Op.in]: typeKamarIds }
          },
          attributes: ['idTypeKamar', 'nomorKamar'] // FIXED: gunakan nomorKamar
        });

        // Buat mapping kamar berdasarkan idTypeKamar
        kamarData = kamars.reduce((acc, kamar) => {
          if (!acc[kamar.idTypeKamar]) {
            acc[kamar.idTypeKamar] = [];
          }
          acc[kamar.idTypeKamar].push(kamar.nomorKamar); // FIXED: gunakan nomorKamar
          return acc;
        }, {});
      }

      // Buat mapping booking data
      bookingData = bookings.reduce((acc, booking) => {
        const detailBooking = booking.detailBooking?.[0];
        const typeKamar = detailBooking?.typeKamar;
        const kamarNumbers = kamarData[typeKamar?.idTypeKamar] || [];

        acc[booking.idBooking] = {
          namaTypeKamar: typeKamar?.namaTypeKamar || "-",
          nomorKamar: kamarNumbers[0] || "-" // Ambil nomor kamar pertama
        };
        return acc;
      }, {});
    }

    const hasil = daftarPesanan.map((pesanan, index) => {
      const pembayaran = pesanan.pembayarans[0];
      const idBooking = pembayaran?.idBooking;
      
      // Ambil data kamar dari mapping
      const kamarInfo = bookingData[idBooking] || {
        namaTypeKamar: "-",
        nomorKamar: "-"
      };

      const detailMenu = pesanan.detailPesananResto.map(item => ({
        namaMenu: item.menu?.namaMenu || "-",
        jumlahItemPesan: item.jumlahItemPesan,
        hargaPermenu: item.hargaPermenu,
        subtotalBayar: item.subtotalBayar,
        catatanPesanan: item.catatanPesanan,
        statusMakanan: item.statusMakanan
      }));

      return {
        no: index + 1,
        idPesanan: pesanan.idPesananResto,
        tanggalPesan: pesanan.tanggalPesanResto,
        tanggalKehadiran: pesanan.tanggalKehadiran,
        namaPelanggan: pesanan.pelanggan?.namaPelanggan || "-",
        namaPetugas: pesanan.petugas?.namaPetugas || "-",
        jenisPesanan: pesanan.jenisPesanan,
        noMeja: pesanan.meja?.nomorMeja || "-",
        qty: pesanan.jumlahPesan,
        total: pesanan.totalBayar,
        statusPesananResto: pesanan.statusPesananResto,
        statusPembayaran: pembayaran?.statusPembayaran || "pending",
        idBooking: idBooking || null,
        namaTypeKamar: kamarInfo.namaTypeKamar,
        nomorKamar: kamarInfo.nomorKamar,
        detailMenu: detailMenu
      };
    });

    res.json(hasil);
  } catch (error) {
    res.status(500).json({ message: "Gagal mengambil daftar pesanan", error: error.message });
  }
}

// controller get data aal komplit
export const getPelayanDaftarPesananDiantar = async (req, res) => {
  try {
    const today = new Date();
    const startOfDay = new Date(today.setHours(0, 0, 0, 0));
    const endOfDay = new Date(today.setHours(23, 59, 59, 999));

    // Definisi jenis pesanan yang ditampilkan
    const dineInTakeAwayTypes = ['dine in', 'take away'];
    const wisataTypes = ['layanan wisata (take away)', 'layanan wisata (dine in)'];
    const hotelTypes = ['layanan hotel (room service)', 'layanan hotel (dine in)'];
    const prasmanacTypes = ['prasmanan'];

    const daftarPesanan = await PesananResto.findAll({
      where: {
        [Op.or]: [
          {
            // Untuk dine in dan take away, gunakan tanggalPesanResto
            jenisPesanan: { [Op.in]: dineInTakeAwayTypes },
            tanggalPesanResto: {
              [Op.between]: [startOfDay, endOfDay]
            }
          },
          {
            // Untuk prasmanan, layanan wisata, dan layanan hotel, gunakan tanggalKehadiran
            jenisPesanan: { [Op.in]: [...prasmanacTypes, ...wisataTypes, ...hotelTypes] },
            tanggalKehadiran: {
              [Op.between]: [startOfDay, endOfDay]
            }
          }
        ],
        statusPesananResto: "diantar"
      },
      include: [
        { 
          model: Pelanggan, 
          as: "pelanggan",
          attributes: ["namaPelanggan", "nomorTelepon"]
        },
        { 
          model: Meja, 
          as: "meja",
          attributes: ["nomorMeja"]
        },
        {
          model: Petugas,
          as: "petugas",
          required: false,
          attributes: ["namaPetugas"],
          include: {
            model: HakAkses,
            as: "hakAkses",
            required: false,
            attributes: ["role"]
          }
        },
        {
          model: Pembayaran,
          as: "pembayarans",
          where: { 
            jenisTransaksi: { [Op.in]: ["resto", "hotel", "layanan tambahan"] },
            statusPembayaran: { [Op.in]: ["pending", "berjalan", "selesai"] }
          },
          required: false,
          attributes: ["idPembayaran", "tanggalPembayaran", "statusPembayaran", "jenisTransaksi", "idBooking"],
          include: [
            {
              model: DetailPembayaran,
              as: "detailPembayaran",
              required: false,
              where: {
                statusBayar: { [Op.in]: ["belum lunas", "lunas"] }
              },
              attributes: ["metodePembayaran", "nominalBayar", "statusBayar"]
            }
          ]
        },
        {
          model: DetailPesananResto,
          as: "detailPesananResto",
          attributes: [
            "idDetailPesanan", 
            "jumlahItemPesan", 
            "subtotalBayar", 
            "statusMakanan", 
            "catatanPesanan"
          ],
          include: {
            model: Menu,
            as: "menu",
            attributes: ["namaMenu", "kategoriMenu", "hargaMenu", "fotoMenu", "deskripsiMenu"]
          }
        }
      ],
      order: [
        // Prioritas urutan berdasarkan tanggalKehadiran, fallback ke tanggalPesanResto
        [Sequelize.literal('COALESCE(tanggalKehadiran, tanggalPesanResto)'), 'ASC']
      ],
    });

    console.log('Pesanan diantar found:', daftarPesanan.length);

    // Ambil semua idBooking yang ada
    const bookingIds = [];
    daftarPesanan.forEach(pesanan => {
      pesanan.pembayarans.forEach(pembayaran => {
        if (pembayaran.idBooking) {
          bookingIds.push(pembayaran.idBooking);
        }
      });
    });

    // Query booking dan kamar secara terpisah jika ada booking
    let bookingData = {};
    if (bookingIds.length > 0) {
      const bookings = await Booking.findAll({
        where: { 
          idBooking: { [Op.in]: bookingIds } 
        },
        include: [
          {
            model: DetailBooking,
            as: "detailBooking",
            required: false,
            include: [
              {
                model: TypeKamar,
                as: "typeKamar",
                attributes: ['idTypeKamar', 'namaTypeKamar'],
                required: false
              }
            ]
          }
        ]
      });

      // Ambil data TypeKamar yang ada untuk query Kamar
      const typeKamarIds = [];
      bookings.forEach(booking => {
        booking.detailBooking?.forEach(detail => {
          if (detail.typeKamar?.idTypeKamar) {
            typeKamarIds.push(detail.typeKamar.idTypeKamar);
          }
        });
      });

      // Query Kamar berdasarkan TypeKamar
      let kamarData = {};
      if (typeKamarIds.length > 0) {
        const kamars = await Kamar.findAll({
          where: {
            idTypeKamar: { [Op.in]: typeKamarIds }
          },
          attributes: ['idTypeKamar', 'nomorKamar']
        });

        // Buat mapping kamar berdasarkan idTypeKamar
        kamarData = kamars.reduce((acc, kamar) => {
          if (!acc[kamar.idTypeKamar]) {
            acc[kamar.idTypeKamar] = [];
          }
          acc[kamar.idTypeKamar].push(kamar.nomorKamar);
          return acc;
        }, {});
      }

      // Buat mapping booking data
      bookingData = bookings.reduce((acc, booking) => {
        const detailBooking = booking.detailBooking?.[0];
        const typeKamar = detailBooking?.typeKamar;
        const kamarNumbers = kamarData[typeKamar?.idTypeKamar] || [];

        acc[booking.idBooking] = {
          namaTypeKamar: typeKamar?.namaTypeKamar || "-",
          nomorKamar: kamarNumbers[0] || "-" // Ambil nomor kamar pertama
        };
        return acc;
      }, {});
    }

    const hasil = daftarPesanan.map((pesanan, index) => {
      const pembayaran = pesanan.pembayarans && pesanan.pembayarans.length > 0 
        ? pesanan.pembayarans[0] 
        : null;

      const detailPembayaran = pembayaran?.detailPembayaran && pembayaran.detailPembayaran.length > 0
        ? pembayaran.detailPembayaran[0]
        : null;

      // Ambil data kamar dari mapping
      const idBooking = pembayaran?.idBooking;
      const kamarInfo = bookingData[idBooking] || {
        namaTypeKamar: "-",
        nomorKamar: "-"
      };

      const detailMenu = pesanan.detailPesananResto?.map(item => ({
        idDetailPesanan: item.idDetailPesanan,
        namaMenu: item.menu?.namaMenu || "-",
        jumlahItemPesan: item.jumlahItemPesan,
        hargaPermenu: item.menu?.hargaMenu || 0,
        deskripsiMenu: item.menu?.deskripsiMenu || "-",
        subtotalBayar: item.subtotalBayar,
        catatanPesanan: item.catatanPesanan || "-",
        statusMakanan: item.statusMakanan || "selesai"
      })) || [];

      return {
        no: index + 1,
        idPesanan: pesanan.idPesananResto,
        tanggalPesan: pesanan.tanggalPesanResto,
        tanggalKehadiran: pesanan.tanggalKehadiran,
        namaPelanggan: pesanan.pelanggan?.namaPelanggan || "-",
        namaPetugas: pesanan.petugas?.namaPetugas || "-",
        hakAksesPetugas: pesanan.petugas?.hakAkses?.role || "-",
        jenisPesanan: pesanan.jenisPesanan,
        noMeja: pesanan.meja?.nomorMeja || "-",
        qty: pesanan.jumlahPesan,
        total: pesanan.totalBayar,
        statusPesananResto: pesanan.statusPesananResto,
        statusPembayaran: pembayaran?.statusPembayaran || "pending",
        statusBayar: detailPembayaran?.statusBayar || "belum lunas",
        jenisTransaksi: pembayaran?.jenisTransaksi || "-",
        metodePembayaran: detailPembayaran?.metodePembayaran || "-",
        nominalBayar: detailPembayaran?.nominalBayar || 0,
        idBooking: idBooking || null,
        namaTypeKamar: kamarInfo.namaTypeKamar,
        nomorKamar: kamarInfo.nomorKamar,
        detailMenu: detailMenu
      };
    });

    console.log('Final hasil length:', hasil.length);

    res.json({
      status: true,
      message: "Daftar pesanan yang sudah diantar",
      data: hasil
    });
  } catch (error) {
    console.error("Error fetching pesanan diantar:", error);
    res.status(500).json({ 
      status: false,
      message: "Gagal mengambil daftar pesanan diantar", 
      error: error.message 
    });
  }
}

export const updateStatusMakanan = async (req, res) => {
  try {
    const { idPesanan } = req.params;
    const { statusPesananResto } = req.body;
    
    if (!idPesanan || !statusPesananResto) {
      return res.status(400).json({
        status: false,
        message: "ID Pesanan dan status baru harus disediakan"
      });
    }
    
    const pesanan = await PesananResto.findByPk(idPesanan);
    
    if (!pesanan) {
      return res.status(404).json({
        status: false,
        message: "Pesanan tidak ditemukan"
      });
    }
    
    await pesanan.update({ statusPesananResto });
    
    return res.json({
      status: true,
      message: "Status pesanan berhasil diperbarui",
      data: {
        idPesanan,
        statusPesananResto
      }
    });
  } catch (error) {
    console.error("Error in updatePesananRestoStatus:", error);
    return res.status(500).json({
      status: false,
      message: "Gagal memperbarui status pesanan",
      error: error.message
    });
  }
};
  //controller get data by id

  // export const getPelayanDaftarPesananById = async (req, res) => {
  //   const { idPesananResto } = req.params;
  
  //   try {
  //     const pesanan = await PesananResto.findOne({
  //       where: { idPesananResto: idPesananResto },
  //       include: [
  //         { model: Pelanggan, as: "pelanggan" },
  //         { model: Meja, as: "meja" },
  //         {
  //           model: Pembayaran,
  //           where: { jenisTransaksi: "resto" },
  //           required: false
  //         },
  //         {
  //           model: DetailPesananResto,
  //           as: "detailPesananResto",
  //           include: ["menu"]
  //         }
  //       ]
  //     });
  
  //     if (!pesanan) {
  //       return res.status(404).json({ message: "Pesanan tidak ditemukan" });
  //     }
  
  //     const pembayaran = pesanan.pembayarans[0];
  
  //     const detail = pesanan.detailPesananResto.map((item) => ({
  //       namaMenu: item.menu?.namaMenu || "-",
  //       jumlahItemPesan: item.jumlahItemPesan,
  //       hargaPermenu: item.hargaPermenu,
  //       subtotalBayar: item.subtotalBayar,
  //       catatanPesanan: item.catatanPesanan,
  //       statusMakanan: item.statusMakanan
  //     }));
  
  //     const result = {
  //       idPesanan: pesanan.idPesananResto,
  //       tanggal: pesanan.tanggalKehadiran,
  //       namaPelanggan: pesanan.pelanggan?.namaPelanggan || "-",
  //       nomorTelepon: pesanan.pelanggan?.nomorTelepon || "-",
  //       jenisPesanan: pesanan.jenisPesanan,
  //       nomorMeja: pesanan.meja?.nomorMeja || "-",
  //       jumlahPesanan: pesanan.jumlahPesan,
  //       totalHarga: pesanan.totalBayar,
  //       statusPembayaran: pembayaran?.statusPembayaran || "pending",
  //       detailMenu: detail
  //     };
  
  //     res.json(result);
  //   } catch (error) {
  //     res.status(500).json({ message: "Gagal mengambil detail pesanan", error: error.message });
  //   }
  // };
  // Get specific order details by ID
export const getPelayanDaftarPesananById = async (req, res) => {
  const { idPesananResto } = req.params;

  try {
    const pesanan = await PesananResto.findOne({
      where: { idPesananResto: idPesananResto },
      include: [
        { model: Pelanggan, as: "pelanggan" },
        { model: Meja, as: "meja" },
        {
          model: Pembayaran,
          where: { jenisTransaksi: "resto" },
          required: false
        },
        {
          model: DetailPesananResto,
          as: "detailPesananResto",
          include: ["menu"]
        }
      ]
    });

    if (!pesanan) {
      return res.status(404).json({ message: "Pesanan tidak ditemukan" });
    }

    const pembayaran = pesanan.pembayarans[0];

    const detail = pesanan.detailPesananResto.map((item) => ({
      namaMenu: item.menu?.namaMenu || "-",
      jumlahItemPesan: item.jumlahItemPesan,
      hargaPermenu: item.hargaPermenu,
      subtotalBayar: item.subtotalBayar,
      catatanPesanan: item.catatanPesanan,
      statusMakanan: item.statusMakanan
    }));

    const result = {
      idPesanan: pesanan.idPesananResto,
      tanggal: pesanan.tanggalKehadiran,
      namaPelanggan: pesanan.pelanggan?.namaPelanggan || "-",
      nomorTelepon: pesanan.pelanggan?.nomorTelepon || "-",
      jenisPesanan: pesanan.jenisPesanan,
      nomorMeja: pesanan.meja?.nomorMeja || "-",
      jumlahPesanan: pesanan.jumlahPesan,
      totalHarga: pesanan.totalBayar,
      statusPembayaran: pembayaran?.statusPembayaran || "pending",
      detailMenu: detail
    };

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: "Gagal mengambil detail pesanan", error: error.message });
  }
};
  // konfimasi

  // Confirm order has been delivered to customer
export const konfirmasiPesananDiantar = async (req, res) => {
  const { idPesanan } = req.params;
  
  try {
    // Find the order first to validate it exists
    const pesanan = await PesananResto.findOne({
      where: { idPesananResto: idPesanan }
    });
    
    if (!pesanan) {
      return res.status(404).json({ message: "Pesanan tidak ditemukan" });
    }
    
    // Update order status to "diantar" (delivered)
    await PesananResto.update(
      { statusPesananResto: "diantar" },
      { where: { idPesananResto: idPesanan } }
    );
    
    // Log activity if needed
    console.log(`Pesanan ${idPesanan} telah dikonfirmasi diantar oleh pelayan`);
    
    // Return success response
    res.status(200).json({ 
      message: "Pesanan berhasil dikonfirmasi telah diantar",
      idPesanan: idPesanan
    });
    
  } catch (error) {
    console.error('Error konfirmasi pesanan diantar:', error);
    res.status(500).json({ 
      message: "Gagal mengubah status pesanan", 
      error: error.message 
    });
  }
};

  