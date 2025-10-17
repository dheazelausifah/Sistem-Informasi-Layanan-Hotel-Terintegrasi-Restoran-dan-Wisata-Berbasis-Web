import Booking from "../../models/hotel/bookingModel.js";
import TypeKamar from "../../models/hotel/typeKamarModel.js";
import Pembayaran from "../../models/umum/pembayaranModel.js";
import DetailPembayaran from "../../models/umum/detailPembayaranModel.js";
import { Op } from "sequelize";

// Import helper function dari file booking controller
const determinePaymentStatus = (payments, totalAmount = null) => {
  if (!payments || payments.length === 0) {
    return "Belum Lunas";
  }
  
  // Check if there's any payment with status "lunas" or "selesai"
  const hasFullPayment = payments.some(payment => 
    payment.statusPembayaran?.toLowerCase() === "lunas" || 
    payment.statusPembayaran?.toLowerCase() === "selesai");
  
  if (hasFullPayment) {
    return "Lunas";
  }
  
  // If totalAmount is provided, check if payment is partially made
  if (totalAmount !== null) {
    // Calculate total paid amount
    const totalPaid = payments.reduce((sum, payment) => {
      // If payment has sisaBayar field, use it to calculate
      if (payment.sisaBayar !== null && payment.sisaBayar !== undefined && 
          payment.totalTagihan !== null && payment.totalTagihan !== undefined) {
        return sum + (payment.totalTagihan - payment.sisaBayar);
      } else if (payment.jumlahPembayaran !== null && payment.jumlahPembayaran !== undefined) {
        return sum + parseFloat(payment.jumlahPembayaran);
      }
      return sum;
    }, 0);
    
    // If some amount is paid but not full
    if (totalPaid > 0 && totalPaid < totalAmount) {
      return "Sebagian Lunas";
    }
    
    // If fully paid based on calculation
    if (totalPaid >= totalAmount) {
      return "Lunas";
    }
  }
  
  return "Belum Lunas";
};

