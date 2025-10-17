import Booking from "../../models/hotel/bookingModel.js";
import DetailBooking from "../../models/hotel/detailBookingModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import Kamar from "../../models/hotel/kamarModel.js";
import TypeKamar from "../../models/hotel/typeKamarModel.js";
import Checkin from "../../models/hotel/checkinModel.js";
import Pembayaran from "../../models/umum/pembayaranModel.js";
import DetailPembayaran from "../../models/umum/detailPembayaranModel.js";
import PesananResto from "../../models/resto/pesananRestoModel.js"
import DetailPesananResto from "../../models/resto/detailPesananRestoModel.js";
import Menu from "../../models/resto/menuModel.js";
import { Sequelize, Op } from "sequelize";
import db from "../../config/database.js";



// Utility function to generate unique IDs
const generateId = (prefix, date = new Date()) => {
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear().toString();
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `${prefix}${year}${month}${day}${random}`;
};

// Utility to parse date from DD/MM/YYYY to JS Date
const parseDate = (dateString) => {
  const [day, month, year] = dateString.split('/');
  return new Date(`${year}-${month}-${day}`);
};

// Check if a date is today
const isToday = (dateString) => {
  const today = new Date();
  const checkDate = new Date(dateString);
  return (
    checkDate.getDate() === today.getDate() &&
    checkDate.getMonth() === today.getMonth() &&
    checkDate.getFullYear() === today.getFullYear()
  );
};

// Check if a date is tomorrow
const isTomorrow = (dateString) => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const checkDate = new Date(dateString);
  return (
    checkDate.getDate() === tomorrow.getDate() &&
    checkDate.getMonth() === tomorrow.getMonth() &&
    checkDate.getFullYear() === tomorrow.getFullYear()
  );
};

// Check if a date is in the past
const isPast = (dateString) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const checkDate = new Date(dateString);
  return checkDate < today;
};

// Fix in getAllCheckouts function
export const getAllCheckouts = async (req, res) => {
  try {
    const { filter, searchTerm } = req.query;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    // Base query - get bookings with status "Check-in" only
    let whereClause = {
      statusBooking: "Checkin"  // Only show Check-in status
    };
    
    // Apply date filter if specified
    if (filter === 'today') {
      whereClause.tanggalCheckout = {
        [Op.gte]: today,
        [Op.lt]: tomorrow
      };
    } else if (filter === 'tomorrow') {
      const dayAfterTomorrow = new Date(tomorrow);
      dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 1);
      whereClause.tanggalCheckout = {
        [Op.gte]: tomorrow,
        [Op.lt]: dayAfterTomorrow
      };
    } else if (filter === 'late') {
      whereClause.tanggalCheckout = {
        [Op.lt]: today
      };
    }
    
    // Apply search filter if provided
    if (searchTerm) {
      // Search in Pelanggan model
      const pelanggan = await Pelanggan.findAll({
        where: {
          [Op.or]: [
            { namaPelanggan: { [Op.like]: `%${searchTerm}%` } },
            { nomorTelepon: { [Op.like]: `%${searchTerm}%` } }
          ]
        }
      });
      
      const pelangganIds = pelanggan.map(p => p.idPelanggan);
      
      // If we found matching customers, add them to the where clause
      if (pelangganIds.length > 0) {
        whereClause = {
          ...whereClause,
          [Op.or]: [
            { idPelanggan: { [Op.in]: pelangganIds } },
            { idBooking: { [Op.like]: `%${searchTerm}%` } }
          ]
        };
      } else {
        // If no matching customers, just search by booking ID
        whereClause = {
          ...whereClause,
          idBooking: { [Op.like]: `%${searchTerm}%` }
        };
      }
    }
    
    // Debug log to see the whereClause being used
    console.log("Where clause for checkout query:", JSON.stringify(whereClause));
    
    // Get bookings with related data
    const bookings = await Booking.findAll({
      where: whereClause,
      include: [
        {
          model: Pelanggan,
          as: "pelanggan",
          attributes: ["namaPelanggan", "nomorTelepon"]
        },
        {
          model: DetailBooking,
          as: "detailBooking",
          include: [
            {
              model: TypeKamar,
              as: "typeKamar"
            }
          ]
        },
        {
          model: Pembayaran,
          as: "pembayarans",
          attributes: ["statusPembayaran", "totalTagihan", "sisaBayar", "idPembayaran"]
        }
      ],
      order: [['tanggalCheckout', 'ASC']] // Sort by checkout date ascending
    });
    
    console.log(`Found ${bookings.length} bookings with status Check-in`);
    
    // Format the response to match frontend expectations
    const checkoutList = await Promise.all(bookings.map(async (booking) => {
      // For each booking, find the room information separately
      let typeKamar = "";
      
      // Get detail booking data
      const detail = booking.detailBooking && booking.detailBooking.length > 0 ? 
                    booking.detailBooking[0] : null;
      
      // If the booking has detail bookings
      if (detail && detail.typeKamar) {
        typeKamar = detail.typeKamar.namaTypeKamar || detail.typeKamar.namaType || "Tidak Tersedia";
      }
      
      // Set default room number
      let roomNumber = "Belum ditentukan";
      
      try {
        // Find check-in records that match this booking ID
        const checkinRecords = await Checkin.findAll({
          where: { 
            idBooking: booking.idBooking 
          }
        });
        
        console.log(`Found ${checkinRecords.length} check-in records for booking ${booking.idBooking}`);
        
        // Process check-in records to get room number - FIXED VERSION
        if (checkinRecords && checkinRecords.length > 0) {
          // Only get the first check-in record (to match check-in page behavior)
          const checkinRecord = checkinRecords[0];
          const idKamar = checkinRecord.idKamar;
          
          if (idKamar) {
            // Look up the room by ID
            const room = await Kamar.findByPk(idKamar);
            if (room && room.nomorKamar) {
              roomNumber = room.nomorKamar.toString();
              console.log(`Room number found: ${roomNumber}`);
            }
          }
        } else {
          console.log(`No check-in records found for booking ${booking.idBooking}`);
          
          // If no room found via check-in, try to look for a room directly (only one room)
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
              roomNumber = occupiedRoom.nomorKamar.toString();
              console.log(`Found occupied room ${roomNumber} of matching type`);
            }
          }
        }
        
        // Set the roomNumber based on what we found - no need to join anything
        // roomNumber is already set correctly
      } catch (roomError) {
        console.error("Error fetching room number:", roomError);
      }
      
      // Get payment status from pembayarans
      const hasUnpaidBill = booking.pembayarans && booking.pembayarans.some(
        payment => payment.statusPembayaran !== "selesai" || payment.sisaBayar > 0
      );
      
      // Get the total from payments
      let subtotal = 0;
      if (booking.pembayarans && booking.pembayarans.length > 0) {
        subtotal = booking.pembayarans.reduce((total, payment) => total + payment.totalTagihan, 0);
      }
      
      // Determine booking source based on ID prefix
      let sumberBooking = "Direct";
      if (booking.idBooking.startsWith("OYO")) {
        sumberBooking = "OYO";
      } else if (booking.idBooking.startsWith("AG")) {
        sumberBooking = "Agoda";
      } else if (booking.idBooking.startsWith("TR")) {
        sumberBooking = "Traveloka";
      }
      
      // Format date function - consistent with check-in function
      const formatDate = (date) => {
        if (!date) return '-';
        const d = new Date(date);
        return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
      };
      
      return {
        id: booking.idBooking,
        idPesanan: booking.idBooking,
        nama: booking.pelanggan ? booking.pelanggan.namaPelanggan : "Unknown Guest",
        typeKamar: typeKamar,
        nomorKamar: roomNumber,  // Using the same approach as check-in function
        tanggalCheckin: booking.tanggalCheckin ? formatDate(booking.tanggalCheckin) : "",
        tanggalCheckout: booking.tanggalCheckout ? formatDate(booking.tanggalCheckout) : "",
        nomorTelepon: booking.pelanggan ? booking.pelanggan.nomorTelepon : "N/A",
        status: booking.statusBooking,
        subtotal: subtotal,
        sumberBooking: sumberBooking,
        statusBayar: hasUnpaidBill ? "Belum Lunas" : "Lunas"
      };
    }));
    
    return res.status(200).json({
      status: 'success',
      data: checkoutList,
      message: 'Data checkout berhasil diambil'
    });
  } catch (error) {
    console.error("Error in getAllCheckouts:", error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil data checkout',
      error: error.message
    });
  }
};

