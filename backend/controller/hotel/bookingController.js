import Booking from "../../models/hotel/bookingModel.js";
import DetailBooking from "../../models/hotel/detailBookingModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import Petugas from "../../models/umum/petugasModel.js";
import TypeKamar from "../../models/hotel/typeKamarModel.js";
import Pembayaran from "../../models/umum/pembayaranModel.js";
import DetailPembayaran from "../../models/umum/detailPembayaranModel.js";
import db from "../../config/database.js"; // Sesuaikan dengan path konfigurasi database Anda
import { Op } from "sequelize";

// Fungsi format tanggal
const formatDate = (dateString) => {
  if (!dateString) return "";
  const date = new Date(dateString);
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

// Fungsi format currency
const formatCurrency = (amount) => {
  if (amount === null || amount === undefined) return "Rp 0";
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(amount);
};

// Fungsi untuk memetakan status pembayaran
const mapStatusPembayaran = (status) => {
  const statusMap = {
    "pending": "Menunggu Pembayaran",
    "paid": "Lunas",
    "partial": "Sebagian",
    "failed": "Gagal",
    "refunded": "Dikembalikan"
  };
  return statusMap[status] || status || "Belum Ada Pembayaran";
};

// Fungsi generate ID Booking
const generateBookingId = (source) => {
  const now = new Date();
  const bookingSource = {
    'web': 'HTLWEB',
    'resepsionis': 'HTLR',
    'agoda': 'HTLAG',
    'oyo': 'HTLOYO',
    'traveloka': 'HTLTRAV',
    'loket wisata': 'HTLWST'
  };

  const sourceCode = bookingSource[source] || 'HTLWEB';

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hour = String(now.getHours()).padStart(2, '0');
  const minute = String(now.getMinutes()).padStart(2, '0');
  const second = String(now.getSeconds()).padStart(2, '0');

  return `${sourceCode}/${year}${month}${day}${hour}${minute}${second}`;
};

// Fungsi generate ID DetailBooking
const generateDetailBookingId = () => {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 10000);
  return `DTL${timestamp}${random}`;
};

// CREATE BOOKING
export const createBookingHotel = async (req, res) => {
  const t = await db.transaction();

  try {
    const {
      idPelanggan,
      idPetugas,
      tanggalBooking,
      tanggalCheckin,
      tanggalCheckout,
      jumlahTamu,
      asalBooking,
      totalBayar,
      statusBooking = "Booking",
      detailBookings
    } = req.body;

    // Validasi input
    if (
      !idPelanggan || !idPetugas || !tanggalBooking || !tanggalCheckin || !tanggalCheckout ||
      jumlahTamu == null || !asalBooking || totalBayar == null ||
      !Array.isArray(detailBookings) || detailBookings.length === 0
    ) {
      return res.status(400).json({ msg: "Semua field wajib diisi." });
    }

    // Validasi detailBookings
    for (const item of detailBookings) {
      if (!item.idTypeKamar || !item.jumlahPesanKamar || item.hargaPerUnitKamar == null) {
        return res.status(400).json({ msg: "Semua detail booking harus memiliki idTypeKamar, jumlahPesanKamar, dan hargaPerUnitKamar." });
      }

      const typeKamar = await TypeKamar.findByPk(item.idTypeKamar);
      if (!typeKamar) {
        return res.status(400).json({ msg: `Type Kamar dengan ID ${item.idTypeKamar} tidak ditemukan.` });
      }
    }

    // Generate ID Booking
    const idBooking = generateBookingId(asalBooking);

    // Simpan Booking (tanpa jumlahPesanKamar karena sudah dipindahkan ke DetailBooking)
    const booking = await Booking.create({
      idBooking,
      idPelanggan,
      idPetugas,
      tanggalBooking,
      tanggalCheckin,
      tanggalCheckout,
      jumlahTamu,
      asalBooking,
      totalBayar,
      statusBooking,
    }, { transaction: t });

    // Simpan DetailBooking dengan jumlahPesanKamar
    for (const item of detailBookings) {
      const { idTypeKamar, jumlahPesanKamar, hargaPerUnitKamar } = item;
      const subtotal = jumlahPesanKamar * hargaPerUnitKamar;

      await DetailBooking.create({
        idDetailBooking: generateDetailBookingId(),
        idBooking: booking.idBooking,
        idTypeKamar,
        jumlahPesanKamar,
        hargaPerUnitKamar,
        subtotal,
      }, { transaction: t });
    }

    await t.commit();

    res.status(201).json({
      msg: "Booking dan Detail Booking berhasil ditambahkan",
      data: { booking, detailBookings },
    });

  } catch (error) {
    await t.rollback();
    console.error(error);
    res.status(500).json({ msg: "Terjadi kesalahan saat membuat booking", error });
  }
};

