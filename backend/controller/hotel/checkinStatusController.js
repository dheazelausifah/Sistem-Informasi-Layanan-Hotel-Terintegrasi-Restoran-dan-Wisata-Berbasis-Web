import Booking from "../../models/hotel/bookingModel.js";
import DetailBooking from "../../models/hotel/detailBookingModel.js";
import TypeKamar from "../../models/hotel/typeKamarModel.js";
import Kamar from "../../models/hotel/kamarModel.js";
import Checkin from "../../models/hotel/checkinModel.js";
import Pembayaran from "../../models/umum/pembayaranModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import { Sequelize, Op } from "sequelize";

export const getStatusCheckIn = async (req, res) => {
  try {
    console.log("Fetching check-in bookings...");
    
    // Get all bookings with statusBooking = "CheckIn" or "Check-in"
    const checkInBookings = await Booking.findAll({
      where: {
        statusBooking: { 
          [Op.or]: ["CheckIn", "Check-in", "Checkin"] // Try multiple possible status values
        }
      },
      include: [
        {
          model: DetailBooking,
          as: "detailBooking",
          include: [
            {
              model: TypeKamar,
              as: "typeKamar",
              attributes: ["namaTypeKamar", "idTypeKamar"]
            }
          ]
        },
        {
          model: Pembayaran,
          as: "pembayarans",
          attributes: ["statusPembayaran"]
        },
        {
          model: Pelanggan,
          as: "pelanggan",
          attributes: ["namaPelanggan", "email", "nomorTelepon"]
        }
      ],
      
      order: [['updatedAt', 'DESC']] // Sort by most recently updated
    });
    
    
    // Log the count of bookings found
    console.log(`Found ${checkInBookings.length} check-in bookings`);
    
    // Debug: Check what statuses exist in the database
    const allBookings = await Booking.findAll({
      attributes: ['idBooking', 'statusBooking']
    });
    
    const statusCounts = {};
    allBookings.forEach(booking => {
      const status = booking.statusBooking;
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    });
    
    console.log("Status counts in database:", statusCounts);
    
    // Process the data to match the format expected by the frontend
    const checkInData = await Promise.all(checkInBookings.map(async (booking) => {
      // Get the first detail if available
      const detail = booking.detailBooking && booking.detailBooking.length > 0 ? 
                    booking.detailBooking[0] : null;
      
      // For check-in bookings, always set StatusBayar to "Lunas"
      // This is because we're already filtering by statusBooking = "Checkin"/"Check-in"
      const paymentStatus = "Lunas";
      
      // Get room number based on check-in status
      let roomNumber = "Belum ditentukan";
      
      try {
        // Find check-in records that match this booking ID
        const checkinRecords = await Checkin.findAll({
          where: { 
            idBooking: booking.idBooking 
          }
        });
        
        console.log(`Found ${checkinRecords.length} check-in records for booking ${booking.idBooking}`);
        
        // If we have a check-in record, try to get the room number
        if (checkinRecords && checkinRecords.length > 0) {
          // Get the idKamar from the checkin record
          const idKamar = checkinRecords[0].idKamar;
          
          if (idKamar) {
            // Look up the room by ID
            const room = await Kamar.findByPk(idKamar);
            if (room) {
              roomNumber = room.nomorKamar;
              console.log(`Room number found: ${roomNumber}`);
            }
          }
        } else {
          console.log(`No check-in records found for booking ${booking.idBooking}`);
          
          // If no room found via check-in, try to look for a room directly 
          // that matches the booking's room type and is not available (meaning it's occupied)
          if (detail && detail.typeKamar) {
            const occupiedRoom = await Kamar.findOne({
              where: {
                idTypeKamar: detail.typeKamar.idTypeKamar,
                statusKamar: "Not Available"
              },
              attributes: ["nomorKamar", "idKamar"]
            });
            
            if (occupiedRoom) {
              roomNumber = occupiedRoom.nomorKamar;
              console.log(`Found occupied room ${roomNumber} of matching type`);
            }
          }
        }
      } catch (roomError) {
        console.error("Error fetching room number:", roomError);
      }
      
      // Format date
      const formatDateString = (date) => {
        if (!date) return '-';
        const d = new Date(date);
        return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
      };
      
      // Format number
      const formatNumberString = (num) => {
        return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
      };
      
      return {
        IDPesanan: booking.idBooking,
        Nama: booking.pelanggan ? booking.pelanggan.namaPelanggan : booking.namaPemesan,
        TypeKamar: detail && detail.typeKamar ? detail.typeKamar.namaTypeKamar : "Tidak Tersedia",
        No_Kmr: roomNumber,
        TglCheck_in: formatDateString(booking.tanggalCheckIn || booking.tanggalCheckin),
        TglCheck_out: formatDateString(booking.tanggalCheckOut || booking.tanggalCheckout),
        Subtotal: `Rp. ${formatNumberString(booking.totalBayar || 0)}`,
        SumberBooking: booking.asalBooking || "Resepsionis",
        StatusBayar: paymentStatus,
        // Additional fields for detail modal
        email: booking.pelanggan ? booking.pelanggan.email : null,
        phone: booking.pelanggan ? booking.pelanggan.nomorTelepon : null,
        guests: detail ? detail.jumlahTamu || 1 : 1,
        roomCount: detail ? detail.jumlahKamar || 1 : 1
      };
    }));

    // Return the processed data
    res.json(checkInData);
  } catch (error) {
    console.error("Gagal mengambil data check-in:", error);
    res.status(500).json({
      msg: "Terjadi kesalahan saat mengambil data check-in",
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};


// Backend Controller - Extend Stay (Perpanjang Masa Menginap)
export const updateStatusCheckIn = async (req, res) => {
  const { idBooking } = req.params;
  const { 
    TypeKamar, 
    No_Kmr, 
    TglCheck_out, 
    roomCount, 
    guests, 
    newSubtotal, 
    additionalCost 
  } = req.body;

  try {
    console.log(`Extending stay for booking ID: ${idBooking}`);
    console.log('Received data:', req.body);

    // Step 1: Validate required fields
    if (!TglCheck_out) {
      return res.status(400).json({ msg: "Tanggal check-out baru harus diisi" });
    }

    // Step 2: Check if booking exists and is currently checked in
    const [bookingRecord] = await sequelize.query(`
      SELECT b.*, c.status as checkinStatus, c.idCheckin
      FROM booking b
      LEFT JOIN checkin c ON b.idBooking = c.idBooking AND c.status = 'checkin'
      WHERE b.idBooking = :idBooking
    `, {
      replacements: { idBooking },
      type: QueryTypes.SELECT
    });

    if (!bookingRecord) {
      return res.status(404).json({ 
        msg: "Data booking tidak ditemukan dengan ID: " + idBooking
      });
    }

    if (!bookingRecord.checkinStatus || bookingRecord.checkinStatus !== 'checkin') {
      return res.status(400).json({ 
        msg: "Tamu belum check-in atau sudah check-out, tidak dapat memperpanjang masa menginap"
      });
    }

    // Step 3: Parse and validate the new checkout date
    const parseDateForDB = (dateString) => {
      if (!dateString) return null;
      
      try {
        // Handle DD/MM/YYYY format from frontend
        if (dateString.includes('/')) {
          const parts = dateString.split('/');
          if (parts.length === 3) {
            const day = parts[0].padStart(2, '0');
            const month = parts[1].padStart(2, '0');
            const year = parts[2];
            return `${year}-${month}-${day}`;
          }
        }
        
        // Handle YYYY-MM-DD format
        if (dateString.includes('-')) {
          const parts = dateString.split('-');
          if (parts.length === 3 && parts[0].length === 4) {
            return dateString;
          }
        }
        
        return dateString;
      } catch (error) {
        console.error('Date parsing error:', error);
        return null;
      }
    };

    const newCheckoutDate = parseDateForDB(TglCheck_out);
    if (!newCheckoutDate) {
      return res.status(400).json({ msg: "Format tanggal check-out tidak valid" });
    }

    // Validate that new checkout date is after current checkout date
    const currentCheckout = new Date(bookingRecord.tanggalCheckOut);
    const newCheckout = new Date(newCheckoutDate);
    
    if (newCheckout <= currentCheckout) {
      return res.status(400).json({ 
        msg: "Tanggal check-out baru harus setelah tanggal check-out saat ini" 
      });
    }

    console.log('Date validation passed:', {
      current: bookingRecord.tanggalCheckOut,
      new: newCheckoutDate
    });

    // Step 4: Begin transaction for data consistency
    const transaction = await sequelize.transaction();

    try {
      // Update booking record with new checkout date and total price
      await sequelize.query(`
        UPDATE booking 
        SET 
          tanggalCheckOut = :tanggalCheckOut,
          totalHarga = :totalHarga,
          statusPembayaran = CASE 
            WHEN :additionalCost > 0 THEN 'Belum Lunas'
            ELSE statusPembayaran
          END,
          updatedAt = NOW()
        WHERE idBooking = :idBooking
      `, {
        replacements: { 
          tanggalCheckOut: newCheckoutDate,
          totalHarga: newSubtotal || bookingRecord.totalHarga,
          additionalCost: additionalCost || 0,
          idBooking
        },
        type: QueryTypes.UPDATE,
        transaction
      });

      // Update detail booking if room count or guests changed
      if (roomCount || guests) {
        await sequelize.query(`
          UPDATE detail_booking 
          SET 
            jumlahKamar = COALESCE(:roomCount, jumlahKamar),
            jumlahTamu = COALESCE(:guests, jumlahTamu),
            updatedAt = NOW()
          WHERE idBooking = :idBooking
        `, {
          replacements: { 
            roomCount: roomCount ? parseInt(roomCount) : null,
            guests: guests ? parseInt(guests) : null,
            idBooking
          },
          type: QueryTypes.UPDATE,
          transaction
        });
      }

      // Create extension log for audit trail
      await sequelize.query(`
        INSERT INTO booking_extensions (
          idBooking, 
          originalCheckOut, 
          newCheckOut, 
          additionalCost,
          createdBy,
          createdAt
        ) VALUES (
          :idBooking, 
          :originalCheckOut, 
          :newCheckOut, 
          :additionalCost,
          'system',
          NOW()
        )
      `, {
        replacements: {
          idBooking,
          originalCheckOut: bookingRecord.tanggalCheckOut,
          newCheckOut: newCheckoutDate,
          additionalCost: additionalCost || 0
        },
        type: QueryTypes.INSERT,
        transaction
      }).catch(err => {
        // Log table might not exist, that's okay
        console.log('Extension log creation failed (table might not exist):', err.message);
      });

      // Commit transaction
      await transaction.commit();

      // Step 5: Return success response
      res.json({ 
        msg: "Masa menginap berhasil diperpanjang",
        data: {
          idBooking,
          originalCheckOut: bookingRecord.tanggalCheckOut,
          newCheckOut: newCheckoutDate,
          additionalCost: additionalCost || 0,
          newTotalPrice: newSubtotal || bookingRecord.totalHarga,
          paymentStatus: (additionalCost && additionalCost > 0) ? 'Belum Lunas' : bookingRecord.statusPembayaran
        }
      });

    } catch (transactionError) {
      await transaction.rollback();
      throw transactionError;
    }

  } catch (error) {
    console.error("Error extending stay:", error);
    
    // Provide more specific error messages
    let errorMessage = "Gagal memperpanjang masa menginap";
    
    if (error.name === 'SequelizeValidationError') {
      errorMessage = "Data tidak valid: " + error.errors.map(e => e.message).join(', ');
    } else if (error.name === 'SequelizeForeignKeyConstraintError') {
      errorMessage = "Referensi data tidak valid";
    } else if (error.name === 'SequelizeUniqueConstraintError') {
      errorMessage = "Data duplikat terdeteksi";
    }

    res.status(500).json({
      msg: errorMessage,
      error: error.message,
      details: process.env.NODE_ENV === 'development' ? {
        stack: error.stack,
        sql: error.sql
      } : undefined
    });
  }
};

// Tambahkan endpoint baru untuk mendapatkan kamar yang tersedia
export const getAvailableRooms = async (req, res) => {
  try {
    const { typeKamar } = req.query;
    
    // Query untuk mendapatkan semua kamar yang tersedia berdasarkan tipe
    const availableRooms = await Kamar.findAll({
      where: {
        statusKamar: {
          [Op.in]: ["Room Available", "Cleaned"]
        }
      },
      include: [
        {
          model: TypeKamar,
          as: "typeKamar",
          where: typeKamar ? { namaTypeKamar: typeKamar } : {},
          attributes: ["idTypeKamar", "namaTypeKamar"]
        }
      ]
    });
    
    const formattedRooms = availableRooms.map(room => ({
      nomorKamar: room.nomorKamar,
      tipeKamar: room.typeKamar.namaTypeKamar,
      statusKamar: room.statusKamar
    }));
    
    res.json(formattedRooms);
  } catch (error) {
    console.error("Gagal mengambil data kamar tersedia:", error);
    res.status(500).json({
      msg: "Terjadi kesalahan saat mengambil data kamar tersedia",
      error: error.message
    });
  }
};

// Helper function to check room availability
const checkRoomAvailability = async (roomNumber, currentBookingId) => {
  try {
    // Check if the room is already booked by another booking
    const existingBooking = await DetailBooking.findOne({
      where: { 
        nomorKamar: roomNumber 
      },
      include: [{
        model: Booking,
        as: "booking",
        where: {
          statusBooking: {
            [Op.in]: ["Check-in", "Booked"]  // Check both check-in and booked status
          },
          idBooking: {
            [Op.ne]: currentBookingId  // Exclude the current booking
          }
        }
      }]
    });

    return !existingBooking; // Return true if room is available
  } catch (error) {
    console.error("Error checking room availability:", error);
    return false; // If there's an error, assume room is not available
  }
};

// Helper function to format date
const formatDate = (dateString) => {
  if (!dateString) return "";
  const date = new Date(dateString);
  return `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear()}`;
};

// Helper function to calculate nights
const calculateNights = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;
  const oneDay = 24 * 60 * 60 * 1000;
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  return Math.round(Math.abs((end - start) / oneDay));
};

// Helper function to format numbers
const formatNumber = (number) => {
  return number ? number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") : "0";
};

// Helper function for payment status
const getPaymentStatus = (status) => {
  if (status === "selesai") return "Lunas";
  return "Belum Lunas";
};



// Function untuk menghitung biaya perpanjangan
export const calculateExtensionCost = async (req, res) => {
  try {
    const { idPembayaran } = req.params;
    const { newCheckoutDate } = req.body; // Format: "YYYY-MM-DD"
    
    console.log(`🔍 Calculating extension cost for payment ID: ${idPembayaran}`);
    console.log(`📅 New checkout date: ${newCheckoutDate}`);
    
    // Validasi input
    if (!newCheckoutDate) {
      return res.status(400).json({
        status: 'error',
        message: 'Tanggal checkout baru harus diisi'
      });
    }
    
    // Cari data pembayaran dan booking
    const paymentData = await Pembayaran.findOne({
      where: { idPembayaran },
      include: [
        {
          model: Booking,
          as: 'booking',
          required: true,
          include: [
            {
              model: DetailBooking,
              as: 'detailBooking',
            },
            {
              model: Pelanggan,
              as: 'pelanggan',
              attributes: ['idPelanggan', 'namaPelanggan', 'email', 'nomorTelepon']
            }
          ]
        }
      ]
    });
    
    if (!paymentData || !paymentData.booking) {
      return res.status(404).json({
        status: 'error',
        message: 'Data pembayaran atau booking tidak ditemukan'
      });
    }
    
    const bookingData = paymentData.booking;
    const originalCheckout = new Date(bookingData.tanggalCheckout);
    const newCheckout = new Date(newCheckoutDate);
    
    // Validasi tanggal
    if (newCheckout <= originalCheckout) {
      return res.status(400).json({
        status: 'error',
        message: 'Tanggal checkout baru harus setelah tanggal checkout asli'
      });
    }
    
    // Hitung selisih hari
    const timeDiff = newCheckout.getTime() - originalCheckout.getTime();
    const additionalDays = Math.ceil(timeDiff / (1000 * 3600 * 24));
    
    // Ambil harga per malam dari detail booking
    let pricePerNight = 0;
    if (bookingData.detailBooking && bookingData.detailBooking.length > 0) {
      // Ambil harga dari detail booking pertama (asumsi semua kamar sama harga)
      pricePerNight = Number(bookingData.detailBooking[0].hargaPermalam || 0);
    }
    
    // Jika tidak ada harga di detail booking, coba ambil dari total/durasi
    if (pricePerNight === 0) {
      const originalCheckin = new Date(bookingData.tanggalCheckin);
      const originalDuration = Math.ceil((originalCheckout.getTime() - originalCheckin.getTime()) / (1000 * 3600 * 24));
      const originalTotal = Number(bookingData.totalBayar || 0);
      pricePerNight = Math.round(originalTotal / originalDuration);
    }
    
    // Hitung biaya perpanjangan
    const extensionCost = additionalDays * pricePerNight;
    const originalAmount = Number(bookingData.totalBayar || 0);
    const newTotalAmount = originalAmount + extensionCost;
    
    console.log(`📊 Extension calculation:`);
    console.log(`   Original checkout: ${originalCheckout.toDateString()}`);
    console.log(`   New checkout: ${newCheckout.toDateString()}`);
    console.log(`   Additional days: ${additionalDays}`);
    console.log(`   Price per night: Rp ${pricePerNight.toLocaleString()}`);
    console.log(`   Extension cost: Rp ${extensionCost.toLocaleString()}`);
    console.log(`   New total: Rp ${newTotalAmount.toLocaleString()}`);
    
    // Get room number untuk display
    let roomNumbers = 'Belum ditentukan';
    try {
      const checkinRecords = await Checkin.findAll({
        where: { idBooking: bookingData.idBooking }
      });
      
      if (checkinRecords && checkinRecords.length > 0) {
        const room = await Kamar.findByPk(checkinRecords[0].idKamar);
        if (room && room.nomorKamar) {
          roomNumbers = room.nomorKamar.toString();
        }
      }
    } catch (roomError) {
      console.error("❌ Error fetching room number:", roomError);
    }
    
    const responseData = {
      idPembayaran: paymentData.idPembayaran,
      idBooking: bookingData.idBooking,
      customerName: bookingData.pelanggan?.namaPelanggan || 'Unknown',
      roomNumber: roomNumbers,
      
      // Date info
      originalCheckin: formatDate(bookingData.tanggalCheckin),
      originalCheckout: formatDate(bookingData.tanggalCheckout),
      newCheckout: formatDate(newCheckoutDate),
      additionalDays: additionalDays,
      
      // Cost breakdown
      originalAmount: originalAmount,
      pricePerNight: pricePerNight,
      extensionCost: extensionCost,
      newTotalAmount: newTotalAmount,
      
      // For UI display
      breakdown: {
        hargaOriginal: originalAmount,
        malamTambahan: additionalDays,
        hargaPermalam: pricePerNight,
        biayaPerpanjangan: extensionCost,
        totalHargaBaru: newTotalAmount
      }
    };
    
    return res.status(200).json({
      status: 'success',
      message: `Biaya perpanjangan ${additionalDays} malam dihitung`,
      data: responseData
    });
    
  } catch (error) {
    console.error("❌ Error calculating extension cost:", error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal menghitung biaya perpanjangan',
      error: error.message
    });
  }
};

// Function untuk konfirmasi perpanjangan masa menginap
// Function untuk konfirmasi perpanjangan masa menginap dengan default idPetugas
export const confirmExtendStay = async (req, res) => {
  const { idPembayaran } = req.params;
  const { tanggalCheckOutBaru, idPetugas = 'PT02' } = req.body; // Default PT02 jika tidak disediakan

  // Validasi input (tanggalCheckOutBaru tetap wajib)
  if (!tanggalCheckOutBaru) {
    return res.status(400).json({ 
      success: false,
      message: "Tanggal check-out baru wajib diisi.",
      errors: {
        tanggalCheckOutBaru: "Wajib diisi"
      }
    });
  }

  // Validasi format tanggal
  let checkOutBaru;
  try {
    checkOutBaru = new Date(tanggalCheckOutBaru);
    if (isNaN(checkOutBaru.getTime())) {
      throw new Error("Format tanggal tidak valid");
    }
  } catch (error) {
    return res.status(400).json({ 
      success: false,
      message: "Format tanggal check-out baru tidak valid.",
      error: error.message
    });
  }

  const t = await sequelize.transaction();
  try {
    // Ambil data pembayaran beserta relasi booking dan detail booking
    const pembayaran = await Pembayaran.findOne({
      where: { idPembayaran },
      include: [
        {
          model: Booking,
          as: 'booking',
          required: true,
          include: [
            {
              model: DetailBooking,
              as: 'detailBooking',
              required: true,
              include: [
                {
                  model: TypeKamar,
                  as: 'typeKamar',
                  attributes: ['idTypeKamar', 'hargaKamar'],
                  required: true
                }
              ]
            }
          ]
        }
      ],
      transaction: t,
      lock: t.LOCK.UPDATE
    });

    if (!pembayaran) {
      await t.rollback();
      return res.status(404).json({ 
        success: false,
        message: "Data pembayaran tidak ditemukan." 
      });
    }

    // Validasi status booking
    if (pembayaran.booking.statusBooking !== 'checked-in') {
      await t.rollback();
      return res.status(400).json({ 
        success: false,
        message: "Hanya booking dengan status checked-in yang bisa diperpanjang.",
        currentStatus: pembayaran.booking.statusBooking
      });
    }

    // Hitung jumlah malam tambahan
    const checkOutLama = new Date(pembayaran.booking.tanggalCheckOut);
    
    if (checkOutBaru <= checkOutLama) {
      await t.rollback();
      return res.status(400).json({ 
        success: false,
        message: "Tanggal check-out baru harus lebih dari tanggal check-out saat ini.",
        details: {
          currentCheckOut: pembayaran.booking.tanggalCheckOut,
          proposedCheckOut: tanggalCheckOutBaru
        }
      });
    }

    const jumlahMalamTambahan = Math.ceil((checkOutBaru - checkOutLama) / (1000 * 60 * 60 * 24));

    // Hitung biaya tambahan
    let biayaTambahan = 0;
    const roomCalculations = [];
    
    pembayaran.booking.detailBooking.forEach(detail => {
      const hargaPerMalam = detail.typeKamar.hargaKamar;
      const subTotal = hargaPerMalam * detail.jumlahPesanKamar * jumlahMalamTambahan;
      biayaTambahan += subTotal;
      
      roomCalculations.push({
        idTypeKamar: detail.typeKamar.idTypeKamar,
        namaTypeKamar: detail.typeKamar.namaTypeKamar,
        jumlahKamar: detail.jumlahPesanKamar,
        hargaPerMalam,
        subTotal
      });
    });

    if (biayaTambahan <= 0) {
      await t.rollback();
      return res.status(400).json({ 
        success: false,
        message: "Gagal menghitung biaya tambahan.",
        details: {
          roomCalculations,
          jumlahMalamTambahan
        }
      });
    }

    // Update data
    const [updatedBooking] = await Promise.all([
      Booking.update(
        { 
          tanggalCheckOut: checkOutBaru,
          idPetugas, // Menggunakan nilai dari input atau default PT02
          updatedAt: new Date() 
        },
        { 
          where: { idBooking: pembayaran.booking.idBooking },
          transaction: t 
        }
      ),
      Pembayaran.update(
        {
          totalTagihan: sequelize.literal(`totalTagihan + ${biayaTambahan}`),
          sisaBayar: sequelize.literal(`sisaBayar + ${biayaTambahan}`),
          updatedAt: new Date()
        },
        { 
          where: { idPembayaran },
          transaction: t 
        }
      ),
      // Buat catatan history perpanjangan
      HistoryPerpanjangan.create({
        idBooking: pembayaran.booking.idBooking,
        idPembayaran,
        tanggalCheckOutLama: pembayaran.booking.tanggalCheckOut,
        tanggalCheckOutBaru: checkOutBaru,
        jumlahMalamTambahan,
        biayaTambahan,
        idPetugas, // Menggunakan nilai dari input atau default PT02
        createdAt: new Date()
      }, { transaction: t })
    ]);

    if (updatedBooking[0] === 0) {
      await t.rollback();
      return res.status(400).json({ 
        success: false,
        message: "Gagal memperbarui data booking." 
      });
    }

    // Commit transaction
    await t.commit();

    // Dapatkan data terbaru untuk response
    const updatedPayment = await Pembayaran.findByPk(idPembayaran);

    return res.status(200).json({
      success: true,
      message: "Perpanjangan masa menginap berhasil.",
      data: {
        idBooking: pembayaran.booking.idBooking,
        idPembayaran,
        tanggalCheckOutLama: pembayaran.booking.tanggalCheckOut,
        tanggalCheckOutBaru: checkOutBaru.toISOString().split('T')[0],
        jumlahMalamTambahan,
        biayaTambahan,
        totalTagihanBaru: updatedPayment.totalTagihan,
        sisaBayarBaru: updatedPayment.sisaBayar,
        detailPerhitungan: roomCalculations,
        idPetugas, // Menunjukkan petugas yang digunakan (input atau default)
        updatedAt: new Date()
      }
    });

  } catch (error) {
    await t.rollback();
    console.error("Error saat perpanjang masa menginap:", error);
    
    let errorMessage = "Terjadi kesalahan saat memproses perpanjangan masa menginap.";
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      errorMessage = "Data referensi tidak valid. Pastikan ID petugas dan data terkait ada.";
    } else if (error.name === 'SequelizeDatabaseError') {
      errorMessage = "Kesalahan database. Periksa data yang dikirim.";
    }

    return res.status(500).json({ 
      success: false,
      message: errorMessage,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