// New function to get status checkout (guests who have checked out)
export const getCheckoutStatus = async (req, res) => {
  try {
    const { filter, searchTerm } = req.query;
    
    // Base query - get bookings with status "Check-out" (already checked out)
    let whereClause = {
      statusBooking: "Checkout"
    };
    
    // Apply search filter if provided
    if (searchTerm) {
      // Search in Pelanggan model
      const pelanggan = await Pelanggan.findAll({
        where: {
          [Op.or]: [
            { namaPelanggan: { [Op.like]: `%${searchTerm}%` } },
            { nomorTelepon: { [Op.like]: `%${searchTerm}%` } }
          ]
        }
      });
      
      const pelangganIds = pelanggan.map(p => p.idPelanggan);
      
      // If we found matching customers, add them to the where clause
      if (pelangganIds.length > 0) {
        whereClause = {
          ...whereClause,
          [Op.or]: [
            { idPelanggan: { [Op.in]: pelangganIds } },
            { idBooking: { [Op.like]: `%${searchTerm}%` } }
          ]
        };
      } else {
        // If no matching customers, just search by booking ID
        whereClause = {
          ...whereClause,
          idBooking: { [Op.like]: `%${searchTerm}%` }
        };
      }
    }
    
    // Get bookings with related data
    const bookings = await Booking.findAll({
      where: whereClause,
      include: [
        {
          model: Pelanggan,
          as: "pelanggan",
          attributes: ["namaPelanggan", "nomorTelepon"]
        },
        {
          model: DetailBooking,
          as: "detailBooking",
          include: [
            {
              model: TypeKamar,
              as: "typeKamar"
            }
          ]
        },
        {
          model: Pembayaran,
          as: "pembayarans",
          attributes: ["statusPembayaran", "totalTagihan", "sisaBayar", "idPembayaran"]
        }
      ],
      order: [['updatedAt', 'DESC']] // Show newest checkouts first
    });
    
    // Format the response for checkout status page
    const checkoutStatusList = await Promise.all(bookings.map(async (booking) => {
      // For each booking, find the room information separately
      let typeKamar = "";
      
      // If the booking has detail bookings
      if (booking.detailBooking && booking.detailBooking.length > 0) {
        // Get the room type name from the first detail booking
        if (booking.detailBooking[0].typeKamar) {
          typeKamar = booking.detailBooking[0].typeKamar.namaType;
        }
      }
      
      // Get payment status from pembayarans
      const hasUnpaidBill = booking.pembayarans && booking.pembayarans.some(
        payment => payment.statusPembayaran !== "selesai" || payment.sisaBayar > 0
      );
      
      // Get the total from payments
      let subtotal = 0;
      if (booking.pembayarans && booking.pembayarans.length > 0) {
        subtotal = booking.pembayarans.reduce((total, payment) => total + payment.totalTagihan, 0);
      }
      
      // Determine payment source based on booking ID prefix
      let sumberBooking = "Direct";
      if (booking.idBooking.startsWith("OYO")) {
        sumberBooking = "OYO";
      } else if (booking.idBooking.startsWith("AG")) {
        sumberBooking = "Agoda";
      } else if (booking.idBooking.startsWith("TR")) {
        sumberBooking = "Traveloka";
      }
      
      return {
        id: booking.idBooking,
        idPesanan: booking.idBooking,
        nama: booking.pelanggan ? booking.pelanggan.namaPelanggan : "Unknown Guest",
        typeKamar: typeKamar,
        nomorKamar: "Belum ditentukan", // For checked-out guests, room is no longer assigned
        tanggalCheckin: formatDate(booking.tanggalCheckin),
        tanggalCheckout: formatDate(booking.tanggalCheckout),
        subtotal: subtotal,
        sumberBooking: sumberBooking,
        statusBayar: hasUnpaidBill ? "Belum Lunas" : "Lunas"
      };
    }));
    
    return res.status(200).json({ 
      status: 'success', 
      data: checkoutStatusList,
      message: 'Data status checkout berhasil diambil'
    });
  } catch (error) {
    console.error("Error in getCheckoutStatus:", error);
    return res.status(500).json({ 
      status: 'error', 
      message: 'Gagal mengambil data status checkout',
      error: error.message 
    });
  }
};

// Improved processCheckout function with integrated manual and force capabilities
export const processCheckout = async (req, res) => {
  try {
    const { idBooking } = req.params;
    const { idPetugas } = req.body;
    
    console.log(`Processing checkout for booking ID: ${idBooking} by staff: ${idPetugas}`);
    
    // Find the booking
    const booking = await Booking.findByPk(idBooking);
    
    if (!booking) {
      return res.status(404).json({
        status: 'error',
        message: 'Booking tidak ditemukan'
      });
    }
    
    // Update the booking status to 'checkout' regardless of previous status
    booking.statusBooking = 'Checkout';
    booking.tanggalCheckout = new Date(); // Set checkout date to current time
    booking.idPetugasCheckout = idPetugas;
    
    // Save the changes
    await booking.save();
    
    // If you have a history table for log aktivitas, tambahkan record
    try {
      await LogAktivitas.create({
        idBooking: booking.idBooking,
        idPetugas: idPetugas,
        aktivitas: 'Checkout',
        waktu: new Date(),
        keterangan: `Checkout untuk booking ${booking.idBooking}`
      });
    } catch (logError) {
      console.warn("Warning: Failed to create activity log:", logError);
      // Continue execution even if logging fails
    }
    
    return res.status(200).json({
      status: 'success',
      message: 'Checkout berhasil dilakukan',
      data: {
        idBooking: booking.idBooking,
        statusBooking: booking.statusBooking,
        tanggalCheckout: booking.tanggalCheckout
      }
    });
  } catch (error) {
    console.error("Error processing checkout:", error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal melakukan checkout',
      error: error.message
    });
  }
};

// Add status check endpoint to help frontend validation
export const getBookingStatus = async (req, res) => {
  try {
    const { idBooking } = req.params;
    
    // Find the booking
    const booking = await Booking.findByPk(idBooking);
    
    if (!booking) {
      return res.status(404).json({
        status: 'error',
        message: 'Booking tidak ditemukan'
      });
    }
    
    // Format the status in a way the frontend expects
    let statusForFrontend = 'unknown';
    if (booking.statusBooking === 'Checkin') {
      statusForFrontend = 'checkin';
    } else if (booking.statusBooking === 'Checkout') {
      statusForFrontend = 'checkout';
    } else if (booking.statusBooking === 'Booking') {
      statusForFrontend = 'booking';
    }
    
    return res.status(200).json({
      status: 'success',
      data: {
        bookingId: booking.idBooking,
        status: statusForFrontend,
        rawStatus: booking.statusBooking,
        checkInDate: booking.tanggalCheckin,
        checkOutDate: booking.tanggalCheckout,
        actualCheckIn: booking.actualCheckin,
        actualCheckOut: booking.actualCheckout
      }
    });
  } catch (error) {
    console.error("Error in getBookingStatus:", error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mendapatkan status booking',
      error: error.message
    });
  }
};