// CREATE BOOKING
export const createBooking = async (req, res) => {
  const t = await db.transaction(); // Mulai transaksi
  try {
    // Data dari request body
    const {
      idBooking,
      idPelanggan,
      idPetugas,
      tanggalBooking,
      tanggalCheckin,
      tanggalCheckout,
      jumlahTamu,
      jumlahPesanKamar,
      totalBayar,
      detailBookings,
      // Ambil jika dikirim, jika tidak gunakan default
      statusBooking = "Booking",
      asalBooking = "Loket Wisata",
    } = req.body;

    // Validasi data yang diterima
    if (
      !idBooking ||
      !idPelanggan ||
      !idPetugas ||
      !tanggalBooking ||
      !tanggalCheckin ||
      !tanggalCheckout ||
      !jumlahTamu ||
      !jumlahPesanKamar ||
      !totalBayar ||
      !detailBookings
    ) {
      return res.status(400).json({ msg: "Semua field wajib diisi." });
    }

    // Validasi detailBookings
    if (!Array.isArray(detailBookings) || detailBookings.length === 0) {
      return res.status(400).json({ msg: "Detail booking tidak boleh kosong." });
    }

    for (const item of detailBookings) {
      if (!item.idTypeKamar || !item.jumlahPesanKamar || !item.hargaPerUnitKamar) {
        return res.status(400).json({
          msg: "Semua detail booking harus memiliki idTypeKamar, jumlahPesanKamar, dan hargaPerUnitKamar.",
        });
      }

      // Pastikan idTypeKamar ada dalam database
      const typeKamar = await TypeKamar.findByPk(item.idTypeKamar);
      if (!typeKamar) {
        return res.status(400).json({
          msg: `Type Kamar dengan ID ${item.idTypeKamar} tidak ditemukan.`,
        });
      }
    }

    // Membuat Booking
    const booking = await Booking.create(
      {
        idBooking,
        idPelanggan,
        idPetugas,
        tanggalBooking,
        tanggalCheckin,
        tanggalCheckout,
        jumlahTamu,
        jumlahPesanKamar,
        asalBooking,
        totalBayar,
        statusBooking,
      },
      { transaction: t }
    );

    // Membuat DetailBooking untuk setiap item
    for (const item of detailBookings) {
      const { idDetailBooking, idTypeKamar, jumlahPesanKamar, hargaPerUnitKamar } = item;
      const subtotal = jumlahPesanKamar * hargaPerUnitKamar;
      const idDetailBookingGenerated = idDetailBooking || nanoid(10);

      await DetailBooking.create(
        {
          idDetailBooking: idDetailBookingGenerated,
          idBooking: booking.idBooking,
          idTypeKamar,
          jumlahPesanKamar,
          hargaPerUnitKamar,
          subtotal,
        },
        { transaction: t }
      );
    }

    await t.commit();

    res.status(201).json({
      msg: "Booking dan Detail Booking berhasil ditambahkan",
      data: { booking, detailBookings },
    });
  } catch (error) {
    await t.rollback();
    console.error(error);
    res.status(500).json({ msg: "Terjadi kesalahan saat membuat booking", error });
  }
};

  
  export const getAllBooking = async (req, res) => {
    try {
      const bookings = await Booking.findAll({
        include: [
          { model: Pelanggan, as: "pelanggan"},
          { model: Petugas, as: "petugas"},
          {model: DetailBooking, as: "detailBooking", // Ubah sesuai alias yang benar
            include: [
              {
                model: TypeKamar, as: "typeKamar" // Relasi hanya pada DetailBooking
              }
            ]
          }
        ]
      });
  
      res.json(bookings);
    } catch (error) {
      res.status(500).json({ msg: error.message });
    }
  };
  

// Mengambil Booking Berdasarkan ID
  
