import Booking from "../../models/hotel/bookingModel.js";
import DetailBooking from "../../models/hotel/detailBookingModel.js";
import TypeKamar from "../../models/hotel/typeKamarModel.js";
import Pembayaran from "../../models/umum/pembayaranModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import Checkin from "../../models/hotel/checkinModel.js";
import Kamar from "../../models/hotel/kamarModel.js";

export const getStatusCheckOut = async (req, res) => {
  try {
    console.log("Fetching check-out bookings...");
    
    // Get all bookings with statusBooking = "Checkout"
    const bookings = await Booking.findAll({
      where: {
        statusBooking: "Checkout" // Filter only bookings with "Checkout" status
      },
      include: [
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
          attributes: ["statusPembayaran", "totalTagihan", "sisaBayar", "idPembayaran"]
        },
        {
          model: Pelanggan,
          as: "pelanggan",
          attributes: ["idPelanggan", "namaPelanggan", "email", "nomorTelepon"]
        }
      ],
      order: [["tanggalBooking", "DESC"]],
    });

    console.log(`Found ${bookings.length} checkout bookings`);
    
    // Helper function untuk format tanggal
    const formatDate = (date) => {
      if (!date) return '-';
      const d = new Date(date);
      return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
    };

    // Helper function untuk format angka
    const formatNumber = (num) => {
      if (!num) return '0';
      return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    };

    // Helper function untuk status pembayaran
    const getPaymentStatus = (payments) => {
      if (!payments || payments.length === 0) return "Belum Lunas";
      
      // Check if any payment is not 'selesai' or has remaining balance
      const hasUnpaidBill = payments.some(
        payment => payment.statusPembayaran !== "selesai" || payment.sisaBayar > 0
      );
      
      return hasUnpaidBill ? "Belum Lunas" : "Lunas";
    };

    // Helper function untuk menentukan sumber booking dari ID
    const determineBookingSource = (bookingId) => {
      if (!bookingId) return "Direct";
      if (bookingId.startsWith("OYO")) return "OYO";
      if (bookingId.startsWith("AG")) return "Agoda";
      if (bookingId.startsWith("TR")) return "Traveloka";
      if (bookingId.startsWith("HTL-R")) return "Resepsionis";
      return "Direct";
    };

    // Process the checkout data with CORRECTED room number lookup
    const updatedCheckoutItems = await Promise.all(bookings.map(async (booking) => {
      // Get detail booking data
      const detail = booking.detailBooking && booking.detailBooking.length > 0 ? 
                  booking.detailBooking[0] : null;
      
      // Get room type
      let typeKamar = "Belum ditentukan";
      let idTypeKamar = null;
      if (detail && detail.typeKamar) {
        typeKamar = detail.typeKamar.namaTypeKamar || "Belum ditentukan";
        idTypeKamar = detail.typeKamar.idTypeKamar;
      }
      
      // Get subtotal from payments
      let subtotal = 0;
      if (booking.pembayarans && booking.pembayarans.length > 0) {
        subtotal = booking.pembayarans.reduce((total, payment) => total + (payment.totalTagihan || 0), 0);
      }
      
      // Initialize room number as "Belum ditentukan"
      let roomNumber = "Belum ditentukan";
      
      try {
        // Strategi 1: Cari nomor kamar melalui data check-in
        const checkinRecords = await Checkin.findAll({
          where: { 
            idBooking: booking.idBooking 
          }
        });
        
        console.log(`Found ${checkinRecords.length} check-in records for booking ${booking.idBooking}`);
        
        if (checkinRecords && checkinRecords.length > 0) {
          // Get the idKamar from the checkin record
          const idKamar = checkinRecords[0].idKamar;
          
          if (idKamar) {
            // Look up the room by ID
            const room = await Kamar.findByPk(idKamar);
            if (room) {
              roomNumber = room.nomorKamar;
              console.log(`Room number found via check-in record: ${roomNumber}`);
            } else {
              console.log(`Room with ID ${idKamar} not found in database`);
            }
          } else {
            console.log(`Check-in record exists but has no idKamar for booking ${booking.idBooking}`);
          }
        } else {
          console.log(`No check-in records found for booking ${booking.idBooking}, trying alternative methods`);
          
          // Strategi 2: Coba temukan kamar berdasarkan relasi dengan booking
          // Cek apakah booking memiliki idKamar langsung
          if (booking.idKamar) {
            const room = await Kamar.findByPk(booking.idKamar);
            if (room) {
              roomNumber = room.nomorKamar;
              console.log(`Room number found via booking's idKamar: ${roomNumber}`);
            }
          } 
          // Strategi 3: Jika masih belum ketemu, cari kamar berdasarkan tipe yang sama
          else if (idTypeKamar) {
            // Cari kamar yang pernah digunakan (tidak available) dengan tipe yang sama
            const occupiedRoom = await Kamar.findOne({
              where: {
                idTypeKamar: idTypeKamar,
                statusKamar: "Not Available"
              },
              attributes: ["nomorKamar", "idKamar"]
            });
            
            if (occupiedRoom) {
              roomNumber = occupiedRoom.nomorKamar;
              console.log(`Found occupied room ${roomNumber} of matching type`);
            } else {
              console.log(`No occupied rooms found of type ${idTypeKamar}`);
              
              // Strategi 4: Ambil kamar dengan tipe yang sama (meskipun available)
              const anyRoomOfType = await Kamar.findOne({
                where: {
                  idTypeKamar: idTypeKamar
                },
                attributes: ["nomorKamar", "idKamar"]
              });
              
              if (anyRoomOfType) {
                roomNumber = anyRoomOfType.nomorKamar;
                console.log(`Using available room ${roomNumber} of matching type as fallback`);
              }
            }
          }
        }
      } catch (roomError) {
        console.error(`Error fetching room number for booking ${booking.idBooking}:`, roomError);
      }
      
      // Return the formatted data for this checkout booking
      return {
        IDPesanan: booking.idBooking,
        Nama: booking.pelanggan?.namaPelanggan || booking.namaPemesan || "Tamu",
        TypeKamar: typeKamar,
        No_Kmr: roomNumber,
        TglCheck_in: formatDate(booking.tanggalCheckIn || booking.tanggalCheckin),
        TglCheck_out: formatDate(booking.tanggalCheckOut || booking.tanggalCheckout),
        Subtotal: `Rp. ${formatNumber(Math.floor(subtotal || booking.totalBayar || 0))}`,
        SumberBooking: booking.asalBooking || determineBookingSource(booking.idBooking),
        StatusBayar: getPaymentStatus(booking.pembayarans),
        // Additional fields for detail modal (matching check-in structure)
        email: booking.pelanggan ? booking.pelanggan.email : null,
        phone: booking.pelanggan ? booking.pelanggan.nomorTelepon : null,
        guests: detail ? detail.jumlahTamu || 1 : 1,
        roomCount: detail ? detail.jumlahKamar || 1 : 1
      };
    }));

    // Log the processed data
    console.log("Final check-out data:", JSON.stringify(updatedCheckoutItems, null, 2));

    res.json(updatedCheckoutItems);
  } catch (error) {
    console.error("Gagal mengambil data check-out:", error);
    res.status(500).json({
      msg: "Terjadi kesalahan saat mengambil data check-out",
      error: error.message,
      stack: error.stack
    });
  }
};