// PERBAIKAN UTAMA: Pastikan semua endpoint menggunakan logika yang sama
export const getBillingDetails = async (req, res) => {
   try {
    const { id: idPembayaran } = req.params;
   
    console.log(`🔍 VIEW-ONLY: Fetching billing details for payment ID: ${idPembayaran}`);
   
    // Find payment with all related data
    const paymentData = await Pembayaran.findOne({
      where: { idPembayaran },
      include: [
        {
          model: DetailPembayaran,
          as: 'detailPembayaran',
          required: false
        },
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
    const idBooking = bookingData.idBooking;

    // ============= RESTAURANT ORDERS (sama seperti sebelumnya) =============
    let restaurantOrders = [];
    let totalRestaurantBills = 0;
   
    try {
      console.log('🍽️ Getting restaurant orders...');
      
      if (bookingData.pelanggan && bookingData.pelanggan.idPelanggan) {
        const customerId = bookingData.pelanggan.idPelanggan;
        
        const allRestaurantOrders = await PesananResto.findAll({
          where: {
            idPelanggan: customerId,
            jenisPesanan: {
              [Op.in]: ["layanan hotel (Room service)", "layanan hotel (Dine in)"]
            },
            tanggalPesanResto: {
              [Op.gte]: new Date(new Date(bookingData.tanggalCheckin).getTime() - 24 * 60 * 60 * 1000),
              [Op.lte]: new Date()
            }
          },
          include: [
            {
              model: DetailPesananResto,
              as: "detailPesananResto",
              include: [
                {
                  model: Menu,
                  as: "menu",
                  attributes: ['namaMenu', 'kategoriMenu', 'jenisMenu']
                }
              ]
            }
          ],
          order: [['tanggalPesanResto', 'ASC']]
        });

        allRestaurantOrders.forEach((pesanan, index) => {
          const orderAmount = Number(pesanan.totalBayar || 0);
          totalRestaurantBills += orderAmount;
          
          restaurantOrders.push({
            id: pesanan.idPesananResto,
            orderDate: pesanan.tanggalPesanResto,
            deliveryDate: pesanan.tanggalKehadiran,
            totalItems: pesanan.jumlahPesan,
            totalAmount: orderAmount,
            status: pesanan.statusPesananResto,
            orderType: pesanan.jenisPesanan,
            paymentStatus: pesanan.statusPembayaran,
            items: (pesanan.detailPesananResto || []).map(detail => ({
              menuName: detail.menu?.namaMenu || 'Unknown',
              category: detail.menu?.kategoriMenu === 'paket_menu' ? 'Paket' : 'Reguler',
              type: detail.menu?.jenisMenu || 'Unknown',
              quantity: detail.jumlahItemPesan || 0,
              price: Number(detail.hargaPermenu || 0),
              subtotal: Number(detail.subtotalBayar || 0),
              notes: detail.catatanPesanan || ""
            }))
          });
        });
      }
    } catch (restoError) {
      console.error("❌ Error fetching restaurant orders:", restoError);
    }

    // ============= LATE PENALTY CALCULATION (sama) =============
    const originalAmount = Math.round(Number(bookingData.totalBayar || 0));
    let totalHotelPaid = originalAmount;
    
    const now = new Date();
    const checkoutDate = new Date(bookingData.tanggalCheckout);
    const standardCheckoutTime = new Date(checkoutDate);
    standardCheckoutTime.setHours(12, 0, 0, 0);
    
    let latePenalty = 0;
    let isLateCheckout = false;
    let lateHours = 0;
    
    if (now > standardCheckoutTime) {
      isLateCheckout = true;
      const diffInMilliseconds = now.getTime() - standardCheckoutTime.getTime();
      const diffInMinutes = diffInMilliseconds / (1000 * 60);
      lateHours = Math.ceil(diffInMinutes / 60);
      
      if (lateHours > 0) {
        if (lateHours >= 24) {
          const lateDays = Math.ceil(lateHours / 24);
          latePenalty = Math.round(originalAmount * lateDays);
        } else {
          const ratePerHour = 10000;
          latePenalty = Math.round(lateHours * ratePerHour);
        }
      }
    }

    // ============= CALCULATE TOTALS =============
    const totalBillAmount = originalAmount + totalRestaurantBills + latePenalty;
    
    let totalPaidAmount = totalHotelPaid;
    let restaurantPaidAmount = 0;
    let latePenaltyPaidAmount = 0;
    
    if (paymentData.detailPembayaran && paymentData.detailPembayaran.length > 0) {
      for (const detail of paymentData.detailPembayaran) {
        const amount = Number(detail.nominalBayar || 0);
        const status = detail.statusBayar || '';
        const keterangan = detail.keterangan || '';
        
        if (status === 'lunas' && amount > 0) {
          if (keterangan.toLowerCase().includes('restaurant') || 
              keterangan.toLowerCase().includes('resto')) {
            restaurantPaidAmount += amount;
            totalPaidAmount += amount;
          } else if (keterangan.toLowerCase().includes('keterlambatan') ||
                     keterangan.toLowerCase().includes('denda') ||
                     keterangan.toLowerCase().includes('late') ||
                     keterangan.toLowerCase().includes('biaya')) {
            latePenaltyPaidAmount += amount;
            totalPaidAmount += amount;
          }
        }
      }
    }

    const remainingBalance = Math.max(0, totalBillAmount - totalPaidAmount);
    
    // 🔥 PERBAIKAN: TIDAK UPDATE DATABASE, HANYA HITUNG STATUS
    const isPaid = remainingBalance <= 0;
    const calculatedPaymentStatus = isPaid ? 'selesai' : 'pending';
    
    // 🔥 GUNAKAN STATUS ASLI DARI DATABASE, BUKAN STATUS CALCULATED
    const actualPaymentStatus = paymentData.statusPembayaran; // Status asli dari DB

    console.log(`📊 VIEW-ONLY CALCULATION:`);
    console.log(`   Calculated status: ${calculatedPaymentStatus}`);
    console.log(`   Actual DB status: ${actualPaymentStatus}`);
    console.log(`   Remaining balance: Rp ${remainingBalance.toLocaleString()}`);

    // ============= 🚨 TIDAK ADA UPDATE DATABASE DI SINI! =============
    // SEMUA CALCULATION HANYA UNTUK DISPLAY

    // Get room number
    let roomNumbers = 'Belum ditentukan';
    try {
      const checkinRecords = await Checkin.findAll({
        where: { idBooking: idBooking }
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
   
    // ============= RESPONSE DATA =============
    const billingDetails = {
      idPembayaran: paymentData.idPembayaran,
      idBooking: bookingData.idBooking,
      nama: bookingData.pelanggan?.namaPelanggan || 'Unknown',
      nomorKamar: roomNumbers,
      tanggalCheckin: formatDate(bookingData.tanggalCheckin),
      tanggalCheckout: formatDate(bookingData.tanggalCheckout),
      
      // ✅ TAGIHAN COMPONENTS
      totalTagihanAsli: originalAmount,
      totalRestaurantBills: totalRestaurantBills,
      biayaKeterlambatan: latePenalty,
      totalTagihan: totalBillAmount,
      
      // ✅ PEMBAYARAN COMPONENTS  
      hotelSudahDibayar: totalHotelPaid,
      restaurantSudahDibayar: restaurantPaidAmount,
      penaltySudahDibayar: latePenaltyPaidAmount,
      sudahDibayar: totalPaidAmount,
      
      // ✅ SISA BAYAR
      sisaBayar: remainingBalance,
      
      // 🔥 STATUS ASLI DARI DATABASE (TIDAK DIUBAH)
      statusPembayaran: actualPaymentStatus, // Status asli
      statusPembayaranCalculated: calculatedPaymentStatus, // Status hasil hitung
      isLateCheckout: isLateCheckout,
      hasTagihan: remainingBalance > 0,
      
      restaurantOrders: restaurantOrders,
      
      sisaTagihan: {
        restaurant: Math.max(0, totalRestaurantBills - restaurantPaidAmount),
        penalty: Math.max(0, latePenalty - latePenaltyPaidAmount),
        total: remainingBalance
      },
      
      lateCheckoutInfo: {
        isLate: isLateCheckout,
        hoursLate: lateHours,
        penaltyAmount: latePenalty,
        checkoutDeadline: standardCheckoutTime.toISOString()
      },
      
      // Flag untuk frontend
      isViewMode: true,
      preserveOriginalStatus: true
    };
   
    return res.status(200).json({
      status: 'success',
      message: `VIEW-ONLY: Billing details fetched - Status preserved: ${actualPaymentStatus}`,
      data: billingDetails
    });
    
  } catch (error) {
    console.error("❌ Error in getBillingDetailsView:", error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil detail tagihan',
      error: error.message
    });
  }
};

// 2. Function untuk VIEW by Booking ID (TIDAK UPDATE DATABASE)
export const getBillingDetailsByBookingView = async (req, res) => {
  try {
    const { id: idBooking } = req.params;
    
    console.log(`🔍 VIEW-ONLY: Getting billing details for booking ID: ${idBooking}`);
    
    const payment = await Pembayaran.findOne({
      where: { idBooking },
      order: [['createdAt', 'DESC']]
    });
    
    if (!payment) {
      return res.status(404).json({
        status: 'error',
        message: 'Pembayaran tidak ditemukan untuk booking ini'
      });
    }
    
    console.log(`✅ Found payment ${payment.idPembayaran}, using view-only function...`);
    
    // Redirect ke view-only function
    req.params.id = payment.idPembayaran;
    return await getBillingDetailsView(req, res);
    
  } catch (error) {
    console.error('Error getting billing details by booking (view):', error);
    res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil detail tagihan',
      error: error.message
    });
  }
};

// 3. Function untuk UPDATE database (hanya dipanggil saat checkout)
export const updateBillingForCheckout = async (req, res) => {
  try {
    const { id: idPembayaran } = req.params;
   
    console.log(`💳 CHECKOUT: Updating billing for payment ID: ${idPembayaran}`);
   
    // Dapatkan data billing terbaru (gunakan logic yang sama tapi dengan update)
    // ... (copy semua logic calculation dari function asli)
    
    // ============= UPDATE DATABASE HANYA DI SINI =============
    try {
      await Pembayaran.update(
        { 
          sisaBayar: remainingBalance,
          totalTagihan: totalBillAmount,
          totalRestaurantBills: totalRestaurantBills,
          biayaKeterlambatan: latePenalty,
          statusPembayaran: newPaymentStatus // Update status hanya saat checkout
        },
        { where: { idPembayaran } }
      );
      console.log(`✅ Database updated for checkout: ${newPaymentStatus}`);
    } catch (updateError) {
      console.error("❌ Error updating database:", updateError);
    }

    // Return updated data
    return res.status(200).json({
      status: 'success',
      message: `Checkout prepared - Status updated to: ${newPaymentStatus}`,
      data: {
        // ... response data
        isCheckoutMode: true,
        canProcessPayment: true
      }
    });
    
  } catch (error) {
    console.error("❌ Error in updateBillingForCheckout:", error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mempersiapkan checkout',
      error: error.message
    });
  }
};

// ============= TAMBAHAN: ENDPOINT KHUSUS UNTUK UPDATE LATE PENALTY =============
export const updateLatePenaltyForBooking = async (req, res) => {
  try {
    const { idBooking } = req.params;
    
    console.log(`🔄 Manual update late penalty for booking: ${idBooking}`);
    
    // Find payment by booking ID
    const paymentData = await Pembayaran.findOne({
      where: { idBooking },
      include: [{
        model: Booking,
        as: 'booking',
        required: true
      }]
    });
    
    if (!paymentData) {
      return res.status(404).json({
        status: 'error',
        message: 'Data pembayaran tidak ditemukan'
      });
    }
    
    // Call the main billing calculation
    req.params.id = paymentData.idPembayaran;
    return getBillingDetails(req, res);
    
  } catch (error) {
    console.error("❌ Error updating late penalty:", error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal update biaya keterlambatan',
      error: error.message
    });
  }
};

// Helper functions
function formatDate(date) {
  if (!date) return 'N/A';
  const d = new Date(date);
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

function getDaysBetween(startDate, endDate) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffTime = Math.abs(end - start);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}




/**
 * Process payment for a booking
 */
export const processPaymentCheckout = async (req, res) => {
  const t = await db.transaction();
  
  try {
    const { id } = req.params;
    const requestBody = req.body;
    
    // TAMBAHAN: Deteksi jenis ID berdasarkan prefix atau parameter
    const isPaymentId = id.startsWith('PAY') || requestBody.usePaymentId === true;
    
    console.log('=== PAYMENT REQUEST RECEIVED ===');
    console.log('ID:', id);
    console.log('Is Payment ID:', isPaymentId);
    console.log('Request body:', JSON.stringify(requestBody, null, 2));
    
    // Extract payment data
    const metodePembayaran = requestBody.metodePembayaran || 
                            requestBody.metode_pembayaran || 
                            requestBody.paymentMethod || 
                            requestBody.method;
                            
    const amount = requestBody.amount || 
                  requestBody.jumlah || 
                  requestBody.nominalBayar || 
                  requestBody.nominal;
                  
    const idPetugas = requestBody.idPetugas || 
                     requestBody.id_petugas || 
                     requestBody.staffId || 
                     requestBody.staff_id ||
                     requestBody.petugasId;
    
    console.log('Extracted values:');
    console.log('- metodePembayaran:', metodePembayaran);
    console.log('- amount:', amount);
    console.log('- idPetugas:', idPetugas);
    
    // Validation
    const validationErrors = [];
    
    if (!id || id.trim() === '') {
      validationErrors.push('ID tidak boleh kosong');
    }
    
    if (!metodePembayaran || metodePembayaran.trim() === '') {
      validationErrors.push('Metode pembayaran tidak boleh kosong');
    }
    
    if (!amount || isNaN(amount) || Number(amount) <= 0) {
      validationErrors.push('Jumlah pembayaran tidak valid');
    }
    
    if (!idPetugas || idPetugas.trim() === '') {
      validationErrors.push('ID petugas tidak boleh kosong');
    }
    
    if (validationErrors.length > 0) {
      await t.rollback();
      return res.status(400).json({
        status: 'error',
        message: 'Data pembayaran tidak lengkap',
        errors: validationErrors
      });
    }
    
    const paymentAmount = Number(amount);
    
    let pembayaran;
    let booking;
    
    if (isPaymentId) {
      // PROSES BERDASARKAN PAYMENT ID
      console.log('Processing by Payment ID:', id);
      
      pembayaran = await Pembayaran.findOne({
        where: { idPembayaran: id },
        include: [
          {
            model: DetailPembayaran,
            as: "detailPembayaran"
          },
          {
            model: Booking,
            as: "booking"
          }
        ],
        transaction: t
      });
      
      if (!pembayaran) {
        await t.rollback();
        return res.status(404).json({
          status: 'error',
          message: 'Pembayaran tidak ditemukan'
        });
      }
      
      booking = pembayaran.booking;
      
      // Check if already fully paid
      if (pembayaran.statusPembayaran === "selesai") {
        await t.rollback();
        return res.status(400).json({
          status: 'error',
          message: 'Pembayaran sudah lunas'
        });
      }
      
      const currentSisaBayar = parseFloat(pembayaran.sisaBayar || 0);
      
      if (paymentAmount > currentSisaBayar) {
        await t.rollback();
        return res.status(400).json({
          status: 'error',
          message: `Jumlah pembayaran melebihi sisa tagihan. Sisa: ${currentSisaBayar.toLocaleString('id-ID')}`
        });
      }
      
      // Update pembayaran
      const newSisaBayar = Math.max(0, currentSisaBayar - paymentAmount);
      const isFullyPaid = newSisaBayar <= 0;
      
      await pembayaran.update({
        sisaBayar: newSisaBayar,
        statusPembayaran: isFullyPaid ? "selesai" : "pending",
        jenisPembayaran: isFullyPaid ? "penuh" : "DP"
      }, { transaction: t });
      
      // Create detail pembayaran
      await DetailPembayaran.create({
        idDetailPembayaran: generateId("DP"),
        idPembayaran: pembayaran.idPembayaran,
        nominalBayar: paymentAmount,
        statusBayar: isFullyPaid ? "lunas" : "belum_lunas",
        metodePembayaran: metodePembayaran,
        tanggalBayar: new Date()
      }, { transaction: t });
      
    } else {
      // PROSES BERDASARKAN BOOKING ID (Logic yang sudah ada)
      console.log('Processing by Booking ID:', id);
      
      booking = await Booking.findOne({
        where: { idBooking: id },
        transaction: t
      });
      
      if (!booking) {
        await t.rollback();
        return res.status(404).json({ 
          status: 'error',
          message: 'Booking tidak ditemukan'
        });
      }
      
      // Existing logic untuk booking ID...
      const validStatuses = ['Checkin', 'checkin', 'CheckIn', 'Check-in'];
      if (!validStatuses.includes(booking.statusBooking)) {
        await t.rollback();
        return res.status(400).json({ 
          status: 'error',
          message: `Status booking tidak valid: ${booking.statusBooking}`
        });
      }
      
      // Find existing payments
      const payments = await Pembayaran.findAll({
        where: { idBooking: id },
        include: [
          {
            model: DetailPembayaran,
            as: 'detailPembayaran',
            required: false
          }
        ],
        transaction: t
      });
      
      // Calculate total paid
      let totalPaid = 0;
      for (const payment of payments) {
        if (payment.detailPembayaran && payment.detailPembayaran.length > 0) {
          for (const detail of payment.detailPembayaran) {
            totalPaid += Number(detail.nominalBayar || 0);
          }
        }
      }
      
      const totalTagihan = Number(booking.totalBayar || 0);
      const remainingBalance = Math.max(0, totalTagihan - totalPaid);
      
      if (remainingBalance <= 0) {
        await t.rollback();
        return res.status(400).json({
          status: 'error',
          message: 'Booking sudah lunas'
        });
      }
      
      if (paymentAmount > remainingBalance) {
        await t.rollback();
        return res.status(400).json({
          status: 'error',
          message: `Jumlah melebihi sisa tagihan (${remainingBalance.toLocaleString('id-ID')})`
        });
      }
      
      // Create new payment
      const paymentId = generateId("PAY");
      pembayaran = await Pembayaran.create({
        idPembayaran: paymentId,
        idBooking: id,
        jenisTransaksi: "hotel",
        tanggalPembayaran: new Date(),
        jenisPembayaran: paymentAmount >= remainingBalance ? "penuh" : "DP",
        totalTagihan: totalTagihan,
        sisaBayar: Math.max(0, remainingBalance - paymentAmount),
        statusPembayaran: paymentAmount >= remainingBalance ? "selesai" : "pending"
      }, { transaction: t });
      
      // Create detail payment
      await DetailPembayaran.create({
        idDetailPembayaran: generateId("DP"),
        idPembayaran: paymentId,
        nominalBayar: paymentAmount,
        statusBayar: paymentAmount >= remainingBalance ? "lunas" : "belum_lunas",
        metodePembayaran: metodePembayaran
      }, { transaction: t });
    }
    
    await t.commit();
    
    // Response
    const responseData = {
      idPembayaran: pembayaran.idPembayaran,
      totalTagihan: pembayaran.totalTagihan,
      sisaBayar: pembayaran.sisaBayar,
      statusPembayaran: pembayaran.statusPembayaran === "selesai",
      metodePembayaran: metodePembayaran,
      nominalBayar: paymentAmount,
      tanggalPembayaran: new Date().toISOString()
    };
    
    console.log('=== PAYMENT PROCESSED SUCCESSFULLY ===');
    
    return res.status(200).json({ 
      status: 'success', 
      message: 'Pembayaran berhasil diproses',
      data: responseData
    });
    
  } catch (error) {
    await t.rollback();
    console.error("Error in process payment:", error);
    
    return res.status(500).json({ 
      status: 'error',
      message: 'Gagal memproses pembayaran',
      error: error.message
    });
  }
};

/**
 * Send WhatsApp reminder to a guest
 */
export const sendWhatsAppReminder = async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`Processing reminder request for booking ID: ${id}`);
    
    // Find the booking with guest details
    const booking = await Booking.findOne({
      where: {
        idBooking: id
      },
      include: [
        {
          model: Pelanggan,
          as: "pelanggan",
          attributes: ["namaPelanggan", "nomorTelepon"]
        }
      ]
    });
    
    if (!booking) {
      return res.status(404).json({
        status: 'error',
        message: 'Booking tidak ditemukan'
      });
    }
    
    const guest = booking.pelanggan;
    
    if (!guest || !guest.nomorTelepon) {
      return res.status(400).json({
        status: 'error',
        message: 'Data nomor telepon tamu tidak tersedia'
      });
    }
    
    // Format phone number - simple approach
    let phone = guest.nomorTelepon.toString().replace(/\D/g, '');
    
    // Convert to WhatsApp format
    if (phone.startsWith('08')) {
      phone = '62' + phone.substring(1);
    } else if (phone.startsWith('0')) {
      phone = '62' + phone.substring(1);
    } else if (!phone.startsWith('62')) {
      phone = '62' + phone;
    }
    
    console.log(`Phone formatted: ${phone}`);
    
    // Simple message - NO SPECIAL CHARACTERS
    const message = `Halo ${guest.namaPelanggan}. Reminder check-out hotel hari ini jam 12:00 WIB. Lewat waktu akan dikenakan biaya tambahan. Hubungi resepsionis jika butuh bantuan. Terima kasih.`;
    
    console.log(`Message: ${message}`);
    
    return res.status(200).json({
      status: 'success',
      message: 'WhatsApp reminder prepared',
      data: {
        phone: phone,
        guestName: guest.namaPelanggan,
        message: message,
        // Return raw data for frontend to build URL
        rawMessage: message
      }
    });
  } catch (error) {
    console.error("Error in sendWhatsAppReminder:", error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengirim reminder WhatsApp',
      error: error.message
    });
  }
};