// GET BOOKING BY ID
export const getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findByPk(req.params.id, {
      include: [
        { model: Pelanggan, as: "pelanggan" },
        { model: Petugas, as: "petugas" },
        {
          model: DetailBooking,
          as: "detailBooking",
          include: [
            { model: TypeKamar, as: "typeKamar" }
          ]
        },
        {
          model: Pembayaran,
          as: "pembayarans",
          include: [
            {
              model: DetailPembayaran,
              as: "detailPembayaran"
            }
          ]
        }
      ]
    });

    if (!booking) {
      return res.status(404).json({ msg: "Data booking tidak ditemukan." });
    }

    res.json(booking);
  } catch (error) {
    console.error(error);
    if (error.original?.sqlMessage) {
      res.status(500).json({ msg: `Kesalahan query: ${error.original.sqlMessage}` });
    } else {
      res.status(500).json({ msg: "Terjadi kesalahan saat mengambil data booking." });
    }
  }
};



export const updateBooking = async (req, res) => {
  const { idBooking, detailBookings } = req.body;
  const t = await db.transaction();

  try {
    const booking = await Booking.findByPk(idBooking);
    if (!booking) return res.status(404).json({ msg: "Booking tidak ditemukan" });

    // Filter out detailBookings from request body since we'll handle it separately
    const { detailBookings: _, ...bookingData } = req.body;
    await booking.update(bookingData, { transaction: t });

    // Delete existing detail bookings
    await DetailBooking.destroy({ where: { idBooking }, transaction: t });

    // Check if detailBookings is provided
    if (!Array.isArray(detailBookings) || detailBookings.length === 0) {
      await t.rollback();
      return res.status(400).json({ msg: "Detail booking tidak boleh kosong" });
    }

    // Create new detail bookings
    for (const item of detailBookings) {
      const { idTypeKamar, jumlahPesanKamar, hargaPerUnitKamar } = item;
      
      if (!idTypeKamar || !jumlahPesanKamar || hargaPerUnitKamar == null) {
        await t.rollback();
        return res.status(400).json({ 
          msg: "Semua detail booking harus memiliki idTypeKamar, jumlahPesanKamar, dan hargaPerUnitKamar." 
        });
      }
      
      const subtotal = jumlahPesanKamar * hargaPerUnitKamar;

      await DetailBooking.create({
        idDetailBooking: generateDetailBookingId(),
        idBooking,
        idTypeKamar,
        jumlahPesanKamar,
        hargaPerUnitKamar,
        subtotal,
      }, { transaction: t });
    }

    await t.commit();
    res.json({ msg: "Booking berhasil diperbarui", booking });
  } catch (error) {
    await t.rollback();
    res.status(500).json({ msg: "Terjadi kesalahan saat mengupdate booking", error });
  }
};

// DELETE BOOKING
export const deleteBooking = async (req, res) => {
  const { id } = req.params;
  const t = await db.transaction();

  try {
    const booking = await Booking.findByPk(id);
    if (!booking) return res.status(404).json({ msg: "Booking tidak ditemukan" });

    await DetailBooking.destroy({ where: { idBooking: booking.idBooking }, transaction: t });
    await booking.destroy({ transaction: t });

    await t.commit();
    res.json({ msg: "Booking berhasil dihapus" });
  } catch (error) {
    await t.rollback();
    res.status(500).json({ msg: "Terjadi kesalahan saat menghapus booking", error });
  }
};

// Menghitung total kamar yang dipesan dari detail booking
export const calculateTotalRooms = async (idBooking) => {
  try {
    const detailBookings = await DetailBooking.findAll({
      where: { idBooking }
    });
    
    return detailBookings.reduce((total, item) => total + item.jumlahPesanKamar, 0);
  } catch (error) {
    console.error("Error calculating total rooms:", error);
    return 0;
  }
};

// GET BOOKING DENGAN STATUS TERTENTU
export const getBookingByStatus = async (req, res) => {
  try {
    const { status } = req.params;
    
    const bookings = await Booking.findAll({
      where: { statusBooking: status },
      include: [
        { model: Pelanggan, as: "pelanggan" },
        { model: Petugas, as: "petugas" },
        {
          model: DetailBooking, as: "detailBooking",
          include: [{ model: TypeKamar, as: "typeKamar" }]
        }
      ]
    });

    res.json(bookings);
  } catch (error) {
    res.status(500).json({ msg: error.message });
  }
};