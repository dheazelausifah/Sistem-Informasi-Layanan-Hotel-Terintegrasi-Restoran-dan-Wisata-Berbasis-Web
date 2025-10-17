import React, { useEffect, useState, useMemo } from "react";
import Sidebar from "../sidebar/sidebarLoket";
import {
  CheckCircle,
  X,
  Sparkles,
  Heart,
  CreditCard,
  Banknote,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import dayjs from "dayjs";

// Payment Success Alert Component
const PaymentSuccessAlert = ({
  onClose,
  totalAmount,
  paymentMethod,
  orderId,
}) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Trigger animation
    setTimeout(() => setIsVisible(true), 100);

    // Auto close after 5 seconds
    const timer = setTimeout(() => {
      handleClose();
    }, 5000);

    return () => clearTimeout(timer);
  }, []);

  const handleClose = () => {
    setIsVisible(false);
    setTimeout(onClose, 300);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
      <div
        className={`
        relative bg-gradient-to-br from-blue-50 via-green-50 to-emerald-50 
        border-2 border-green-200 rounded-3xl shadow-2xl p-8 mx-4 max-w-lg w-full
        transform transition-all duration-500 ease-out
        ${
          isVisible
            ? "scale-100 opacity-100 rotate-0"
            : "scale-75 opacity-0 rotate-3"
        }
      `}
      >
        {/* Close button */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 
                   transition-colors duration-200 p-2 rounded-full hover:bg-white/60"
        >
          <X size={22} />
        </button>

        {/* Floating decorations */}
        <div className="absolute -top-3 -left-3">
          <Sparkles className="text-yellow-400 animate-pulse" size={28} />
        </div>
        <div className="absolute -top-2 -right-10">
          <Sparkles className="text-pink-400 animate-ping" size={20} />
        </div>
        <div className="absolute -bottom-3 -right-3">
          <Heart className="text-red-400 animate-bounce" size={24} />
        </div>
        <div className="absolute -bottom-2 -left-8">
          {paymentMethod === "Cash" ? (
            <Banknote className="text-green-500 animate-pulse" size={22} />
          ) : (
            <CreditCard className="text-blue-500 animate-pulse" size={22} />
          )}
        </div>

        {/* Main content */}
        <div className="text-center pt-4">
          {/* Success icon with multiple animations */}
          <div className="mx-auto mb-6 relative">
            <div className="animate-bounce">
              <CheckCircle className="mx-auto text-green-500" size={80} />
            </div>
            {/* Multiple ring animations */}
            <div
              className="absolute inset-0 rounded-full border-4 border-green-300 
                          animate-ping opacity-30"
            ></div>
            <div
              className="absolute inset-2 rounded-full border-2 border-blue-300 
                          animate-pulse opacity-40"
            ></div>
          </div>

          {/* Success message */}
          <h3 className="text-2xl font-bold text-gray-800 mb-3">
            🎉 Pembayaran Berhasil! 🎉
          </h3>

          <div className="bg-white/70 rounded-xl p-4 mb-6 backdrop-blur-sm">
            <p className="text-lg font-semibold text-green-700 mb-2">
              Rp {totalAmount?.toLocaleString("id-ID") || "0"}
            </p>
            <p className="text-sm text-gray-600 mb-1">
              Metode: <span className="font-medium">{paymentMethod}</span>
            </p>
            <p className="text-xs text-gray-500">ID: {orderId}</p>
          </div>

          <p className="text-gray-600 mb-6 leading-relaxed text-sm">
            Transaksi Anda telah berhasil diproses! ✨<br />
            Terima kasih 💖
          </p>

          {/* Fun emoji animation */}
          <div className="flex justify-center space-x-3 mb-6">
            <span
              className="text-3xl animate-bounce"
              style={{ animationDelay: "0ms" }}
            >
              💰
            </span>
            <span
              className="text-3xl animate-bounce"
              style={{ animationDelay: "150ms" }}
            >
              ✅
            </span>
            <span
              className="text-3xl animate-bounce"
              style={{ animationDelay: "300ms" }}
            >
              🎊
            </span>
            <span
              className="text-3xl animate-bounce"
              style={{ animationDelay: "450ms" }}
            >
              🌟
            </span>
          </div>

          {/* Action button */}
          <button
            onClick={handleClose}
            className="bg-gradient-to-r from-green-500 via-emerald-500 to-green-600 text-white 
                     px-8 py-3 rounded-full font-bold shadow-xl text-lg
                     hover:from-green-600 hover:via-emerald-600 hover:to-green-700 
                     transform hover:scale-105 transition-all duration-300
                     focus:outline-none focus:ring-4 focus:ring-green-300
                     animate-pulse hover:animate-none"
          >
            Lanjutkan 🚀
          </button>
        </div>

        {/* Animated background pattern */}
        <div className="absolute inset-0 opacity-10 rounded-3xl overflow-hidden">
          <div
            className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-green-200 to-blue-200 
                        animate-pulse"
          ></div>
        </div>

        {/* Money falling animation */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl">
          <div
            className="absolute top-0 left-1/4 animate-bounce text-2xl"
            style={{ animationDelay: "0s", animationDuration: "3s" }}
          >
            💵
          </div>
          <div
            className="absolute top-0 right-1/4 animate-bounce text-xl"
            style={{ animationDelay: "1s", animationDuration: "2.5s" }}
          >
            💎
          </div>
          <div
            className="absolute top-0 left-3/4 animate-bounce text-lg"
            style={{ animationDelay: "2s", animationDuration: "4s" }}
          >
            🏆
          </div>
        </div>
      </div>
    </div>
  );
};

const Pembayaranwisata = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showNotifications, setShowNotifications] = useState(false);
  const [pesananData, setPesananData] = useState(null);
  const [pesananRestoData, setPesananRestoData] = useState(null);
  const [pesananHotelData, setPesananHotelData] = useState(null);
  const [showPaymentAlert, setShowPaymentAlert] = useState(false);

  // Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  // Generate fixed ID only once during the initial render
  const idPembayaran = useMemo(() => {
    // Check if ID already exists in localStorage
    const savedId = sessionStorage.getItem("currentPembayaranId");
    if (savedId) return savedId;

    // Generate a new ID with the current timestamp
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const hour = String(now.getHours()).padStart(2, "0");
    const minute = String(now.getMinutes()).padStart(2, "0");
    const second = String(now.getSeconds()).padStart(2, "0");
    const newId = `PB${year}${month}${day}${hour}${minute}${second}`;

    // Save to localStorage
    sessionStorage.setItem("currentPembayaranId", newId);
    return newId;
  }, []); // Empty dependency array ensures this runs only once

  // State to track what type of order is being processed
  const [orderType, setOrderType] = useState("wisata"); // "wisata", "resto", or "combined"