/**
 * Get current checkout statistics
 */
export const getCheckoutStats = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const dayAfterTomorrow = new Date(tomorrow);
    dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 1);
    
    // Count checkouts for today
    const todayCheckouts = await Booking.count({
      where: {
        statusBooking: "Checkin", // Pastikan konsistensi format "Check-in"
        tanggalCheckout: {
          [Op.gte]: today,
          [Op.lt]: tomorrow
        }
      }
    });
    
    // Count checkouts for tomorrow
    const tomorrowCheckouts = await Booking.count({
      where: {
        statusBooking: "Checkin",
        tanggalCheckout: {
          [Op.gte]: tomorrow,
          [Op.lt]: dayAfterTomorrow
        }
      }
    });
    
    // Count late checkouts
    const lateCheckouts = await Booking.count({
      where: {
        statusBooking: "Checkin",
        tanggalCheckout: {
          [Op.lt]: today
        }
      }
    });
    
    // Count total active bookings
    const totalActive = await Booking.count({
      where: {
        statusBooking: "Checkin"
      }
    });
    
    return res.status(200).json({
      status: 'success',
      data: {
        todayCheckouts,
        tomorrowCheckouts,
        lateCheckouts,
        totalActive
      }
    });
  } catch (error) {
    console.error("Error in getCheckoutStats:", error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil statistik checkout',
      error: error.message
    });
  }
};

/**
 * Update pembayaran hotel ketika ada tagihan restaurant baru
 * Fungsi ini dipanggil ketika pesanan restaurant hotel status 'diantar'
 */
