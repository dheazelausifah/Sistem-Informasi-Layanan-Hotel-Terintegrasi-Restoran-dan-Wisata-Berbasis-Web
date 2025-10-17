import Booking from "../../models/hotel/bookingModel.js";
import DetailBooking from "../../models/hotel/detailBookingModel.js";
import TypeKamar from "../../models/hotel/typeKamarModel.js";
import Pembayaran from "../../models/umum/pembayaranModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import { Op } from "sequelize";

// Format dates from YYYY-MM-DD to DD/MM/YYYY for frontend display
const formatDate = (dateString) => {
  if (!dateString) return "";
  const date = new Date(dateString);
  return `${String(date.getDate()).padStart(2, "0")}/${String(
    date.getMonth() + 1
  ).padStart(2, "0")}/${date.getFullYear()}`;
};

// Helper function to format currency
const formatCurrency = (amount) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount);
};

// Helper function for payment status mapping to match frontend expectations
const mapStatusPembayaran = (status) => {
  const mapping = {
    lunas: "Lunas",
    belumlunas: "Belum Lunas",
    pending: "Belum Lunas",
    cancelled: "Dibatalkan",
    "sudah dibayar": "Lunas",
    selesai: "Lunas",
  };
  return mapping[status?.toLowerCase()] || "Belum Lunas";
};