export const getDashboardData = async (req, res) => {
  try {
    // Get today's date for filtering
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);

    // 1. Get Available Rooms (total dari semua type kamar)
    const typeKamars = await TypeKamar.findAll({
      attributes: [
        'jumlahKamarTersedia', 
        'namaTypeKamar', 
        'hargaKamar', 
        'fasilitasKamar', 
        'imageTypeKamar',
        'kapasitasKamar'
      ],
    });

    const totalAvailableRooms = typeKamars.reduce(
      (sum, kamar) => sum + (kamar.jumlahKamarTersedia || 0), 
      0
    );

    // 2. Get Today's Check-In (booking dengan tanggal checkin hari ini)
    const todayCheckIn = await Booking.count({
      where: {
        tanggalCheckin: {
          [Op.gte]: startOfDay,
          [Op.lt]: endOfDay,
        },
        statusBooking: {
          [Op.in]: ['Checkin'] // Tambahkan status yang sesuai
        }
      },
    });

    // 3. Get Today's Check-Out (booking dengan tanggal checkout hari ini)
    const todayCheckOut = await Booking.count({
      where: {
        tanggalCheckout: {
          [Op.gte]: startOfDay,
          [Op.lt]: endOfDay,
        },
        statusBooking: {
          [Op.in]: ['Checkout'] // Status yang valid untuk checkout
        }
      },
    });

    // 4. FIXED: Get Unpaid Orders - Gunakan logika yang sama dengan status booking
    // Ambil semua booking dengan status "Booking" (sama seperti di getBookingStatus)
    const allBookings = await Booking.findAll({
      where: {
        statusBooking: "Booking"
      }
    });

    // Ambil semua pembayaran untuk booking tersebut
    const bookingIds = allBookings.map(booking => booking.idBooking);
    const allPayments = await Pembayaran.findAll({
      where: {
        idBooking: {
          [Op.in]: bookingIds
        }
      }
    });

    // Group payments by booking ID
    const paymentsByBookingId = {};
    allPayments.forEach(payment => {
      if (!paymentsByBookingId[payment.idBooking]) {
        paymentsByBookingId[payment.idBooking] = [];
      }
      paymentsByBookingId[payment.idBooking].push(payment);
    });

    // Count unpaid bookings using the same logic as booking status
    let unpaidOrdersCount = 0;
    allBookings.forEach(booking => {
      const bookingPayments = paymentsByBookingId[booking.idBooking] || [];
      const paymentStatus = determinePaymentStatus(bookingPayments, booking.totalBayar);
      
      if (paymentStatus === "Belum Lunas") {
        unpaidOrdersCount++;
      }
    });

    // 5. Get Room Details untuk ditampilkan di cards
    const roomDetails = typeKamars.map(kamar => {
      // Parse fasilitas jika dalam format JSON string
      let facilities = [];
      try {
        if (kamar.fasilitasKamar) {
          // Jika fasilitasKamar adalah string JSON
          if (typeof kamar.fasilitasKamar === 'string') {
            facilities = JSON.parse(kamar.fasilitasKamar);
          } else if (Array.isArray(kamar.fasilitasKamar)) {
            facilities = kamar.fasilitasKamar;
          }
        }
      } catch (error) {
        // Jika bukan JSON, split by comma atau delimiter lain
        facilities = kamar.fasilitasKamar ? 
          kamar.fasilitasKamar.split(',').map(f => f.trim()) : [];
      }

      // Format facilities dengan emoji jika belum ada
      const formattedFacilities = facilities.map(facility => {
        const facilityLower = facility.toLowerCase();
        if (facilityLower.includes('kasur') && !facility.includes('🛏️')) {
          return `🛏️ ${facility}`;
        } else if (facilityLower.includes('balkon') || facilityLower.includes('teras')) {
          return `🏡 ${facility}`;
        } else if (facilityLower.includes('bebas asap') || facilityLower.includes('non smoking')) {
          return `🚭 ${facility}`;
        } else if (facilityLower.includes('shower') || facilityLower.includes('mandi')) {
          return `🚿 ${facility}`;
        } else if (facilityLower.includes('wifi') || facilityLower.includes('internet')) {
          return `📶 ${facility}`;
        } else if (facilityLower.includes('ac') || facilityLower.includes('air conditioning')) {
          return `❄️ ${facility}`;
        }
        return facility.startsWith('🛏️') || facility.startsWith('🏡') || 
               facility.startsWith('🚭') || facility.startsWith('🚿') || 
               facility.startsWith('📶') || facility.startsWith('❄️') ? 
               facility : `• ${facility}`;
      });

      // Function untuk mapping gambar berdasarkan nama tipe kamar
      const getCorrectImagePath = (roomName, dbImagePath) => {
        const roomNameLower = roomName.toLowerCase();
        
        console.log(`Processing room: ${roomName}, DB Image: ${dbImagePath}`);
        
        // Mapping berdasarkan nama tipe kamar ke file yang ada di assets
        let imagePath;
        
        if (roomNameLower.includes('suite')) {
          imagePath = '/assets/img/suiteRoom.png';
        } else if (roomNameLower.includes('twin')) {
          imagePath = '/assets/img/twinRoom.png';
        } else if (roomNameLower.includes('standard')) {
          imagePath = '/assets/img/standarRoom.png'; // Sesuai dengan nama file di assets
        } else {
          // Jika tidak ada mapping khusus, coba gunakan dari database
          if (dbImagePath) {
            // Jika path dari database sudah lengkap
            if (dbImagePath.startsWith('/assets/') || dbImagePath.startsWith('http')) {
              imagePath = dbImagePath;
            } else {
              // Jika hanya nama file
              imagePath = `/assets/img/${dbImagePath}`;
            }
          } else {
            // Default fallback
            imagePath = '/assets/img/default-room.png';
          }
        }
        
        console.log(`Final image path for ${roomName}: ${imagePath}`);
        return imagePath;
      };

      const finalImagePath = getCorrectImagePath(kamar.namaTypeKamar, kamar.imageTypeKamar);

      return {
        name: kamar.namaTypeKamar,
        capacity: kamar.kapasitasKamar || 'N/A',
        available: kamar.jumlahKamarTersedia > 0 
          ? `Sisa ${kamar.jumlahKamarTersedia} Kamar!` 
          : 'Kamar Habis!',
        availableCount: kamar.jumlahKamarTersedia,
        price: `Rp${Number(kamar.hargaKamar).toLocaleString('id-ID')}`,
        priceNumeric: Number(kamar.hargaKamar),
        facilities: formattedFacilities,
        image: finalImagePath,
        isAvailable: kamar.jumlahKamarTersedia > 0
      };
    });

    // Response data
    const dashboardData = {
      statistics: {
        availableRooms: totalAvailableRooms,
        todayCheckIn: todayCheckIn,
        todayCheckOut: todayCheckOut,
        unpaidOrders: unpaidOrdersCount // Gunakan hasil perhitungan yang sama dengan status booking
      },
      roomDetails: roomDetails
    };

    console.log(`Dashboard Statistics - Unpaid Orders Count: ${unpaidOrdersCount}`);

    res.status(200).json({
      success: true,
      message: "Dashboard data retrieved successfully",
      data: dashboardData
    });

  } catch (error) {
    console.error("Error fetching dashboard data:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// FIXED: Alternative method untuk mendapatkan data statistik saja
export const getDashboardStatistics = async (req, res) => {
  try {
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);

    // Parallel queries untuk performa yang lebih baik
    const [availableRoomsSum, todayCheckIn, todayCheckOut] = await Promise.all([
      // Available Rooms
      TypeKamar.sum('jumlahKamarTersedia'),
      
      // Today's Check-In
      Booking.count({
        where: {
          tanggalCheckin: {
            [Op.gte]: startOfDay,
            [Op.lt]: endOfDay,
          },
          statusBooking: {
            [Op.in]: ['Checkin', 'confirmed', 'paid']
          }
        },
      }),
      
      // Today's Check-Out
      Booking.count({
        where: {
          tanggalCheckout: {
            [Op.gte]: startOfDay,
            [Op.lt]: endOfDay,
          },
          statusBooking: {
            [Op.in]: ['Checkout', 'completed']
          }
        },
      })
    ]);

    // FIXED: Unpaid Orders - Gunakan logika yang sama dengan getBookingStatus
    const allBookings = await Booking.findAll({
      where: {
        statusBooking: "Booking"
      }
    });

    const bookingIds = allBookings.map(booking => booking.idBooking);
    const allPayments = await Pembayaran.findAll({
      where: {
        idBooking: {
          [Op.in]: bookingIds
        }
      }
    });

    // Group payments by booking ID
    const paymentsByBookingId = {};
    allPayments.forEach(payment => {
      if (!paymentsByBookingId[payment.idBooking]) {
        paymentsByBookingId[payment.idBooking] = [];
      }
      paymentsByBookingId[payment.idBooking].push(payment);
    });

    // Count unpaid bookings using the same logic as booking status
    let unpaidCount = 0;
    allBookings.forEach(booking => {
      const bookingPayments = paymentsByBookingId[booking.idBooking] || [];
      const paymentStatus = determinePaymentStatus(bookingPayments, booking.totalBayar);
      
      if (paymentStatus === "Belum Lunas") {
        unpaidCount++;
      }
    });

    console.log(`Dashboard Statistics Only - Unpaid Orders Count: ${unpaidCount}`);

    res.status(200).json({
      success: true,
      message: "Dashboard statistics retrieved successfully",
      data: {
        availableRooms: availableRoomsSum || 0,
        todayCheckIn: todayCheckIn,
        todayCheckOut: todayCheckOut,
        unpaidOrders: unpaidCount
      }
    });

  } catch (error) {
    console.error("Error fetching dashboard statistics:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// Method untuk mendapatkan detail room saja
export const getRoomDetails = async (req, res) => {
  try {
    const typeKamars = await TypeKamar.findAll({
      attributes: [
        'namaTypeKamar', 
        'hargaKamar', 
        'fasilitasKamar', 
        'imageTypeKamar',
        'jumlahKamarTersedia',
        'kapasitasKamar'
      ],
    });

    const roomDetails = typeKamars.map(kamar => {
      let facilities = [];
      try {
        if (kamar.fasilitasKamar) {
          if (typeof kamar.fasilitasKamar === 'string') {
            facilities = JSON.parse(kamar.fasilitasKamar);
          } else if (Array.isArray(kamar.fasilitasKamar)) {
            facilities = kamar.fasilitasKamar;
          }
        }
      } catch (error) {
        facilities = kamar.fasilitasKamar ? 
          kamar.fasilitasKamar.split(',').map(f => f.trim()) : [];
      }

      // Format facilities dengan emoji
      const formattedFacilities = facilities.map(facility => {
        const facilityLower = facility.toLowerCase();
        if (facilityLower.includes('kasur') && !facility.includes('🛏️')) {
          return `🛏️ ${facility}`;
        } else if (facilityLower.includes('balkon') || facilityLower.includes('teras')) {
          return `🏡 ${facility}`;
        } else if (facilityLower.includes('bebas asap') || facilityLower.includes('non smoking')) {
          return `🚭 ${facility}`;
        } else if (facilityLower.includes('shower') || facilityLower.includes('mandi')) {
          return `🚿 ${facility}`;
        }
        return facility.startsWith('🛏️') || facility.startsWith('🏡') || 
               facility.startsWith('🚭') || facility.startsWith('🚿') ? 
               facility : `• ${facility}`;
      });

      // Function untuk mapping gambar berdasarkan nama tipe kamar
      const getCorrectImagePath = (roomName, dbImagePath) => {
        const roomNameLower = roomName.toLowerCase();
        
        console.log(`Processing room: ${roomName}, DB Image: ${dbImagePath}`);
        
        // Mapping berdasarkan nama tipe kamar ke file yang ada di assets
        let imagePath;
        
        if (roomNameLower.includes('suite')) {
          imagePath = '/assets/img/suiteRoom.png';
        } else if (roomNameLower.includes('twin')) {
          imagePath = '/assets/img/twinRoom.png';
        } else if (roomNameLower.includes('standard')) {
          imagePath = '/assets/img/standarRoom.png'; // Sesuai dengan nama file di assets
        } else {
          // Jika tidak ada mapping khusus, coba gunakan dari database
          if (dbImagePath) {
            // Jika path dari database sudah lengkap
            if (dbImagePath.startsWith('/assets/') || dbImagePath.startsWith('http')) {
              imagePath = dbImagePath;
            } else {
              // Jika hanya nama file
              imagePath = `/assets/img/${dbImagePath}`;
            }
          } else {
            // Default fallback
            imagePath = '/assets/img/default-room.png';
          }
        }
        
        console.log(`Final image path for ${roomName}: ${imagePath}`);
        return imagePath;
      };

      const finalImagePath = getCorrectImagePath(kamar.namaTypeKamar, kamar.imageTypeKamar);

      return {
        name: kamar.namaTypeKamar,
        capacity: kamar.kapasitasKamar || 'N/A',
        available: kamar.jumlahKamarTersedia > 0 
          ? `Sisa ${kamar.jumlahKamarTersedia} Kamar!` 
          : 'Kamar Habis!',
        availableCount: kamar.jumlahKamarTersedia,
        price: `Rp${Number(kamar.hargaKamar).toLocaleString('id-ID')}`,
        priceNumeric: Number(kamar.hargaKamar),
        facilities: formattedFacilities,
        image: finalImagePath,
        imageOriginal: kamar.imageTypeKamar, // Untuk debugging
        isAvailable: kamar.jumlahKamarTersedia > 0
      };
    });

    // Log untuk debugging
    console.log('=== ROOM DETAILS DEBUG ===');
    roomDetails.forEach(room => {
      console.log(`Room: ${room.name}`);
      console.log(`Original DB Image: ${room.imageOriginal}`);
      console.log(`Final Image Path: ${room.image}`);
      console.log('---');
    });

    res.status(200).json({
      success: true,
      message: "Room details retrieved successfully",
      data: roomDetails
    });

  } catch (error) {
    console.error("Error fetching room details:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message
    });
  }
};