export const updatePembayaranRestaurant = async (req, res) => {
  const t = await db.transaction();
  
  try {
    const { idBooking, idPesananResto, totalRestaurant } = req.body;
    
    console.log('=== UPDATE PEMBAYARAN RESTAURANT ===');
    console.log('ID Booking:', idBooking);
    console.log('ID Pesanan Resto:', idPesananResto);
    console.log('Total Restaurant:', totalRestaurant);
    
    // Validasi input
    if (!idBooking || !idPesananResto || !totalRestaurant) {
      await t.rollback();
      return res.status(400).json({
        status: 'error',
        message: 'Data tidak lengkap. Diperlukan idBooking, idPesananResto, dan totalRestaurant'
      });
    }
    
    // Cek apakah booking ada
    const booking = await Booking.findByPk(idBooking, { transaction: t });
    if (!booking) {
      await t.rollback();
      return res.status(404).json({
        status: 'error',
        message: 'Booking tidak ditemukan'
      });
    }
    
    // Cari pembayaran yang sudah ada untuk booking ini
    let pembayaran = await Pembayaran.findOne({
      where: { idBooking: idBooking },
      include: [
        {
          model: DetailPembayaran,
          as: 'detailPembayaran',
          required: false
        }
      ],
      transaction: t
    });
    
    const totalRestaurantAmount = Number(totalRestaurant);
    
    // Jika belum ada pembayaran, buat pembayaran baru
    if (!pembayaran) {
      console.log('Membuat pembayaran baru untuk booking:', idBooking);
      
      const paymentId = generateId("PAY");
      pembayaran = await Pembayaran.create({
        idPembayaran: paymentId,
        idBooking: idBooking,
        jenisTransaksi: "hotel",
        tanggalPembayaran: new Date(),
        jenisPembayaran: "belum bayar",
        totalTagihan: Number(booking.totalBayar || 0) + totalRestaurantAmount,
        sisaBayar: Number(booking.totalBayar || 0) + totalRestaurantAmount,
        statusPembayaran: "pending"
      }, { transaction: t });
      
    } else {
      console.log('Update pembayaran yang sudah ada:', pembayaran.idPembayaran);
      
      // Hitung total yang sudah dibayar dari detail pembayaran
      let totalSudahBayar = 0;
      if (pembayaran.detailPembayaran && pembayaran.detailPembayaran.length > 0) {
        totalSudahBayar = pembayaran.detailPembayaran.reduce((sum, detail) => {
          return sum + Number(detail.nominalBayar || 0);
        }, 0);
      }
      
      // Update total tagihan dengan menambahkan tagihan restaurant
      const totalTagihanBaru = Number(pembayaran.totalTagihan || 0) + totalRestaurantAmount;
      const sisaBayarBaru = totalTagihanBaru - totalSudahBayar;
      
      // Update pembayaran utama
      await pembayaran.update({
        totalTagihan: totalTagihanBaru,
        sisaBayar: Math.max(0, sisaBayarBaru),
        statusPembayaran: sisaBayarBaru <= 0 ? "selesai" : "pending",
        jenisPembayaran: sisaBayarBaru <= 0 ? "penuh" : "DP"
      }, { transaction: t });
      
      // Update status pembayaran di detail pembayaran jika ada sisa bayar
      if (sisaBayarBaru > 0 && pembayaran.detailPembayaran && pembayaran.detailPembayaran.length > 0) {
        for (const detail of pembayaran.detailPembayaran) {
          await detail.update({
            statusBayar: "belum lunas"
          }, { transaction: t });
        }
      }
    }
    
    // Buat record detail pembayaran khusus untuk restaurant (sebagai catatan tagihan)
    const detailPaymentId = generateId("DP");
    await DetailPembayaran.create({
      idDetailPembayaran: detailPaymentId,
      idPembayaran: pembayaran.idPembayaran,
      nominalBayar: 0, // Belum dibayar
      statusBayar: "belum lunas",
      metodePembayaran: "Restaurant Bill",
      keterangan: `Tagihan Restaurant - Pesanan ${idPesananResto}`,
      nominalTagihan: totalRestaurantAmount // Simpan nominal tagihan restaurant
    }, { transaction: t });
    
    // Update status pesanan restaurant menjadi 'ditagihkan' 
    const pesananResto = await PesananResto.findByPk(idPesananResto, { transaction: t });
    if (pesananResto) {
      await pesananResto.update({
        statusPembayaran: false, // Belum dibayar
        statusPesananResto: "ditagihkan"
      }, { transaction: t });
    }
    
    await t.commit();
    
    console.log('=== UPDATE PEMBAYARAN RESTAURANT BERHASIL ===');
    
    return res.status(200).json({
      status: 'success',
      message: 'Tagihan restaurant berhasil ditambahkan ke pembayaran hotel',
      data: {
        idPembayaran: pembayaran.idPembayaran,
        totalTagihan: pembayaran.totalTagihan,
        sisaBayar: pembayaran.sisaBayar,
        statusPembayaran: pembayaran.statusPembayaran,
        totalRestaurant: totalRestaurantAmount
      }
    });
    
  } catch (error) {
    await t.rollback();
    console.error('Error dalam updatePembayaranRestaurant:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengupdate pembayaran restaurant',
      error: error.message
    });
  }
};

/**
 * Get detail tagihan untuk restaurant yang belum dibayar
 * Digunakan untuk menampilkan daftar pesanan restaurant dalam tagihan hotel
 */
export const getRestaurantBillDetails = async (req, res) => {
  try {
    const { id } = req.params;
    
    // ✅ VALIDASI PARAMETER - PERBAIKAN UTAMA
    if (!id) {
      return res.status(400).json({
        status: 'error',
        message: "Parameter booking ID diperlukan"
      });
    }

    console.log(`Getting restaurant bills for booking ID: ${id}`);
    
    // Find booking to get customer ID
    const booking = await Booking.findOne({
      where: { idBooking: id },
      include: [
        { model: Pelanggan, as: "pelanggan" }
      ]
    });

    if (!booking) {
      return res.status(404).json({
        status: 'error',
        message: "Booking tidak ditemukan"
      });
    }

    // ✅ PERBAIKAN: Gunakan idPelanggan dari relasi yang benar
    const customerId = booking.pelanggan ? booking.pelanggan.idPelanggan : booking.idPelanggan;
    
    if (!customerId) {
      return res.status(404).json({
        status: 'error',
        message: "Data pelanggan tidak ditemukan"
      });
    }

    // Get restaurant orders for this customer during their stay
    const restaurantOrders = await PesananResto.findAll({
      where: { 
        idPelanggan: customerId,
        jenisPesanan: {
          [Op.in]: ["layanan hotel (Room service)", "layanan hotel (Dine in)"]
        },
        tanggalPesanResto: {
          [Op.between]: [booking.tanggalCheckin, new Date()]
        }
      },
      include: [
        {
          model: DetailPesananResto,
          as: "detailPesananResto",
          include: [
            {
              model: Menu,
              as: "menu"
            }
          ]
        }
      ],
      order: [['tanggalPesanResto', 'DESC']]
    });

    // Calculate total restaurant bills
    const totalRestaurantBills = restaurantOrders.reduce((sum, order) => 
      sum + parseFloat(order.totalBayar || 0), 0
    );

    // Format orders for response
    const formattedOrders = restaurantOrders.map(order => ({
      id: order.idPesananResto,
      orderDate: order.tanggalPesanResto,
      deliveryTime: order.tanggalKehadiran,
      totalAmount: parseFloat(order.totalBayar || 0),
      totalItems: order.jumlahPesan || 0,
      status: order.statusPesananResto,
      paymentStatus: order.statusPembayaran,
      paymentNote: order.catatanPembayaran,
      items: order.detailPesananResto ? order.detailPesananResto.map(detail => ({
        menuName: detail.menu ? detail.menu.namaMenu : 'Menu tidak ditemukan',
        quantity: detail.jumlahItemPesan,
        price: parseFloat(detail.hargaPermenu || 0),
        subtotal: parseFloat(detail.subtotalBayar || 0),
        notes: detail.catatanPesanan,
        status: detail.statusMakanan,
        category: detail.menu ? detail.menu.kategoriMenu : null,
        type: detail.menu ? detail.menu.jenisMenu : null
      })) : []
    }));

    return res.status(200).json({
      status: 'success',
      message: 'Data restaurant berhasil diambil',
      data: {
        bookingId: id,
        customerName: booking.pelanggan ? 
          (booking.pelanggan.namaLengkap || booking.pelanggan.namaPelanggan) : 'N/A',
        restaurantOrders: formattedOrders,
        totalRestaurantBills: totalRestaurantBills,
        orderCount: restaurantOrders.length
      }
    });

  } catch (error) {
    console.error("Error getting restaurant bills:", error);
    return res.status(500).json({
      status: 'error',
      message: "Gagal mengambil data restaurant",
      error: error.message
    });
  }
};

// Helper function untuk format currency
function formatCurrency(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR'
  }).format(amount);
}


/**
 * Get checkout data with restaurant orders integration
 */
