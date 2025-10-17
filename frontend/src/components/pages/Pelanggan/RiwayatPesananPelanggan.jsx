import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import QRCode from "react-qr-code";
import {
  Calendar,
  MapPin,
  Utensils,
  Building,
  Check,
  X,
  Bell,
  ShoppingCart,
  Download,
  Info,
  ChevronDown,
  ChevronUp,
  Eye,
  CreditCard,
  AlertTriangle,
} from "lucide-react";
import SidebarPelanggan, {
  MobileMenuButton,
} from "../SidebarPelanggan/SidebarPelanggan";

const RiwayatPesananPelanggan = () => {
  const navigate = useNavigate();

  // Sidebar state
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [userName, setUserName] = useState("");
  const [cartCount, setCartCount] = useState(0);

  // Data state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [riwayatPembayaran, setRiwayatPembayaran] = useState([]);

  // UI state
  const [expandedPayments, setExpandedPayments] = useState({});
  const [expandedOrders, setExpandedOrders] = useState({});
  const [selectedForQR, setSelectedForQR] = useState(null);
  const [showQRModal, setShowQRModal] = useState(false);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [showSuccessNotification, setShowSuccessNotification] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Status color mapping
  const statusColors = {
    pending: "bg-yellow-100 text-yellow-800",
    selesai: "bg-green-100 text-green-800",
    dibatalkan: "bg-red-100 text-red-800",
    "belum lunas": "bg-orange-100 text-orange-800",
    lunas: "bg-blue-100 text-blue-800",
  };

  // Make the updateCartCount function available globally
  useEffect(() => {
    window.updateCartCount = (count) => {
      setCartCount(count);
    };

    return () => {
      delete window.updateCartCount;
    };
  }, []);

  // Toggle sidebar visibility
  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  // Toggle payment expansion
  const togglePaymentExpansion = (paymentId) => {
    setExpandedPayments((prev) => ({
      ...prev,
      [paymentId]: !prev[paymentId],
    }));
  };

  // Toggle order expansion
  const toggleOrderExpansion = (orderId) => {
    setExpandedOrders((prev) => ({
      ...prev,
      [orderId]: !prev[orderId],
    }));
  };

  // Format currency to Indonesian Rupiah
  const formatRupiah = (angka) => {
    if (!angka) return "Rp0";
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(angka);
  };

  // Format date to Indonesian format
  const formatDate = (dateString) => {
    if (!dateString) return "-";

    const options = {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    };
    return new Date(dateString).toLocaleDateString("id-ID", options);
  };

  // Check authentication and load user data
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginpelanggan");
      return;
    }

    try {
      // Get user data from localStorage
      const userData = JSON.parse(sessionStorage.getItem("userData") || "{}");
      setUserName(userData.namaPelanggan || "");

      // Get cart items count
      const tourismItems = JSON.parse(
        sessionStorage.getItem("rincianPesanan") || "[]"
      );
      const restoItems = JSON.parse(
        sessionStorage.getItem("rincianPesananResto") || "[]"
      );
      const hotelItems = JSON.parse(
        sessionStorage.getItem("rincianPesananHotel") || "[]"
      );

      // Total cart count
      const totalCount =
        tourismItems.length + restoItems.length + hotelItems.length;
      setCartCount(totalCount);
    } catch (error) {
      console.error("Error loading user data:", error);
    }
  }, [navigate]);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const userData = JSON.parse(sessionStorage.getItem("userData") || "{}");
        const idPelanggan = userData.idPelanggan;

        if (!idPelanggan) return;

        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/notifikasipelanggan/${idPelanggan}`
        );

        if (response.ok) {
          const result = await response.json();
          if (result && result.success) {
            const notifications = result.data;
            const readNotifIds = JSON.parse(
              sessionStorage.getItem(`readNotifications_${idPelanggan}`) || "[]"
            );

            const unreadNotifications = notifications.filter(
              (notif) =>
                !readNotifIds.includes(
                  notif.id || `${notif.type}_${notif.tanggal}`
                )
            );

            setUnreadCount(unreadNotifications.length);
          }
        }
      } catch (error) {
        console.error("Error fetching notifications:", error);
      }
    };

    fetchNotifications();
  }, []);

  useEffect(() => {
    window.updateNotificationCount = (count) => {
      setUnreadCount(count);
    };

    return () => {
      delete window.updateNotificationCount;
    };
  }, []);

  // Fetch payment history data from all statuses
  const fetchPaymentHistory = async () => {
    try {
      setLoading(true);

      // Get user data from localStorage
      const userData = JSON.parse(sessionStorage.getItem("userData") || "{}");
      const idPelanggan = userData.idPelanggan;

      if (!idPelanggan) {
        throw new Error("ID Pelanggan tidak ditemukan");
      }

      // Fetch all payment statuses using the provided controller endpoint
      try {
        const response = await axios.get(
          `${process.env.REACT_APP_API_URL}/riwayat/pesanan/pelanggan/${idPelanggan}`
        );

        if (response.status === 200) {
          // Process the response according to the updated controller format
          if (response.data && response.data.success) {
            console.log("Payment data:", response.data.data);
            setRiwayatPembayaran(response.data.data);
          } else if (Array.isArray(response.data)) {
            console.log("Payment data array:", response.data);
            setRiwayatPembayaran(response.data);
          } else {
            setRiwayatPembayaran([]);
            console.warn("Unexpected data format received:", response.data);
          }
        } else {
          throw new Error(
            response.data?.message || "Gagal mengambil data riwayat pembayaran"
          );
        }
      } catch (error) {
        console.error("Error fetching payment history:", error);
        throw error;
      }
    } catch (error) {
      console.error("Final error:", error);
      setError(
        error.message || "Terjadi kesalahan saat mengambil riwayat pembayaran"
      );
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch of payment history
  useEffect(() => {
    fetchPaymentHistory();
  }, []);

  // Handle QR code payment
  const handleShowPaymentQR = (payment) => {
    if (
      !payment ||
      !payment.detailPembayaran ||
      payment.detailPembayaran.length === 0
    ) {
      setError("Data pembayaran tidak ditemukan");
      return;
    }

    const detailPembayaran = payment.detailPembayaran[0];

    // Set QR data - use totalTagihan as the amount to pay
    const qrData = `QRIS_PAYMENT_${payment.idPembayaran}_${payment.totalTagihan}`;

    setSelectedForQR({
      payment,
      detailPembayaran,
      qrData,
    });

    setShowQRModal(true);
  };

  // Handle payment simulation (new function)
  const handleSubmitPayment = async () => {
    if (!selectedForQR || !selectedForQR.payment) {
      setError("Data pembayaran tidak ditemukan");
      return;
    }

    try {
      setProcessingPayment(true);
      const payment = selectedForQR.payment;
      console.log(
        "Updating payment status after successful payment for ID:",
        payment.idPembayaran
      );

      // Get current payment type
      const jenisPembayaran = payment.jenisPembayaran;
      console.log("Payment type (jenisPembayaran):", jenisPembayaran);

      // Determine correct statusBayar based on payment type
      const isFullPayment = jenisPembayaran === "penuh";
      const correctStatusBayar = isFullPayment ? "lunas" : "belum lunas";

      console.log("This is a " + (isFullPayment ? "FULL" : "DP") + " payment");
      console.log("Status bayar should be:", correctStatusBayar);

      // Calculate sisa bayar
      const sisaBayar = isFullPayment ? 0 : parseFloat(payment.sisaBayar || 0);

      // Create update data with ALL relevant fields
      const updateData = {
        statusPembayaran: "selesai",
        statusBayar: correctStatusBayar,
        sisaBayar: sisaBayar,
        jenisPembayaran: jenisPembayaran,

        // Include these too for completeness
        idPembayaran: payment.idPembayaran,
        idPesananWisata: payment.idPesananWisata || null,
        idPesananResto: payment.idPesananResto || null,
        idBooking: payment.idBooking || null,
      };

      // Show exact data being sent
      console.log("SENDING EXACT DATA:", JSON.stringify(updateData, null, 2));

      // Send update to server with explicit content type
      const response = await axios({
        method: "put",
        url: `${process.env.REACT_APP_API_URL}/updatePembayaran/${payment.idPembayaran}`,
        data: updateData,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        timeout: 10000,
      });

      console.log("RESPONSE STATUS:", response.status);
      console.log("RESPONSE DATA:", JSON.stringify(response.data, null, 2));

      if (response.status === 200) {
        // Verify the response data to make sure statusBayar was updated
        if (response.data && response.data.data) {
          const updatedPayment = response.data.data;
          console.log("RESPONSE PAYMENT OBJECT:", updatedPayment);

          if (updatedPayment.statusBayar !== correctStatusBayar) {
            console.error(
              "WARNING: statusBayar not updated correctly in database!"
            );
            console.error(
              `Expected: ${correctStatusBayar}, Got: ${updatedPayment.statusBayar}`
            );
          }
        }

        // Close the QR modal
        setShowQRModal(false);

        // Wait a moment for visual indication that payment is complete
        setTimeout(() => {
          // Refresh the payment history
          fetchPaymentHistory();

          // Replace the alert line with:
          setShowSuccessNotification(true);
          setTimeout(() => setShowSuccessNotification(false), 4000);

          setProcessingPayment(false);
        }, 1500);
      } else {
        throw new Error(`Unexpected response status: ${response.status}`);
      }
    } catch (error) {
      console.error("ERROR UPDATING PAYMENT STATUS:", error);

      // Log detailed error information
      if (error.response) {
        console.error("SERVER ERROR RESPONSE:", {
          status: error.response.status,
          headers: error.response.headers,
          data: error.response.data,
        });
      } else if (error.request) {
        console.error("NO RESPONSE RECEIVED:", error.request);
      } else {
        console.error("ERROR DURING SETUP:", error.message);
      }

      setError(`Gagal mengupdate status pembayaran: ${error.message}`);
      setProcessingPayment(false);
    }
  };

  // Handle download QR code
  const handleDownloadQR = () => {
    const svg = document.getElementById("qr-code");
    const svgData = new XMLSerializer().serializeToString(svg);

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      const pngFile = canvas.toDataURL("image/png");

      const downloadLink = document.createElement("a");
      downloadLink.download = `payment-qr-${selectedForQR.payment.idPembayaran}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };

    img.src = `data:image/svg+xml;base64,${btoa(svgData)}`;
  };

  // Handle electronic ticket view
  const handleShowTicket = (payment) => {
    if (!payment) {
      setError("Data pembayaran tidak ditemukan");
      return;
    }

    // Create a consolidated ticket with all orders associated with this payment
    const ticketData = {
      ticketType: "Consolidated",
      title: "E-Tiket Pesanan",
      paymentId: payment.idPembayaran,
      paymentStatus: payment.statusPembayaran,
      paymentDate: formatDate(payment.tanggalPembayaran),
      totalAmount: payment.totalTagihan,
      details: [],
    };

    // Add wisata details if exist
    if (payment.pesananWisata) {
      const wisata = payment.pesananWisata;
      ticketData.details.push({
        type: "Wisata",
        id: wisata.idPesananWisata,
        title: "Paket Wisata",
        date: formatDate(wisata.tanggalKunjungan || wisata.tanggalPesan),
        time:
          wisata.jamMulaiKunjungan && wisata.jamSelesaiKunjungan
            ? `${wisata.jamMulaiKunjungan} - ${wisata.jamSelesaiKunjungan}`
            : "",
        amount: formatRupiah(wisata.totalBayar),
        items: [
          {
            namaItem: "Jenis Pesanan",
            value: wisata.jenisPesanan || "Kunjungan",
          },
          {
            namaItem: "Total Tiket",
            value: wisata.totalTiketKeseluruhan || "1",
          },
        ],
        detailItems: wisata.detailPesanan || [],
      });
    }

    // Add hotel details if exist
    if (payment.booking) {
      const hotel = payment.booking;
      ticketData.details.push({
        type: "Hotel",
        id: hotel.idBooking,
        title: "Booking Hotel",
        date: `${formatDate(hotel.tanggalCheckin)} - ${formatDate(
          hotel.tanggalCheckout
        )}`,
        amount: formatRupiah(hotel.totalBayar),
        items: [
          { namaItem: "Jumlah Tamu", value: hotel.jumlahTamu || "1" },
          { namaItem: "Jumlah Kamar", value: hotel.jumlahPesanKamar || "1" },
          { namaItem: "Asal Booking", value: hotel.asalBooking || "Web" },
          {
            namaItem: "Status Booking",
            value: hotel.statusBooking || "Confirmed",
          },
        ],
        detailItems: hotel.detailBooking || [],
      });
    }

    // Add resto details if exist
    if (payment.pesananResto) {
      const resto = payment.pesananResto;
      ticketData.details.push({
        type: "Restoran",
        id: resto.idPesananResto,
        title: "Pesanan Restoran",
        date: formatDate(resto.tanggalKehadiran || resto.tanggalPesan),
        amount: formatRupiah(resto.totalBayar),
        items: [
          { namaItem: "Jenis Pesanan", value: resto.jenisPesanan || "Dine in" },
          { namaItem: "Meja", value: resto.meja?.nomorMeja || "-" },
          { namaItem: "Jumlah Pesan", value: resto.jumlahPesan || "1" },
        ],
        detailItems: resto.detailPesananResto || [],
      });
    }

    // Set ticket data and show modal
    setSelectedTicket({
      ...ticketData,
      qrData: payment.idPembayaran, // QR code contains only the payment ID
    });

    setShowTicketModal(true);
  };

  // Handle download ticket
  const handleDownloadTicket = () => {
    // Implementation for downloading the ticket could be added here
    alert("Fitur download tiket akan segera tersedia");
  };

  // Render QR payment modal
  const renderQRModal = () => {
    if (!selectedForQR) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg shadow-lg p-6 max-w-md w-full">
          <h2 className="text-xl font-semibold mb-4 text-center">
            Scan QRIS untuk Membayar
          </h2>

          <div className="flex justify-center mb-4">
            <div className="p-4 bg-white rounded-lg shadow-sm border">
              <QRCode
                id="qr-code"
                value={selectedForQR.qrData}
                size={200}
                level="H"
              />
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 mb-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">Total Pembayaran:</span>
              <span className="font-semibold">
                {formatRupiah(selectedForQR.payment.totalTagihan)}
              </span>
            </div>

            {parseFloat(selectedForQR.payment.sisaBayar) > 0 && (
              <div className="flex items-center justify-between text-sm mt-2">
                <span className="text-gray-600">Sisa Pembayaran:</span>
                <span className="font-semibold">
                  {formatRupiah(selectedForQR.payment.sisaBayar)}
                </span>
              </div>
            )}
          </div>

          <div className="flex justify-center mb-4 space-x-4">
            <button
              onClick={handleDownloadQR}
              className="flex items-center text-blue-600 hover:text-blue-800"
              disabled={processingPayment}
            >
              <Download size={18} className="mr-1" /> Unduh QR Code
            </button>

            {/* Simulasi Berhasil Button */}
            <button
              onClick={handleSubmitPayment}
              className="flex items-center text-green-600 hover:text-green-800 font-medium"
              disabled={processingPayment}
            >
              <Check size={18} className="mr-1" /> Simulasi Berhasil
            </button>
          </div>

          {processingPayment && (
            <div className="flex justify-center mb-4">
              <div className="animate-pulse flex space-x-2">
                <div className="h-2 w-2 bg-blue-600 rounded-full"></div>
                <div className="h-2 w-2 bg-blue-600 rounded-full"></div>
                <div className="h-2 w-2 bg-blue-600 rounded-full"></div>
                <span className="text-blue-600 ml-2">
                  Memproses pembayaran...
                </span>
              </div>
            </div>
          )}

          <div className="bg-yellow-50 border border-yellow-100 rounded-lg p-4 mb-6">
            <div className="flex items-start">
              <Info
                size={20}
                className="text-yellow-500 mr-2 flex-shrink-0 mt-0.5"
              />
              <div>
                <h3 className="font-medium mb-1">Penting:</h3>
                <p className="text-sm text-gray-700">
                  Setelah melakukan pembayaran, status pesanan Anda akan
                  otomatis diperbarui oleh sistem. Silahkan refresh halaman ini
                  setelah pembayaran sukses.
                </p>
              </div>
            </div>
          </div>

          <div className="text-center">
            <button
              onClick={() => setShowQRModal(false)}
              className="bg-gray-300 text-gray-700 py-2 px-6 rounded-lg font-medium hover:bg-gray-400 transition"
              disabled={processingPayment}
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    );
  };

  // Render e-ticket modal
  const renderTicketModal = () => {
    if (!selectedTicket) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg shadow-lg p-6 max-w-md w-full max-h-[85vh] overflow-y-auto">
          <div className="border-b pb-4 mb-4">
            <h2 className="text-xl font-semibold text-center">
              E-Tiket Pesanan
            </h2>
            <p className="text-center text-sm text-gray-500 mt-1">
              {selectedTicket.paymentDate}
            </p>
          </div>

          <div className="flex justify-center mb-6">
            <div className="p-4 bg-white rounded-lg shadow-sm border">
              <QRCode
                id="ticket-qr-code"
                value={selectedTicket.qrData}
                size={160}
                level="H"
              />
              <div className="text-center mt-2 text-xs text-gray-500">
                {selectedTicket.paymentId}
              </div>
            </div>
          </div>

          <div className="space-y-3 mb-6">
            <div className="flex justify-between font-medium">
              <span>Total Pembayaran:</span>
              <span className="text-green-600">
                {formatRupiah(selectedTicket.totalAmount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Status Pembayaran:</span>
              <span
                className={`px-2 py-1 rounded-full text-xs font-medium ${
                  statusColors[selectedTicket.paymentStatus] || "bg-gray-100"
                }`}
              >
                {selectedTicket.paymentStatus}
              </span>
            </div>
          </div>

          {selectedTicket.details && selectedTicket.details.length > 0 && (
            <div className="space-y-4 mb-6">
              {selectedTicket.details.map((detail, index) => (
                <div key={index} className="border-t pt-4">
                  <div className="flex items-center mb-2">
                    {detail.type === "Wisata" && (
                      <MapPin size={16} className="text-blue-500 mr-2" />
                    )}
                    {detail.type === "Hotel" && (
                      <Building size={16} className="text-green-500 mr-2" />
                    )}
                    {detail.type === "Restoran" && (
                      <Utensils size={16} className="text-orange-500 mr-2" />
                    )}
                    <h4 className="font-medium">{detail.title}</h4>
                  </div>

                  <div className="text-sm space-y-2 mt-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Pesanan:</span>
                      <span>{detail.id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Tanggal Kunjungan:</span>
                      <span>{detail.date}</span>
                    </div>
                    {detail.time && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Waktu:</span>
                        <span>{detail.time}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total:</span>
                      <span>{detail.amount}</span>
                    </div>

                    {/* Display basic order details */}
                    {detail.items && detail.items.length > 0 && (
                      <div className="mt-3 bg-gray-50 p-2 rounded">
                        <p className="font-medium text-xs mb-2">Informasi:</p>
                        {detail.items.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex justify-between text-xs mb-1"
                          >
                            <span className="text-gray-600">
                              {item.namaItem || item.nameItem}:
                            </span>
                            <span>{item.value}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Display detail items based on type */}
                    {detail.type === "Wisata" &&
                      detail.detailItems &&
                      detail.detailItems.length > 0 && (
                        <div className="mt-3 bg-gray-50 p-2 rounded">
                          <p className="font-medium text-xs mb-2">
                            Detail Tiket:
                          </p>
                          {detail.detailItems.map((item, idx) => (
                            <div
                              key={idx}
                              className="flex justify-between text-xs mb-1"
                            >
                              <span className="text-gray-600">
                                {item.wisata?.namaWisata ||
                                  item.idWisata ||
                                  "Wisata"}
                                :
                              </span>
                              <span>
                                {item.jumlahTiket || 1} tiket (@{" "}
                                {formatRupiah(item.hargaPertiket)})
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                    {detail.type === "Hotel" &&
                      detail.detailItems &&
                      detail.detailItems.length > 0 && (
                        <div className="mt-3 bg-gray-50 p-2 rounded">
                          <p className="font-medium text-xs mb-2">
                            Detail Kamar:
                          </p>
                          {detail.detailItems.map((item, idx) => (
                            <div
                              key={idx}
                              className="flex justify-between text-xs mb-1"
                            >
                              <span className="text-gray-600">
                                {item.typeKamar?.namaTypeKamar ||
                                  item.idTypeKamar ||
                                  "Kamar"}
                                :
                              </span>
                              <span>
                                {item.jumlahPesanKamar} kamar (@{" "}
                                {formatRupiah(item.hargaPerUnitKamar)})
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                    {detail.type === "Restoran" &&
                      detail.detailItems &&
                      detail.detailItems.length > 0 && (
                        <div className="mt-3 bg-gray-50 p-2 rounded">
                          <p className="font-medium text-xs mb-2">
                            Menu Pesanan:
                          </p>
                          {detail.detailItems.map((item, idx) => (
                            <div
                              key={idx}
                              className="flex justify-between text-xs mb-1"
                            >
                              <span className="text-gray-600">
                                {item.menu?.namaMenu || item.idMenu || "Menu"}:
                              </span>
                              <span>
                                {item.jumlahItemPesan} pcs (@{" "}
                                {formatRupiah(item.hargaPermenu)})
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-center space-x-4">
            <button
              onClick={handleDownloadTicket}
              className="bg-blue-600 text-white py-2 px-6 rounded-lg font-medium hover:bg-blue-700 transition"
            >
              Download Tiket
            </button>
            <button
              onClick={() => setShowTicketModal(false)}
              className="bg-gray-300 text-gray-700 py-2 px-6 rounded-lg font-medium hover:bg-gray-400 transition"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    );
  };

  const SuccessNotification = () => {
    if (!showSuccessNotification) return null;

    return (
      <div className="fixed top-4 right-4 z-50 transform transition-all duration-300 ease-in-out">
        <div className="bg-gradient-to-r from-green-400 to-emerald-500 text-white p-4 rounded-xl shadow-2xl max-w-sm border border-green-300">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 bg-white bg-opacity-20 rounded-full flex items-center justify-center animate-bounce">
                <Check size={20} className="text-white" />
              </div>
            </div>
            <div className="ml-3 flex-1">
              <p className="text-sm font-bold">Pembayaran Berhasil! 🎉</p>
              <p className="text-xs text-green-100 mt-1">
                E-tiket Anda sudah tersedia untuk dilihat ✨
              </p>
            </div>
            <button
              onClick={() => setShowSuccessNotification(false)}
              className="ml-2 text-white hover:text-green-100 transition-colors duration-200 hover:bg-white hover:bg-opacity-20 rounded-full p-1"
            >
              <X size={18} />
            </button>
          </div>

          {/* Progress bar */}
          <div className="mt-3 h-1 bg-white bg-opacity-30 rounded-full overflow-hidden">
            <div className="h-full bg-white rounded-full animate-pulse"></div>
          </div>
        </div>
      </div>
    );
  };
  // Render order item card for a specific type
  const renderOrderItemCard = (orderType, data, payment) => {
    if (!data) return null;

    let icon, title, id, date, totalAmount, isExpanded;

    if (orderType === "pesananWisata") {
      icon = <MapPin className="text-blue-500" />;
      title = "Paket Wisata";
      id = data.idPesananWisata;
      date = data.tanggalKunjungan || data.tanggalPesan;
      totalAmount = data.totalBayar;
    } else if (orderType === "booking") {
      icon = <Building className="text-green-500" />;
      title = "Booking Hotel";
      id = data.idBooking;
      date = data.tanggalCheckin;
      totalAmount = data.totalBayar;
    } else if (orderType === "pesananResto") {
      icon = <Utensils className="text-orange-500" />;
      title = "Pesanan Restoran";
      id = data.idPesananResto;
      date = data.tanggalKehadiran || data.tanggalPesan;
      totalAmount = data.totalBayar;
    } else {
      return null;
    }

    isExpanded = expandedOrders[id] || false;

    return (
      <div
        className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden mb-3"
        key={id}
      >
        <div className="p-3">
          <div className="flex justify-between items-center mb-2">
            <div className="flex items-center">
              <div className="mr-3">{icon}</div>
              <div>
                <h4 className="font-medium">{title}</h4>
                <p className="text-xs text-gray-500">{id}</p>
              </div>
            </div>
            <div>
              <span className="font-medium">{formatRupiah(totalAmount)}</span>
            </div>
          </div>

          <div className="flex items-center text-sm text-gray-500 mb-2">
            <Calendar size={14} className="mr-1" />
            {formatDate(date)}
          </div>

          <div className="flex justify-between items-center">
            <button
              onClick={() => toggleOrderExpansion(id)}
              className="text-blue-600 text-xs flex items-center hover:text-blue-800"
            >
              {isExpanded ? (
                <>
                  <ChevronUp size={14} className="mr-1" /> Detail
                </>
              ) : (
                <>
                  <ChevronDown size={14} className="mr-1" /> Detail
                </>
              )}
            </button>
          </div>
        </div>

        {isExpanded && (
          <div className="px-3 pb-3 bg-gray-50 border-t">
            <div className="pt-3 space-y-2 text-xs">
              {orderType === "pesananWisata" && (
                <>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Tanggal Pesan:</span>
                    <span>{formatDate(data.tanggalPesan)}</span>
                  </div>
                  {data.tanggalKunjungan && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Tanggal Kunjungan:</span>
                      <span>{formatDate(data.tanggalKunjungan)}</span>
                    </div>
                  )}
                  {data.jamMulaiKunjungan && data.jamSelesaiKunjungan && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Jam Kunjungan:</span>
                      <span>
                        {data.jamMulaiKunjungan} - {data.jamSelesaiKunjungan}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Tiket:</span>
                    <span>{data.totalTiketKeseluruhan || 1}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Jenis Pesanan:</span>
                    <span>{data.jenisPesanan || "Reservasi"}</span>
                  </div>

                  {/* Detail pesanan if available */}
                  {data.detailPesanan && data.detailPesanan.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-gray-200">
                      <p className="text-gray-600 font-medium mb-1">
                        Rincian Tiket:
                      </p>
                      {data.detailPesanan.map((item, idx) => (
                        <div key={idx} className="flex justify-between mb-1">
                          <span>
                            {item.wisata?.namaWisata ||
                              item.idWisata ||
                              "Wisata"}
                            :
                          </span>
                          <span>
                            {item.jumlahTiket} tiket (@{" "}
                            {formatRupiah(item.hargaPertiket)})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {orderType === "booking" && (
                <>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Tanggal Booking:</span>
                    <span>{formatDate(data.tanggalBooking)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Check-in:</span>
                    <span>{formatDate(data.tanggalCheckin)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Check-out:</span>
                    <span>{formatDate(data.tanggalCheckout)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Jumlah Tamu:</span>
                    <span>{data.jumlahTamu || 1}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Jumlah Kamar:</span>
                    <span>{data.jumlahPesanKamar || 1}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Asal Booking:</span>
                    <span>{data.asalBooking || "Web"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Status:</span>
                    <span>{data.statusBooking || "Confirmed"}</span>
                  </div>

                  {/* Detail booking if available */}
                  {data.detailBooking && data.detailBooking.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-gray-200">
                      <p className="text-gray-600 font-medium mb-1">
                        Rincian Kamar:
                      </p>
                      {data.detailBooking.map((item, idx) => (
                        <div key={idx} className="flex justify-between mb-1">
                          <span>
                            {item.typeKamar?.namaTypeKamar ||
                              item.idTypeKamar ||
                              "Kamar"}
                            :
                          </span>
                          <span>
                            {item.jumlahPesanKamar} kamar (@{" "}
                            {formatRupiah(item.hargaPerUnitKamar)})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {orderType === "pesananResto" && (
                <>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Meja:</span>
                    <span>{data.meja?.nomorMeja || "-"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Jenis Pesanan:</span>
                    <span>{data.jenisPesanan || "Dine in"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Tanggal Kehadiran:</span>
                    <span>
                      {formatDate(data.tanggalKehadiran || data.tanggalPesan)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Jumlah Pesanan:</span>
                    <span>{data.jumlahPesan || 1}</span>
                  </div>

                  {/* Detail pesanan resto if available */}
                  {data.detailPesananResto &&
                    data.detailPesananResto.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-gray-200">
                        <p className="text-gray-600 font-medium mb-1">
                          Rincian Menu:
                        </p>
                        {data.detailPesananResto.map((item, idx) => (
                          <div key={idx} className="flex justify-between mb-1">
                            <span>
                              {item.menu?.namaMenu || item.idMenu || "Menu"}:
                            </span>
                            <span>
                              {item.jumlahItemPesan} pcs (@{" "}
                              {formatRupiah(item.hargaPermenu)})
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  // Render payment card with its associated orders
  const renderPaymentCard = (payment, index) => {
    // Check if payment has any associated orders
    const hasWisata = payment.pesananWisata;
    const hasHotel = payment.booking;
    const hasResto = payment.pesananResto;

    if (!hasWisata && !hasHotel && !hasResto) {
      return null;
    }

    const isExpanded = expandedPayments[payment.idPembayaran] || false;
    const statusPembayaran = payment.statusPembayaran || "pending";
    const detailPembayaran =
      payment.detailPembayaran && payment.detailPembayaran.length > 0
        ? payment.detailPembayaran[0]
        : null;
    const statusBayar = detailPembayaran?.statusBayar || "belum lunas";

    // Choose background color based on payment status
    let bgColorClass = "bg-white";
    if (statusPembayaran === "selesai") {
      bgColorClass = "bg-white border-l-4 border-green-500";
    } else if (statusPembayaran === "pending") {
      bgColorClass = "bg-white border-l-4 border-yellow-500";
    } else if (statusPembayaran === "dibatalkan") {
      bgColorClass = "bg-white border-l-4 border-red-500";
    }


    return (
      <div
        className={`${bgColorClass} rounded-lg shadow-md overflow-hidden mb-4`}
        key={payment.idPembayaran}
      >
        <div className="p-4">
          <div className="flex justify-between items-center mb-3">
            <div className="flex items-center">
              <div className="mr-3">
                <CreditCard className="text-purple-500" />
              </div>
              <div>
                <h3 className="font-medium">
                  Pesanan The Ugul-ugul Kepurun {index + 1}
                </h3>
                <p className="text-sm text-gray-500">{payment.idPembayaran}</p>
              </div>
            </div>
            <div className="flex flex-col items-end">
              <span
                className={`px-2 py-1 rounded-full text-xs font-medium mb-1 ${
                  statusColors[statusPembayaran] || "bg-gray-100"
                }`}
              >
                {statusPembayaran}
              </span>
              {detailPembayaran && (
                <span
                  className={`px-2 py-1 rounded-full text-xs font-medium ${
                    statusColors[statusBayar] || "bg-gray-100"
                  }`}
                >
                  {statusBayar}
                </span>
              )}
            </div>
          </div>

          <div className="flex justify-between items-center mt-2">
            <div className="text-sm text-gray-500">
              <Calendar size={14} className="inline mr-1" />
              {formatDate(payment.tanggalPembayaran)}
            </div>
            <div className="font-medium">
              {formatRupiah(payment.totalTagihan)}
            </div>
          </div>

          <div className="flex justify-between items-center mt-3">
            <button
              onClick={() => togglePaymentExpansion(payment.idPembayaran)}
              className="text-blue-600 text-sm flex items-center hover:text-blue-800"
            >
              {isExpanded ? (
                <>
                  <ChevronUp size={16} className="mr-1" /> Sembunyikan Detail
                </>
              ) : (
                <>
                  <ChevronDown size={16} className="mr-1" /> Lihat Detail
                </>
              )}
            </button>

            <div>
              {statusPembayaran === "pending" && (
                <button
                  onClick={() => handleShowPaymentQR(payment)}
                  className="bg-blue-600 text-white text-sm py-1 px-3 rounded hover:bg-blue-700 transition"
                >
                  Bayar Sekarang
                </button>
              )}

              {statusPembayaran === "selesai" && (
                <button
                  onClick={() => handleShowTicket(payment)}
                  className="bg-green-600 text-white text-sm py-1 px-3 rounded hover:bg-green-700 transition"
                >
                  <Eye size={16} className="inline mr-1" /> Lihat E-Tiket
                </button>
              )}

              {statusPembayaran === "dibatalkan" && (
                <div className="flex items-center text-red-600 text-sm">
                  <AlertTriangle size={16} className="mr-1" />
                  Dibatalkan
                </div>
              )}
            </div>
          </div>
        </div>

        {isExpanded && (
          <div className="px-4 pb-4 bg-gray-50 border-t">
            <div className="pt-4 mb-4">
              <h4 className="font-medium mb-3">Informasi Pembayaran</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Jenis Transaksi:</span>
                  <span>{payment.jenisTransaksi || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Jenis Pembayaran:</span>
                  <span>{payment.jenisPembayaran || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Tagihan:</span>
                  <span>{formatRupiah(payment.totalTagihan)}</span>
                </div>
                {parseFloat(payment.sisaBayar) > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Sisa Bayar:</span>
                    <span>{formatRupiah(payment.sisaBayar)}</span>
                  </div>
                )}
                {detailPembayaran && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Metode Pembayaran:</span>
                      <span>{detailPembayaran.metodePembayaran || "-"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Nominal Bayar:</span>
                      <span>{formatRupiah(detailPembayaran.nominalBayar)}</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="border-t pt-4">
              <h4 className="font-medium mb-3">Pesanan Terkait</h4>
              <div className="space-y-1">
                {hasWisata &&
                  renderOrderItemCard(
                    "pesananWisata",
                    payment.pesananWisata,
                    payment
                  )}
                {hasHotel &&
                  renderOrderItemCard("booking", payment.booking, payment)}
                {hasResto &&
                  renderOrderItemCard(
                    "pesananResto",
                    payment.pesananResto,
                    payment
                  )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Main content component
  const MainContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div className="flex items-start">
            <X size={20} className="text-red-500 mr-2 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium mb-1">Terjadi Kesalahan:</h3>
              <p className="text-sm text-gray-700">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-3 bg-red-600 text-white text-sm py-1 px-3 rounded hover:bg-red-700"
              >
                Coba Lagi
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (
      !riwayatPembayaran ||
      !Array.isArray(riwayatPembayaran) ||
      riwayatPembayaran.length === 0
    ) {
      return (
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <div className="flex justify-center mb-4">
            <Info size={40} className="text-gray-400" />
          </div>
          <h3 className="text-lg font-medium mb-2">Belum Ada Pesanan</h3>
          <p className="text-gray-600 mb-4">
            Anda belum memiliki riwayat pesanan. Silahkan pesan layanan kami
            terlebih dahulu.
          </p>
          <button
            onClick={() => navigate("/menuWisataPelanggan")}
            className="bg-blue-600 text-white py-2 px-6 rounded-lg font-medium hover:bg-blue-700 transition"
          >
            Mulai Pesan
          </button>
        </div>
      );
    }

    return (
      <>
        <div className="mb-6">
          <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">
            <div className="flex items-start">
              <Info
                size={20}
                className="text-blue-500 mr-2 flex-shrink-0 mt-0.5"
              />
              <p className="text-sm text-gray-700">
                Berikut Adalah Riwayat pesanan Anda
              </p>
            </div>
          </div>
        </div>

        {Array.isArray(riwayatPembayaran) &&
          riwayatPembayaran.map((payment, index) =>
            renderPaymentCard(payment, index)
          )}
      </>
    );
  };

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden md:block">
        <SidebarPelanggan userName={userName} />
      </div>

      {/* Mobile Sidebar */}
      <div className="md:hidden">
        <SidebarPelanggan
          userName={userName}
          isVisible={sidebarVisible}
          onToggleSidebar={toggleSidebar}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header */}
        <div className="bg-white shadow-md">
          <div className="flex justify-between items-center p-4">
            <div className="flex items-center space-x-3">
              {/* Mobile menu button */}
              <div className="md:hidden">
                <MobileMenuButton onClick={toggleSidebar} />
              </div>
              <h1 className="text-xl font-bold">Hallo!!! {userName}</h1>
            </div>
            <div className="flex items-center space-x-4">
              <div
                className="relative cursor-pointer"
                onClick={() => navigate("/notifikasiPelanggan/$idPelanggan")}
              >
                <Bell size={20} className="text-gray-700" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </div>
              <div
                className="relative cursor-pointer"
                onClick={() => navigate("/keranjangPelanggan")}
              >
                <ShoppingCart size={20} className="text-gray-700" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Page content */}
        <div className="flex-1 overflow-auto">
          <div className="container mx-auto px-4 py-6">
            <div className="mb-6 flex items-center justify-between">
              <h1 className="text-2xl font-bold">Riwayat Pesanan</h1>
            </div>

            <MainContent />
          </div>
        </div>
      </div>

      {/* QR Payment Modal */}
      {showQRModal && renderQRModal()}

      {/* E-Ticket Modal */}
      {showTicketModal && renderTicketModal()}
      {/* Success Notification */}
      {showSuccessNotification && <SuccessNotification />}
    </div>
  );
};

export default RiwayatPesananPelanggan;