// Get specific check-out data by ID
export const getCheckoutById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const booking = await Booking.findOne({
      where: {
        idBooking: id,
        statusBooking: "Check-out"
      },
      include: [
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
          attributes: ["statusPembayaran"]
        },
        {
          model: Pelanggan,
          as: "pelanggan",
          attributes: ["idPelanggan", "namaPelanggan", "email", "nomorTelepon"]
        }
      ]
    });

    if (!booking) {
      return res.status(404).json({
        msg: "Data check-out tidak ditemukan"
      });
    }

    // Format the data for the response
    const detail = booking.detailBooking?.[0];
    const formattedData = {
      IDPesanan: booking.idBooking,
      Nama: booking.pelanggan?.namaPelanggan || booking.namaPemesan || "Tamu",
      email: booking.pelanggan?.email || "guest@example.com",
      phone: booking.pelanggan?.nomorTelepon || "081234567890",
      TypeKamar: detail?.typeKamar?.namaTypeKamar ?? "Tipe Kamar Tidak Ditemukan",
      No_Kmr: detail?.nomorKamar || "Belum ditentukan",
      TglCheck_in: formatDate(booking.tanggalCheckIn || booking.tanggalCheckin),
      TglCheck_out: formatDate(booking.tanggalCheckOut || booking.tanggalCheckout),
      guests: booking.jumlahTamu || 1,
      Subtotal: detail?.subtotal ? `Rp. ${formatNumber(detail.subtotal)}` : `Rp. ${formatNumber(booking.totalBayar || 0)}`,
      roomCount: booking.detailBooking?.length || 1,
      SumberBooking: booking.asalBooking,
      StatusBayar: getPaymentStatus(booking.pembayarans?.[0]?.statusPembayaran)
    };

    res.json(formattedData);
  } catch (error) {
    console.error("Gagal mengambil data check-out by ID:", error);
    res.status(500).json({
      msg: "Terjadi kesalahan saat mengambil data check-out",
      error: error.message,
    });
  }
};