export const getCheckoutData = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get booking data
    const booking = await Booking.findOne({
      where: { idBooking: id },
      include: [
        {
          model: Pelanggan,
          as: "pelanggan"
        },
        {
          model: Kamar,
          as: "kamar",
          include: [
            { model: TypeKamar, as: "tipeKamar" }
          ]
        }
      ]
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking tidak ditemukan"
      });
    }

    // Get payment data
    const pembayaran = await Pembayaran.findOne({
      where: { idBooking: id },
      include: [
        {
          model: DetailPembayaran,
          as: "detailPembayaran"
        }
      ]
    });

    // Get restaurant orders for this booking
    const restaurantOrders = await PesananResto.findAll({
      where: { 
        idPelanggan: booking.idPelanggan,
        jenisPesanan: "layanan hotel (Room service)",
        // Get orders created during the stay period
        tanggalPesanResto: {
          [Op.between]: [booking.tanggalCheckin, new Date()]
        }
      },
      include: [
        {
          model: DetailPesananResto,
          as: "detailPesananResto",
          include: [
            {
              model: Menu,
              as: "menu"
            }
          ]
        }
      ],
      order: [['tanggalPesanResto', 'DESC']]
    });

    // Calculate restaurant total
    const totalRestaurantBills = restaurantOrders.reduce((sum, order) => 
      sum + parseFloat(order.totalBayar || 0), 0
    );

    // Calculate total payments made
    let totalPaid = 0;
    if (pembayaran && pembayaran.detailPembayaran) {
      totalPaid = pembayaran.detailPembayaran.reduce((sum, detail) => 
        sum + parseFloat(detail.nominalBayar || 0), 0
      );
    }

    // Calculate total bill including restaurant
    const totalTagihanAsli = parseFloat(booking.totalBayar || 0);
    const totalTagihan = totalTagihanAsli + totalRestaurantBills;
    const sisaBayar = Math.max(0, totalTagihan - totalPaid);

    // Format restaurant orders for frontend
    const formattedRestaurantOrders = restaurantOrders.map(order => ({
      id: order.idPesananResto,
      orderDate: order.tanggalPesanResto,
      totalAmount: parseFloat(order.totalBayar || 0),
      totalItems: order.jumlahPesan || 0,
      status: order.statusPesananResto,
      paymentStatus: order.statusPembayaran,
      items: order.detailPesananResto ? order.detailPesananResto.map(detail => ({
        menuName: detail.menu ? detail.menu.namaMenu : 'Menu tidak ditemukan',
        quantity: detail.jumlahItemPesan,
        price: parseFloat(detail.hargaPermenu || 0),
        subtotal: parseFloat(detail.subtotalBayar || 0),
        notes: detail.catatanPesanan,
        category: detail.menu ? detail.menu.kategoriMenu : null,
        type: detail.menu ? detail.menu.jenisMenu : null
      })) : []
    }));

    const responseData = {
      idPesanan: booking.idBooking,
      nama: booking.pelanggan ? booking.pelanggan.namaLengkap : 'N/A',
      nomorKamar: booking.kamar ? booking.kamar.nomorKamar : 'N/A',
      tanggalCheckin: booking.tanggalCheckin,
      tanggalCheckout: booking.tanggalCheckout,
      totalTagihanAsli: totalTagihanAsli,
      totalRestaurantBills: totalRestaurantBills,
      totalTagihan: totalTagihan,
      sudahDibayar: totalPaid,
      sisaBayar: sisaBayar,
      statusPembayaran: sisaBayar <= 0,
      restaurantOrders: formattedRestaurantOrders,
      // Payment details
      pembayaranId: pembayaran ? pembayaran.idPembayaran : null,
      detailPembayaran: pembayaran && pembayaran.detailPembayaran ? 
        pembayaran.detailPembayaran.map(detail => ({
          id: detail.idDetailPembayaran,
          nominal: parseFloat(detail.nominalBayar || 0),
          metode: detail.metodePembayaran,
          status: detail.statusBayar,
          jenisTagihan: detail.jenisTagihan || 'Hotel'
        })) : []
    };

    res.status(200).json({
      success: true,
      data: responseData
    });

  } catch (error) {
    console.error("Error getting checkout data:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data checkout",
      error: error.message
    });
  }
};


/**
 * Proses pembayaran yang sudah diupdate dengan tagihan restaurant
 * Modifikasi dari fungsi processPayment yang sudah ada
 */
export const processPaymentWithRestaurant = async (req, res) => {
  const t = await db.transaction();
  
  try {
    const { id } = req.params;
    const { metodePembayaran, amount, idPetugas, restaurantOrderIds = [] } = req.body;
    
    console.log('=== ENHANCED PAYMENT PROCESSING ===');
    console.log('Booking ID:', id);
    console.log('Payment amount:', amount);
    console.log('Payment method:', metodePembayaran);
    console.log('Staff ID:', idPetugas);
    console.log('Restaurant orders:', restaurantOrderIds);
    
    // Validation
    if (!metodePembayaran || !amount || !idPetugas) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Data pembayaran tidak lengkap"
      });
    }

    const paymentAmount = parseFloat(amount);
    if (paymentAmount <= 0) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: "Jumlah pembayaran harus lebih dari 0"
      });
    }

    // Find booking
    const booking = await Booking.findOne({
      where: { idBooking: id },
      include: [
        { model: Pelanggan, as: "pelanggan" }
      ],
      transaction: t
    });

    if (!booking) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        message: "Booking tidak ditemukan"
      });
    }

    // Find or create payment record
    let pembayaran = await Pembayaran.findOne({
      where: { idBooking: id },
      include: [
        {
          model: DetailPembayaran,
          as: "detailPembayaran"
        }
      ],
      transaction: t
    });

    if (!pembayaran) {
      // Create new payment record
      pembayaran = await Pembayaran.create({
        idPembayaran: generateId("PAY"),
        idBooking: id,
        jenisTransaksi: "hotel",
        tanggalPembayaran: new Date(),
        totalTagihan: parseFloat(booking.totalBayar || 0),
        sisaBayar: parseFloat(booking.totalBayar || 0),
        statusPembayaran: "pending"
      }, { transaction: t });
    }

    // Calculate current total including restaurant bills
    const hotelBill = parseFloat(booking.totalBayar || 0);
    
    // Get restaurant orders total
    let restaurantTotal = 0;
    if (restaurantOrderIds.length > 0) {
      const restaurantOrders = await PesananResto.findAll({
        where: { 
          idPesananResto: { [Op.in]: restaurantOrderIds }
        },
        transaction: t
      });
      
      restaurantTotal = restaurantOrders.reduce((sum, order) => 
        sum + parseFloat(order.totalBayar || 0), 0
      );
    }

    // Get existing restaurant bill from detail pembayaran
    const existingRestaurantDetail = pembayaran.detailPembayaran ? 
      pembayaran.detailPembayaran.find(detail => detail.jenisTagihan === 'Restaurant') : null;
    
    const existingRestaurantAmount = existingRestaurantDetail ? 
      parseFloat(existingRestaurantDetail.nominalBayar || 0) : 0;

    // Calculate total bill
    const totalBill = hotelBill + Math.max(restaurantTotal, existingRestaurantAmount);
    
    // Calculate total already paid
    const totalPaid = pembayaran.detailPembayaran ? 
      pembayaran.detailPembayaran.reduce((sum, detail) => 
        sum + parseFloat(detail.nominalBayar || 0), 0
      ) : 0;

    const currentSisaBayar = Math.max(0, totalBill - totalPaid);
    
    console.log('Payment calculation:');
    console.log('- Hotel bill:', hotelBill);
    console.log('- Restaurant total:', restaurantTotal);
    console.log('- Existing restaurant amount:', existingRestaurantAmount);
    console.log('- Total bill:', totalBill);
    console.log('- Total paid:', totalPaid);
    console.log('- Current sisa bayar:', currentSisaBayar);
    console.log('- Payment amount:', paymentAmount);

    // Validate payment amount
    if (paymentAmount > currentSisaBayar) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        message: `Jumlah pembayaran melebihi sisa tagihan. Sisa tagihan: ${formatCurrency(currentSisaBayar)}`
      });
    }

    // Update pembayaran record
    const newSisaBayar = Math.max(0, currentSisaBayar - paymentAmount);
    const isFullyPaid = newSisaBayar <= 0;

    await pembayaran.update({
      totalTagihan: totalBill,
      sisaBayar: newSisaBayar,
      statusPembayaran: isFullyPaid ? "selesai" : "pending",
      jenisPembayaran: isFullyPaid ? "penuh" : "DP"
    }, { transaction: t });

    // Create new detail pembayaran for this payment
    const newDetailPayment = await DetailPembayaran.create({
      idDetailPembayaran: generateId("DP"),
      idPembayaran: pembayaran.idPembayaran,
      nominalBayar: paymentAmount,
      statusBayar: isFullyPaid ? "lunas" : "belum_lunas",
      metodePembayaran: metodePembayaran,
      jenisTagihan: 'Payment', // This payment covers both hotel and restaurant
      tanggalBayar: new Date()
    }, { transaction: t });

    // If fully paid, update all existing detail pembayaran to "lunas"
    if (isFullyPaid && pembayaran.detailPembayaran) {
      for (const detail of pembayaran.detailPembayaran) {
        await detail.update({
          statusBayar: "lunas"
        }, { transaction: t });
      }
      
      // Also update the new detail payment
      await newDetailPayment.update({
        statusBayar: "lunas"
      }, { transaction: t });
    }

    // Update restaurant orders payment status if fully paid
    if (isFullyPaid && restaurantOrderIds.length > 0) {
      await PesananResto.update({
        statusPembayaran: true,
        catatanPembayaran: `Dibayar bersamaan dengan tagihan hotel pada ${new Date().toLocaleString('id-ID')} via ${metodePembayaran}`
      }, {
        where: { 
          idPesananResto: { [Op.in]: restaurantOrderIds }
        },
        transaction: t
      });
    }

    await t.commit();

    // Prepare response
    const responseData = {
      idPembayaran: pembayaran.idPembayaran,
      idDetailPembayaran: newDetailPayment.idDetailPembayaran,
      totalTagihan: totalBill,
      sudahDibayar: totalPaid + paymentAmount,
      sisaBayar: newSisaBayar,
      statusPembayaran: isFullyPaid,
      metodePembayaran: metodePembayaran,
      nominalBayar: paymentAmount,
      tanggalPembayaran: new Date().toISOString(),
      restaurantOrdersUpdated: restaurantOrderIds.length,
      isFullPayment: isFullyPaid
    };

    console.log('=== PAYMENT COMPLETED SUCCESSFULLY ===');
    console.log('Response data:', responseData);

    return res.status(200).json({
      success: true,
      message: isFullyPaid ? 
        "Pembayaran berhasil diproses. Semua tagihan telah lunas!" : 
        "Pembayaran berhasil diproses",
      data: responseData
    });

  } catch (error) {
    await t.rollback();
    console.error("Error in enhanced payment processing:", error);
    
    return res.status(500).json({
      success: false,
      message: "Gagal memproses pembayaran",
      error: error.message
    });
  }
};