// Unified helper function to determine payment status
const determinePaymentStatus = (payments, totalAmount = null) => {
  if (!payments || payments.length === 0) {
    return "Belum Lunas";
  }

  // Check if there's any payment with status "lunas" or "selesai"
  const hasFullPayment = payments.some(
    (payment) =>
      payment.statusPembayaran?.toLowerCase() === "lunas" ||
      payment.statusPembayaran?.toLowerCase() === "selesai"
  );

  if (hasFullPayment) {
    return "Lunas";
  }

  // If totalAmount is provided, check if payment is partially made
  if (totalAmount !== null) {
    // Calculate total paid amount
    const totalPaid = payments.reduce((sum, payment) => {
      // If payment has sisaBayar field, use it to calculate
      if (
        payment.sisaBayar !== null &&
        payment.sisaBayar !== undefined &&
        payment.totalTagihan !== null &&
        payment.totalTagihan !== undefined
      ) {
        return sum + (payment.totalTagihan - payment.sisaBayar);
      } else if (
        payment.jumlahPembayaran !== null &&
        payment.jumlahPembayaran !== undefined
      ) {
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

// Controller untuk mengambil status booking
export const getBookingStatus = async (req, res) => {
  try {
    // Log the query to help with debugging
    console.log("Starting getBookingStatus query...");

    const bookings = await Booking.findAll({
      // Tambahkan filter statusBooking untuk hanya mengambil booking dengan status "Booking"
      where: {
        statusBooking: "Booking",
      },
      include: [
        {
          model: Pelanggan,
          as: "pelanggan", // Pastikan alias ini sesuai dengan model association
          attributes: ["namaPelanggan", "email", "nomorTelepon"],
          required: false,
        },
        {
          model: DetailBooking,
          as: "detailBooking", // Pastikan alias ini sesuai dengan model association
          required: false,
          include: [
            {
              model: TypeKamar,
              as: "typeKamar", // Pastikan alias ini sesuai dengan model association
              attributes: ["idTypeKamar", "namaTypeKamar", "hargaKamar"],
              required: false,
            },
          ],
        },
      ],
      order: [["tanggalBooking", "DESC"]],
    });

    // Log that bookings were fetched
    console.log(
      `Successfully fetched ${bookings.length} bookings with status "Booking"`
    );

    // Separate query to fetch payment data
    const bookingIds = bookings.map((booking) => booking.idBooking);
    const payments = await Pembayaran.findAll({
      where: {
        idBooking: {
          [Op.in]: bookingIds,
        },
      },
    });

    // Create a map of booking IDs to their payments
    const paymentsByBookingId = {};
    payments.forEach((payment) => {
      if (!paymentsByBookingId[payment.idBooking]) {
        paymentsByBookingId[payment.idBooking] = [];
      }
      paymentsByBookingId[payment.idBooking].push(payment);
    });

    // Format the data to match what the frontend expects
    const formattedBookings = bookings.flatMap((booking) => {
      // Get payments for this booking
      const bookingPayments = paymentsByBookingId[booking.idBooking] || [];

      // Tentukan status pembayaran berdasarkan data pembayaran
      const paymentStatus = determinePaymentStatus(
        bookingPayments,
        booking.totalBayar
      );

      // Handle cases where detailBooking might be null or empty
      if (!booking.detailBooking || booking.detailBooking.length === 0) {
        // Return a basic booking entry even without details
        return [
          {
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
            statusBooking: booking.statusBooking || "Booking",
          },
        ];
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
          statusBooking: booking.statusBooking || "Booking",
        };
      });
    });

    console.log(`Formatted ${formattedBookings.length} booking entries`);
    res.status(200).json(formattedBookings);
  } catch (error) {
    console.error("Failed to fetch booking status data:", error);
    res.status(500).json({
      msg: "Error retrieving booking data",
      error: error.message,
    });
  }
};

// Update booking details endpoint to match frontend's edit functionality
// Update booking details endpoint
export const updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      namaTypeKamar,
      tanggalCheckout,
      JumlahPesanKamar,
      guests,
      nomorTelepon,
    } = req.body;

    console.log(`Updating booking ${id} with:`, {
      namaTypeKamar,
      tanggalCheckout,
      JumlahPesanKamar,
      guests,
      nomorTelepon,
    });

    // Find the booking to update with customer association
    const booking = await Booking.findByPk(id, {
      include: [
        {
          model: Pelanggan,
          as: "pelanggan",
          required: false,
        },
        {
          model: DetailBooking,
          as: "detailBooking",
          required: false,
          include: [
            {
              model: TypeKamar,
              as: "typeKamar",
              required: false,
            },
          ],
        },
      ],
    });

    if (!booking) {
      return res.status(404).json({ msg: "Booking not found" });
    }

    // Find the type room by name
    const typeKamar = await TypeKamar.findOne({
      where: { namaTypeKamar },
    });

    if (!typeKamar) {
      return res.status(404).json({ msg: "Room type not found" });
    }

    // Parse the checkout date
    const checkoutDate = new Date(tanggalCheckout);

    // Update booking details
    await booking.update({
      tanggalCheckout: checkoutDate,
      jumlahTamu: guests,
    });

    // Update customer's phone number if provided
    if (nomorTelepon !== undefined && nomorTelepon !== null) {
      if (booking.pelanggan) {
        console.log(
          `Updating phone number for customer ${booking.pelanggan.idPelanggan} to ${nomorTelepon}`
        );
        await booking.pelanggan.update({ nomorTelepon });
      } else {
        console.warn("No associated customer found for this booking");
      }
    }

    // Update booking details
    if (booking.detailBooking && booking.detailBooking.length > 0) {
      const detail = booking.detailBooking[0];

      // Calculate new subtotal
      const hargaKamar = typeKamar.hargaKamar;
      const daysStay = Math.ceil(
        (checkoutDate - new Date(booking.tanggalCheckin)) /
          (1000 * 60 * 60 * 24)
      );
      const subtotal = hargaKamar * JumlahPesanKamar * (daysStay || 1);

      await detail.update({
        idTypeKamar: typeKamar.idTypeKamar,
        jumlahPesanKamar: JumlahPesanKamar,
        hargaPerUnitKamar: hargaKamar,
        subtotal: subtotal,
      });

      // Update the total payment amount in the booking
      await booking.update({
        totalBayar: subtotal,
        jumlahPesanKamar: JumlahPesanKamar,
      });
    } else {
      // If no detail exists, create one
      const daysStay =
        Math.ceil(checkoutDate - new Date(booking.tanggalCheckin)) /
        (1000 * 60 * 60 * 24);
      const subtotal =
        typeKamar.hargaKamar * JumlahPesanKamar * (daysStay || 1);

      await DetailBooking.create({
        idBooking: booking.idBooking,
        idTypeKamar: typeKamar.idTypeKamar,
        jumlahPesanKamar: JumlahPesanKamar,
        hargaPerUnitKamar: typeKamar.hargaKamar,
        subtotal: subtotal,
      });

      // Update the booking with new total
      await booking.update({
        totalBayar: subtotal,
        jumlahPesanKamar: JumlahPesanKamar,
      });
    }

    // Fetch updated booking data with customer information
    const updatedBooking = await Booking.findByPk(id, {
      include: [
        {
          model: Pelanggan,
          as: "pelanggan",
          attributes: ["namaPelanggan", "email", "nomorTelepon"],
          required: false,
        },
      ],
    });

    res.status(200).json({
      msg: "Booking data updated successfully",
      updatedData: {
        idBooking: booking.idBooking,
        tanggalCheckout: checkoutDate,
        typeKamar: namaTypeKamar,
        jumlahKamar: JumlahPesanKamar,
        jumlahTamu: guests,
        nomorTelepon: updatedBooking.pelanggan?.nomorTelepon || nomorTelepon,
      },
    });
  } catch (error) {
    console.error("Error updating booking:", error);
    res.status(500).json({
      msg: "Failed to update booking data",
      error: error.message,
    });
  }
};