// Update payment status
export const updatePaymentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentStatus } = req.body;
    
    // Validate input
    if (!paymentStatus || !['Lunas', 'Belum Lunas'].includes(paymentStatus)) {
      return res.status(400).json({ 
        msg: 'Status pembayaran tidak valid. Gunakan "Lunas" atau "Belum Lunas"' 
      });
    }

    // Find existing pembayaran
    const pembayaran = await Pembayaran.findOne({
      where: { idBooking: id }
    });

    if (pembayaran) {
      // Update existing payment
      await pembayaran.update({
        statusPembayaran: paymentStatus === 'Lunas' ? 'selesai' : 'belum'
      });
    } else {
      // Create new payment if it doesn't exist
      await Pembayaran.create({
        idBooking: id,
        statusPembayaran: paymentStatus === 'Lunas' ? 'selesai' : 'belum',
        tanggalPembayaran: new Date()
      });
    }
    
    res.json({
      msg: "Status pembayaran berhasil diperbarui",
      IDPesanan: id,
      StatusBayar: paymentStatus
    });
  } catch (error) {
    console.error("Gagal memperbarui status pembayaran:", error);
    res.status(500).json({
      msg: "Terjadi kesalahan saat memperbarui status pembayaran",
      error: error.message,
    });
  }
};

// Update checkout data
export const updateCheckoutData = async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      tglCheckOut, 
      subtotal, 
      statusBayar 
    } = req.body;
    
    // Find the booking
    const booking = await Booking.findOne({
      where: {
        idBooking: id,
        statusBooking: "Check-out"
      }
    });

    if (!booking) {
      return res.status(404).json({
        msg: "Data check-out tidak ditemukan"
      });
    }

    // Update booking data
    const updateData = {};
    if (tglCheckOut) updateData.tanggalCheckOut = new Date(tglCheckOut);
    if (subtotal) updateData.totalBayar = parseFloat(subtotal.replace(/[^\d]/g, ''));

    await booking.update(updateData);

    // Update payment status if provided
    if (statusBayar) {
      const pembayaran = await Pembayaran.findOne({
        where: { idBooking: id }
      });

      if (pembayaran) {
        await pembayaran.update({
          statusPembayaran: statusBayar === 'Lunas' ? 'selesai' : 'belum'
        });
      } else {
        await Pembayaran.create({
          idBooking: id,
          statusPembayaran: statusBayar === 'Lunas' ? 'selesai' : 'belum',
          tanggalPembayaran: new Date()
        });
      }
    }

    res.json({
      msg: "Data check-out berhasil diperbarui",
      IDPesanan: id
    });
  } catch (error) {
    console.error("Gagal memperbarui data check-out:", error);
    res.status(500).json({
      msg: "Terjadi kesalahan saat memperbarui data check-out",
      error: error.message,
    });
  }
};

// Process payment for checkout
export const processPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      paymentMethod, 
      paymentAmount
    } = req.body;
    
    // Validate required fields
    if (!paymentMethod || !paymentAmount) {
      return res.status(400).json({ 
        msg: 'Data pembayaran tidak lengkap' 
      });
    }

    // Check if booking exists
    const booking = await Booking.findOne({
      where: {
        idBooking: id,
        statusBooking: "Check-out"
      }
    });

    if (!booking) {
      return res.status(404).json({
        msg: "Data check-out tidak ditemukan"
      });
    }

    // Find existing payment or create new one
    const [pembayaran, created] = await Pembayaran.findOrCreate({
      where: { idBooking: id },
      defaults: {
        metodePembayaran: paymentMethod,
        jumlahPembayaran: parseFloat(paymentAmount.replace(/[^\d]/g, '')),
        tanggalPembayaran: new Date(),
        statusPembayaran: 'selesai'
      }
    });

    if (!created) {
      // Update existing payment
      await pembayaran.update({
        metodePembayaran: paymentMethod,
        jumlahPembayaran: parseFloat(paymentAmount.replace(/[^\d]/g, '')),
        tanggalPembayaran: new Date(),
        statusPembayaran: 'selesai'
      });
    }

    res.json({
      msg: "Pembayaran berhasil diproses",
      IDPesanan: id,
      IDPembayaran: pembayaran.idPembayaran,
      StatusBayar: "Lunas"
    });
  } catch (error) {
    console.error("Gagal memproses pembayaran:", error);
    res.status(500).json({
      msg: "Terjadi kesalahan saat memproses pembayaran",
      error: error.message,
    });
  }
};

// Helper function to format date
const formatDate = (dateString) => {
  if (!dateString) return "";
  const date = new Date(dateString);
  return `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear()}`;
};

// Helper function to format numbers
const formatNumber = (number) => {
  if (!number) return "0";
  // Konversi ke number jika input adalah string
  const num = typeof number === 'string' ? parseFloat(number.replace(/[^\d]/g, '')) : number;
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};

// Helper function for payment status
const getPaymentStatus = (status) => {
  if (status === "selesai") return "Lunas";
  return "Belum Lunas";
};