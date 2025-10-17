import React, { useState, useRef, useEffect } from "react";
import Sidebar from "../sidebar/sidebarLoket";
import { useNavigate } from "react-router-dom";
import {
  User2,
  Camera,
  Loader,
  XCircle,
  Search,
  AlertTriangle,
} from "lucide-react";
import axios from "axios"; // Import axios for API calls
import jsQR from "jsqr"; // Tambahkan import ini
const Reservasi = () => {
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [qrDetected, setQrDetected] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [paymentData, setPaymentData] = useState(null);
  const [scanMethod, setScanMethod] = useState("device"); // 'device' or 'manual'
  const [paymentId, setPaymentId] = useState(""); // changed from reservationId
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [scanTimeout, setScanTimeout] = useState(null);
  const videoRef = useRef(null);
  const currentDate = new Date();

  // Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  // Toggle notifications panel
  const toggleNotifications = () => {
    setShowNotifications(!showNotifications);
  };

  // Format date helper function
  const formatDate = (date) => {
    const options = {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    };
    return date.toLocaleDateString("id-ID", options);
  };

  // Format currency helper function
  const formatCurrency = (amount) => {
    // Ensure amount is a valid number
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount)) {
      return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0,
      }).format(0);
    }

    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(numAmount);
  };

  // Switch scan method
  const changeScanMethod = (method) => {
    setScanMethod(method);
    resetScanner();
  };

  // Initialize camera when scanning is activated
  // Initialize camera when scanning is activated
  useEffect(() => {
    let stream = null;
    let animationFrame = null;

    const initCamera = async () => {
      if (scanning && scanMethod === "device") {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "environment" },
          });

          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play();

            // Set a timeout to display warning if no QR code is detected after 10 seconds
            const timeout = setTimeout(() => {
              if (scanning) {
                setErrorMessage(
                  "Barcode tidak terdeteksi. Pastikan QR code berada dalam jangkauan kamera."
                );
                setScanning(false); // Stop scanning after timeout
              }
            }, 10000);

            setScanTimeout(timeout);

            // Implementasi deteksi QR code
            const canvas = document.createElement("canvas");
            const context = canvas.getContext("2d");

            // KODE QR YANG DIMODIFIKASI MULAI DARI SINI
            // Bagian kode untuk menangani URL get-qr.com
            const detectQRCode = () => {
              if (
                videoRef.current &&
                videoRef.current.readyState ===
                  videoRef.current.HAVE_ENOUGH_DATA
              ) {
                canvas.height = videoRef.current.videoHeight;
                canvas.width = videoRef.current.videoWidth;
                context.drawImage(
                  videoRef.current,
                  0,
                  0,
                  canvas.width,
                  canvas.height
                );
                const imageData = context.getImageData(
                  0,
                  0,
                  canvas.width,
                  canvas.height
                );

                const code = jsQR(
                  imageData.data,
                  imageData.width,
                  imageData.height,
                  {
                    inversionAttempts: "dontInvert",
                  }
                );

                if (code) {
                  console.log("QR Code terdeteksi, data mentah:", code.data);

                  // Tambahkan validasi dan pemrosesan QR code
                  let paymentIdValue = code.data;

                  try {
                    // Kasus khusus untuk URL get-qr.com
                    if (code.data.includes("get-qr.com")) {
                      // Ekstrak ID dari URL get-qr.com
                      // Format URL: https://get-qr.com/ZxbQkp
                      const urlParts = code.data.split("/");
                      if (urlParts.length > 0) {
                        // ID adalah bagian terakhir dari URL
                        const idFromUrl = urlParts[urlParts.length - 1];
                        if (idFromUrl && idFromUrl.trim() !== "") {
                          paymentIdValue = idFromUrl;
                          console.log(
                            "ID yang diekstrak dari URL get-qr.com:",
                            paymentIdValue
                          );
                        }
                      }
                    }
                    // Periksa apakah data QR adalah URL standar
                    else if (code.data.startsWith("http")) {
                      const url = new URL(code.data);
                      // Cek apakah ada parameter ID di URL
                      const idParam =
                        url.searchParams.get("id") ||
                        url.searchParams.get("paymentId");
                      if (idParam) {
                        paymentIdValue = idParam;
                        console.log(
                          "ID yang diekstrak dari parameter URL:",
                          paymentIdValue
                        );
                      } else {
                        // Jika tidak ada parameter, gunakan bagian terakhir dari path
                        const pathParts = url.pathname
                          .split("/")
                          .filter((part) => part.length > 0);
                        if (pathParts.length > 0) {
                          paymentIdValue = pathParts[pathParts.length - 1];
                          console.log(
                            "ID yang diekstrak dari path URL:",
                            paymentIdValue
                          );
                        }
                      }
                    }
                    // Periksa apakah data QR adalah JSON
                    else if (code.data.startsWith("{")) {
                      const jsonData = JSON.parse(code.data);
                      if (jsonData.paymentId || jsonData.id) {
                        paymentIdValue = jsonData.paymentId || jsonData.id;
                        console.log(
                          "ID yang diekstrak dari JSON:",
                          paymentIdValue
                        );
                      }
                    }
                    // Jika dimulai dengan format khusus (contoh: "PAYMENT:")
                    else if (code.data.includes(":")) {
                      const parts = code.data.split(":");
                      if (parts.length > 1) {
                        paymentIdValue = parts[1].trim();
                        console.log(
                          "ID yang diekstrak dari format khusus:",
                          paymentIdValue
                        );
                      }
                    }

                    // Log hasil akhir
                    console.log(
                      "ID pembayaran final yang akan digunakan:",
                      paymentIdValue
                    );

                    // Set payment ID ke nilai yang sudah diproses
                    setPaymentId(paymentIdValue);
                    setQrDetected(true);
                    setScanning(false);

                    // Tampilkan detail pembayaran setelah QR terdeteksi
                    viewPaymentDetails(paymentIdValue);

                    if (scanTimeout) {
                      clearTimeout(scanTimeout);
                    }

                    return; // Hentikan pemindaian setelah QR terdeteksi
                  } catch (err) {
                    console.error("Error memproses data QR code:", err);
                    setErrorMessage(
                      "Format QR code tidak sesuai. Silakan coba lagi."
                    );
                  }
                }
              }

              if (scanning) {
                animationFrame = requestAnimationFrame(detectQRCode);
              }
            }; // KODE QR YANG DIMODIFIKASI BERAKHIR DI SINI

            // Start QR detection loop
            animationFrame = requestAnimationFrame(detectQRCode);
          }
        } catch (err) {
          console.error("Error accessing camera:", err);
          setErrorMessage(
            "Tidak dapat mengakses kamera. Pastikan izin kamera diberikan."
          );
          setScanning(false);
        }
      }
    };

    initCamera();

    // Clean up function to stop camera stream when component unmounts or scanning stops
    return () => {
      if (stream) {
        const tracks = stream.getTracks();
        tracks.forEach((track) => track.stop());
      }
      if (scanTimeout) {
        clearTimeout(scanTimeout);
      }
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }
    };
  }, [scanning, scanMethod]);
  // Simulate starting the camera
  const startCamera = () => {
    setErrorMessage("");
    setScanning(true);
  };

  // Handle payment ID input
  const handlePaymentIdChange = (e) => {
    setPaymentId(e.target.value);
    setErrorMessage("");
    setQrDetected(false); // Reset detection state when ID changes
  };

  // Search payment by ID
  const searchById = async () => {
    if (paymentId.trim()) {
      setIsLoading(true);
      setErrorMessage("");

      try {
        // Call API to check if the payment ID exists using the correct endpoint
        const response = await axios.get(
          `${process.env.REACT_APP_API_URL}/pembayaranPesanan/${paymentId}`
        );
        if (response.data && response.data.data) {
          setQrDetected(true);
          // After confirming ID exists, view the payment details immediately
          await viewPaymentDetails(paymentId);
        } else {
          setErrorMessage("ID Pembayaran tidak ditemukan");
          setQrDetected(false);
        }
      } catch (error) {
        setErrorMessage("ID Pembayaran tidak ditemukan atau terjadi kesalahan");
        setQrDetected(false);
        console.error("Error searching payment:", error);
      } finally {
        setIsLoading(false);
      }
    }
  };

  // View payment details and all associated reservations
  const viewPaymentDetails = async (id = null) => {
    // Use provided id parameter or fallback to paymentId state
    const pembayaranId = id || paymentId;

    if (qrDetected || (scanMethod === "manual" && pembayaranId.trim())) {
      setIsLoading(true);
      setErrorMessage("");

      try {
        // Fetch payment details with the correct endpoint
        const paymentResponse = await axios.get(
          `${process.env.REACT_APP_API_URL}/pembayaranPesanan/${pembayaranId}`
        );
        const payment = paymentResponse.data.data;

        if (!payment) {
          throw new Error("Data pembayaran tidak ditemukan");
        }

        // Set payment data with the exact structure from the response
        setPaymentData({
          idPembayaran: payment.idPembayaran,
          title: "DETAIL PEMBAYARAN & RESERVASI",
          pembayaran: payment,
          pesananWisata: payment.pesananWisata || null,
          pesananHotel: payment.booking || null, // Hotel reservations are in "booking"
          pesananResto: payment.pesananResto || null,
        });

        setShowDetails(true);
      } catch (error) {
        setErrorMessage("Gagal mengambil detail pembayaran");
        console.error("Error fetching payment details:", error);
      } finally {
        setIsLoading(false);
      }
    }
  };

  // Handle Cetak Tiket button click
  const handleCetakTiket = () => {
    if (
      paymentData &&
      paymentData.pesananWisata &&
      paymentData.pesananWisata.idPesananWisata
    ) {
      navigate(
        `/loket/cetaktiket?id=${paymentData.pesananWisata.idPesananWisata}`
      );
    } else {
      console.error("ID Pesanan Wisata tidak tersedia");
      setErrorMessage("ID Pesanan Wisata tidak tersedia untuk cetak tiket");
    }
  };

  // Handle for Hotel Voucher print
  const handleCetakVoucherHotel = () => {
    if (
      paymentData &&
      paymentData.pesananHotel &&
      paymentData.pesananHotel.idBooking
    ) {
      navigate(`/loket/cetakvoucher?id=${paymentData.pesananHotel.idBooking}`);
    } else {
      console.error("ID Booking Hotel tidak tersedia");
      setErrorMessage("ID Booking Hotel tidak tersedia untuk cetak voucher");
    }
  };

  // Handle for Restaurant Voucher print
  const handleCetakVoucherResto = () => {
    if (
      paymentData &&
      paymentData.pesananResto &&
      paymentData.pesananResto.idPesananResto
    ) {
      navigate(
        `/loket/cetakvoucherresto?id=${paymentData.pesananResto.idPesananResto}`
      );
    } else {
      console.error("ID Pesanan Resto tidak tersedia");
      setErrorMessage("ID Pesanan Resto tidak tersedia untuk cetak voucher");
    }
  };

  // Close details popup
  const closeDetails = () => {
    setShowDetails(false);
  };

  // Reset scanner
  const resetScanner = () => {
    setScanning(false);
    setQrDetected(false);
    setShowDetails(false);
    setPaymentData(null);
    setPaymentId("");
    setErrorMessage("");
    if (scanTimeout) {
      clearTimeout(scanTimeout);
      setScanTimeout(null);
    }
  };

  // Handle Enter key press for manual ID search
  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      searchById();
    }
  };

  // Calculate total payment and remaining balance
  const calculatePaymentDetails = (pembayaran) => {
    if (!pembayaran)
      return { total: 0, paid: 0, remaining: 0, status: "BELUM BAYAR" };

    const totalTagihan = parseFloat(pembayaran.totalTagihan || 0);

    // Calculate total paid from all payment details
    const totalPaid = (pembayaran.detailPembayaran || []).reduce(
      (sum, detail) => sum + parseFloat(detail.nominalBayar || 0),
      0
    );

    const remaining = Math.max(0, totalTagihan - totalPaid);
    const status = remaining <= 0 ? "LUNAS" : "BELUM LUNAS";

    return { total: totalTagihan, paid: totalPaid, remaining, status };
  };

  // Calculate total tickets for tourism reservation
  const calculateTotalTickets = (detailPesanan) => {
    if (!detailPesanan || !detailPesanan.length) return 0;
    return detailPesanan.reduce(
      (sum, detail) => sum + (detail.jumlahTiket || 0),
      0
    );
  };

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <Sidebar />

      {/* Main content area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header tetap di atas */}
        <div className="bg-sky-100 shadow-md z-10">
          <div className="flex justify-between items-center p-4 border-b">
            <div className="text-xl font-bold text-gray-800">RESERVASI</div>
            <div className="flex items-center space-x-4">
              {/* Bell Icon */}
              {/* <div className="relative cursor-pointer" onClick={toggleNotifications}>
                <Bell className="h-6 w-6 text-gray-700" />
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-64 bg-white border rounded-md shadow-lg z-10">
                    <div className="p-3 border-b">
                      <h3 className="font-semibold">Notifikasi</h3>
                    </div>
                    <div className="p-3">
                      <p className="text-sm text-gray-600">Tidak ada notifikasi baru</p>
                    </div>
                  </div>
                )}
              </div> */}
              {/* User Profile */}
              <div className="flex items-center">
                <div className="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center">
                  <User2 className="h-5 w-5 text-gray-700" />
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

          {/* Sub-header */}
          <div className="bg-sky-300 p-4 shadow-inner">
            <h2 className="font-semibold text-gray-800">
              SCAN CODE PEMBAYARAN
            </h2>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
          <div className="text-center max-w-md mx-auto">
            <h2 className="text-xl font-bold mb-2">Scan QR Code</h2>
            <p className="mb-4">
              Pastikan QR Code jelas dan sesuai untuk proses verifikasi.
            </p>

            {/* Tab buttons for scan methods */}
            <div className="flex mb-4 border-b">
              <button
                className={`flex-1 py-2 font-medium ${
                  scanMethod === "device"
                    ? "text-blue-500 border-b-2 border-blue-500"
                    : "text-gray-500"
                }`}
                onClick={() => changeScanMethod("device")}
              >
                Scan
              </button>
              <button
                className={`flex-1 py-2 font-medium ${
                  scanMethod === "manual"
                    ? "text-blue-500 border-b-2 border-blue-500"
                    : "text-gray-500"
                }`}
                onClick={() => changeScanMethod("manual")}
              >
                Input Manual
              </button>
            </div>

            {/* Error message */}
            {errorMessage && (
              <div className="bg-red-100 border border-red-300 text-red-700 p-2 mb-4 rounded flex items-center">
                <AlertTriangle className="h-4 w-4 mr-2" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Device scanning area */}
            {scanMethod === "device" && (
              <div className="border border-dashed border-gray-300 w-full p-4 mb-4">
                {/* Camera viewer with scan overlay */}
                <div
                  className="h-64 w-64 mx-auto mb-4 bg-black relative overflow-hidden"
                  onClick={!scanning && !qrDetected ? startCamera : undefined}
                >
                  {/* Video element for camera feed */}
                  {scanning && (
                    <video
                      ref={videoRef}
                      className="absolute inset-0 w-full h-full object-cover"
                      autoPlay
                      playsInline
                    ></video>
                  )}

                  {/* Camera overlay elements */}
                  {!scanning && !qrDetected && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <Camera className="h-12 w-12 text-white mb-2" />
                      <span className="text-sm text-white">
                        Klik untuk mengaktifkan kamera
                      </span>
                    </div>
                  )}

                  {scanning && (
                    <>
                      {/* Corner markers */}
                      <div className="absolute top-4 left-4 w-12 h-12 border-t-2 border-l-2 border-blue-400"></div>
                      <div className="absolute top-4 right-4 w-12 h-12 border-t-2 border-r-2 border-blue-400"></div>
                      <div className="absolute bottom-4 left-4 w-12 h-12 border-b-2 border-l-2 border-blue-400"></div>
                      <div className="absolute bottom-4 right-4 w-12 h-12 border-b-2 border-r-2 border-blue-400"></div>

                      {/* Scanning animation */}
                      <div className="absolute top-0 left-0 right-0 h-1 bg-red-500 animate-bounce"></div>

                      {/* Loading indicator */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Loader className="h-8 w-8 text-blue-500 animate-spin" />
                      </div>
                    </>
                  )}

                  {/* Only show this when a real QR code is detected */}
                  {qrDetected && !scanning && (
                    <div className="absolute inset-0 flex items-center justify-center bg-green-200 bg-opacity-30">
                      <div className="p-3 bg-white rounded-lg">
                        <div className="text-green-600 font-bold mb-1">
                          QR Code Terdeteksi
                        </div>
                        <div className="text-xs">ID: {paymentId}</div>
                      </div>
                    </div>
                  )}
                </div>

                <p className="text-sm">Arahkan QR code ke kamera</p>
              </div>
            )}

            {/* Manual ID input area */}
            {scanMethod === "manual" && (
              <div className="border border-dashed border-gray-300 w-full p-4 mb-4">
                <div className="mb-4">
                  <label
                    htmlFor="paymentId"
                    className="block text-sm font-medium text-gray-700 mb-1 text-left"
                  >
                    ID Pembayaran
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      id="paymentId"
                      value={paymentId}
                      onChange={handlePaymentIdChange}
                      onKeyPress={handleKeyPress}
                      placeholder="Masukkan ID pembayaran"
                      className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      onClick={searchById}
                      disabled={isLoading || !paymentId}
                      className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-blue-500"
                    >
                      {isLoading ? (
                        <Loader className="h-5 w-5 animate-spin" />
                      ) : (
                        <Search className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                </div>

                {qrDetected && (
                  <div className="bg-green-100 border border-green-300 text-green-700 p-3 rounded text-left">
                    <div className="font-semibold">ID Pembayaran ditemukan</div>
                    <div className="text-xs">
                      Silakan klik tombol "LIHAT DETAIL" untuk melihat informasi
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Action buttons */}
            <div className="flex space-x-2 w-full">
              <button
                onClick={resetScanner}
                className="px-4 py-2 rounded flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 transition-colors"
              >
                RESET
              </button>
              <button
                onClick={() => viewPaymentDetails()}
                disabled={
                  isLoading ||
                  (!qrDetected && (scanMethod === "manual" ? !paymentId : true))
                }
                className={`px-4 py-2 rounded flex-1 ${
                  (qrDetected ||
                    (scanMethod === "manual" && paymentId.trim())) &&
                  !isLoading
                    ? "bg-blue-500 hover:bg-blue-600 cursor-pointer"
                    : "bg-blue-300 cursor-not-allowed"
                } text-white transition-colors flex items-center justify-center`}
              >
                {isLoading ? (
                  <Loader className="h-5 w-5 animate-spin mr-2" />
                ) : null}
                LIHAT DETAIL
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Payment and Reservation Details Popup */}
      {showDetails && paymentData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white w-full max-w-lg rounded shadow-lg overflow-hidden">
            {/* Popup Header */}
            <div className="bg-gray-800 text-white p-3 flex justify-between items-center">
              <h3 className="font-bold">{paymentData.title}</h3>
              <XCircle
                className="h-5 w-5 cursor-pointer"
                onClick={closeDetails}
              />
            </div>

            {/* Payment and Reservation Info */}
            <div className="p-4 max-h-[70vh] overflow-y-auto">
              {/* Customer Info */}
              <h4 className="font-bold mb-2">Informasi Pelanggan</h4>
              <table className="w-full border-collapse mb-4">
                <tbody>
                  <tr className="border-b">
                    <td className="py-2 text-sm">Nama Pelanggan</td>
                    <td className="py-2 text-sm">
                      {paymentData.pesananWisata?.pelanggan?.namaPelanggan ||
                        "-"}
                    </td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-2 text-sm">ID Pelanggan</td>
                    <td className="py-2 text-sm">
                      {paymentData.pesananWisata?.idPelanggan ||
                        paymentData.pesananHotel?.idPelanggan ||
                        paymentData.pesananResto?.idPelanggan ||
                        "-"}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Payment Info */}
              <h4 className="font-bold mb-2">Detail Pembayaran</h4>
              <table className="w-full border-collapse mb-4">
                <tbody>
                  <tr className="border-b">
                    <td className="py-2 text-sm">ID Pembayaran</td>
                    <td className="py-2 text-sm font-medium">
                      {paymentData.pembayaran?.idPembayaran || "-"}
                    </td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-2 text-sm">Jenis Transaksi</td>
                    <td className="py-2 text-sm">
                      {paymentData.pembayaran?.jenisTransaksi
                        ? paymentData.pembayaran.jenisTransaksi.toUpperCase()
                        : "-"}
                    </td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-2 text-sm">Tanggal Pembayaran</td>
                    <td className="py-2 text-sm">
                      {paymentData.pembayaran?.tanggalPembayaran
                        ? new Date(
                            paymentData.pembayaran.tanggalPembayaran
                          ).toLocaleDateString("id-ID")
                        : "-"}
                    </td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-2 text-sm">Jenis Pembayaran</td>
                    <td className="py-2 text-sm">
                      {paymentData.pembayaran?.jenisPembayaran
                        ? paymentData.pembayaran.jenisPembayaran.toUpperCase()
                        : "-"}
                    </td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-2 text-sm">Total Tagihan</td>
                    <td className="py-2 text-sm">
                      {formatCurrency(
                        paymentData.pembayaran?.totalTagihan || 0
                      )}
                    </td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-2 text-sm">Status Pembayaran</td>
                    <td className="py-2 text-sm">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          paymentData.pembayaran?.statusPembayaran ===
                            "selesai" ||
                          paymentData.pembayaran?.statusPembayaran === "LUNAS"
                            ? "bg-green-100 text-green-800"
                            : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {paymentData.pembayaran?.statusPembayaran
                          ? paymentData.pembayaran.statusPembayaran.toUpperCase()
                          : "BELUM LUNAS"}
                      </span>
                    </td>
                  </tr>

                  {/* Payment History Section */}
                  {paymentData.pembayaran?.detailPembayaran &&
                    paymentData.pembayaran.detailPembayaran.length > 0 && (
                      <>
                        <tr>
                          <td colSpan="2" className="pt-4 pb-2">
                            <div className="font-medium text-sm">
                              Riwayat Pembayaran
                            </div>
                          </td>
                        </tr>
                        {paymentData.pembayaran.detailPembayaran.map(
                          (detail, index) => {
                            // Determine the date to display
                            let displayDate = "-";

                            if (detail.createdAt) {
                              // Use createAt date from detail payment
                              displayDate = new Date(
                                detail.createdAt
                              ).toLocaleDateString("id-ID");
                            } else if (
                              paymentData.pembayaran.tanggalPembayaran
                            ) {
                              // Fallback to main payment date
                              displayDate = new Date(
                                paymentData.pembayaran.tanggalPembayaran
                              ).toLocaleDateString("id-ID");
                            }

                            return (
                              <tr key={index} className="border-b bg-gray-50">
                                <td className="py-2 text-sm">
                                  <div>Pembayaran {index + 1}</div>
                                  <div className="text-xs text-gray-500">
                                    {displayDate}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    {detail.metodePembayaran}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    {detail.idDetailPembayaran}
                                  </div>
                                </td>
                                <td className="py-2 text-sm font-medium">
                                  {formatCurrency(
                                    parseFloat(detail.nominalBayar) || 0
                                  )}
                                  <div
                                    className={`text-xs ${
                                      detail.statusBayar === "lunas"
                                        ? "text-green-500"
                                        : "text-orange-500"
                                    }`}
                                  >
                                    {detail.statusBayar
                                      ? detail.statusBayar.toUpperCase()
                                      : "-"}
                                  </div>
                                </td>
                              </tr>
                            );
                          }
                        )}
                      </>
                    )}

                  <tr className="border-b">
                    <td className="py-2 text-sm">Nominal Bayar</td>
                    <td className="py-2 text-sm font-medium">
                      {formatCurrency(
                        (paymentData.pembayaran?.detailPembayaran || []).reduce(
                          (sum, detail) =>
                            sum + (parseFloat(detail.nominalBayar) || 0),
                          0
                        )
                      )}
                    </td>
                  </tr>
                  <tr className="border-b">
                    <td className="py-2 text-sm">Sisa Bayar</td>
                    <td className="py-2 text-sm font-medium">
                      {formatCurrency(paymentData.pembayaran?.sisaBayar || 0)}
                    </td>
                  </tr>
                </tbody>
              </table>
              {/* Tourism Reservation Section */}
              {paymentData.pesananWisata && (
                <div className="mb-4">
                  <h4 className="font-bold mb-2 bg-blue-100 p-2 rounded">
                    Pesanan Wisata
                  </h4>
                  <table className="w-full border-collapse">
                    <tbody>
                      <tr className="border-b">
                        <td className="py-2 text-sm">ID Pesanan Wisata</td>
                        <td className="py-2 text-sm font-medium">
                          {paymentData.pesananWisata?.idPesananWisata || "-"}
                        </td>
                      </tr>
                      <tr className="border-b">
                        <td className="py-2 text-sm">Tanggal Kunjungan</td>
                        <td className="py-2 text-sm">
                          {paymentData.pesananWisata?.tanggalKunjungan
                            ? new Date(
                                paymentData.pesananWisata.tanggalKunjungan
                              ).toLocaleDateString("id-ID")
                            : "-"}
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Detail Wisata Items */}
                  {paymentData.pesananWisata?.detailPesanan &&
                  paymentData.pesananWisata.detailPesanan.length > 0 ? (
                    <div className="overflow-x-auto mt-2">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="bg-gray-100">
                            <th className="text-sm font-medium text-left py-2 px-2">
                              Nama Wisata
                            </th>
                            <th className="text-sm font-medium text-center py-2 px-2">
                              Jumlah Tiket
                            </th>
                            <th className="text-sm font-medium text-right py-2 px-2">
                              Harga Wisata
                            </th>
                            <th className="text-sm font-medium text-right py-2 px-2">
                              Subtotal
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {paymentData.pesananWisata.detailPesanan.map(
                            (detail, index) => (
                              <tr key={index} className="border-b">
                                <td className="py-2 px-2 text-sm">
                                  {detail.wisata?.namaWisata || "-"}
                                </td>
                                <td className="py-2 px-2 text-sm text-center">
                                  {detail.jumlahTiket || 0}
                                </td>
                                <td className="py-2 px-2 text-sm text-right">
                                  {formatCurrency(detail.hargaPertiket || 0)}
                                </td>
                                <td className="py-2 px-2 text-sm text-right">
                                  {formatCurrency(detail.subtotalBayar || 0)}
                                </td>
                              </tr>
                            )
                          )}
                          <tr className="bg-gray-50">
                            <td className="py-2 px-2 text-sm font-medium">
                              Total
                            </td>
                            <td className="py-2 px-2 text-sm text-center font-medium">
                              {calculateTotalTickets(
                                paymentData.pesananWisata.detailPesanan
                              )}
                            </td>
                            <td className="py-2 px-2 text-sm text-right font-medium">
                              {/* This cell intentionally left blank */}
                            </td>
                            <td className="py-2 px-2 text-sm text-right font-medium">
                              {formatCurrency(
                                paymentData.pesananWisata?.totalBayar || 0
                              )}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-sm text-gray-600 italic mt-2">
                      Tidak ada detail wisata
                    </div>
                  )}
                </div>
              )}
              {/* Hotel Reservation Section */}
              {paymentData.pesananHotel && (
                <div className="mb-4">
                  <h4 className="font-bold mb-2 bg-green-100 p-2 rounded">
                    Pesanan Hotel
                  </h4>

                  {/* Basic Hotel Info */}
                  <table className="w-full border-collapse mb-2">
                    <tbody>
                      <tr className="border-b">
                        <td className="py-2 text-sm">ID Booking</td>
                        <td className="py-2 text-sm font-medium">
                          {paymentData.pesananHotel?.idBooking || "-"}
                        </td>
                      </tr>

                      <tr className="border-b">
                        <td className="py-2 text-sm">Jumlah Tamu</td>
                        <td className="py-2 text-sm">
                          {paymentData.pesananHotel?.jumlahTamu || 0} Orang
                        </td>
                      </tr>
                      <tr className="border-b">
                        <td className="py-2 text-sm">Check-in</td>
                        <td className="py-2 text-sm">
                          {paymentData.pesananHotel?.tanggalCheckin
                            ? new Date(
                                paymentData.pesananHotel.tanggalCheckin
                              ).toLocaleDateString("id-ID")
                            : "-"}
                        </td>
                      </tr>
                      <tr className="border-b">
                        <td className="py-2 text-sm">Check-out</td>
                        <td className="py-2 text-sm">
                          {paymentData.pesananHotel?.tanggalCheckout
                            ? new Date(
                                paymentData.pesananHotel.tanggalCheckout
                              ).toLocaleDateString("id-ID")
                            : "-"}
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Detail Kamar */}
                  {paymentData.pesananHotel?.detailBooking &&
                  paymentData.pesananHotel.detailBooking.length > 0 ? (
                    <div className="overflow-x-auto mt-2">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="bg-gray-100">
                            <th className="text-sm font-medium text-left py-2 px-2">
                              Tipe Kamar
                            </th>
                            <th className="text-sm font-medium text-center py-2 px-2">
                              Jumlah Kamar
                            </th>
                            <th className="text-sm font-medium text-right py-2 px-2">
                              Harga Kamar
                            </th>
                            <th className="text-sm font-medium text-right py-2 px-2">
                              Subtotal
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {paymentData.pesananHotel.detailBooking.map(
                            (detail, index) => (
                              <tr key={index} className="border-b">
                                <td className="py-2 px-2 text-sm">
                                  {detail.typeKamar?.namaTypeKamar || "-"}
                                </td>
                                <td className="py-2 px-2 text-sm text-center">
                                  {detail.jumlahPesanKamar || 0}
                                </td>
                                <td className="py-2 px-2 text-sm text-right">
                                  {formatCurrency(
                                    detail.typeKamar?.hargaKamar ||
                                      detail.hargaPerUnitKamar ||
                                      0
                                  )}
                                </td>
                                <td className="py-2 px-2 text-sm text-right">
                                  {formatCurrency(detail.subtotal || 0)}
                                </td>
                              </tr>
                            )
                          )}
                          <tr className="bg-gray-50">
                            <td className="py-2 px-2 text-sm font-medium">
                              Total
                            </td>
                            <td className="py-2 px-2 text-sm text-center font-medium">
                              {paymentData.pesananHotel.detailBooking.reduce(
                                (sum, detail) =>
                                  sum + (detail.jumlahPesanKamar || 0),
                                0
                              )}
                            </td>
                            <td className="py-2 px-2 text-sm text-right font-medium">
                              {/* This cell intentionally left blank */}
                            </td>
                            <td className="py-2 px-2 text-sm text-right font-medium">
                              {formatCurrency(
                                paymentData.pesananHotel?.totalBayar || 0
                              )}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-sm text-gray-600 italic mt-2">
                      Tidak ada detail kamar
                    </div>
                  )}
                </div>
              )}
              {/* Restaurant Reservation Section */}
              {paymentData.pesananResto && (
                <div className="mb-4">
                  <h4 className="font-bold mb-2 bg-yellow-100 p-2 rounded">
                    Pesanan Restoran
                  </h4>
                  <table className="w-full border-collapse">
                    <tbody>
                      <tr className="border-b">
                        <td className="py-2 text-sm">ID Pesanan Resto</td>
                        <td className="py-2 text-sm font-medium">
                          {paymentData.pesananResto?.idPesananResto || "-"}
                        </td>
                      </tr>
                      <tr className="border-b">
                        <td className="py-2 text-sm">Jenis Pesanan</td>
                        <td className="py-2 text-sm">
                          {paymentData.pesananResto?.jenisPesanan || "-"}
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Detail Menu Items if available */}
                  {paymentData.pesananResto?.detailPesananResto &&
                  paymentData.pesananResto.detailPesananResto.length > 0 ? (
                    <div className="overflow-x-auto mt-2">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="bg-gray-100">
                            <th className="text-sm font-medium text-left py-2 px-2">
                              Nama Menu
                            </th>
                            <th className="text-sm font-medium text-center py-2 px-2">
                              Kategori
                            </th>
                            <th className="text-sm font-medium text-center py-2 px-2">
                              Jenis
                            </th>
                            <th className="text-sm font-medium text-center py-2 px-2">
                              Jumlah
                            </th>
                            <th className="text-sm font-medium text-right py-2 px-2">
                              Harga
                            </th>
                            <th className="text-sm font-medium text-right py-2 px-2">
                              Subtotal
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {paymentData.pesananResto.detailPesananResto.map(
                            (detail, index) => (
                              <tr key={index} className="border-b">
                                <td className="py-2 px-2 text-sm">
                                  {detail.menu?.namaMenu || "-"}
                                </td>
                                <td className="py-2 px-2 text-sm text-center">
                                  {detail.menu?.kategoriMenu || "-"}
                                </td>
                                <td className="py-2 px-2 text-sm text-center">
                                  {detail.menu?.jenisMenu || "-"}
                                </td>
                                <td className="py-2 px-2 text-sm text-center">
                                  {detail.jumlahItemPesan || 0}
                                </td>
                                <td className="py-2 px-2 text-sm text-right">
                                  {formatCurrency(detail.hargaPermenu || 0)}
                                </td>
                                <td className="py-2 px-2 text-sm text-right">
                                  {formatCurrency(detail.subtotalBayar || 0)}
                                </td>
                                {detail.catatanPesanan && (
                                  <tr>
                                    <td
                                      colSpan="6"
                                      className="py-1 px-2 text-xs text-gray-600"
                                    >
                                      <span className="font-medium">
                                        Catatan:
                                      </span>{" "}
                                      {detail.catatanPesanan}
                                    </td>
                                  </tr>
                                )}
                              </tr>
                            )
                          )}
                          <tr className="bg-gray-50">
                            <td className="py-2 px-2 text-sm font-medium">
                              Total
                            </td>
                            <td
                              colSpan="3"
                              className="py-2 px-2 text-sm text-center font-medium"
                            >
                              {paymentData.pesananResto.detailPesananResto.reduce(
                                (sum, detail) =>
                                  sum + (detail.jumlahItemPesan || 0),
                                0
                              )}{" "}
                              Item
                            </td>
                            <td className="py-2 px-2 text-sm text-right font-medium">
                              {/* This cell intentionally left blank */}
                            </td>
                            <td className="py-2 px-2 text-sm text-right font-medium">
                              {formatCurrency(
                                paymentData.pesananResto.totalBayar || 0
                              )}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  ) : null}
                </div>
              )}

              {/* Action Button */}
              {calculatePaymentDetails(paymentData.pembayaran).status !==
              "LUNAS" ? (
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={() =>
                      navigate(
                        `/loket/pelunasanpembayaran/${encodeURIComponent(
                          paymentData.pembayaran?.idPembayaran
                        )}`
                      )
                    }
                    className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded text-sm"
                  >
                    LANJUTKAN PEMBAYARAN
                  </button>
                </div>
              ) : (
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={() => {
                      // Create URL with all relevant IDs
                      const params = new URLSearchParams();

                      // Add tourism reservation ID if exists
                      if (paymentData.pesananWisata?.idPesananWisata) {
                        params.append(
                          "id",
                          paymentData.pesananWisata.idPesananWisata
                        );
                      }

                      // Add hotel reservation ID if exists
                      if (paymentData.pesananHotel?.idBooking) {
                        params.append(
                          "idBooking",
                          paymentData.pesananHotel.idBooking
                        );
                      }

                      // Add restaurant reservation ID if exists
                      if (paymentData.pesananResto?.idPesananResto) {
                        params.append(
                          "idResto",
                          paymentData.pesananResto.idPesananResto
                        );
                      }

                      // Navigate to print page with all parameters
                      navigate(`/loket/cetaktiket?${params.toString()}`);
                    }}
                    className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded text-sm flex items-center"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4 mr-1"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
                      />
                    </svg>
                    CETAK SEMUA PESANAN
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reservasi;
