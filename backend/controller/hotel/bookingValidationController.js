// import db from "../../config/database.js";
import Booking from '../../models/hotel/bookingModel.js';
import DetailBooking from '../../models/hotel/detailBookingModel.js';
import Pelanggan from '../../models/umum/pelangganModel.js';
import TypeKamar from '../../models/hotel/typeKamarModel.js';
import Kamar from '../../models/hotel/kamarModel.js';
import Pembayaran from '../../models/umum/pembayaranModel.js';
import DetailPembayaran from '../../models/umum/detailPembayaranModel.js';
import Checkin from '../../models/hotel/checkinModel.js';
import PesananResto from '../../models/resto/pesananRestoModel.js';
import DetailPesananResto from '../../models/resto/detailPesananRestoModel.js';
import Menu from '../../models/resto/menuModel.js';
import { broadcastNotifRoomServiceResto } from '../resto/sseKasirController.js';
// import { formatCurrency, formatDate } from "../../utils/formatter.js";
import { Op } from 'sequelize';


// Helper function to format currency
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(amount);
};

// Helper function to map payment status
const mapStatusPembayaran = (status) => {
  if (!status) return "Belum Lunas";
  return status === "Sudah Dibayar" ? "Lunas" : "Belum Lunas";
};

// Format dates from YYYY-MM-DD to DD/MM/YYYY for frontend display
const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
};

// Search for bookings with status "Booking" by ID, name, or phone number
// Controller Backend Fix
export const searchBookingValidation = async (req, res) => {
  try {
    const { search } = req.query;  // Match the query parameter from frontend
    
    if (!search || search.trim() === '') {
      return res.status(400).json({ msg: "Search term is required" });
    }

    // Search for bookings with "Booking" status only
    const bookings = await Booking.findAll({
      where: {
        statusBooking: "Booking", // Only get bookings with "Booking" status
        [Op.or]: [
          { idBooking: { [Op.like]: `%${search}%` } },
          { asalBooking: { [Op.like]: `%${search}%` } },
          // Move the customer search conditions to the main query
          { '$pelanggan.namaPelanggan$': { [Op.like]: `%${search}%` } },
          { '$pelanggan.nomorTelepon$': { [Op.like]: `%${search}%` } },
          { '$pelanggan.email$': { [Op.like]: `%${search}%` } }
        ],
      },
      include: [
        {
          model: Pelanggan,
          as: "pelanggan",
          attributes: ["namaPelanggan", "email", "nomorTelepon"],
          required: false, // Use LEFT JOIN instead of INNER JOIN
        },
        {
          model: DetailBooking,
          as: "detailBooking",
          include: [
            {
              model: TypeKamar,
              as: "typeKamar",
              attributes: ["idTypeKamar", "namaTypeKamar", "hargaKamar"],
            },
          ],
        },
        {
          model: Pembayaran,
          as: "pembayarans",
          attributes: ["idPembayaran", "statusPembayaran", "tanggalPembayaran", "totalTagihan", "sisaBayar"],
          include: [
            {
              model: DetailPembayaran,
              as: "detailPembayaran",
              attributes: ["nominalBayar", "statusBayar", "metodePembayaran"]
            }
          ]
        },
      ],
      order: [["tanggalBooking", "DESC"]],
    });

    if (bookings.length === 0) {
      return res.status(404).json({ msg: "No bookings found matching your search" });
    }

    // Format the data to match what the frontend expects
    const formattedBookings = bookings.flatMap((booking) => {
      // Improved payment status mapping - clearer logic
      const paymentStatus = getPaymentStatus(booking);
      
      // Handle cases where detailBooking might be null or empty
      if (!booking.detailBooking || booking.detailBooking.length === 0) {
        // Return a basic booking entry even without details
        return [{
          idBooking: booking.idBooking,
          Nama: booking.pelanggan?.namaPelanggan || "",
          email: booking.pelanggan?.email || "",
          phone: booking.pelanggan?.nomorTelepon || "",
          namaTypeKamar: "Unknown",
          JumlahPesanKamar: booking.jumlahPesanKamar || 1,
          guests: booking.jumlahTamu || 1,
          tanggalCheckin: formatDate(booking.tanggalCheckin),
          tanggalCheckout: formatDate(booking.tanggalCheckout),
          Subtotal: formatCurrency(booking.totalBayar || 0),
          AsalBooking: booking.asalBooking || "Resepsionis",
          StatusBayar: paymentStatus,
          statusBooking: booking.statusBooking
        }];
      }

      return booking.detailBooking.map((detail) => {
        return {
          idBooking: booking.idBooking,
          Nama: booking.pelanggan?.namaPelanggan || "",
          email: booking.pelanggan?.email || "",
          phone: booking.pelanggan?.nomorTelepon || "",
          namaTypeKamar: detail.typeKamar?.namaTypeKamar || "Unknown",
          JumlahPesanKamar: detail.jumlahPesanKamar || 1,
          guests: booking.jumlahTamu || 1,
          tanggalCheckin: formatDate(booking.tanggalCheckin),
          tanggalCheckout: formatDate(booking.tanggalCheckout),
          Subtotal: formatCurrency(detail.subtotal || 0),
          AsalBooking: booking.asalBooking || "Resepsionis",
          StatusBayar: paymentStatus,
          statusBooking: booking.statusBooking
        };
      });
    });

    res.status(200).json(formattedBookings);
  } catch (error) {
    console.error("Failed to search bookings:", error);
    res.status(500).json({
      msg: "Error searching booking data",
      error: error.message,
    });
  }
};