// Function to find payment by booking ID
export const findPaymentByBooking = async (req, res) => {
  try {
    const { id: idBooking } = req.params;
    
    console.log(`🔍 Finding payment for booking ID: ${idBooking}`);
    
    const payment = await Pembayaran.findOne({
      where: { idBooking },
      attributes: ['idPembayaran', 'idBooking', 'totalTagihan', 'sisaBayar', 'statusPembayaran', 'idPesananResto'],
      order: [['createdAt', 'DESC']] // Get the latest payment
    });
    
    if (!payment) {
      return res.status(404).json({
        status: 'error',
        message: 'Pembayaran tidak ditemukan untuk booking ini'
      });
    }
    
    console.log(`✅ Found payment:`, payment.toJSON());
    
    res.status(200).json({
      status: 'success',
      data: payment,
      message: 'Payment berhasil ditemukan'
    });
    
  } catch (error) {
    console.error('Error finding payment by booking:', error);
    res.status(500).json({
      status: 'error',
      message: 'Gagal mencari data pembayaran',
      error: error.message
    });
  }
};

// Function to get billing details by booking ID (alternative endpoint)
export const getBillingDetailsByBooking = async (req, res) => {
  try {
    const { id: idBooking } = req.params;
    
    console.log(`🔍 Getting billing details for booking ID: ${idBooking}`);
    
    // Find the payment first
    const payment = await Pembayaran.findOne({
      where: { idBooking },
      order: [['createdAt', 'DESC']]
    });
    
    if (!payment) {
      return res.status(404).json({
        status: 'error',
        message: 'Pembayaran tidak ditemukan untuk booking ini'
      });
    }
    
    console.log(`✅ Found payment ${payment.idPembayaran}, redirecting to getBillingDetails...`);
    
    // Use the existing getBillingDetails function with payment ID
    req.params.id = payment.idPembayaran;
    return await getBillingDetails(req, res);
    
  } catch (error) {
    console.error('Error getting billing details by booking:', error);
    res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil detail tagihan',
      error: error.message
    });
  }
};

export const getAllRestaurantBillsByBooking = async (req, res) => {
  try {
      const { bookingId } = req.params;
      
      console.log(`=== FIXED: Getting restaurant bills for booking: ${bookingId} ===`);

      // Cari pembayaran berdasarkan booking ID
      const pembayaran = await Pembayaran.findOne({
          where: { idBooking: bookingId },
          include: [
              {
                  model: Booking,
                  as: "booking",
                  include: [
                      {
                          model: Pelanggan,
                          as: "pelanggan"
                      }
                  ]
              }
          ],
          order: [['createdAt', 'DESC']]
      });

      if (!pembayaran) {
          return res.status(404).json({
              status: "error",
              message: "Data pembayaran tidak ditemukan"
          });
      }

      // BAGIAN YANG DIPERBAIKI: Ambil SEMUA pesanan restaurant
      const customerIdPesanan = pembayaran.booking.pelanggan.idPelanggan;
      
      // Query untuk mengambil SEMUA pesanan restaurant dari pelanggan ini
      const allRestaurantOrders = await PesananResto.findAll({
          where: {
              idPelanggan: customerIdPesanan,
              jenisPesanan: {
                  [Op.in]: ["layanan hotel (Room service)", "layanan hotel (Dine in)"]
              },
              // Filter berdasarkan rentang waktu booking
              tanggalPesanResto: {
                  [Op.gte]: new Date(new Date(pembayaran.booking.tanggalCheckin).getTime() - 24 * 60 * 60 * 1000),
                  [Op.lte]: new Date() // Sampai sekarang
              }
          },
          include: [
              {
                  model: DetailPesananResto,
                  as: "detailPesananResto",
                  include: [
                      {
                          model: Menu,
                          as: "menu",
                          attributes: ['namaMenu', 'kategoriMenu', 'jenisMenu']
                      }
                  ]
              }
          ],
          order: [['tanggalPesanResto', 'ASC']]
      });

      console.log(`Found ${allRestaurantOrders.length} restaurant orders for customer ${customerIdPesanan}`);

      // HITUNG TOTAL AKUMULATIF - PERBAIKAN UTAMA
      let totalRestaurantBills = 0;
      const restaurantOrders = [];

      allRestaurantOrders.forEach((pesanan, index) => {
          const orderAmount = Number(pesanan.totalBayar || 0);
          totalRestaurantBills += orderAmount; // AKUMULASI
          
          console.log(`Order ${index + 1}: ${pesanan.idPesananResto} = ${orderAmount}, Total so far: ${totalRestaurantBills}`);
          
          restaurantOrders.push({
              id: pesanan.idPesananResto,
              orderDate: pesanan.tanggalPesanResto,
              deliveryDate: pesanan.tanggalKehadiran,
              totalItems: pesanan.jumlahPesan,
              totalAmount: orderAmount,
              status: pesanan.statusPesananResto,
              orderType: pesanan.jenisPesanan,
              items: pesanan.detailPesananResto.map(detail => ({
                  menuName: detail.menu.namaMenu,
                  category: detail.menu.kategoriMenu === 'paket_menu' ? 'Paket' : 'Reguler',
                  type: detail.menu.jenisMenu,
                  quantity: detail.jumlahItemPesan,
                  price: Number(detail.hargaPermenu || 0),
                  subtotal: Number(detail.subtotalBayar || 0),
                  notes: detail.catatanPesanan || ""
              }))
          });
      });

      console.log(`=== FINAL CUMULATIVE TOTAL: ${totalRestaurantBills} from ${allRestaurantOrders.length} orders ===`);

      // Hitung ulang total tagihan
      const originalTotal = Number(pembayaran.totalTagihanAsli || 0);
      const latePenalty = Number(pembayaran.biayaKeterlambatan || 0);
      const totalTagihan = originalTotal + totalRestaurantBills + latePenalty;
      
      const sudahDibayar = Number(pembayaran.sudahDibayar || 0);
      const sisaBayar = Math.max(0, totalTagihan - sudahDibayar);

      // Response dengan data yang sudah diperbaiki
      const responseData = {
          idPembayaran: pembayaran.idPembayaran,
          idBooking: pembayaran.idBooking,
          nama: pembayaran.booking.pelanggan.namaPelanggan,
          nomorKamar: pembayaran.booking.nomorKamar,
          tanggalCheckin: new Date(pembayaran.booking.tanggalCheckin).toLocaleDateString('id-ID'),
          tanggalCheckout: new Date(pembayaran.booking.tanggalCheckout).toLocaleDateString('id-ID'),
          totalTagihan: totalTagihan,
          totalTagihanAsli: originalTotal,
          totalRestaurantBills: totalRestaurantBills, // TOTAL AKUMULATIF YANG BENAR
          biayaKeterlambatan: latePenalty,
          hariTerlambat: pembayaran.hariTerlambat || 0,
          sudahDibayar: sudahDibayar,
          sisaBayar: sisaBayar,
          statusPembayaran: sisaBayar === 0,
          isLateCheckout: pembayaran.isLateCheckout || false,
          statusBooking: pembayaran.booking.statusBooking,
          jumlahTamu: pembayaran.booking.jumlahTamu,
          hasTagihan: totalRestaurantBills > 0,
          restaurantOrders: restaurantOrders, // SEMUA PESANAN
          debug: {
              restaurantOrdersCount: allRestaurantOrders.length,
              totalRestaurantBills: totalRestaurantBills,
              calculationBreakdown: restaurantOrders.map(order => ({
                  id: order.id,
                  amount: order.totalAmount
              })),
              cumulativeCalculation: `${allRestaurantOrders.length} orders totaling ${totalRestaurantBills}`
          }
      };

      res.status(200).json({
          status: "success",
          data: responseData
      });

  } catch (error) {
      console.error("Error in getRestaurantBillsByBookingFixed:", error);
      res.status(500).json({
          status: "error",
          message: "Gagal mengambil data tagihan restaurant",
          error: error.message
      });
  }
};