const tanggalWIB = dayjs().format("YYYY-MM-DD HH:mm:ss");
  const [pembayaranData, setPembayaranData] = useState({
    idPembayaran: idPembayaran, // Use the fixed ID
    idPesananWisata: "",
    idPesananResto: "",
    idBooking: "", // Added this field to track resto orders
    jenisTransaksi: "wisata", // Default, will be updated based on order types
    tanggalPembayaran: tanggalWIB,
    jenisPembayaran: "penuh",
    metodePembayaran: "Cash",
    nominalBayar: "",
    sisaBayar: 0,
    kembalian: 0,
  });

  const [totalBayar, setTotalBayar] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const formatDate = (date) => {
    const options = {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    };
    return date.toLocaleDateString("id-ID", options);
  };

  const toggleNotifications = () => {
    setShowNotifications(!showNotifications);
  };

  useEffect(() => {
    // First check for IDs in URL query parameters
    const queryParams = new URLSearchParams(location.search);
    const idWisataFromUrl = queryParams.get("id");
    const idRestoFromUrl = queryParams.get("idResto");
    const idHotelFromUrl = queryParams.get("idBooking"); // Make sure it matches URL parameter name

    // Then check localStorage for any saved IDs
    const idWisataFromsessionStorage =
      sessionStorage.getItem("latestPesananId");
    const idRestoFromsessionStorage = sessionStorage.getItem(
      "latestPesananRestoId"
    );
    const idHotelFromsessionStorage = sessionStorage.getItem(
      "latestBookingHotelId"
    );

    // Use URL params if available, otherwise use localStorage values if available, otherwise empty string
    const idPesananWisata = idWisataFromUrl || idWisataFromsessionStorage || "";
    const idPesananResto = idRestoFromUrl || idRestoFromsessionStorage || "";
    const idBooking = idHotelFromUrl || idHotelFromsessionStorage || "";

    console.log("ID Pesanan Wisata:", idPesananWisata);
    console.log("ID Pesanan Resto:", idPesananResto);
    console.log("ID Pesanan Hotel:", idBooking);

    // Determine order type
    if (idPesananWisata && idPesananResto && idBooking) {
      console.log("Processing combined order (wisata + resto + hotel)");
      setOrderType("combined");
    } else if (idPesananResto) {
      console.log("Processing resto-only order");
      setOrderType("resto");
    } else if (idPesananWisata) {
      console.log("Processing wisata-only order");
      setOrderType("wisata");
    } else if (idBooking) {
      console.log("Processing hotel-only order");
      setOrderType("hotel");
    } else {
      setError("ID Pesanan tidak ditemukan");
      setLoading(false);
      return;
    }

    // Set the appropriate transaction type based on order type
    const jenisTransaksi =
      idPesananWisata && (idPesananResto || idBooking)
        ? "layanan tambahan"
        : idPesananWisata
        ? "wisata"
        : idPesananResto
        ? "resto"
        : idBooking
        ? "hotel"
        : "unknown";

    console.log("Jenis Transaksi:", jenisTransaksi);

    // Initialize total payment amount
    let totalAmount = 0;

    // Array to track API call completions
    const apiCalls = [];

    // Fetch wisata order data if available
    if (idPesananWisata) {
      const fetchPesananWisata = async () => {
        try {
          const encodedId = encodeURIComponent(idPesananWisata);
          console.log("Fetching wisata order data for ID:", encodedId);
          const response = await axios.get(
            `${process.env.REACT_APP_API_URL}/pesananWisata/${encodedId}`
          );

          if (response.status === 200) {
            const data = response.data.data;
            console.log("Wisata order data received:", data);
            setPesananData(data);

            // Add to total amount
            totalAmount += parseFloat(data.totalBayar || 0);
            console.log("Updated total amount with wisata:", totalAmount);

            // Update payment data with wisata info
            setPembayaranData((prev) => ({
              ...prev,
              idPesananWisata: idPesananWisata,
            }));
          }
          return true;
        } catch (error) {
          console.error("Error fetching wisata order data:", error);
          return false;
        }
      };
      apiCalls.push(fetchPesananWisata());
    }

    // Fetch resto order data if available
    if (idPesananResto) {
      const fetchPesananResto = async () => {
        try {
          const encodedId = encodeURIComponent(idPesananResto);
          console.log("Fetching resto order data for ID:", encodedId);

          const response = await axios.get(
            `${process.env.REACT_APP_API_URL}/pesananResto/${encodedId}`
          );

          // Debug respons penuh dulu
          console.log("Full response from /pesananResto:", response.data);

          // Ambil data dari response (pastikan sesuai struktur dari backend)
          const data = response.data?.data || response.data;

          // Validasi apakah data benar-benar berisi totalBayar
          if (data && data.totalBayar) {
            console.log("Resto order data received:", data);
            setPesananRestoData(data);

            // Tambahkan ke total
            totalAmount += parseFloat(data.totalBayar || 0);
            console.log("Updated total amount with resto:", totalAmount);

            // Update payment data
            setPembayaranData((prev) => ({
              ...prev,
              idPesananResto: idPesananResto,
            }));
          } else {
            console.warn(
              "Data pesanan resto tidak ditemukan atau tidak valid:",
              data
            );
          }

          return true;
        } catch (error) {
          console.error("Error fetching resto order data:", error);
          return false;
        }
      };
      apiCalls.push(fetchPesananResto());
    }

    if (idBooking) {
      const fetchPesananHotel = async () => {
        try {
          const encodedId = encodeURIComponent(idBooking);
          console.log("Fetching hotel order data for ID:", encodedId);
          const response = await axios.get(
            `${process.env.REACT_APP_API_URL}/booking/wisatahotel/${encodedId}`
          );

          if (response.status === 200) {
            // Make sure we're properly extracting data based on the API response structure
            const data = response.data.data || response.data;
            console.log("Hotel order data received:", data);
            setPesananHotelData(data);

            // Add to total amount - make sure the field name matches what's in the API response
            const hotelTotal = parseFloat(data.totalBayar || data.total || 0);
            totalAmount += hotelTotal;
            console.log("Updated total amount with hotel:", totalAmount);

            // Update payment data with hotel info
            setPembayaranData((prev) => ({
              ...prev,
              idBooking: idBooking,
            }));
          }
          return true;
        } catch (error) {
          console.error("Error fetching hotel order data:", error);
          return false;
        }
      };
      apiCalls.push(fetchPesananHotel());
    }

    // Wait for all API calls to complete
    Promise.all(apiCalls).then((results) => {
      // Check if any API calls failed
      const anyFailed = results.includes(false);

      if (anyFailed) {
        setError("Gagal mengambil data pesanan");
      } else {
        // Update final payment data with full amount initially (for BAYAR PENUH mode)
        setPembayaranData((prev) => ({
          ...prev,
          idPesananWisata: idPesananWisata,
          idPesananResto: idPesananResto,
          idBooking: idBooking,
          jenisTransaksi: jenisTransaksi,
          nominalBayar: totalAmount.toString(), // Set to full amount for "penuh" mode
          sisaBayar: 0,
        }));

        // Set total amount for display
        setTotalBayar(totalAmount);
        console.log("Final total amount:", totalAmount);
      }

      setLoading(false);
    });

    // Set up interval for updating current date
    const intervalId = setInterval(() => {
      setCurrentDate(new Date());
    }, 60000);

    return () => clearInterval(intervalId);
  }, [location]);

  // Handle payment type change
  const handleJenisPembayaranChange = (e) => {
    const jenisPembayaran = e.target.value;

    // Calculate payment amount based on payment type
    let nominalBayar = totalBayar;
    let sisaBayar = 0;

    if (jenisPembayaran === "DP") {
      // For DP, set to half of total payment
      nominalBayar = Math.ceil(totalBayar / 2); // Rounded up to ensure no decimal issues
      sisaBayar = totalBayar - nominalBayar;
    }

    // Update payment data
    setPembayaranData({
      ...pembayaranData,
      jenisPembayaran,
      nominalBayar: nominalBayar.toString(),
      sisaBayar,
      kembalian: 0, // Reset kembalian when changing payment type
    });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    if (name === "nominalBayar") {
      // Hanya izinkan input jika metode pembayaran adalah Cash
      if (pembayaranData.metodePembayaran !== "Cash") return;

      // Hanya angka
      if (!/^\d*$/.test(value)) return;

      const numericValue = value === "" ? 0 : parseInt(value, 10);

      // Hitung sisa bayar dan kembalian
      let sisaBayar = 0;
      let kembalian = 0;

      if (pembayaranData.jenisPembayaran === "penuh") {
        if (numericValue >= totalBayar) {
          sisaBayar = 0;
          kembalian = numericValue - totalBayar;
        } else {
          sisaBayar = totalBayar - numericValue;
          kembalian = 0;
        }
      } else {
        const minDP = Math.ceil(totalBayar / 2);
        if (numericValue >= totalBayar) {
          sisaBayar = 0;
          kembalian = numericValue - totalBayar;
        } else if (numericValue >= minDP) {
          sisaBayar = totalBayar - numericValue;
          kembalian = 0;
        } else {
          sisaBayar = totalBayar - minDP;
          return; // Jangan update kalau kurang dari minimum DP
        }
      }

      setPembayaranData({
        ...pembayaranData,
        nominalBayar: value,
        sisaBayar,
        kembalian,
      });
    } else {
      // Update field lainnya
      setPembayaranData({
        ...pembayaranData,
        [name]: value,
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      console.log("Preparing payment data submission...");
      console.log("Order type:", orderType);

      // Prepare payment data based on order type
      const paymentData = {
        idPembayaran: idPembayaran,
        idPesananWisata: pembayaranData.idPesananWisata || null,
        idPesananResto: pembayaranData.idPesananResto || null,
        idBooking: pembayaranData.idBooking || null, // In case you need this field for future use
        jenisTransaksi: pembayaranData.jenisTransaksi,
        tanggalPembayaran: pembayaranData.tanggalPembayaran,
        jenisPembayaran: pembayaranData.jenisPembayaran,
        metodePembayaran: pembayaranData.metodePembayaran,
        nominalBayar: parseFloat(pembayaranData.nominalBayar || 0),
      };

      console.log("Submitting payment data:", paymentData);

      const response = await axios.post(
        `${process.env.REACT_APP_API_URL}/pembayaranPesanan`,
        paymentData,
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (response.status === 201) {
        console.log("Payment successful:", response.data);
        setSuccess(true);

        // Show payment success alert
        setShowPaymentAlert(true);

        // Clean up localStorage only after successful submission
        sessionStorage.removeItem("currentPembayaranId");
        sessionStorage.removeItem("latestPesananId");
        sessionStorage.removeItem("latestPesananRestoId");
        sessionStorage.removeItem("latestBookingHotelId");

        // Determine redirect URL based on order type
        let redirectUrl;
        if (orderType === "combined") {
          // For combined orders, include all IDs in the URL if available
          redirectUrl = `/loket/transaksipesanan?idPesananWisata=${encodeURIComponent(
            pembayaranData.idPesananWisata
          )}${
            pembayaranData.idPesananResto
              ? `&idResto=${encodeURIComponent(pembayaranData.idPesananResto)}`
              : ""
          }${
            pembayaranData.idBooking
              ? `&idHotel=${encodeURIComponent(pembayaranData.idBooking)}`
              : ""
          }`;
        } else if (orderType === "resto") {
          redirectUrl = `/loket/transaksipesanan?idResto=${encodeURIComponent(
            pembayaranData.idPesananResto
          )}`;
        } else if (orderType === "hotel") {
          redirectUrl = `/loket/transaksipesanan?idBooking=${encodeURIComponent(
            pembayaranData.idBooking
          )}`;
        } else {
          redirectUrl = `/loket/transaksipesanan?idPesananWisata=${encodeURIComponent(
            pembayaranData.idPesananWisata
          )}`;
        }

        setTimeout(() => {
          navigate(redirectUrl);
        }, 3000); // Increased delay to show alert longer
      }
    } catch (error) {
      console.error("Error submitting payment:", error);
      setError(`Gagal menyimpan pembayaran: ${error.message}`);
    }
  };

  // Determine if nominalBayar should be read-only
  const isNominalReadOnly =
    pembayaranData.jenisPembayaran === "DP" ||
    pembayaranData.metodePembayaran !== "Cash";

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Sidebar tetap */}
      <Sidebar />

      {/* Kontainer kanan */}
      <div className="flex-1 flex flex-col">
        {/* Header tetap */}
        <div className="bg-sky-100 shadow-md z-10">
          <div className="flex justify-between items-center p-4 border-b">
            <div className="text-xl font-bold text-gray-800">PEMBAYARAN</div>
            <div className="flex items-center space-x-4">
              {/* Notifikasi */}
              {/* <div className="relative cursor-pointer" onClick={toggleNotifications}>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405M18 14.158V11a6 6 0 00-4-5.659V5a2 2 0 10-4 0v.341A6 6 0 006 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-64 bg-white border rounded-md shadow-lg z-10">
                    <div className="p-3 border-b"><h3 className="font-semibold">Notifikasi</h3></div>
                    <div className="p-3"><p className="text-sm text-gray-600">Tidak ada notifikasi baru</p></div>
                  </div>
                )}
              </div> */}

              {/* Profil */}
              <div className="flex items-center">
                <div className="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5 text-gray-700"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                    />
                  </svg>
                </div>
                <div className="ml-2">
                  <div className="text-sm font-semibold">Loket Wisata</div>
                  <div className="text-xs text-gray-500">
                    {formatDate(currentDate)}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="bg-sky-300 p-4 shadow-inner">
            <h2 className="font-semibold text-gray-800">RINCIAN PESANAN</h2>
          </div>
        </div>

        {/* Konten scrollable */}
        <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
          <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-md p-6">
            {loading ? (
              <div className="flex justify-center items-center p-8">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
              </div>
            ) : error ? (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                {error}
              </div>
            ) : success ? (
              <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
                Pembayaran berhasil disimpan. Anda akan dialihkan ke halaman
                Rincian Pesanan.
              </div>
            ) : (
              <>
                <div className="mb-8 text-center">
                  <h1 className="text-2xl font-bold text-gray-800 mb-2">
                    PEMBAYARAN
                  </h1>
                  <div className="text-3xl font-bold text-blue-500">
                    Rp.{totalBayar ? totalBayar.toLocaleString() : "0"}
                  </div>
                </div>

                <div className="mb-8">
                  <h2 className="text-xl font-semibold mb-4 text-center">
                    RINGKASAN PEMBAYARAN
                  </h2>

                  <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 gap-6">
                      <input
                        type="hidden"
                        name="idPembayaran"
                        value={idPembayaran}
                      />

                      {/* Display Wisata Order ID if available */}
                      {pembayaranData.idPesananWisata && (
                        <div className="form-group">
                          <label className="block text-gray-700 mb-2">
                            ID PESANAN WISATA
                          </label>
                          <input
                            type="text"
                            name="idPesananWisata"
                            value={pembayaranData.idPesananWisata}
                            className="w-full border border-gray-300 rounded-md p-2 bg-gray-100"
                            readOnly
                          />
                        </div>
                      )}

                      {/* Display Resto Order ID if available */}
                      {pembayaranData.idPesananResto && (
                        <div className="form-group">
                          <label className="block text-gray-700 mb-2">
                            ID PESANAN RESTO
                          </label>
                          <input
                            type="text"
                            name="idPesananResto"
                            value={pembayaranData.idPesananResto}
                            className="w-full border border-gray-300 rounded-md p-2 bg-gray-100"
                            readOnly
                          />
                        </div>
                      )}
                      {/* Display ID HOTEL */}
                      {pembayaranData.idBooking && (
                        <div className="form-group">
                          <label className="block text-gray-700 mb-2">
                            ID PESANAN HOTEL
                          </label>
                          <input
                            type="text"
                            name="idBooking"
                            value={pembayaranData.idBooking}
                            className="w-full border border-gray-300 rounded-md p-2 bg-gray-100"
                            readOnly
                          />
                        </div>
                      )}

                      {/* Display ID Pembayaran */}
                      <div className="form-group">
                        <label className="block text-gray-700 mb-2">
                          ID PEMBAYARAN
                        </label>
                        <input
                          type="text"
                          name="displayIdPembayaran"
                          value={idPembayaran}
                          className="w-full border border-gray-300 rounded-md p-2 bg-gray-100"
                          readOnly
                        />
                      </div>

                      <div className="form-group">
                        <label className="block text-gray-700 mb-2">
                          JENIS TRANSAKSI
                        </label>
                        <input
                          type="text"
                          value={pembayaranData.jenisTransaksi}
                          className="w-full border border-gray-300 rounded-md p-2 bg-gray-100"
                          readOnly
                        />
                      </div>

                      <div className="form-group">
                        <label className="block text-gray-700 mb-2">
                          JENIS PEMBAYARAN
                        </label>
                        <select
                          name="jenisPembayaran"
                          value={pembayaranData.jenisPembayaran}
                          onChange={handleJenisPembayaranChange}
                          className="w-full border border-gray-300 rounded-md p-2"
                        >
                          <option value="penuh">BAYAR PENUH</option>
                        </select>
                      </div>

                      <div className="form-group">
                        <label className="block text-gray-700 mb-2">
                          METODE PEMBAYARAN
                        </label>
                        <select
                          name="metodePembayaran"
                          value={pembayaranData.metodePembayaran}
                          onChange={handleInputChange}
                          className="w-full border border-gray-300 rounded-md p-2"
                        >
                          <option value="Cash">CASH</option>
                          <option value="QRIS">QRIS</option>
                          {/* <option value="TransferBank">TRANSFER BANK</option> */}
                        </select>
                      </div>

                      <div className="form-group">
                        <label className="block text-gray-700 mb-2">
                          NOMINAL PEMBAYARAN
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                            Rp.
                          </span>
                          <input
                            type="text"
                            name="nominalBayar"
                            value={pembayaranData.nominalBayar}
                            onChange={handleInputChange}
                            className={`w-full border border-gray-300 rounded-md p-2 pl-10 ${
                              isNominalReadOnly ? "bg-gray-100" : ""
                            }`}
                            readOnly={isNominalReadOnly}
                          />
                        </div>
                      </div>

                      <div className="form-group">
                        <label className="block text-gray-700 mb-2">
                          SISA BAYAR
                        </label>
                        <input
                          type="text"
                          value={`Rp. ${pembayaranData.sisaBayar.toLocaleString()}`}
                          className="w-full border border-gray-300 rounded-md p-2 bg-gray-100"
                          readOnly
                        />
                      </div>

                      {pembayaranData.kembalian > 0 && (
                        <div className="form-group">
                          <label className="block text-gray-700 mb-2">
                            KEMBALIAN
                          </label>
                          <input
                            type="text"
                            value={`Rp. ${pembayaranData.kembalian.toLocaleString()}`}
                            className="w-full border border-gray-300 rounded-md p-2 bg-gray-100 text-green-600 font-bold"
                            readOnly
                          />
                        </div>
                      )}

                      <div className="mt-6">
                        <button
                          type="submit"
                          className="w-full bg-green-500 text-white py-3 px-4 rounded-md font-semibold hover:bg-green-600"
                        >
                          SIMPAN PEMBAYARAN
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Payment Success Alert */}
      {showPaymentAlert && (
        <PaymentSuccessAlert
          onClose={() => setShowPaymentAlert(false)}
          totalAmount={totalBayar}
          paymentMethod={pembayaranData.metodePembayaran}
          orderId={idPembayaran}
        />
      )}
    </div>
  );
};

export default Pembayaranwisata;