// Function to get proper payment status
function getPaymentStatus(booking) {
  // Check if there are payment records
  if (!booking.pembayarans || booking.pembayarans.length === 0) {
    return "Belum Lunas";
  }
  
  const payment = booking.pembayarans[0];
  
  // If sisaBayar is 0 or payment status indicates completion
  if (payment.sisaBayar === 0 || 
      payment.statusPembayaran === "Lunas" || 
      payment.statusPembayaran === "lunas" || 
      payment.statusPembayaran === "selesai" || 
      payment.statusPembayaran === "Sudah Dibayar") {
    return "Lunas";
  }
  
  // Check detail payments if available
  if (payment.detailPembayaran && payment.detailPembayaran.length > 0) {
    const lastPaymentDetail = payment.detailPembayaran[payment.detailPembayaran.length - 1];
    if (lastPaymentDetail.statusBayar === "Lunas" || 
        lastPaymentDetail.statusBayar === "lunas" ||
        lastPaymentDetail.statusBayar === "selesai") {
      return "Lunas";
    }
  }
  
  return "Belum Lunas";
}

// Get detailed information about a specific booking including restaurant orders
export const getBookingDetailsValidation = async (req, res) => {
  try {
    const { idBooking } = req.params;

    if (!idBooking) {
      return res.status(400).json({ msg: "Booking ID is required" });
    }

    console.log(`Searching for booking with ID: ${idBooking}`);

    // Improved error handling and logging
    try {
      const booking = await Booking.findOne({
        where: {
          idBooking: idBooking,
          // Remove the statusBooking filter to check if the booking exists regardless of status
        },
        include: [
          {
            model: Pelanggan,
            as: "pelanggan",
            attributes: ['idPelanggan', 'namaPelanggan', 'email', 'nomorTelepon'] // Tambahkan idPelanggan
          },
          {
            model: DetailBooking,
            as: "detailBooking",
            include: [
              {
                model: TypeKamar,
                as: "typeKamar",
                attributes: ["idTypeKamar", "namaTypeKamar", "hargaKamar"]
              }
            ]
          },
          {
            model: Pembayaran,
            as: "pembayarans",
            // Use the correct column names from the Pembayaran model
            attributes: ["idPembayaran", "totalTagihan", "statusPembayaran", "tanggalPembayaran", "sisaBayar"],
            include: [
              {
                model: DetailPembayaran,
                as: "detailPembayaran",
                attributes: ["nominalBayar", "statusBayar", "metodePembayaran"]
              }
            ]
          }
        ]
      });

      if (!booking) {
        console.log(`No booking found with ID: ${idBooking}`);
        return res.status(404).json({ msg: `Booking with ID ${idBooking} not found` });
      }
      
      console.log(`Found booking with ID: ${idBooking}, status: ${booking.statusBooking}`);
      
      // Debug customer information
      console.log("Customer data:", {
        pelanggan: booking.pelanggan,
        idPelanggan: booking.pelanggan?.idPelanggan 
      });

      // Ambil pesanan resto berdasarkan idPelanggan
      let pesananResto = [];
      if (booking.pelanggan?.idPelanggan) {
        try {
          console.log(`Searching for restaurant orders with customer ID: ${booking.pelanggan.idPelanggan}`);
      
          // First, let's check if there are any restaurant orders at all for debugging
          const allOrders = await PesananResto.findAll({
            attributes: ["idPesananResto", "idPelanggan", "tanggalPesanResto", "statusPesananResto"],
            limit: 10
          });
          console.log("Sample restaurant orders in database:", allOrders.map(order => ({
            idPesananResto: order.idPesananResto,
            idPelanggan: order.idPelanggan,
            tanggalPesanResto: order.tanggalPesanResto,
            statusPesananResto: order.statusPesananResto
          })));

          // PERBAIKAN: Gunakan nama kolom yang sesuai dengan model
          pesananResto = await PesananResto.findAll({
            where: {
              idPelanggan: booking.pelanggan.idPelanggan
            },
            // PERBAIKAN: Hapus catatanPesanan dari pesananResto karena tidak ada di model
            attributes: [
              "idPesananResto", 
              "tanggalPesanResto", 
              "totalBayar", 
              "statusPesananResto",
              "jenisPesanan",
              "tanggalKehadiran",
              "jumlahPesan"
            ],
            include: [
              {
                model: DetailPesananResto,
                as: "detailPesananResto",
                // PERBAIKAN: Gunakan nama kolom yang sesuai dengan model DetailPesananResto
                attributes: [
                  "idDetailPesanan", // Bukan idDetailPesananResto
                  "jumlahItemPesan", // Bukan jumlah
                  "hargaPermenu", // Bukan hargaSatuan
                  "subtotalBayar", // Bukan subtotal
                  "catatanPesanan", // Ini ada di DetailPesananResto
                  "statusMakanan"
                ],
                include: [
                  {
                    model: Menu,
                    as: "menu",
                    attributes: ["idMenu", "namaMenu", "hargaMenu", "kategoriMenu"]
                  }
                ]
              }
            ]
          });
          
          console.log(`Found ${pesananResto.length} restaurant orders for customer ID: ${booking.pelanggan.idPelanggan}`);
          
          // Additional debugging - log the actual restaurant orders found
          if (pesananResto.length > 0) {
            console.log("Restaurant orders found:", pesananResto.map(order => ({
              idPesananResto: order.idPesananResto,
              tanggalPesanResto: order.tanggalPesanResto,
              totalBayar: order.totalBayar,
              statusPesananResto: order.statusPesananResto,
              detailCount: order.detailPesananResto?.length || 0
            })));
          } else {
            console.log("No restaurant orders found for this customer");
            
            // Let's also check if there are orders with similar customer IDs (maybe there's a data type mismatch)
            const similarOrders = await PesananResto.findAll({
              where: {
                idPelanggan: {
                  [Op.like]: `%${booking.pelanggan.idPelanggan}%`
                }
              },
              attributes: ["idPesananResto", "idPelanggan"],
              limit: 5
            });
            console.log("Orders with similar customer IDs:", similarOrders);
          }
          
        } catch (restoError) {
          console.error("Error fetching restaurant orders:", restoError);
          console.error("Restaurant order query error details:", {
            message: restoError.message,
            stack: restoError.stack
          });
          // Set pesananResto sebagai array kosong jika error
          pesananResto = [];
        }
      } else {
        console.log("No customer ID found in booking data");
      }

      // Calculate total payment and remaining balance - use totalTagihan instead of jumlahPembayaran
      let totalPembayaran = 0;
      if (booking.pembayarans && booking.pembayarans.length > 0) {
        totalPembayaran = booking.pembayarans.reduce((sum, payment) => {
          const amount = parseFloat(payment.totalTagihan || 0);
          return sum + (isNaN(amount) ? 0 : amount);
        }, 0);
      }

      const totalBooking = parseFloat(booking.totalBayar || 0);
      const remainingPayment = isNaN(totalBooking) ? 0 : totalBooking - totalPembayaran;

      // Helper function to safely format dates
      const formatDate = (dateString) => {
        if (!dateString) return "";
        try {
          const date = new Date(dateString);
          if (isNaN(date.getTime())) return dateString; // Return original if invalid
          return date.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
        } catch (error) {
          console.error(`Error formatting date ${dateString}:`, error);
          return dateString; // Return original on error
        }
      };

      // Helper function to format currency
      const formatCurrency = (amount) => {
        if (amount === undefined || amount === null) return "Rp 0";
        try {
          const parsedAmount = parseFloat(amount);
          if (isNaN(parsedAmount)) return "Rp 0";
          return `Rp ${parsedAmount.toLocaleString('id-ID')}`;
        } catch (error) {
          console.error(`Error formatting currency ${amount}:`, error);
          return "Rp 0"; // Return default on error
        }
      };

      // Helper function to map payment status
      const mapStatusPembayaran = (status) => {
        if (!status) return "Belum Lunas";
        return status.toLowerCase() === "paid" || status.toLowerCase() === "lunas" ? "Lunas" : "Belum Lunas";
      };

      // Helper function to map restaurant order status
      const mapStatusPesananResto = (status) => {
        const statusMap = {
          'menunggu konfirmasi': 'Menunggu Konfirmasi',
          'dijadwalkan': 'Dijadwalkan',
          'menunggu': 'Menunggu',
          'sedang dibuat': 'Sedang Dibuat',
          'komplit': 'Komplit',
          'diantar': 'Sedang Diantar'
        };
        return statusMap[status?.toLowerCase()] || status || 'Status Tidak Diketahui';
      };

      // PERBAIKAN: Format restaurant orders data dengan field yang relevan untuk frontend
      const formatRestaurantOrders = (pesananRestoData) => {
        if (!pesananRestoData || pesananRestoData.length === 0) {
          return [];
        }
      
        return pesananRestoData.map(pesanan => ({
          idPesananResto: pesanan.idPesananResto || "",
          tanggalPesanResto: formatDate(pesanan.tanggalPesanResto),
          tanggalKehadiran: formatDate(pesanan.tanggalKehadiran), // Untuk Date kolom
          jenisPesanan: pesanan.jenisPesanan || "", // Untuk Category di header order
          totalBayar: formatCurrency(pesanan.totalBayar || 0),
          statusPesananResto: mapStatusPesananResto(pesanan.statusPesananResto),
          // PERBAIKAN: Tambahkan catatan pesanan di level order
          catatanResto: pesanan.catatanPesanan || "", // Jika ada catatan di level pesanan
          detailPesanan: (pesanan.detailPesananResto || []).map(detail => ({
            idDetailPesanan: detail.idDetailPesanan || "",
            namaMenu: detail.menu?.namaMenu || "Menu Tidak Diketahui", // Menu Item
            kategoriMenu: detail.menu?.kategoriMenu || "", // Category per item
            jumlahItemPesan: detail.jumlahItemPesan || 0, // Quantity - FIXED: gunakan nama field yang benar
            hargaPermenu: formatCurrency(detail.hargaPermenu || 0), // Unit Price - FIXED: gunakan nama field yang benar
            subtotalBayar: formatCurrency(detail.subtotalBayar || 0), // Subtotal - FIXED: gunakan nama field yang benar
            catatanPesanan: detail.catatanPesanan || "", // Catatan khusus per item
            statusMakanan: detail.statusMakanan || "menunggu",
            // PERBAIKAN: Tambahkan field alias untuk frontend compatibility
            jumlah: detail.jumlahItemPesan || 0, // Alias untuk quantity
            hargaSatuan: formatCurrency(detail.hargaPermenu || 0), // Alias untuk unit price
            subtotal: formatCurrency(detail.subtotalBayar || 0) // Alias untuk subtotal
          }))
        }));
      };

      // Calculate total restaurant orders value
      const calculateTotalRestaurantOrders = (pesananRestoData) => {
        if (!pesananRestoData || pesananRestoData.length === 0) return 0;
        
        return pesananRestoData.reduce((total, pesanan) => {
          const amount = parseFloat(pesanan.totalBayar || 0);
          return total + (isNaN(amount) ? 0 : amount);
        }, 0);
      };

      const totalRestaurantOrders = calculateTotalRestaurantOrders(pesananResto);

      // Format booking details for the frontend - with extensive null checks
      const bookingDetails = {
        informasiPemesanan: {
          idBooking: booking.idBooking || "",
          tanggalBooking: formatDate(booking.tanggalBooking),
          asalBooking: booking.asalBooking || "",
          namaPelanggan: booking.pelanggan?.namaPelanggan || "",
          nomorTelepon: booking.pelanggan?.nomorTelepon || "",
          email: booking.pelanggan?.email || ""
        },
        informasiMenginap: {
          tanggalCheckin: formatDate(booking.tanggalCheckin),
          tanggalCheckout: formatDate(booking.tanggalCheckout),
          jumlahTamu: booking.jumlahTamu || 1,
          jumlahKamar: booking.jumlahPesanKamar || 0,
          statusBooking: booking.statusBooking || "Booking",
          statusPembayaran: mapStatusPembayaran(booking.pembayarans?.[0]?.statusPembayaran)
        },
        detailKamar: (booking.detailBooking || []).map(detail => ({
          idDetailBooking: detail.idDetailBooking || "",
          idTypeKamar: detail.typeKamar?.idTypeKamar || "",
          namaTypeKamar: detail.typeKamar?.namaTypeKamar || "Unknown",
          jumlahKamar: detail.jumlahPesanKamar || 0,
          hargaKamar: formatCurrency(detail.typeKamar?.hargaKamar || 0),
          subtotal: formatCurrency(detail.subtotal || 0),
          status: "Belum Dialokasikan", // Default status for rooms not yet allocated
          noKamar: [] // Will be filled later if rooms are allocated
        })),
        // Add restaurant orders information with enhanced debugging
        informasiPesananResto: {
          totalPesananResto: pesananResto?.length || 0,
          totalNilaiPesananResto: formatCurrency(totalRestaurantOrders),
          adaPesananResto: (pesananResto?.length || 0) > 0,
          daftarPesananResto: formatRestaurantOrders(pesananResto || []),
          // Add debugging information
          debugInfo: {
            customerIdFound: !!booking.pelanggan?.idPelanggan,
            customerId: booking.pelanggan?.idPelanggan,
            rawOrdersCount: pesananResto?.length || 0,
            queryExecuted: true
          }
        },
        informasiPembayaran: {
          totalBayar: formatCurrency(booking.totalBayar || 0),
          sudahDibayar: formatCurrency(totalPembayaran),
          kekuranganPembayaran: formatCurrency(remainingPayment),
          statusPembayaran: remainingPayment <= 0 ? "Lunas" : "Belum Lunas",
          riwayatPembayaran: (booking.pembayarans || []).map(payment => ({
            idPembayaran: payment.idPembayaran || "",
            tanggalPembayaran: formatDate(payment.tanggalPembayaran),
            // Use metodePembayaran from the detailPembayaran if it exists
            metodePembayaran: payment.detailPembayaran?.[0]?.metodePembayaran || "Unknown",
            jumlahPembayaran: formatCurrency(payment.totalTagihan) // Use totalTagihan instead of jumlahPembayaran
          }))
        }
      };

      // For debugging
      console.log("Final restaurant order summary:", {
        totalOrders: bookingDetails.informasiPesananResto.totalPesananResto,
        hasOrders: bookingDetails.informasiPesananResto.adaPesananResto,
        totalValue: bookingDetails.informasiPesananResto.totalNilaiPesananResto,
        debugInfo: bookingDetails.informasiPesananResto.debugInfo
      });

      res.status(200).json(bookingDetails);
    } catch (dbError) {
      console.error("Database query error:", dbError);
      res.status(500).json({
        msg: "Error retrieving booking details from database",
        error: dbError.message,
        stack: process.env.NODE_ENV === 'development' ? dbError.stack : undefined
      });
    }
  } catch (error) {
    console.error("Failed to get booking details:", error);
    res.status(500).json({
      msg: "Error retrieving booking details",
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Fixed getAvailableRoomsValidation function
export const getAvailableRoomsValidation = async (req, res) => {
  try {
    console.log("getAvailableRoomsValidation called with query:", req.query);
    const { idTypeKamar, checkInDate, checkOutDate } = req.query;

    if (!idTypeKamar || !checkInDate || !checkOutDate) {
      return res.status(400).json({ 
        msg: "Type room ID, check-in date, and check-out date are required", 
        query: req.query 
      });
    }

    // Handle different date formats including DD/MM/YYYY
    let checkIn, checkOut;
    
    // Try to parse the date regardless of format (handles both YYYY-MM-DD and DD/MM/YYYY)
    if (checkInDate.includes('/')) {
      // Assuming DD/MM/YYYY format
      const [day, month, year] = checkInDate.split('/');
      checkIn = new Date(`${year}-${month}-${day}`);
    } else {
      // Assuming YYYY-MM-DD format
      checkIn = new Date(checkInDate);
    }
    
    if (checkOutDate.includes('/')) {
      // Assuming DD/MM/YYYY format
      const [day, month, year] = checkOutDate.split('/');
      checkOut = new Date(`${year}-${month}-${day}`);
    } else {
      // Assuming YYYY-MM-DD format
      checkOut = new Date(checkOutDate);
    }

    // Validate dates
    if (isNaN(checkIn.getTime()) || isNaN(checkOut.getTime())) {
      return res.status(400).json({ 
        msg: "Invalid date format. Please use either YYYY-MM-DD or DD/MM/YYYY format",
        providedCheckIn: checkInDate,
        providedCheckOut: checkOutDate
      });
    }

    // Find all rooms of the specified type
    const allRooms = await Kamar.findAll({
      where: {
        idTypeKamar: idTypeKamar,
        statusKamar: "tersedia" // Make sure this status matches your database values
      },
      attributes: ['idKamar', 'nomorKamar'],
      include: [
        {
          model: TypeKamar,
          as: "typeKamar",
          attributes: ['namaTypeKamar', 'kapasitasKamar', 'fasilitasKamar']
        }
      ]
    });

    console.log(`Found ${allRooms.length} rooms of type ${idTypeKamar} with status "tersedia"`);

    // Get list of room IDs for the specified type
    const roomIds = allRooms.map(room => room.idKamar);
    
    // Find bookings that overlap with the requested date range
    // Temukan booking yang bentrok berdasarkan type kamar
const overlappingBookings = await Booking.findAll({
  where: {
    [Op.and]: [
      { tanggalCheckin: { [Op.lt]: checkOut } },
      { tanggalCheckout: { [Op.gt]: checkIn } },
      { statusBooking: { [Op.in]: ["Booking", "CheckIn"] } } 
    ]
  },
  include: [
    {
      model: DetailBooking,
      as: "detailBooking",
      where: {
        idTypeKamar: idTypeKamar
      },
      required: true
    }
  ]
});


    // Extract already booked room IDs
    let bookedRoomIds = [];
    overlappingBookings.forEach(booking => {
      booking.detailBooking.forEach(detail => {
        if (detail.idKamar) {
          bookedRoomIds.push(detail.idKamar);
        }
      });
    });

    console.log(`Found ${bookedRoomIds.length} booked rooms: ${JSON.stringify(bookedRoomIds)}`);

    // Filter out booked rooms
    const availableRooms = allRooms.filter(room => !bookedRoomIds.includes(room.idKamar));
    
    console.log(`Returning ${availableRooms.length} available rooms`);
    
    // Return the response in the format expected by the frontend
    res.status(200).json({
      availableRooms: availableRooms.map(room => ({
        idKamar: room.idKamar,
        nomorKamar: room.nomorKamar,
        namaTypeKamar: room.typeKamar?.namaTypeKamar || "",
        kapasitasKamar: room.typeKamar?.kapasitasKamar || 0,
        deskripsi: room.typeKamar?.fasilitasKamar || "",
        status: "tersedia" // This is required by the frontend
      })),
      totalAvailable: availableRooms.length
    });
  } catch (error) {
    console.error("Failed to get available rooms:", error);
    res.status(500).json({
      msg: "Error retrieving available rooms",
      error: error.message,
      stack: error.stack // Including stack trace for debugging
    });
  }
};


// Process check-in
export const processCheckInValidation = async (req, res) => {
  try {
    const { idBooking, roomAllocations } = req.body;
    console.log("Received check-in request:", { idBooking, roomAllocations });

    // Validasi awal
    if (!idBooking || !Array.isArray(roomAllocations) || roomAllocations.length === 0) {
      return res.status(400).json({ msg: "Booking ID and room allocations are required" });
    }

    // Ambil data booking yang masih berstatus 'Booking'
    const booking = await Booking.findOne({
      where: {
        idBooking,
        statusBooking: "Booking"
      },
      include: [
        {
          model: Pembayaran,
          as: "pembayarans"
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
          model: Pelanggan,
          as: "pelanggan" // ditambahkan agar bisa akses nama pelanggan
        }
      ]
    });


    if (!booking) {
      return res.status(404).json({ msg: "Booking not found or already checked in" });
    }

    // Hitung total pembayaran
    const totalPaid = (booking.pembayarans || []).reduce(
      (sum, payment) => sum + parseFloat(payment.totalTagihan || 0),
      0
    );

    if (totalPaid < parseFloat(booking.totalBayar || 0)) {
      return res.status(400).json({
        msg: "Full payment is required before check-in",
        totalAmount: formatCurrency(booking.totalBayar || 0),
        amountPaid: formatCurrency(totalPaid),
        remainingPayment: formatCurrency((booking.totalBayar || 0) - totalPaid)
      });
    }


    // Cek total jumlah kamar yang dipesan
    const totalRoomsBooked = booking.detailBooking.reduce(
      (sum, detail) => sum + (detail.jumlahPesanKamar || 0),
      0
    );


    if (roomAllocations.length !== totalRoomsBooked) {
      return res.status(400).json({
        msg: `All rooms must be allocated. Expected ${totalRoomsBooked} allocations, received ${roomAllocations.length}`
      });
    }

    // Validasi tiap alokasi kamar
    for (const allocation of roomAllocations) {
      const { idDetailBooking, idKamar } = allocation;
      if (!idDetailBooking || !idKamar) {
        return res.status(400).json({ msg: "Each allocation must include idDetailBooking and idKamar" });
      }
      const detailBooking = booking.detailBooking.find(d => d.idDetailBooking === idDetailBooking);
      if (!detailBooking) {
        return res.status(400).json({ msg: `Detail booking with ID ${idDetailBooking} not found` });
      }
      const room = await Kamar.findOne({
        where: {
          idKamar,
          statusKamar: "tersedia"
        }
      });
      if (!room) {
        return res.status(400).json({ msg: `Room with ID ${idKamar} is not available` });
      }
      if (room.idTypeKamar !== detailBooking.idTypeKamar) {
        return res.status(400).json({
          msg: `Room ${idKamar} type mismatch with detail booking ${idDetailBooking}`
        });
      }
    }
    // Update status booking
    await booking.update({ statusBooking: "CheckIn" });
    console.log("Booking status updated to CheckIn");

    // Buat data check-in dan update kamar serta detailBooking
    for (const allocation of roomAllocations) {
      const { idDetailBooking, idKamar } = allocation;
      const checkinId = `CHK-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      await Checkin.create({
        idCheckin: checkinId,
        idBooking: booking.idBooking,
        idKamar: idKamar
      });
      await Kamar.update(
        { statusKamar: "tidak tersedia" },
        { where: { idKamar } }
      );
      await DetailBooking.update(
        { idKamar },
        { where: { idDetailBooking } }
      );
    }
    // Ambil ulang data kamar yang sudah dialokasikan
    const roomDetails = await Promise.all(
      roomAllocations.map(async ({ idDetailBooking, idKamar }) => {
        const room = await Kamar.findByPk(idKamar, {
          include: [
            {
              model: TypeKamar,
              as: "typeKamar",
              attributes: ["namaTypeKamar"]
            }
          ]
        });
        const detail = booking.detailBooking.find(d => d.idDetailBooking === idDetailBooking);
        return {
          idDetailBooking,
          idKamar,
          nomorKamar: room?.nomorKamar || "",
          namaTypeKamar: room?.typeKamar?.namaTypeKamar || "",
          hargaKamar: formatCurrency(detail?.typeKamar?.hargaKamar || 0)
        };
      })
    );
    // Broadcast SSE untuk Room Service setelah check-in berhasil - OPTIONAL, comment jika error
    try {
      // Cari pesanan room service melalui tabel pembayaran
      // Karena relasi Booking -> Pembayaran -> PesananResto
      const pembayaranWithResto = await Pembayaran.findAll({
        where: { 
          idBooking: idBooking,
          idPesananResto: {
            [Op.not]: null // Hanya ambil pembayaran yang memiliki idPesananResto
          }
        },
        include: [
          {
            model: PesananResto,
            as: 'pesananResto', // sesuaikan dengan alias relasi di model
            where: {
              jenisPesanan: ['layanan hotel (Room service)', 'layanan hotel (Dine in)']
            },
            required: true
          }
        ]
      });

      if (pembayaranWithResto && pembayaranWithResto.length > 0) {
        console.log("🟢 Found room service orders through payments for checked-in booking:", pembayaranWithResto.length);
        
        // Data pelanggan
        const namaPelanggan = booking.pelanggan?.namaPelanggan || "Guest";
        
        // Broadcast untuk setiap pesanan room service dengan data kamar yang sudah dialokasikan
        pembayaranWithResto.forEach((pembayaran) => {
          const pesanan = pembayaran.pesananResto;
          
          // Untuk setiap kamar yang dialokasikan, broadcast notification
          roomDetails.forEach((roomDetail) => {
            console.log("🟢 Broadcasting room service notification for:", {
              idPesananResto: pesanan.idPesananResto,
              idPembayaran: pembayaran.idPembayaran,
              nomorKamar: roomDetail.nomorKamar
            });
            
            broadcastNotifRoomServiceResto({
              idPesananResto: pesanan.idPesananResto,
              namaPelanggan: namaPelanggan,
              jenisPesanan: pesanan.jenisPesanan,
              totalBayar: pesanan.totalBayar,
              namaTypeKamar: roomDetail.namaTypeKamar,
              nomorKamar: roomDetail.nomorKamar,
              statusBooking: "CheckIn",
              statusPembayaran: pembayaran.statusPembayaran,
              pesan: `Pelanggan ${namaPelanggan} telah check-in di kamar ${roomDetail.nomorKamar}. ${pesanan.jenisPesanan} dapat diproses.`,
              waktu: new Date()
            });
          });
        });
        
        console.log("🟢 Room service broadcast notifications sent successfully after check-in");
      } else {
        console.log("ℹ️ No room service orders found in payments for this booking");
      }
      
    } catch (broadcastError) {
      console.log("⚠️ Warning: Room service broadcast failed after check-in, but check-in was successful:", broadcastError.message);
      console.log("🔍 Broadcast error details:", broadcastError);
    }

    const updatedBooking = await Booking.findByPk(idBooking);
    console.log("Final booking status:", updatedBooking?.statusBooking);

    res.status(200).json({
      msg: "Check-in processed successfully",
      bookingStatus: updatedBooking?.statusBooking || "Unknown",
      checkedInAt: new Date(),
      informasiPemesanan: {
        idBooking: booking.idBooking,
        namaPelanggan: booking?.pelanggan?.namaPelanggan || "-",
        tanggalCheckin: formatDate(booking.tanggalCheckin),
        tanggalCheckout: formatDate(booking.tanggalCheckout),
        jumlahTamu: booking.jumlahTamu || 1
      },
      roomAllocations: roomDetails
    });
  } catch (error) {
    console.error("Failed to process check-in:", error);
    res.status(500).json({
      msg: "Error processing check-in",
      error: error.message
    });
  }
};


// Generate check-in receipt
export const generateReceiptValidation = async (req, res) => {
  try {
    const { idBooking } = req.params;

    if (!idBooking) {
      return res.status(400).json({ msg: "Booking ID is required" });
    }

    const booking = await Booking.findOne({
      where: { idBooking },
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
              as: "typeKamar"
            },
            {
              model: Kamar,
              as: "kamar"
            }
          ]
        },
        {
          model: Pembayaran,
          as: "pembayarans",
          include: [
            {
              model: DetailPembayaran,
              as: "detailPembayaran",
              attributes: ["nominalBayar", "statusBayar", "metodePembayaran"]
            }
          ]
        }
      ]
    });

    if (!booking) {
      return res.status(404).json({ msg: "Booking not found" });
    }

    // Check if booking has been checked in
    if (booking.statusBooking !== "CheckIn") {
      return res.status(400).json({ msg: "Cannot generate receipt for booking that hasn't been checked in" });
    }

    // Calculate stay duration
    const checkInDate = new Date(booking.tanggalCheckin);
    const checkOutDate = new Date(booking.tanggalCheckout);
    const durationMs = checkOutDate.getTime() - checkInDate.getTime();
    const durationDays = Math.ceil(durationMs / (1000 * 60 * 60 * 24));

    // Format receipt data
    const receiptData = {
      hotel: {
        name: "Hotel Ugul-Ugul",
        address: "Jl. Example Street No. 123",
        city: "Example City",
        phone: "+62 123 4567 890",
        email: "info@hotelugulugul.com"
      },
      booking: {
        idBooking: booking.idBooking,
        checkInDate: formatDate(booking.tanggalCheckin),
        checkOutDate: formatDate(booking.tanggalCheckout),
        duration: durationDays,
        guestName: booking.pelanggan?.namaPelanggan || "",
        phone: booking.pelanggan?.nomorTelepon || "",
        email: booking.pelanggan?.email || ""
      },
      rooms: booking.detailBooking?.map(detail => ({
        roomType: detail.typeKamar?.namaTypeKamar || "",
        roomNumber: detail.kamar?.nomorKamar || "",
        pricePerNight: formatCurrency(detail.hargaPerUnitKamar || 0),
        quantity: detail.jumlahPesanKamar || 1,
        subtotal: formatCurrency(detail.subtotal || 0)
      })) || [],
      payment: {
        totalAmount: formatCurrency(booking.totalBayar || 0),
        // Get payment method from detailPembayaran
        paymentMethod: booking.pembayarans?.[0]?.detailPembayaran?.[0]?.metodePembayaran || "Tunai",
        paymentDate: formatDate(booking.pembayarans?.[0]?.tanggalPembayaran),
        paymentStatus: mapStatusPembayaran(booking.pembayarans?.[0]?.statusPembayaran)
      },
      checkIn: {
        checkInDate: formatDate(booking.tanggalCheckin),
        guestCount: booking.jumlahTamu || 1
      },
      generatedAt: new Date().toISOString()
    };

    res.status(200).json(receiptData);
  } catch (error) {
    console.error("Failed to generate receipt:", error);
    res.status(500).json({
      msg: "Error generating receipt",
      error: error.message,
    });
  }
};