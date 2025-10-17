import React, { useState, useEffect } from "react";
import SidebarResepsionis from "./SidebarResepsionis";
import Header from "./HeaderResepsionis";
import TagihanHotel from "./TagihanHotel"; // Import komponen TagihanHotel yang terpisah
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";
import {
  Search,
  MessageCircle,
  Filter,
  CreditCard,
  FileText,
  LogOut,
  Calendar,
  Clock,
  AlertTriangle,
  Printer,
} from "lucide-react";

const CheckoutKamar = ({ onClose, handlePayment }) => {
  const navigate = useNavigate();
  const [checkoutList, setCheckoutList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredData, setFilteredData] = useState([]);
  const [selectedBookingId, setSelectedBookingId] = useState(null); // State untuk ID booking yang dipilih
  const [selectedTagihan, setSelectedTagihan] = useState(null); // State untuk data tagihan yang dipilih
  const [tagihanVisible, setTagihanVisible] = useState(false); // State untuk menampilkan TagihanHotel
  const [activeFilter, setActiveFilter] = useState("all");
  const [currentDate, setCurrentDate] = useState("");
  const [stats, setStats] = useState({
    todayCheckouts: 0,
    tomorrowCheckouts: 0,
    lateCheckouts: 0,
    totalActive: 0,
  });

  // Format tanggal menjadi format DD/MM/YYYY
  const formatDate = (date) => {
    const day = date.getDate().toString().padStart(2, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  // Mendapatkan tanggal dari string format "DD/MM/YYYY"
  const getDateFromString = (dateString) => {
    if (!dateString || typeof dateString !== "string") {
      console.warn("getDateFromString: Invalid input", dateString);
      return null; // atau bisa return new Date() jika ingin default ke tanggal sekarang
    }

    const parts = dateString.split("/");
    if (parts.length !== 3) {
      console.warn(
        'getDateFromString: Format tidak sesuai "DD/MM/YYYY"',
        dateString
      );
      return null;
    }

    const [day, month, year] = parts;
    const dayNum = parseInt(day, 10);
    const monthNum = parseInt(month, 10);
    const yearNum = parseInt(year, 10);

    if (isNaN(dayNum) || isNaN(monthNum) || isNaN(yearNum)) {
      console.warn("getDateFromString: Bagian tanggal tidak valid", {
        day,
        month,
        year,
      });
      return null;
    }

    return new Date(yearNum, monthNum - 1, dayNum); // bulan di JS dimulai dari 0
  };

  // Set hari ini dan data awal
  useEffect(() => {
    const today = new Date();
    setCurrentDate(formatDate(today));

    fetchCheckoutData();
  }, []);

  // Fetch data checkout dari API menggunakan fetch API
  const fetchCheckoutData = async (filterParam = "", searchParam = "") => {
    setLoading(true);
    try {
      let url = `${process.env.REACT_APP_API_URL}/checkout`;

      // Add query parameters if provided
      const params = new URLSearchParams();
      if (filterParam) params.append("filter", filterParam);
      if (searchParam) params.append("searchTerm", searchParam);

      const queryString = params.toString();
      if (queryString) url += `?${queryString}`;

      const response = await fetch(url);

      if (!response.ok) {
        console.error("Server error fetching checkout data:", response.status);
        throw new Error(`Server returned ${response.status}`);
      }

      const data = await response.json();

      if (data.status === "success") {
        const checkoutData = data.data || [];
        setCheckoutList(checkoutData);
        setFilteredData(checkoutData);

        // Calculate stats from fetched data
        calculateCheckoutStats(checkoutData);
      } else {
        console.error("Failed to fetch checkout data:", data.message);
      }
    } catch (error) {
      console.error("Error fetching checkout data:", error);
      setCheckoutList([]);
      setFilteredData([]);

      // Reset stats on error
      setStats({
        todayCheckouts: 0,
        tomorrowCheckouts: 0,
        lateCheckouts: 0,
        totalActive: 0,
      });
    } finally {
      setLoading(false);
    }
  };

  // Calculate checkout statistics from data
  const calculateCheckoutStats = (checkoutData) => {
    if (!checkoutData || !Array.isArray(checkoutData)) {
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    let todayCount = 0;
    let tomorrowCount = 0;
    let lateCount = 0;

    checkoutData.forEach((item) => {
      const checkoutDate = getDateFromString(item.tanggalCheckout);

      // Compare dates
      if (formatDate(checkoutDate) === formatDate(today)) {
        todayCount++;
      } else if (formatDate(checkoutDate) === formatDate(tomorrow)) {
        tomorrowCount++;
      } else if (checkoutDate < today) {
        lateCount++;
      }
    });

    setStats({
      todayCheckouts: todayCount,
      tomorrowCheckouts: tomorrowCount,
      lateCheckouts: lateCount,
      totalActive: checkoutData.length,
    });
  };

  // Filter berdasarkan kata kunci pencarian
  useEffect(() => {
    if (searchTerm) {
      fetchCheckoutData(activeFilter, searchTerm);
    } else {
      fetchCheckoutData(activeFilter, "");
    }
  }, [searchTerm, activeFilter]);

  // Handle filter button click
  const handleFilterChange = (filter) => {
    setActiveFilter(filter);
    setSearchTerm("");
    fetchCheckoutData(filter, "");
  };

  // Cek status checkout (untuk visual indicator)
  const getCheckoutStatus = (checkoutDateStr) => {
    const checkoutDate = getDateFromString(checkoutDateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Jika tanggal checkout hari ini
    if (formatDate(checkoutDate) === formatDate(today)) {
      return "today";
    }
    // Jika tanggal checkout besok
    else if (formatDate(checkoutDate) === formatDate(tomorrow)) {
      return "tomorrow";
    }
    // Jika tanggal checkout sudah lewat
    else if (checkoutDate < today) {
      return "late";
    }
    // Tanggal checkout masih jauh
    return "upcoming";
  };

  // Helper function to get payment method
  const getMetodePembayaran = (item) => {
    // Try payment array first
    const pembayarans = item.fullData?.pembayarans || [];
    if (pembayarans.length > 0) {
      const pembayaran = pembayarans[0];
      return (
        pembayaran.metodePembayaran ||
        pembayaran.metode ||
        pembayaran.method ||
        pembayaran.paymentMethod ||
        pembayaran.payment_method ||
        null
      );
    }

    // Try item level data
    return (
      item.fullData?.metodePembayaran ||
      item.fullData?.metode ||
      item.metodePembayaran ||
      item.metode ||
      item.paymentMethod ||
      item.payment_method ||
      "Tidak tersedia"
    );
  };
  // Simplified frontend checkout process
  // const processCheckout = async (idBooking) => {
  //   try {
  //     console.log(`Attempting to checkout booking: ${idBooking}`);

  //     // Get staff ID dynamically if available
  //     const staffId = localStorage.getItem('staffId') || "STAFF001";

  //     // Just confirm regular checkout without status checking
  //     const normalConfirmation = await Swal.fire({
  //       title: 'Konfirmasi Checkout',
  //       text: 'Apakah Anda yakin ingin melakukan checkout untuk tamu ini?',
  //       icon: 'question',
  //       showCancelButton: true,
  //       confirmButtonText: 'Ya, Checkout',
  //       cancelButtonText: 'Batal'
  //     });

  //     if (normalConfirmation.isDismissed) {
  //       // User canceled the checkout
  //       return;
  //     }

  //     // Fix 3: Menggunakan endpoint yang benar untuk checkout sesuai routes
  //     const checkoutEndpoint = `${process.env.REACT_APP_API_URL}/checkout/${idBooking}``;

  //     // Prepare request body - always use override to bypass status check
  //     const requestBody = {
  //       idPetugas: staffId,
  //       override: true // Always set override to true to bypass status checking
  //     };

  //     console.log("Sending checkout request with body:", requestBody);

  //     // Proceed with checkout
  //     const response = await fetch(checkoutEndpoint, {
  //       method: 'POST',
  //       headers: {
  //         'Content-Type': 'application/json',
  //         'Accept': 'application/json'
  //       },
  //       body: JSON.stringify(requestBody)
  //     });

  //     if (!response.ok) {
  //       let errorMessage = `Error: ${response.status}`;
  //       try {
  //         const errorData = await response.json();
  //         errorMessage = errorData.message || errorMessage;
  //       } catch (e) {
  //         // If we can't parse the error, use the status code
  //       }

  //       throw new Error(errorMessage);
  //     }

  //     const data = await response.json();

  //     if (data.status === 'success') {
  //       await Swal.fire({
  //         title: 'Checkout Berhasil',
  //         text: data.message || 'Tamu telah berhasil checkout.',
  //         icon: 'success',
  //         confirmButtonText: 'OK'
  //       });
  //       navigate('/resepsionis/hotel/checkout-status');

  //       // Refresh data setelah checkout berhasil
  //       fetchCheckoutData(activeFilter, searchTerm);

  //       return true;
  //     } else {
  //       throw new Error(data.message || 'Checkout gagal');
  //     }
  //   } catch (error) {
  //     console.error('Gagal checkout:', error);

  //     // Final error dialog
  //     Swal.fire({
  //       title: 'Error',
  //       text: `Gagal melakukan checkout: ${error.message}`,
  //       icon: 'error',
  //       confirmButtonText: 'OK'
  //     });
  //     return false;
  //   }
  // };

  // Handle lihat tagihan - fetch tagihan data dan tampilkan
const handleLihatTagihan = async (idPembayaran) => {
  try {
    console.log(`🚀 Fetching tagihan for booking ID: ${idPembayaran}`);

    // Show loading
    Swal.fire({
      title: "Memuat Data Tagihan",
      html: "Mohon tunggu sebentar...",
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    // ✅ STEP 1: Fetch data tagihan
    let apiUrl = `${process.env.REACT_APP_API_URL}/checkout/${idPembayaran}?viewOnly=true`;
    console.log(`📡 Using checkout API: ${apiUrl}`);

    const response = await fetch(apiUrl);
    console.log(`📡 Response status: ${response.status}`);

    if (!response.ok) {
      // Jika gagal dengan endpoint checkout, coba dengan billing-by-booking
      console.log(`⚠️ Checkout endpoint failed, trying billing-by-booking...`);
      
      const billingUrl = `${process.env.REACT_APP_API_URL}/checkout/billing-by-booking/${idPembayaran}?viewOnly=true`;
      console.log(`📡 Trying billing API: ${billingUrl}`);

      const billingResponse = await fetch(billingUrl);

      if (!billingResponse.ok) {
        const errorText = await billingResponse.text();
        console.error(`❌ Billing API error response:`, errorText);
        throw new Error(`Gagal mengambil data tagihan. Status: ${billingResponse.status}`);
      }

      const billingData = await billingResponse.json();
      console.log(`📋 Billing API Response:`, JSON.stringify(billingData, null, 2));

      Swal.close();

      if (billingData.status === "success" && billingData.data) {
        handleTagihanSuccess(billingData.data, idPembayaran);
      } else {
        throw new Error(billingData.message || "Gagal mengambil data tagihan dari billing API");
      }
      return;
    }

    const data = await response.json();
    console.log(`📋 Checkout API Response:`, JSON.stringify(data, null, 2));

    Swal.close();

    if (data.status === "success" && data.data) {
      handleTagihanSuccess(data.data, idPembayaran);
    } else {
      // Jika checkout API tidak memberikan data yang diharapkan, coba restaurant bills
      console.log(`⚠️ Checkout data incomplete, trying restaurant bills...`);
      await fetchRestaurantBills(idPembayaran);
    }
  } catch (error) {
    console.error("❌ Error fetching tagihan:", error);
    Swal.close();
    handleTagihanError(error, idPembayaran);
  }
};


// Helper function untuk handle success response (TANPA AUTO REFRESH)
const handleTagihanSuccess = async (tagihanData, idPembayaran) => {
  console.log(`✅ Tagihan data received:`, {
    idPembayaran: tagihanData.idPembayaran || idPembayaran,
    idBooking: tagihanData.idBooking,
    statusPembayaran: tagihanData.statusPembayaran,
  });

  // Proses data tagihan
  const processedData = {
    ...tagihanData,
    idPembayaran: tagihanData.idPembayaran || idPembayaran, // ✅ Pastikan idPembayaran ada
    idPesanan: tagihanData.idPesanan || tagihanData.idBooking,
    idBooking: tagihanData.idBooking,
    statusPembayaran: tagihanData.statusPembayaran || "pending",
  };

  // Set data tagihan dan tampilkan komponen (TANPA AUTO REFRESH)
  setSelectedTagihan(processedData);
  setSelectedBookingId(tagihanData.idBooking);
  setTagihanVisible(true);

  console.log(`✅ Tagihan component displayed WITHOUT auto-refresh`);
  // ❌ REMOVED: Auto-refresh functionality yang menyebabkan status berubah otomatis
};

// Helper function untuk fetch restaurant bills secara terpisah
const fetchRestaurantBills = async (idPembayaran) => {
  try {
    console.log(`🍽️ Fetching restaurant bills for booking: ${idPembayaran}`);

    const restaurantUrl = `${process.env.REACT_APP_API_URL}/checkout/restaurant-bills/${idPembayaran}`;
    const restaurantResponse = await fetch(restaurantUrl);

    if (restaurantResponse.ok) {
      const restaurantData = await restaurantResponse.json();
      console.log(`🍽️ Restaurant bills response:`, restaurantData);

      if (restaurantData.status === "success" && restaurantData.data) {
        // Merge restaurant data dengan tagihan yang sudah ada
        const currentTagihan = selectedTagihan || {};
        const mergedData = {
          ...currentTagihan,
          ...restaurantData.data,
          idPesanan: currentTagihan.idPesanan || idPembayaran,
          idBooking: currentTagihan.idBooking || idPembayaran,
        };

        setSelectedTagihan(mergedData);
        setSelectedBookingId(idPembayaran);
        setTagihanVisible(true);

        console.log(`✅ Merged tagihan with restaurant data (no auto-refresh)`);
      }
    } else {
      console.log(
        `⚠️ Restaurant bills not found for booking: ${idPembayaran}`
      );
    }
  } catch (error) {
    console.error("❌ Error fetching restaurant bills:", error);
    // Don't throw error here, just log it
  }
};

// 🔧 OPTIONAL: Jika ingin manual refresh, bisa tambahkan function terpisah
const handleManualRefreshTagihan = async (idPembayaran) => {
  if (selectedTagihan && selectedTagihan.idPembayaran) {
    console.log(`🔄 Manual refresh tagihan for: ${idPembayaran}`);
    await handleLihatTagihan(idPembayaran);
  }
};

  // Helper function untuk handle success response
  // const handleTagihanSuccess = async (tagihanData, idPembayaran) => {
  //   console.log(`✅ Tagihan data received:`, {
  //     idPembayaran: tagihanData.idPembayaran || idPembayaran,
  //     idBooking: tagihanData.idBooking,
  //     statusPembayaran: tagihanData.statusPembayaran,
  //   });

  //   // Proses data tagihan
  //   const processedData = {
  //     ...tagihanData,
  //     idPembayaran: tagihanData.idPembayaran || idPembayaran, // ✅ Pastikan idPembayaran ada
  //     idPesanan: tagihanData.idPesanan || tagihanData.idBooking,
  //     idBooking: tagihanData.idBooking,
  //     statusPembayaran: tagihanData.statusPembayaran || "pending",
  //   };

  //   // Set data tagihan dan tampilkan komponen
  //   setSelectedTagihan(processedData);
  //   setSelectedBookingId(tagihanData.idBooking);
  //   setTagihanVisible(true);

  //   console.log(`✅ Tagihan component displayed and will auto-refresh`);
  // };

  // // Helper function untuk fetch restaurant bills secara terpisah
  // const fetchRestaurantBills = async (idPembayaran) => {
  //   try {
  //     console.log(`🍽️ Fetching restaurant bills for booking: ${idPembayaran}`);

  //     const restaurantUrl = `${process.env.REACT_APP_API_URL}/checkout/restaurant-bills/${idPembayaran}`;
  //     const restaurantResponse = await fetch(restaurantUrl);

  //     if (restaurantResponse.ok) {
  //       const restaurantData = await restaurantResponse.json();
  //       console.log(`🍽️ Restaurant bills response:`, restaurantData);

  //       if (restaurantData.status === "success" && restaurantData.data) {
  //         // Merge restaurant data dengan tagihan yang sudah ada
  //         const currentTagihan = selectedTagihan || {};
  //         const mergedData = {
  //           ...currentTagihan,
  //           ...restaurantData.data,
  //           idPesanan: currentTagihan.idPesanan || idPembayaran,
  //           idBooking: currentTagihan.idBooking || idPembayaran,
  //         };

  //         setSelectedTagihan(mergedData);
  //         setSelectedBookingId(idPembayaran);
  //         setTagihanVisible(true);

  //         console.log(`✅ Merged tagihan with restaurant data`);
  //       }
  //     } else {
  //       console.log(
  //         `⚠️ Restaurant bills not found for booking: ${idPembayaran}`
  //       );
  //     }
  //   } catch (error) {
  //     console.error("❌ Error fetching restaurant bills:", error);
  //     // Don't throw error here, just log it
  //   }
  // };

  // Helper function untuk handle error
  const handleTagihanError = (error, idPembayaran) => {
    let errorMessage = "Terjadi kesalahan yang tidak diketahui";

    if (error.message.includes("Failed to fetch")) {
      errorMessage =
        "Tidak dapat terhubung ke server. Pastikan server berjalan dan koneksi internet stabil.";
    } else if (error.message.includes("404")) {
      errorMessage = `Data tagihan untuk booking ID ${idPembayaran} tidak ditemukan. Mungkin belum ada pembayaran yang dibuat atau ID tidak valid.`;
    } else if (error.message.includes("500")) {
      errorMessage =
        "Terjadi kesalahan server. Silakan coba lagi atau hubungi administrator.";
    } else {
      errorMessage = error.message;
    }

    Swal.fire({
      title: "Error",
      html: `
        <div style="text-align: left;">
          <p><strong>Gagal memuat data tagihan:</strong></p>
          <p>${errorMessage}</p>
          <br>
          <p><strong>Booking ID:</strong> ${idPembayaran}</p>
          <p><strong>Endpoints yang dicoba:</strong></p>
          <ul style="font-size: 12px; color: #666;">
            <li>GET /checkout/${idPembayaran}</li>
            <li>GET /checkout/billing-by-booking/${idPembayaran}</li>
            <li>GET /checkout/restaurant-bills/${idPembayaran}</li>
          </ul>
          <p><strong>Detail Error:</strong> ${error.message}</p>
        </div>
      `,
      icon: "error",
      confirmButtonText: "OK",
      width: "500px",
    });
  };
  // 🔥 TAMBAHAN: Fungsi untuk mencari payment ID berdasarkan booking ID
  const findPaymentIdByBooking = async (bookingId) => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/checkout/find-payment/${bookingId}`
      );
      if (response.ok) {
        const data = await response.json();
        if (data.status === "success" && data.data) {
          return data.data.idPembayaran;
        }
      }
      return null;
    } catch (error) {
      console.error("Error finding payment ID:", error);
      return null;
    }
  };

  // 🔥 TAMBAHAN: Fungsi untuk debug tagihan
  const debugTagihan = async (bookingId) => {
    try {
      console.log(`🔍 DEBUG: Checking tagihan for booking ${bookingId}`);

      // Check if payment exists
      const paymentId = await findPaymentIdByBooking(bookingId);
      console.log(`🔍 Payment ID:`, paymentId);

      if (paymentId) {
        // Check payment details
        const paymentResponse = await fetch(
          `${process.env.REACT_APP_API_URL}/checkout/restaurant-bills/${paymentId}`
        );
        const paymentData = await paymentResponse.json();
        console.log(`🔍 Payment data:`, paymentData);

        // Check if restaurant order exists
        const idPesananResto = paymentData.data?.paymentInfo?.idPesananResto;
        if (idPesananResto) {
          console.log(`🔍 Checking restaurant order: ${idPesananResto}`);

          // Direct check to restaurant order
          const restoResponse = await fetch(
            `${process.env.REACT_APP_API_URL}/hotel-orders/${idPesananResto}`
          );
          if (restoResponse.ok) {
            const restoData = await restoResponse.json();
            console.log(`🔍 Restaurant order data:`, restoData);
          } else {
            console.log(
              `❌ Restaurant order not found: ${restoResponse.status}`
            );
          }
        }
      }
    } catch (error) {
      console.error("Debug error:", error);
    }
  };

  const canPrintNota = (item) => {
    // Check from multiple sources for payment status
    const pembayarans = item.fullData?.pembayarans || [];

    // Method 1: Check from pembayaran array
    if (pembayarans.length > 0) {
      const pembayaran = pembayarans[0];
      const statusPembayaran =
        pembayaran.statusPembayaran || pembayaran.status || "";

      if (
        statusPembayaran.toLowerCase() === "selesai" ||
        statusPembayaran.toLowerCase() === "lunas" ||
        statusPembayaran.toLowerCase() === "completed" ||
        statusPembayaran.toLowerCase() === "success"
      ) {
        return true;
      }
    }

    // Method 2: Check from item level status (backup check)
    const itemStatus = item.statusPembayaran || item.status || "";
    if (
      itemStatus.toLowerCase() === "lunas" ||
      itemStatus.toLowerCase() === "selesai" ||
      itemStatus.toLowerCase() === "completed" ||
      itemStatus.toLowerCase() === "success"
    ) {
      return true;
    }

    // Method 3: Check if sisa bayar is 0 or null/undefined (indicates full payment)
    const sisaBayar = item.fullData?.sisaBayar || item.sisaBayar;
    if (sisaBayar === 0 || sisaBayar === null || sisaBayar === undefined) {
      return true;
    }

    // Method 4: Check hasTagihan and payment status combination
    if (item.hasTagihan && item.statusPembayaran) {
      return true;
    }

    return false;
  };

  // Helper function to get payment status for display
  const getPaymentStatus = (item) => {
    // Try payment array first
    const pembayarans = item.fullData?.pembayarans || [];

    if (pembayarans.length > 0) {
      const pembayaran = pembayarans[0];
      const status =
        pembayaran.statusPembayaran ||
        pembayaran.status ||
        pembayaran.paymentStatus ||
        pembayaran.payment_status ||
        "";
      if (status) {
        return normalizePaymentStatus(status);
      }
    }

    // Try item level status
    const itemStatus =
      item.statusPembayaran ||
      item.status ||
      item.fullData?.statusPembayaran ||
      item.fullData?.status ||
      item.paymentStatus ||
      item.payment_status ||
      "";
    if (itemStatus) {
      return normalizePaymentStatus(itemStatus);
    }

    // Check if payment is complete based on remaining balance
    const sisaBayar = item.fullData?.sisaBayar || item.sisaBayar;
    if (sisaBayar === 0 || sisaBayar === null || sisaBayar === undefined) {
      return "Selesai";
    }

    return "Pending";
  };

  // Helper function to normalize payment status
  const normalizePaymentStatus = (status) => {
    if (!status) return "Pending";

    const statusLower = status.toString().toLowerCase().trim();
    switch (statusLower) {
      case "selesai":
      case "lunas":
      case "completed":
      case "success":
      case "paid":
      case "confirmed":
      case "settlement":
      case "capture":
        return "Selesai";
      case "pending":
      case "waiting":
      case "process":
      case "processing":
        return "Pending";
      case "failed":
      case "gagal":
      case "error":
      case "expire":
      case "cancel":
        return "Gagal";
      default:
        return status;
    }
  };

  // Handle cetak nota hotel - Complete version with validation
  // const handleCetakNota = (item) => {
  //   console.log("Attempting to print nota for item:", item);
  //   console.log("Full item data:", JSON.stringify(item, null, 2));

  //   // Check if nota can be printed (payment must be completed)
  //   if (!canPrintNota(item)) {
  //     Swal.fire({
  //       title: 'Tidak Dapat Mencetak Nota',
  //       text: 'Nota hanya dapat dicetak setelah pembayaran selesai/lunas.',
  //       icon: 'warning',
  //       confirmButtonText: 'OK'
  //     });
  //     return;
  //   }

  //   // Get payment data with all possible sources
  //   const pembayarans = item.fullData?.pembayarans || [];
  //   const pembayaran = pembayarans.length > 0 ? pembayarans[0] : {};

  //   // Get customer data - FIXED: Focus on correct pelanggan structure
  //   const pelanggan = item.fullData?.pelanggan || item.pelanggan || {};
  //   const customerName = pelanggan.namaPelanggan ||
  //                       pelanggan.nama ||
  //                       item.fullData?.namaPelanggan ||
  //                       item.nama ||
  //                       item.namaPelanggan || '-';

  //   // FIXED: Email extraction - corrected field names based on database structure
  //   const customerEmail = pelanggan.emailPelanggan ||
  //                        pelanggan.email ||
  //                        item.fullData?.emailPelanggan ||
  //                        item.fullData?.pelanggan?.emailPelanggan ||
  //                        item.emailPelanggan ||
  //                        item.email || '-';
  //   console.log("Email extracted:", customerEmail);

  //   // Phone number extraction
  //   const customerPhone = pelanggan.nomorTelepon ||
  //                        pelanggan.telepon ||
  //                        pelanggan.noTelp ||
  //                        item.fullData?.nomorTelepon ||
  //                        item.nomorTelepon || '-';

  //   // Get booking details
  //   const booking = {
  //     idBooking: item.idPesanan || item.idBooking || item.id || '-',
  //     tanggalBooking: item.fullData?.tanggalBooking || item.tanggalBooking || item.createdAt || '-',
  //     tanggalCheckin: item.fullData?.tanggalCheckin || item.tanggalCheckin || '-',
  //     tanggalCheckout: item.fullData?.tanggalCheckout || item.tanggalCheckout || '-',
  //     durasi: item.durasi || item.fullData?.durasi || '-',
  //     nomorKamar: item.nomorKamar || item.fullData?.nomorKamar || '-',
  //   };

  //   // Format date for the nota
  //   const date = new Date().toLocaleDateString('id-ID', {
  //     day: '2-digit',
  //     month: '2-digit',
  //     year: 'numeric'
  //   });

  //   // FIXED: Room type name extraction - corrected based on database structure
  //   const namaTypeKamar = item.fullData?.kamar?.tipeKamar ||
  //                        item.fullData?.tipeKamar ||
  //                        item.fullData?.kamar?.namaTypeKamar ||
  //                        item.fullData?.namaTypeKamar ||
  //                        item.tipeKamar ||
  //                        item.namaTypeKamar ||
  //                        item.jenisKamar ||
  //                        'Tipe Kamar';
  //   console.log("Tipe Kamar extracted:", namaTypeKamar);

  //   const jumlahTamu = item.fullData?.jumlahTamu || item.jumlahTamu || 1;
  //   const jumlahKamar = item.fullData?.jumlahPesanKamar ||
  //                      item.fullData?.jumlahKamar ||
  //                      item.jumlahKamar || 1;
  //   const subtotal = Number(item.fullData?.subtotal || item.subtotal || 0);
  //   const totalBayar = Number(item.fullData?.totalBayar || item.totalBayar || subtotal);

  //   // Calculate per-room rate
  //   const satuanHarga = jumlahKamar > 0 ? subtotal / jumlahKamar : 0;

  //   // Format items for the nota
  //   const items = [
  //     {
  //       tipeKamar: namaTypeKamar,
  //       deskripsi: `${namaTypeKamar} (Kamar: ${booking.nomorKamar}) - ${jumlahTamu} tamu | Check-in: ${booking.tanggalCheckin} - Check-out: ${booking.tanggalCheckout}`,
  //       jumlah: jumlahKamar,
  //       satuan: satuanHarga,
  //       total: subtotal
  //     }
  //   ];

  //   // Add late checkout fee if applicable
  //   const checkoutStatus = getCheckoutStatus(item.tanggalCheckout);
  //   if (checkoutStatus === 'late') {
  //     const lateFee = item.fullData?.biayaKeterlambatan || 50000;
  //     items.push({
  //       tipeKamar: 'Biaya Keterlambatan',
  //       deskripsi: `Biaya keterlambatan checkout dari tanggal ${item.tanggalCheckout}`,
  //       jumlah: 1,
  //       satuan: lateFee,
  //       total: lateFee
  //     });
  //   }

  //   // FIXED: Payment ID extraction - corrected field names
  //   const idPembayaran = pembayaran.idPembayaran ||
  //                       pembayaran.id ||
  //                       item.fullData?.pembayarans?.[0]?.idPembayaran ||
  //                       item.fullData?.idPembayaran ||
  //                       item.idPembayaran ||
  //                       `PAY-${booking.idBooking}`;
  //   console.log("ID Pembayaran extracted:", idPembayaran);

  //   // FIXED: Payment method extraction - corrected based on database structure
  //   const metodePembayaran = pembayaran.metodePembayaran ||
  //                           pembayaran.metode ||
  //                           pembayaran.method ||
  //                           item.fullData?.pembayarans?.[0]?.metodePembayaran ||
  //                           item.fullData?.pembayarans?.[0]?.metode ||
  //                           item.fullData?.metodePembayaran ||
  //                           item.fullData?.metode ||
  //                           item.metodePembayaran ||
  //                           item.metode ||
  //                           'Belum ada metode';
  //   console.log("Metode Pembayaran extracted:", metodePembayaran);

  //   // FIXED: Payment status
  //   let statusPembayaran = getPaymentStatus(item);

  //   // Force status to "Selesai" if payment is completed
  //   if (canPrintNota(item)) {
  //     statusPembayaran = 'Selesai';
  //   }

  //   // Debug logging
  //   console.log("=== FINAL EXTRACTED DATA ===");
  //   console.log("- Customer Name:", customerName);
  //   console.log("- Customer Email:", customerEmail);
  //   console.log("- Customer Phone:", customerPhone);
  //   console.log("- Nama Type Kamar:", namaTypeKamar);
  //   console.log("- ID Pembayaran:", idPembayaran);
  //   console.log("- Metode Pembayaran:", metodePembayaran);
  //   console.log("- Status Pembayaran:", statusPembayaran);
  //   console.log("============================");

  //   // Prepare complete data for NotaHotel component
  //   const notaData = {
  //     // Order Information
  //     idOrder: booking.idBooking,
  //     date: date,

  //     // Customer Information
  //     name: customerName,
  //     email: customerEmail,
  //     phone: customerPhone,

  //     // Payment Information
  //     idPembayaran: idPembayaran,
  //     metodePembayaran: metodePembayaran,
  //     statusPembayaran: statusPembayaran,

  //     // Booking Details
  //     durasi: booking.durasi,
  //     tanggalBooking: booking.tanggalBooking,
  //     tanggalCheckin: booking.tanggalCheckin,
  //     tanggalCheckout: booking.tanggalCheckout,
  //     nomorKamar: booking.nomorKamar,

  //     // Items and Total
  //     items: items,
  //     subtotal: subtotal,
  //     total: totalBayar,

  //     // Additional Information
  //     jumlahTamu: jumlahTamu,
  //     jumlahKamar: jumlahKamar,
  //     tipeKamar: namaTypeKamar, // This is the room type name
  //     namaTypeKamar: namaTypeKamar, // Also include this for backward compatibility
  //     checkoutStatus: checkoutStatus
  //   };

  //   console.log("Complete nota data being sent:", notaData);

  //   // Navigate to the NotaHotel component
  //   navigate('/resepsionis/hotel/cetak-nota', { state: notaData });
  // };
  // Handle close tagihan
  const handleCloseTagihan = () => {
    setTagihanVisible(false);
    setSelectedBookingId(null);
    setSelectedTagihan(null);
  };

  // Handle checkout dengan tagihan - gabungan dari checkout, tagihan, dan nota
  const handleCheckoutWithTagihan = async (idBooking) => {
    try {
      console.log(`Opening checkout modal for booking: ${idBooking}`);

      // Show loading
      Swal.fire({
        title: "Memuat Data Tagihan",
        html: "Mohon tunggu sebentar...",
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
        didOpen: () => {
          Swal.showLoading();
        },
      });

      // Fetch tagihan data
      let apiUrl = `${process.env.REACT_APP_API_URL}/checkout/${idBooking}`;
      const response = await fetch(apiUrl);

      if (!response.ok) {
        // Try billing endpoint if checkout fails
        const billingUrl = `${process.env.REACT_APP_API_URL}/checkout/billing-by-booking/${idBooking}`;
        const billingResponse = await fetch(billingUrl);

        if (!billingResponse.ok) {
          throw new Error(
            `Gagal mengambil data tagihan. Status: ${billingResponse.status}`
          );
        }

        const billingData = await billingResponse.json();
        Swal.close();

        if (billingData.status === "success" && billingData.data) {
          handleTagihanSuccessWithCheckout(billingData.data, idBooking);
        } else {
          throw new Error(
            billingData.message || "Gagal mengambil data tagihan"
          );
        }
        return;
      }

      const data = await response.json();
      Swal.close();

      if (data.status === "success" && data.data) {
        handleTagihanSuccessWithCheckout(data.data, idBooking);
      } else {
        // Try restaurant bills if main data incomplete
        await fetchRestaurantBillsWithCheckout(idBooking);
      }
    } catch (error) {
      console.error("Error opening checkout modal:", error);
      Swal.close();
      handleTagihanError(error, idBooking);
    }
  };

  // Helper function untuk handle success dengan checkout
  const handleTagihanSuccessWithCheckout = (tagihanData, idBooking) => {
    console.log(`Tagihan data received for checkout:`, tagihanData);

    // Pastikan data memiliki ID yang benar
    const processedData = {
      ...tagihanData,
      idPesanan: tagihanData.idPesanan || tagihanData.idBooking || idBooking,
      idBooking: tagihanData.idBooking || idBooking,
      isCheckoutMode: true, // Flag untuk menandakan ini dari checkout
    };

    // Set data tagihan dan tampilkan komponen TagihanHotel dalam mode checkout
    setSelectedTagihan(processedData);
    setSelectedBookingId(idBooking);
    setTagihanVisible(true);

    console.log(`Tagihan component will be displayed in checkout mode`);
  };

  // Helper function untuk fetch restaurant bills dengan checkout
  const fetchRestaurantBillsWithCheckout = async (idBooking) => {
    try {
      const restaurantUrl = `${process.env.REACT_APP_API_URL}/checkout/restaurant-bills/${idBooking}`;
      const restaurantResponse = await fetch(restaurantUrl);

      if (restaurantResponse.ok) {
        const restaurantData = await restaurantResponse.json();

        if (restaurantData.status === "success" && restaurantData.data) {
          const mergedData = {
            ...restaurantData.data,
            idPesanan: idBooking,
            idBooking: idBooking,
            isCheckoutMode: true,
          };

          setSelectedTagihan(mergedData);
          setSelectedBookingId(idBooking);
          setTagihanVisible(true);
        }
      } else {
        // Jika tidak ada data restaurant, tetap tampilkan basic checkout
        const basicData = {
          idPesanan: idBooking,
          idBooking: idBooking,
          isCheckoutMode: true,
        };

        setSelectedTagihan(basicData);
        setSelectedBookingId(idBooking);
        setTagihanVisible(true);
      }
    } catch (error) {
      console.error("Error fetching restaurant bills for checkout:", error);
      // Still show basic checkout even on error
      const basicData = {
        idPesanan: idBooking,
        idBooking: idBooking,
        isCheckoutMode: true,
      };

      setSelectedTagihan(basicData);
      setSelectedBookingId(idBooking);
      setTagihanVisible(true);
    }
  };

  // Handle payment success callback dari TagihanHotel
  const handlePaymentSuccess = async (
    paymentResult,
    triggeredByUser = false
  ) => {
    console.log("Payment successful:", paymentResult);

    if (!triggeredByUser) return; // ⛔ Jangan tampilkan pesan kalau bukan dari user

    Swal.fire({
      title: "Pembayaran Berhasil!",
      text: "Tagihan telah berhasil dibayar",
      icon: "success",
      timer: 2000,
      showConfirmButton: false,
    });
  };

  // Send WhatsApp reminder using fetch API
  const sendReminderWhatsapp = async (id) => {
    try {
      console.log(`Sending reminder for booking ID: ${id}`);

      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/checkout/${id}/reminder`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        }
      );

      if (!response.ok) {
        throw new Error(`Server responded with status: ${response.status}`);
      }

      const data = await response.json();
      console.log("Response data:", data);

      if (data.status === "success" && data.data) {
        const { phone, guestName, message } = data.data;

        console.log("Phone:", phone);
        console.log("Message:", message);

        // Method 1: Manual URL building (PALING RELIABLE)
        const cleanMessage = message.replace(/\n/g, "%0A"); // Manual newline encoding
        const whatsappUrl = `https://wa.me/${phone}?text=${cleanMessage}`;

        console.log("WhatsApp URL:", whatsappUrl);

        // Show options to user
        const result = await Swal.fire({
          title: "Kirim Reminder WhatsApp",
          html: `
            <div class="text-start">
              <p><strong>Nomor:</strong> ${phone}</p>
              <p><strong>Tamu:</strong> ${guestName}</p>
              <div class="mt-3">
                <p><strong>Pesan:</strong></p>
                <div class="bg-light p-2 rounded" style="font-size: 12px;">
                  ${message.replace(/\n/g, "<br>")}
                </div>
              </div>
              <div class="alert alert-warning mt-3">
                <small>Klik tombol di bawah untuk membuka WhatsApp</small>
              </div>
            </div>
          `,
          showCancelButton: true,
          confirmButtonText: '<i class="fab fa-whatsapp"></i> Buka WhatsApp',
          confirmButtonColor: "#25d366",
          cancelButtonText: "Batal",
        });

        if (result.isConfirmed) {
          console.log("Opening WhatsApp with URL:", whatsappUrl);

          // Try different methods
          try {
            // Method 1: Direct window.open
            const newWindow = window.open(whatsappUrl, "_blank");

            if (!newWindow) {
              // Method 2: Location change
              window.location.href = whatsappUrl;
            } else {
              // Success notification
              setTimeout(() => {
                Swal.fire({
                  title: "WhatsApp Dibuka!",
                  text: `Pesan untuk ${guestName} siap dikirim`,
                  icon: "success",
                  timer: 2000,
                  showConfirmButton: false,
                });
              }, 1000);
            }
          } catch (error) {
            console.error("Error opening WhatsApp:", error);

            // Fallback: Show manual link
            Swal.fire({
              title: "Copy Link WhatsApp",
              html: `
                <div class="text-start">
                  <p>Klik link di bawah untuk membuka WhatsApp:</p>
                  <div class="form-group mt-2">
                    <input type="text" class="form-control" value="${whatsappUrl}" readonly onclick="this.select()">
                  </div>
                  <a href="${whatsappUrl}" target="_blank" class="btn btn-success mt-2">
                    <i class="fab fa-whatsapp"></i> Buka WhatsApp
                  </a>
                </div>
              `,
              showConfirmButton: false,
              showCancelButton: true,
              cancelButtonText: "Tutup",
            });
          }
        }
      } else {
        Swal.fire(
          "Error",
          data.message || "Gagal menyiapkan pesan WhatsApp.",
          "error"
        );
      }
    } catch (error) {
      console.error("Error sending WhatsApp reminder:", error);
      Swal.fire(
        "Error",
        `Gagal mengirim reminder WhatsApp: ${error.message}`,
        "error"
      );
    }
  };

  // Helper function to check if a tagihan is available or paid
  const getTagihanButtonColor = (item) => {
    const checkoutStatus = getCheckoutStatus(item.tanggalCheckout);

    // Jika terlambat checkout, selalu tampilkan merah (ada biaya keterlambatan)
    if (checkoutStatus === "late") {
      return "bg-red-500 hover:bg-red-600";
    }

    // Jika tidak ada tagihan
    if (!item.hasTagihan) {
      return "bg-blue-500 hover:bg-blue-600";
    }

    // Logika berdasarkan statusPembayaran
    if (item.statusPembayaran === "selesai") {
      return "bg-blue-500 hover:bg-blue-600";
    } else if (item.statusPembayaran === "pending") {
      return "bg-red-500 hover:bg-red-600";
    }

    // Default fallback jika statusPembayaran tidak sesuai
    return "bg-gray-500 hover:bg-gray-600";
  };

  // Helper text for tagihan button
  const getTagihanButtonText = (item) => {
    const checkoutStatus = getCheckoutStatus(item.tanggalCheckout);

    // Jika terlambat checkout
    if (checkoutStatus === "late") {
      return "Tagihan + Denda";
    }

    if (!item.hasTagihan) {
      return "Tagihan";
    }

    return item.statusPembayaran ? "Tagihan (Lunas)" : "Tagihan (Belum Lunas)";
  };

  return (
    <div className="flex h-screen bg-gray-100 text-sm">
      <SidebarResepsionis />
      <div className="flex-1 flex flex-col overflow-y-auto h-screen">
        <Header />
        <div className="flex flex-col gap-4 mt-8 px-4 pb-8">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Check-out Kamar</h2>
            <div className="flex items-center gap-2 text-xs">
              <span className="font-medium">Tanggal Hari Ini:</span>
              <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs">
                {currentDate}
              </span>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 mb-4">
              <div className="flex flex-wrap gap-1">
                <button
                  className={`px-2 py-1 rounded text-xs font-medium ${
                    activeFilter === "all"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                  onClick={() => handleFilterChange("all")}
                >
                  Semua ({stats.totalActive})
                </button>
                <button
                  className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 ${
                    activeFilter === "today"
                      ? "bg-yellow-500 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                  onClick={() => handleFilterChange("today")}
                >
                  <Calendar size={12} /> Hari Ini ({stats.todayCheckouts})
                </button>
                <button
                  className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 ${
                    activeFilter === "tomorrow"
                      ? "bg-green-500 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                  onClick={() => handleFilterChange("tomorrow")}
                >
                  <Clock size={12} /> Besok ({stats.tomorrowCheckouts})
                </button>
                <button
                  className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 ${
                    activeFilter === "late"
                      ? "bg-red-500 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                  onClick={() => handleFilterChange("late")}
                >
                  <AlertTriangle size={12} /> Terlambat ({stats.lateCheckouts})
                </button>
              </div>

              <div className="flex items-center gap-2 w-full md:w-auto">
                <div className="relative flex-1 md:flex-auto">
                  <input
                    type="text"
                    placeholder="Cari tamu..."
                    className="pl-8 pr-3 py-1.5 border rounded text-xs w-full md:w-48"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <Search
                    className="absolute left-2 top-2 text-gray-400"
                    size={14}
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-xs">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="py-2 px-2 text-left font-medium">No</th>
                    <th className="py-2 px-2 text-left font-medium">
                      ID Pesanan
                    </th>
                    <th className="py-2 px-2 text-left font-medium">Nama</th>
                    <th className="py-2 px-2 text-left font-medium">Kamar</th>
                    <th className="py-2 px-2 text-left font-medium">
                      Check-in
                    </th>
                    <th className="py-2 px-2 text-left font-medium">
                      Check-out
                    </th>
                    <th className="py-2 px-2 text-left font-medium">Telepon</th>
                    <th className="py-2 px-2 text-center font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="8" className="text-center py-4 text-xs">
                        Loading...
                      </td>
                    </tr>
                  ) : filteredData.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="text-center py-4 text-xs">
                        Tidak ada data tamu
                      </td>
                    </tr>
                  ) : (
                    filteredData.map((item, index) => {
                      const checkoutStatus = getCheckoutStatus(
                        item.tanggalCheckout
                      );
                      return (
                        <tr
                          key={item.id}
                          className={`border-t hover:bg-gray-50 ${
                            checkoutStatus === "late"
                              ? "bg-red-50"
                              : checkoutStatus === "today"
                              ? "bg-yellow-50"
                              : checkoutStatus === "tomorrow"
                              ? "bg-green-50"
                              : ""
                          }`}
                        >
                          <td className="py-2 px-2">{index + 1}</td>
                          <td className="py-2 px-2 font-mono">
                            {item.idPesanan}
                          </td>
                          <td className="py-2 px-2">{item.nama}</td>
                          <td className="py-2 px-2">{item.nomorKamar}</td>
                          <td className="py-2 px-2">{item.tanggalCheckin}</td>
                          <td className="py-2 px-2">
                            <div className="flex items-center gap-1">
                              {item.tanggalCheckout}
                              {checkoutStatus === "today" && (
                                <span
                                  className="inline-block w-1.5 h-1.5 bg-yellow-500 rounded-full"
                                  title="Checkout hari ini"
                                ></span>
                              )}
                              {checkoutStatus === "tomorrow" && (
                                <span
                                  className="inline-block w-1.5 h-1.5 bg-green-500 rounded-full"
                                  title="Checkout besok"
                                ></span>
                              )}
                              {checkoutStatus === "late" && (
                                <span
                                  className="inline-block w-1.5 h-1.5 bg-red-500 rounded-full"
                                  title="Terlambat checkout"
                                ></span>
                              )}
                            </div>
                          </td>
                          <td className="py-2 px-2">{item.nomorTelepon}</td>
                          <td className="py-2 px-2">
                            <div className="flex gap-1 justify-center flex-wrap">
                              <button
                                className="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded flex items-center gap-1 text-xs"
                                title="Checkout & Tagihan"
                                onClick={() =>
                                  handleCheckoutWithTagihan(item.id)
                                }
                              >
                                <LogOut size={12} /> Checkout
                              </button>
                              <button
                                className="bg-green-600 hover:bg-green-700 text-white px-2 py-1 rounded flex items-center gap-1 text-xs"
                                title="Kirim Reminder WhatsApp"
                                onClick={() => sendReminderWhatsapp(item.id)}
                              >
                                <MessageCircle size={12} /> Whatsapp
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Render komponen TagihanHotel jika tagihanVisible true */}
          {tagihanVisible && selectedTagihan && (
            <TagihanHotel
              tagihan={selectedTagihan}
              visible={tagihanVisible}
              onClose={handleCloseTagihan}
              onPayment={handlePaymentSuccess}
              // onCheckout={processCheckout} // Tambahkan prop untuk handle checkout
              // onPrintNota={handleCetakNota} // Tambahkan prop untuk handle cetak nota
              activeFilter={activeFilter}
              searchTerm={searchTerm}
              fetchCheckoutData={fetchCheckoutData}
              isCheckoutMode={selectedTagihan?.isCheckoutMode || false} // Pass checkout mode flag
              checkoutList={checkoutList} // Pass data checkout untuk cetak nota
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default CheckoutKamar;
