import React, { useState, useEffect } from "react";
import {
  FaTimes,
  FaSave,
  FaCalendarAlt,
  FaMoneyBillWave,
  FaExclamationTriangle,
  FaClock,
} from "react-icons/fa";

const EditCheckInModal = ({
  showModal,
  closeModal,
  booking = {}, // Default empty object
  onUpdateSuccess,
  onPaymentRequired,
}) => {
  const [editedBooking, setEditedBooking] = useState({
    TglCheck_in: "",
    TglCheck_out: "",
    TypeKamar: "",
    No_Kmr: "",
    IDPesanan: "",
    roomCount: 1,
    guests: 1,
  });
  const [roomTypes, setRoomTypes] = useState([]);
  const [roomPrices, setRoomPrices] = useState({});
  const [loading, setLoading] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [priceCalculation, setPriceCalculation] = useState({
    originalPrice: 0,
    newPrice: 0,
    additionalCost: 0,
    originalNights: 0,
    newNights: 0,
    additionalNights: 0,
    pricePerNight: 0,
    // API-based fields
    originalAmount: undefined,
    extensionCost: 0,
    newTotalAmount: 0,
  });
  const [errors, setErrors] = useState({});
  const [paymentId, setPaymentId] = useState(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [error, setError] = useState("");

  // Function to reset error
  const resetError = () => {
    setError("");
    setErrors({});
  };

  // Function untuk calculate extension cost menggunakan API backend
  const calculateExtensionCost = async (newCheckoutDate) => {
    if (!newCheckoutDate || !paymentId) {
      console.log("⚠️ Missing data for API calculation:", {
        newCheckoutDate,
        paymentId,
      });
      return;
    }

    setCalculating(true);
    resetError();

    try {
      console.log("🔍 Calculating extension cost...");
      console.log("Payment ID:", paymentId);
      console.log("New checkout date:", newCheckoutDate);

      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/billing/${paymentId}/extension/calculate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            newCheckoutDate: newCheckoutDate,
          }),
        }
      );

      const result = await response.json();
      console.log("📊 Extension calculation result:", result);

      if (response.ok && result.status === "success") {
        const data = result.data;
        setPriceCalculation((prev) => ({
          ...prev,
          originalAmount: data.originalAmount || 0,
          extensionCost: data.extensionCost || 0,
          newTotalAmount: data.newTotalAmount || 0,
          additionalNights: data.additionalDays || 0,
          pricePerNight: data.pricePerNight || prev.pricePerNight,
          breakdown: data.breakdown || {},
        }));

        console.log("✅ Price calculation updated:", {
          additionalNights: data.additionalDays,
          extensionCost: data.extensionCost,
          newTotal: data.newTotalAmount,
        });
      } else {
        const errorMsg =
          result.message || "Gagal menghitung biaya perpanjangan";
        console.error("❌ Error calculating extension:", errorMsg);
        setError(errorMsg);
        // Keep manual calculation as fallback
        calculateManualExtension(newCheckoutDate);
      }
    } catch (error) {
      console.error("❌ Network error calculating extension:", error);
      const errorMsg = "Terjadi kesalahan jaringan saat menghitung biaya";
      setError(errorMsg);
      // Fallback to manual calculation
      calculateManualExtension(newCheckoutDate);
    } finally {
      setCalculating(false);
    }
  };

  // Manual calculation fallback
  const calculateManualExtension = (newCheckoutDate) => {
    if (
      !newCheckoutDate ||
      !editedBooking.TglCheck_in ||
      !booking?.TglCheck_out
    ) {
      console.log("⚠️ Missing data for manual calculation");
      return;
    }

    try {
      const checkInDate = new Date(editedBooking.TglCheck_in);
      const originalCheckOutDate = new Date(
        formatDateForInput(booking.TglCheck_out)
      );
      const newCheckOutDate = new Date(newCheckoutDate);

      // Validate dates
      if (
        isNaN(checkInDate.getTime()) ||
        isNaN(originalCheckOutDate.getTime()) ||
        isNaN(newCheckOutDate.getTime())
      ) {
        console.error("Invalid dates for calculation");
        return;
      }

      const originalNights = Math.ceil(
        (originalCheckOutDate - checkInDate) / (1000 * 60 * 60 * 24)
      );
      const newNights = Math.ceil(
        (newCheckOutDate - checkInDate) / (1000 * 60 * 60 * 24)
      );
      const additionalNights = Math.max(0, newNights - originalNights);

      const roomCount = parseInt(editedBooking.roomCount) || 1;
      const pricePerNight = roomPrices[editedBooking.TypeKamar] || 179000;

      const originalPrice = pricePerNight * originalNights * roomCount;
      const newPrice = pricePerNight * newNights * roomCount;
      const additionalCost = pricePerNight * additionalNights * roomCount;

      console.log("Manual calculation:", {
        checkIn: editedBooking.TglCheck_in,
        originalCheckOut: booking.TglCheck_out,
        newCheckOut: newCheckoutDate,
        originalNights,
        newNights,
        additionalNights,
        pricePerNight,
        roomCount,
        originalPrice,
        newPrice,
        additionalCost,
      });

      setPriceCalculation((prev) => ({
        ...prev,
        originalPrice,
        newPrice,
        additionalCost,
        originalNights,
        newNights,
        additionalNights,
        pricePerNight,
        // Reset API fields to indicate manual calculation
        originalAmount: undefined,
        extensionCost: additionalCost,
        newTotalAmount: newPrice,
      }));
    } catch (error) {
      console.error("Error in manual calculation:", error);
    }
  };

  // Function untuk confirm extension menggunakan API backend
  const confirmExtendStay = async () => {
    const extensionCost =
      priceCalculation.extensionCost || priceCalculation.additionalCost;

    if (!paymentId || !selectedDate || extensionCost <= 0) {
      setError("Data perpanjangan tidak lengkap atau tidak ada biaya tambahan");
      return;
    }

    setLoading(true);
    resetError();

    try {
      console.log("🔍 Confirming stay extension...");
      console.log("Payment ID:", paymentId);
      console.log("New checkout date:", selectedDate);
      console.log("Extension cost:", extensionCost);

      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/billing/${paymentId}/extension/confirm`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            newCheckoutDate: selectedDate,
            extensionCost: extensionCost,
          }),
        }
      );

      const result = await response.json();
      console.log("📊 Extension confirmation result:", result);

      if (response.ok && result.status === "success") {
        console.log("✅ Stay extension confirmed successfully");

        // Show success message with details
        const successMessage =
          `Perpanjangan masa menginap berhasil!\n\n` +
          `Tanggal checkout baru: ${formatDateDisplay(selectedDate)}\n` +
          `Biaya perpanjangan: ${formatCurrency(result.data.extensionCost)}\n` +
          `Total tagihan baru: ${formatCurrency(result.data.newTotalBill)}\n` +
          `Sisa yang harus dibayar: ${formatCurrency(result.data.newBalance)}`;

        alert(successMessage);

        // Close modal
        closeModal();

        // Refresh data
        if (onUpdateSuccess) {
          onUpdateSuccess(result.data);
        }

        // Refresh page untuk update data terbaru
        setTimeout(() => {
          window.location.reload();
        }, 500);
      } else {
        const errorMsg =
          result.message || "Gagal mengkonfirmasi perpanjangan masa menginap";
        console.error("❌ Error confirming extension:", errorMsg);
        setError(errorMsg);
      }
    } catch (error) {
      console.error("❌ Network error confirming extension:", error);
      const errorMsg =
        "Terjadi kesalahan jaringan saat mengkonfirmasi perpanjangan";
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // Handle date change dengan auto-calculate
  const handleDateChange = (e) => {
    const newDate = e.target.value;
    setSelectedDate(newDate);
    resetError(); // Reset error ketika user ubah tanggal

    // Auto calculate ketika tanggal berubah
    if (newDate) {
      if (paymentId) {
        calculateExtensionCost(newDate);
      } else {
        calculateManualExtension(newDate);
      }
    } else {
      // Reset calculation jika tanggal dihapus
      setPriceCalculation((prev) => ({
        ...prev,
        originalPrice: 0,
        newPrice: 0,
        additionalCost: 0,
        originalNights: 0,
        newNights: 0,
        additionalNights: 0,
        extensionCost: 0,
        newTotalAmount: 0,
      }));
    }
  };

  // Fungsi bantu untuk format tanggal ke input HTML (YYYY-MM-DD)
  const formatDateForInput = (dateString) => {
    if (!dateString) return "";

    // Handle DD/MM/YYYY format
    if (dateString.includes("/")) {
      const parts = dateString.split("/");
      if (parts.length === 3) {
        const day = parts[0].padStart(2, "0");
        const month = parts[1].padStart(2, "0");
        const year = parts[2];
        return `${year}-${month}-${day}`;
      }
    }

    // Handle YYYY-MM-DD format
    if (dateString.includes("-")) {
      const parts = dateString.split("-");
      if (parts.length === 3 && parts[0].length === 4) {
        return dateString;
      }
    }

    return "";
  };

  // Function to calculate nights between two dates
  const calculateNights = (checkIn, checkOut) => {
    if (!checkIn || !checkOut) return 0;

    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);

    if (checkOutDate <= checkInDate) return 0;

    const timeDifference = checkOutDate - checkInDate;
    const nights = Math.ceil(timeDifference / (1000 * 60 * 60 * 24));

    return nights;
  };

  // Initialize when modal opens
  useEffect(() => {
    if (booking && showModal && Object.keys(booking).length > 0) {
      console.log("Booking data received:", booking);

      // Format dates properly with null checking
      const formattedCheckIn = formatDateForInput(booking.TglCheck_in || "");
      const formattedCheckOut = formatDateForInput(booking.TglCheck_out || "");

      const initialBooking = {
        TglCheck_in: formattedCheckIn,
        TglCheck_out: formattedCheckOut, // Set original checkout as default
        TypeKamar: booking.TypeKamar || "",
        No_Kmr: booking.No_Kmr || "",
        IDPesanan: booking.IDPesanan || "",
        roomCount: parseInt(booking.roomCount) || 1,
        guests: parseInt(booking.guests) || 1,
        Nama: booking.Nama || "",
        SumberBooking: booking.SumberBooking || "",
      };

      setEditedBooking(initialBooking);
      setSelectedDate(formattedCheckOut);

      // PERBAIKAN: Set payment ID dengan prioritas yang benar
      let paymentIdValue = null;

      // Coba berbagai field yang mungkin mengandung payment ID
      if (booking.idPembayaran) {
        paymentIdValue = booking.idPembayaran;
      } else if (booking.IDPembayaran) {
        paymentIdValue = booking.IDPembayaran;
      } else if (booking.PaymentID) {
        paymentIdValue = booking.PaymentID;
      } else if (booking.payment_id) {
        paymentIdValue = booking.payment_id;
      } else if (booking.IDPesanan && !booking.IDPesanan.startsWith("HTLR")) {
        // Gunakan IDPesanan hanya jika bukan format HTLR
        paymentIdValue = booking.IDPesanan;
      }

      setPaymentId(paymentIdValue);

      console.log("Initial booking set:", initialBooking);
      console.log("Payment ID set:", paymentIdValue);
      console.log("All booking fields:", Object.keys(booking));
    }
  }, [booking, showModal]);

  // Fetch room types for price information
  useEffect(() => {
    const fetchRoomTypes = async () => {
      if (!showModal) return;

      try {
        // Try to fetch from actual API first
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/api/room-types`
        );

        if (response.ok) {
          const data = await response.json();
          const types = data.map((type) => ({
            id: type.idTypeKamar || type.id,
            name: type.namaTypeKamar || type.name,
            price: parseFloat(
              type.hargaKamar || type.harga || type.price || 179000
            ),
            capacity: parseInt(type.kapasitasKamar || type.capacity) || 2,
          }));

          setRoomTypes(types);

          const priceMap = {};
          types.forEach((type) => {
            priceMap[type.name] = type.price;
          });
          setRoomPrices(priceMap);
        } else {
          throw new Error("API not available");
        }
      } catch (err) {
        console.error("Error fetching room types, using fallback:", err);

        // Fallback room types
        const fallbackTypes = [
          { id: 1, name: "Standard Room", price: 246000, capacity: 2 },
          { id: 2, name: "Suite Room", price: 179000, capacity: 4 },
          { id: 3, name: "Twin Room", price: 177000, capacity: 2 },
        ];
        setRoomTypes(fallbackTypes);

        const fallbackPrices = {};
        fallbackTypes.forEach((type) => {
          fallbackPrices[type.name] = type.price;
        });
        setRoomPrices(fallbackPrices);
      }
    };

    fetchRoomTypes();
  }, [showModal]);

  // Initial calculation when booking data and room prices are loaded
  useEffect(() => {
    if (
      editedBooking.TglCheck_in &&
      editedBooking.TglCheck_out &&
      editedBooking.TypeKamar &&
      Object.keys(roomPrices).length > 0 &&
      booking &&
      booking.TglCheck_out
    ) {
      // Only do initial calculation if we have a valid new checkout date different from original
      const originalCheckOut = formatDateForInput(booking.TglCheck_out);
      if (
        editedBooking.TglCheck_out &&
        editedBooking.TglCheck_out !== originalCheckOut
      ) {
        if (paymentId) {
          calculateExtensionCost(editedBooking.TglCheck_out);
        } else {
          calculateManualExtension(editedBooking.TglCheck_out);
        }
      }
    }
  }, [
    editedBooking.TglCheck_in,
    editedBooking.TglCheck_out,
    editedBooking.TypeKamar,
    editedBooking.roomCount,
    roomPrices,
    booking?.TglCheck_out,
    paymentId,
  ]);

  const handleCheckoutDateChange = (e) => {
    const { value } = e.target;
    console.log("New checkout date selected:", value);

    setEditedBooking((prev) => ({
      ...prev,
      TglCheck_out: value,
    }));

    handleDateChange(e);
  };

  const formatCurrency = (amount) => {
    const numAmount = parseFloat(amount) || 0;
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(numAmount);
  };

  const formatDateDisplay = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const validateForm = () => {
    const newErrors = {};

    if (!editedBooking.TglCheck_out) {
      newErrors.dates = "Tanggal check-out baru harus diisi";
    } else if (booking?.TglCheck_out) {
      const originalCheckOut = new Date(
        formatDateForInput(booking.TglCheck_out)
      );
      const newCheckOut = new Date(editedBooking.TglCheck_out);

      if (newCheckOut <= originalCheckOut) {
        newErrors.dates =
          "Tanggal check-out baru harus setelah tanggal check-out saat ini";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      console.log("Form validation failed:", errors);
      return;
    }

    try {
      setLoading(true);

      // Format date for API (YYYY-MM-DD to ISO string)
      const formatDateForAPI = (dateString) => {
        if (!dateString) return "";

        const date = new Date(dateString);
        if (isNaN(date.getTime())) {
          console.error("Invalid date:", dateString);
          return dateString;
        }

        return date.toISOString();
      };

      const extensionCost =
        priceCalculation.extensionCost || priceCalculation.additionalCost;
      const newTotal =
        priceCalculation.newTotalAmount || priceCalculation.newPrice;

      const requestData = {
        tanggalCheckOutBaru: formatDateForAPI(editedBooking.TglCheck_out),
        // idPetugas: user.idPetugas || 'system' // Assuming you have user info
      };

      console.log("Submitting extension data:", requestData);

      try {
        // Call the correct endpoint with paymentId
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/pembayaran/${paymentId}/konfirmasi-perpanjangan`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(requestData),
          }
        );

        const result = await response.json();

        if (response.ok && result.success) {
          console.log("Extension successful:", result);

          alert(
            `Masa menginap berhasil diperpanjang hingga ${formatDateDisplay(
              editedBooking.TglCheck_out
            )}!\nBiaya tambahan: ${formatCurrency(
              result.data.biayaTambahan
            )}\nSilakan lakukan pembayaran untuk biaya perpanjangan.`
          );

          closeModal();

          if (onUpdateSuccess) {
            onUpdateSuccess(result.data);
          }

          // Handle additional payment if needed
          if (result.data.biayaTambahan > 0 && onPaymentRequired) {
            setTimeout(() => {
              const shouldPay = window.confirm(
                `Terdapat biaya tambahan sebesar ${formatCurrency(
                  result.data.biayaTambahan
                )} untuk perpanjangan masa menginap. Apakah ingin melakukan pembayaran sekarang?`
              );
              if (shouldPay) {
                onPaymentRequired(
                  editedBooking.IDPesanan,
                  result.data.biayaTambahan
                );
              }
            }, 500);
          }

          // Refresh page untuk update data
          setTimeout(() => {
            window.location.reload();
          }, 1000);
        } else {
          throw new Error(result.message || "Failed to extend stay");
        }
      } catch (error) {
        console.error("Error extending stay:", error);
        setError(error.message || "Gagal memperpanjang masa menginap");
      }
    } catch (error) {
      console.error("Unexpected error:", error);
      setError("Terjadi kesalahan yang tidak terduga");
    } finally {
      setLoading(false);
    }
  };

  // Early return if modal is closed or booking data is invalid
  if (!showModal || !booking || Object.keys(booking).length === 0) {
    return null;
  }

  const selectedRoomType = roomTypes.find(
    (rt) => rt.name === editedBooking.TypeKamar
  );
  const originalCheckOutFormatted = formatDateForInput(
    booking.TglCheck_out || ""
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 flex justify-between items-center sticky top-0 bg-white z-10">
          <div className="flex items-center gap-3">
            <FaClock className="text-blue-600 text-xl" />
            <div>
              <h2 className="text-xl font-bold text-gray-800">
                Perpanjang Masa Menginap
              </h2>
              <p className="text-sm text-gray-600">
                ID Pesanan: {editedBooking.IDPesanan || "-"}
              </p>
              {/* PERBAIKAN: Tampilkan Payment ID yang benar */}
              {paymentId && paymentId !== editedBooking.IDPesanan && (
                <p className="text-xs text-blue-600">
                  ID Pembayaran: {paymentId}
                </p>
              )}
              {!paymentId && (
                <p className="text-xs text-amber-600">
                  ⚠️ Payment ID tidak ditemukan - menggunakan mode fallback
                </p>
              )}
            </div>
          </div>
          <button
            onClick={closeModal}
            className="text-gray-500 hover:text-gray-700 text-xl"
          >
            <FaTimes />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {/* Error Display */}
          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-300 rounded-lg">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {/* Guest Information - Read Only */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-3">
              Informasi Tamu
            </h3>
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="text-sm">
                <span className="font-medium">Nama:</span>{" "}
                {editedBooking.Nama || booking.Nama || "-"}
              </p>
              <p className="text-sm">
                <span className="font-medium">Sumber Booking:</span>{" "}
                {editedBooking.SumberBooking || booking.SumberBooking || "-"}
              </p>
              <p className="text-sm">
                <span className="font-medium">Status:</span>{" "}
                <span className="text-green-600 font-medium">
                  Sedang Check-in
                </span>
              </p>
            </div>
          </div>

          {/* Room Information - Read Only */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-3">
              Informasi Kamar
            </h3>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tipe Kamar
                  </label>
                  <p className="text-sm bg-white border border-gray-300 rounded px-3 py-2">
                    {editedBooking.TypeKamar || "-"}
                    {priceCalculation.pricePerNight > 0 &&
                      ` - ${formatCurrency(
                        priceCalculation.pricePerNight
                      )}/malam`}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nomor Kamar
                  </label>
                  <p className="text-sm bg-white border border-gray-300 rounded px-3 py-2">
                    Kamar {editedBooking.No_Kmr || "-"}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Jumlah Kamar
                  </label>
                  <p className="text-sm bg-white border border-gray-300 rounded px-3 py-2">
                    {editedBooking.roomCount || 1} kamar
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Jumlah Tamu
                  </label>
                  <p className="text-sm bg-white border border-gray-300 rounded px-3 py-2">
                    {editedBooking.guests || 1} orang
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Date Information - Extend Checkout */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-3">
              Perpanjangan Masa Menginap
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Check-in Date - Read Only */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <FaCalendarAlt className="inline mr-1" />
                  Tanggal Check-in
                </label>
                <input
                  type="date"
                  value={editedBooking.TglCheck_in || ""}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-gray-100 cursor-not-allowed"
                  readOnly
                />
                <p className="text-xs text-gray-500 mt-1">
                  {editedBooking.TglCheck_in &&
                    formatDateDisplay(editedBooking.TglCheck_in)}
                </p>
              </div>

              {/* Original Checkout - Read Only */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <FaCalendarAlt className="inline mr-1" />
                  Check-out Saat Ini
                </label>
                <input
                  type="date"
                  value={originalCheckOutFormatted}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-gray-100 cursor-not-allowed"
                  readOnly
                />
                <p className="text-xs text-gray-500 mt-1">
                  {originalCheckOutFormatted &&
                    formatDateDisplay(originalCheckOutFormatted)}
                </p>
              </div>

              {/* New Checkout Date - Editable */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <FaCalendarAlt className="inline mr-1" />
                  Tanggal Check-out Baru <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={editedBooking.TglCheck_out || ""}
                  onChange={handleCheckoutDateChange}
                  min={originalCheckOutFormatted || editedBooking.TglCheck_in}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  {editedBooking.TglCheck_out &&
                    formatDateDisplay(editedBooking.TglCheck_out)}
                </p>
                {errors.dates && (
                  <p className="text-xs text-red-500 mt-1">{errors.dates}</p>
                )}
              </div>
            </div>
          </div>

          {/* Price Calculation */}
          {(priceCalculation.additionalNights > 0 ||
            priceCalculation.extensionCost > 0) && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center">
                <FaMoneyBillWave className="mr-2 text-green-600" />
                Perhitungan Biaya
                {calculating && (
                  <span className="ml-2 text-sm text-blue-600">
                    <i className="fas fa-spinner animate-spin mr-1"></i>
                    Menghitung...
                  </span>
                )}
              </h3>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  {/* API-based calculation display */}
                  {priceCalculation.originalAmount !== undefined ? (
                    <>
                      <div>
                        <p className="text-gray-600">Tagihan Asli:</p>
                        <p className="font-semibold">
                          {formatCurrency(priceCalculation.originalAmount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-600">Biaya Perpanjangan:</p>
                        <p className="font-semibold text-orange-600">
                          {formatCurrency(priceCalculation.extensionCost)}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-600">Total Tagihan Baru:</p>
                        <p className="font-bold text-green-600">
                          {formatCurrency(priceCalculation.newTotalAmount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-600">Malam Tambahan:</p>
                        <p className="font-semibold">
                          {priceCalculation.additionalNights} malam
                        </p>
                      </div>
                    </>
                  ) : (
                    /* Manual calculation display */
                    <>
                      <div>
                        <p className="text-gray-600">Harga Per Malam:</p>
                        <p className="font-semibold">
                          {formatCurrency(priceCalculation.pricePerNight)}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-600">Malam Tambahan:</p>
                        <p className="font-semibold">
                          {priceCalculation.additionalNights} malam
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-600">Biaya Tambahan:</p>
                        <p className="font-semibold text-orange-600">
                          {formatCurrency(priceCalculation.additionalCost)}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-600">Total Biaya Baru:</p>
                        <p className="font-bold text-green-600">
                          {formatCurrency(priceCalculation.newPrice)}
                        </p>
                      </div>
                    </>
                  )}
                </div>

                {/* Breakdown if available */}
                {priceCalculation.breakdown &&
                  Object.keys(priceCalculation.breakdown).length > 0 && (
                    <div className="mt-3 pt-3 border-t border-blue-300">
                      <p className="text-xs text-gray-600 mb-2">
                        Rincian Biaya:
                      </p>
                      <div className="text-xs text-gray-700">
                        {Object.entries(priceCalculation.breakdown).map(
                          ([key, value]) => (
                            <div key={key} className="flex justify-between">
                              <span>{key}:</span>
                              <span>{formatCurrency(value)}</span>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  )}

                {/* Warning for additional cost */}
                {(priceCalculation.extensionCost > 0 ||
                  priceCalculation.additionalCost > 0) && (
                  <div className="mt-3 p-2 bg-amber-100 border border-amber-300 rounded text-xs">
                    <div className="flex items-center">
                      <FaExclamationTriangle className="text-amber-600 mr-2" />
                      <span className="text-amber-800">
                        Terdapat biaya tambahan untuk perpanjangan masa
                        menginap. Tamu perlu melakukan pembayaran tambahan.
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Submit Buttons */}
          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500"
              disabled={loading}
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={
                loading ||
                calculating ||
                !editedBooking.TglCheck_out ||
                (priceCalculation.additionalNights === 0 &&
                  priceCalculation.extensionCost === 0)
              }
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
            >
              {loading ? (
                <>
                  <i className="fas fa-spinner animate-spin mr-2"></i>
                  Memproses...
                </>
              ) : (
                <>
                  <FaSave className="mr-2" />
                  Perpanjang Masa Menginap
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditCheckInModal;