export const refreshBillingData = async (req, res) => {
  try {
    const { id } = req.params; // id ini adalah idPembayaran
    
    console.log('=== REFRESHING BILLING DATA ===');
    console.log('Payment ID:', id);
    
    // Ambil data pembayaran berdasarkan idPembayaran
    const pembayaran = await Pembayaran.findOne({
      where: { idPembayaran: id },
      include: [
        {
          model: DetailPembayaran,
          as: "detailPembayaran"
        }
      ]
    });
    
    if (!pembayaran) {
      return res.status(404).json({
        success: false,
        message: "Pembayaran tidak ditemukan"
      });
    }
    
    const bookingId = pembayaran.idBooking;
    console.log('Booking ID:', bookingId);
    
    // Validasi apakah pembayaran ini untuk hotel (harus ada idBooking)
    if (!bookingId) {
      return res.status(400).json({
        success: false,
        message: "Pembayaran ini bukan untuk hotel (tidak ada idBooking)"
      });
    }
    
    // Ambil data booking dengan relasi lengkap
    const booking = await Booking.findOne({
      where: { idBooking: bookingId },
      include: [
        { 
          model: Pelanggan, 
          as: "pelanggan" 
        },
        {
          model: DetailBooking,
          as: "detailBooking",
          include: [
            {
              model: TypeKamar,
              as: "typeKamar",
              include: [
                {
                  model: Kamar,
                  as: "kamar"
                }
              ]
            }
          ]
        }
      ]
    });
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Data booking tidak ditemukan"
      });
    }
    
    // Ambil semua pesanan restaurant yang terkait dengan booking ini
    // Berdasarkan logika bisnis, pesanan resto hotel biasanya linked via booking
    const restaurantOrders = await PesananResto.findAll({
      where: { 
        jenisPesanan: ['layanan hotel (Room service)', 'layanan hotel (Dine in)']
        // Asumsi: pesanan resto hotel di-link dengan cara tertentu ke booking
        // Jika ada field khusus untuk link ke booking, tambahkan di sini
      },
      include: [
        {
          model: DetailPesananResto,
          as: "detailPesananResto",
          include: [
            {
              model: Menu,
              as: "menu"
            }
          ]
        }
      ],
      order: [['createdAt', 'DESC']]
    });
    
    // Filter restaurant orders yang relevan dengan booking ini
    // (Ini perlu disesuaikan dengan logika bisnis Anda)
    const relevantRestaurantOrders = restaurantOrders.filter(order => {
      // Sesuaikan logika filter di sini berdasarkan cara Anda menghubungkan
      // pesanan resto dengan booking hotel
      return order.idPelanggan === booking.idPelanggan &&
             new Date(order.tanggalPesanResto) >= new Date(booking.tanggalCheckin) &&
             new Date(order.tanggalPesanResto) <= new Date(booking.tanggalCheckout);
    });
    
    // Hitung total tagihan
    const hotelBill = parseFloat(booking.totalBayar || 0);
    const restaurantBill = relevantRestaurantOrders.reduce((sum, order) => 
      sum + parseFloat(order.totalBayar || 0), 0);
    
    // Hitung denda keterlambatan checkout
    const checkoutDate = new Date(booking.tanggalCheckout);
    const currentDate = new Date();
    
    // Set checkout time to end of day for fair comparison
    checkoutDate.setHours(23, 59, 59, 999);
    
    const isLateCheckout = currentDate > checkoutDate;
    const latePenalty = isLateCheckout ? 110000 : 0; // Sesuai dengan gambar: Rp 110.000
    
    const totalTagihan = hotelBill + restaurantBill + latePenalty;
    
    // Hitung total yang sudah dibayar dari detail pembayaran
    const totalSudahDibayar = pembayaran.detailPembayaran ? 
      pembayaran.detailPembayaran.reduce((sum, detail) => 
        sum + parseFloat(detail.nominalBayar || 0), 0) : 0;
    
    // Hitung sisa tagihan
    const sisaTagihan = Math.max(0, totalTagihan - totalSudahDibayar);
    const isLunas = sisaTagihan <= 0;
    
    // Update status pembayaran
    const newStatus = isLunas ? "selesai" : "pending";
    
    console.log('=== BILLING CALCULATION ===');
    console.log('Hotel Bill:', hotelBill);
    console.log('Restaurant Bill:', restaurantBill);
    console.log('Late Penalty:', latePenalty);
    console.log('Total Tagihan:', totalTagihan);
    console.log('Total Sudah Dibayar:', totalSudahDibayar);
    console.log('Sisa Tagihan:', sisaTagihan);
    console.log('Status:', newStatus);
    console.log('Is Lunas:', isLunas);
    
    // Update pembayaran dengan status dan sisa tagihan yang benar
    await pembayaran.update({
      statusPembayaran: newStatus,
      sisaBayar: sisaTagihan,
      totalTagihan: totalTagihan
    });
    
    // Update status detail pembayaran jika lunas
    if (isLunas && pembayaran.detailPembayaran) {
      await Promise.all(
        pembayaran.detailPembayaran.map(detail => 
          detail.update({ statusBayar: "lunas" })
        )
      );
    }
    
    // Ambil informasi kamar dari relasi yang sudah di-include
    const roomInfo = booking.detailBooking?.[0]?.typeKamar?.kamar?.[0];
    const roomNumber = roomInfo?.nomorKamar || '';
    const roomType = booking.detailBooking?.[0]?.typeKamar?.namaTypeKamar || '';
    
    // Prepare response data
    const responseData = {
      success: true,
      message: isLunas ? "Tagihan sudah LUNAS" : `Sisa tagihan: Rp ${sisaTagihan.toLocaleString('id-ID')}`,
      data: {
        booking: {
          idBooking: booking.idBooking,
          namaPelanggan: booking.pelanggan?.namaPelanggan || '',
          nomorKamar: roomNumber,
          typeKamar: roomType,
          tanggalCheckin: booking.tanggalCheckin,
          tanggalCheckout: booking.tanggalCheckout,
          jumlahTamu: booking.jumlahTamu,
          totalBayarHotel: hotelBill,
          statusBooking: booking.statusBooking
        },
        tagihan: {
          tagihanHotel: hotelBill,
          tagihanRestaurant: restaurantBill,
          biayaKeterlambatan: latePenalty,
          totalTagihan: totalTagihan,
          totalSudahDibayar: totalSudahDibayar,
          sisaTagihan: sisaTagihan,
          statusTagihan: isLunas ? "LUNAS" : "BELUM LUNAS",
          isLateCheckout: isLateCheckout
        },
        pembayaran: {
          idPembayaran: pembayaran.idPembayaran,
          jenisTransaksi: pembayaran.jenisTransaksi,
          tanggalPembayaran: pembayaran.tanggalPembayaran,
          jenisPembayaran: pembayaran.jenisPembayaran,
          statusPembayaran: newStatus,
          statusDisplay: newStatus === "selesai" ? "LUNAS" : "PENDING",
          sisaBayar: sisaTagihan,
          totalTagihan: totalTagihan,
          isLunas: isLunas
        },
        pesananRestaurant: relevantRestaurantOrders.map(order => ({
          idPesananResto: order.idPesananResto,
          jenisPesanan: order.jenisPesanan,
          tanggalPesanResto: order.tanggalPesanResto,
          tanggalKehadiran: order.tanggalKehadiran,
          jumlahPesan: order.jumlahPesan,
          totalBayar: parseFloat(order.totalBayar || 0),
          statusPesananResto: order.statusPesananResto,
          detailItems: order.detailPesananResto?.map(detail => ({
            idMenu: detail.idMenu,
            namaMenu: detail.menu?.namaMenu || '',
            hargaPermenu: parseFloat(detail.hargaPermenu || 0),
            jumlahItemPesan: detail.jumlahItemPesan,
            subtotalBayar: parseFloat(detail.subtotalBayar || 0),
            statusMakanan: detail.statusMakanan,
            catatanPesanan: detail.catatanPesanan
          })) || []
        })),
        rincianPembayaran: pembayaran.detailPembayaran?.map(detail => ({
          idDetailPembayaran: detail.idDetailPembayaran,
          metodePembayaran: detail.metodePembayaran,
          nominalBayar: parseFloat(detail.nominalBayar || 0),
          statusBayar: detail.statusBayar,
          createdAt: detail.createdAt
        })) || []
      },
      timestamp: new Date().toISOString()
    };
    
    console.log('=== RESPONSE DATA ===');
    console.log('Status Pembayaran Updated:', newStatus);
    console.log('Sisa Bayar Updated:', sisaTagihan);
    
    return res.status(200).json(responseData);
    
  } catch (error) {
    console.error("Error refreshing billing data:", error);
    return res.status(500).json({
      success: false,
      message: "Gagal refresh data tagihan",
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
};

// Helper function untuk mendapatkan status display yang user-friendly
export const getStatusDisplay = (statusPembayaran) => {
  switch(statusPembayaran) {
    case 'selesai':
      return 'LUNAS';
    case 'pending':
      return 'BELUM LUNAS';
    case 'dibatalkan':
      return 'DIBATALKAN';
    default:
      return 'UNKNOWN';
  }
};

// Function untuk cek semua pembayaran terkait booking tertentu
export const checkBookingPaymentStatus = async (idBooking) => {
  try {
    const pembayaranList = await Pembayaran.findAll({
      where: { idBooking: idBooking },
      include: [
        {
          model: DetailPembayaran,
          as: "detailPembayaran"
        }
      ],
      order: [['tanggalPembayaran', 'DESC']]
    });
    
    const totalPaid = pembayaranList.reduce((sum, pembayaran) => {
      const detailSum = pembayaran.detailPembayaran?.reduce((detailSum, detail) => 
        detailSum + parseFloat(detail.nominalBayar || 0), 0) || 0;
      return sum + detailSum;
    }, 0);
    
    return {
      success: true,
      data: {
        totalPembayaran: pembayaranList.length,
        totalPaid: totalPaid,
        pembayaranList: pembayaranList.map(p => ({
          idPembayaran: p.idPembayaran,
          statusPembayaran: p.statusPembayaran,
          statusDisplay: getStatusDisplay(p.statusPembayaran),
          totalTagihan: p.totalTagihan,
          sisaBayar: p.sisaBayar
        }))
      }
    };
    
  } catch (error) {
    return { success: false, message: error.message };
  }
};

// Function tambahan untuk cek status lunas berdasarkan idPembayaran
export const checkPaymentStatus = async (idPembayaran) => {
  try {
    const pembayaran = await Pembayaran.findOne({
      where: { idPembayaran: idPembayaran },
      include: [
        {
          model: DetailPembayaran,
          as: "detailPembayaran"
        }
      ]
    });
    
    if (!pembayaran) {
      return { success: false, message: "Pembayaran tidak ditemukan" };
    }
    
    const isLunas = pembayaran.statusPembayaran === 'selesai' && pembayaran.sisaBayar <= 0;
    
    return {
      success: true,
      data: {
        idPembayaran: pembayaran.idPembayaran,
        jenisTransaksi: pembayaran.jenisTransaksi,
        statusPembayaran: pembayaran.statusPembayaran,
        statusDisplay: getStatusDisplay(pembayaran.statusPembayaran),
        sisaBayar: pembayaran.sisaBayar,
        totalTagihan: pembayaran.totalTagihan,
        isLunas: isLunas,
        detailPembayaran: pembayaran.detailPembayaran?.map(detail => ({
          metodePembayaran: detail.metodePembayaran,
          nominalBayar: detail.nominalBayar,
          statusBayar: detail.statusBayar
        })) || []
      }
    };
    
  } catch (error) {
    return { success: false, message: error.message };
  }
};

