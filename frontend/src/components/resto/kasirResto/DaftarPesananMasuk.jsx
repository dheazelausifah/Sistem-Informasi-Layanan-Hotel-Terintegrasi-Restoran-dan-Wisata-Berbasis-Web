import React, { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import { format } from "date-fns";
import SidebarKasirResto from "../sidebarResto/SidebarKasirResto";
import NavbarKasirResto from "../navbarResto/NavbarKasir";
import { Search, ArrowRight } from "lucide-react";
import NotifikasiKasir from "./NotifikasiKasir";
import ModalPembayaran from "./PembayaranResto";
import ModalPembayaranBerhasil from "./modalsKasir/ModalPembayaranBerhasil";
import ModalStrukPembayaran from "./modalsKasir/StrukPembayaranResto";
import {
  FaClipboardList,
  FaShoppingBasket,
  FaFileInvoiceDollar,
  FaTimes,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";

export default function PaymentOrderInterface() {
  const [orders, setOrders] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderDetails, setOrderDetails] = useState(null);
  const [activeFilter, setActiveFilter] = useState("All");
  const [showNotification, setShowNotification] = useState(false);
  const [newOrder, setNewOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [openModal, setOpenModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const navigate = useNavigate(); // ✅ Deklarasikan navigate di dalam komponen

  // ✅ Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/login/resto");
    }
  }, [navigate]);

  const [processedOrderIds, setProcessedOrderIds] = useState(() => {
    const confirmed = JSON.parse(
      localStorage.getItem("confirmedNotifs") || "[]"
    );
    return new Set(confirmed);
  });
  // 🆕 ref untuk sinkronisasi yang akurat di dalam SSE listener
  const processedOrderIdsRef = useRef(processedOrderIds);
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // format time
  const formatTime = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  };

  const updateProcessedOrderIds = (newSet) => {
    setProcessedOrderIds(newSet);
    processedOrderIdsRef.current = newSet;
  };

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get(
        `${process.env.REACT_APP_API_URL}/resto/order/list`
      );
      const today = new Date();
      const isSameDate = (date1, date2) =>
        date1.getFullYear() === date2.getFullYear() &&
        date1.getMonth() === date2.getMonth() &&
        date1.getDate() === date2.getDate();

      const filteredOrders = res.data.filter((order) => {
        const orderDate = new Date(order.tanggal);

        // 🔧 PERBAIKAN: Filter yang lebih fleksibel untuk menampilkan:
        // 1. Pesanan hari ini (semua jenis)
        // 2. Pesanan jenisTransaksi "resto" yang pending (beda hari juga tampil)
        // 3. Status pembayaran "pending" atau "proses"

        const isToday = isSameDate(orderDate, today);
        const statusPembayaran = order.statusPembayaran?.toLowerCase();
        const jenisTransaksi = order.jenisTransaksi?.toLowerCase();

        // Kondisi untuk menampilkan pesanan:
        const shouldShow =
          // Status pembayaran harus pending atau proses (BUKAN selesai)
          (statusPembayaran === "pending" || statusPembayaran === "proses") &&
          // KONDISI 1: Pesanan hari ini (semua jenisTransaksi)
          ((isToday && (jenisTransaksi === "resto" || !jenisTransaksi)) ||
            // KONDISI 2: jenisTransaksi "resto" yang pending (SEMUA HARI)
            (jenisTransaksi === "resto" && statusPembayaran === "pending")) &&
          // Khusus untuk Prasmanan: jangan tampilkan jika sudah ada nominal bayar > 0
          !(
            order.jenisPesanan === "Prasmanan" &&
            parseFloat(order.nominalBayar || 0) > 0
          );

        return shouldShow;
      });

      setOrders(filteredOrders);
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const addConfirmedNotif = (idPesanan) => {
    const current = Array.from(processedOrderIdsRef.current);
    if (!current.includes(idPesanan)) {
      const updated = [...current, idPesanan];
      localStorage.setItem("confirmedNotifs", JSON.stringify(updated));
      updateProcessedOrderIds(new Set(updated));
    }
  };

  const removeConfirmedNotif = (idPesanan) => {
    const current = Array.from(processedOrderIdsRef.current);
    const updated = current.filter((id) => id !== idPesanan);
    localStorage.setItem("confirmedNotifs", JSON.stringify(updated));
    updateProcessedOrderIds(new Set(updated));
  };

  const handleNotificationConfirm = () => {
    if (newOrder?.idPesanan) {
      addConfirmedNotif(newOrder.idPesanan);
      setShowNotification(false);
      setNewOrder(null);
      fetchOrders(); // refresh ulang daftar setelah konfirmasi
    }
  };

  useEffect(() => {
    if (selectedOrder) {
      fetchOrderDetails(selectedOrder.idPesanan);
    }
  }, [selectedOrder]);

  const fetchOrderDetails = async (idPesanan) => {
    try {
      const res = await axios.get(
        `${process.env.REACT_APP_API_URL}/resto/order/list/${idPesanan}`
      );

      // Cek apakah status pembayaran sudah selesai
      if (res.data.statusPembayaran.toLowerCase() === "selesai") {
        setOrderDetails(null); // Kosongkan detail
        setSelectedOrder(null); // Reset order yang dipilih
        return; // Stop
      }

      setOrderDetails(res.data);
    } catch (error) {
      console.error("Error fetching detail:", error);
    }
  };

  const handlePayNow = (order) => setSelectedOrder(order);

  const getTablePrefix = (jenis) => {
    switch (jenis) {
      case "Dine in":
        return "DI";
      case "Take away":
        return "TA";
      case "Prasmanan":
        return "PR";
      default:
        return "";
    }
  };

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case "pending":
        return {
          bg: "bg-amber-50",
          text: "text-amber-700",
          border: "border-amber-200",
          dot: "bg-amber-500",
        };
      case "Berjalan":
        return {
          bg: "bg-blue-50",
          text: "text-blue-700",
          border: "border-blue-200",
          dot: "bg-blue-500",
        };
      case "Selesai":
        return {
          bg: "bg-emerald-50",
          text: "text-emerald-700",
          border: "border-emerald-200",
          dot: "bg-emerald-500",
        };
      case "Dibatalkan":
        return {
          bg: "bg-emerald-50",
          text: "text-emerald-700",
          border: "border-emerald-200",
          dot: "bg-emerald-500",
        };
      default:
        return {
          bg: "bg-gray-50",
          text: "text-gray-700",
          border: "border-gray-200",
          dot: "bg-gray-500",
        };
    }
  };

  const processedOrders = orders.map((order, index) => {
    const tablePrefix = getTablePrefix(order.jenisPesanan);
    const displayId = `${tablePrefix}${index + 1}`; // Gunakan index sebagai nomor urut

    return {
      ...order,
      id: `${tablePrefix}${index + 1}`, // Jika ini maksudmu gabungan prefix + nomor
      displayId: displayId,
    };
  });

  const filteredOrders = processedOrders.filter((order) => {
    const match =
      order.namaPelanggan.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.idPesanan.toLowerCase().includes(searchQuery.toLowerCase());
    return activeFilter === "All"
      ? match
      : match && order.jenisPesanan === activeFilter;
  });

  const orderTypes = [
    "All",
    ...new Set(processedOrders.map((o) => o.jenisPesanan)),
  ];

  const generateId = (prefix) => {
    const now = new Date();
    const formatted = format(now, "ddMMyyyyHHmmss");
    return `${prefix}-${formatted}`;
  };

  // 2. Modifikasi handleOpenModal untuk menggunakan orderDetails
  const handleOpenModal = () => {
    if (
      !orderDetails ||
      orderDetails.statusPembayaran.toLowerCase() === "selesai"
    )
      return;

    // Pastikan orderDetails memiliki informasi ID yang diperlukan
    const paymentData = {
      ...orderDetails,
      idPembayaran: generateId("PBR"),
      idDetailPembayaran: generateId("DPBR"),
      tanggalPembayaran: new Date().toISOString(),
      // total: parseFloat(orderDetails.totalHarga || 0)
    };

    setOrderDetails(paymentData);
    setOpenModal(true);
  };

  const handleSubmitPembayaran = async (pembayaranData) => {
    console.log(pembayaranData);
    try {
      const {
        idPesanan,
        idPembayaran,
        idDetailPembayaran,
        jenisPembayaran,
        metodePembayaran,
        nominalBayar,
        uangDimasukkan,
        kembalian, // Make sure this is included from the payment modal
        tanggalPembayaran,
      } = pembayaranData;

      // Siapkan data untuk dikirim ke backend
      const paymentData = {
        idPembayaran: idPembayaran,
        idDetailPembayaran: idDetailPembayaran,
        idPesananResto: idPesanan,
        jenisTransaksi: "resto",
        tanggalPembayaran,
        jenisPembayaran,
        metodePembayaran,
        nominalBayar: parseFloat(nominalBayar),
      };

      // Kirim data ke API
      const response = await axios.post(
        `${process.env.REACT_APP_API_URL}/pembayaran/pesanan/resto`,
        paymentData
      );
      console.log("Pembayaran berhasil:", response.data);

      // Save kembalian and payment method to orderDetails for the success modal
      if (orderDetails) {
        setOrderDetails({
          ...orderDetails,
          nominalBayar: parseFloat(nominalBayar),
          uangDimasukkan: parseFloat(uangDimasukkan || nominalBayar),
          kembalian: parseFloat(kembalian || 0),
          jenisPembayaran: jenisPembayaran,
          metodePembayaran: metodePembayaran,
        });
      }
      // 🆕 TAMBAHAN: Verifikasi data tersimpan di localStorage
      const savedData = localStorage.getItem(`pembayaran_${idPesanan}`);
      if (!savedData) {
        // Backup simpan jika belum tersimpan
        const dataPembayaranStruk = {
          idPesanan: idPesanan,
          uangDimasukkan: parseFloat(uangDimasukkan || nominalBayar),
          kembalian: parseFloat(kembalian || 0),
          metodePembayaran: metodePembayaran,
          jenisPembayaran: jenisPembayaran,
          timestamp: new Date().getTime(),
        };
        localStorage.setItem(
          `pembayaran_${idPesanan}`,
          JSON.stringify(dataPembayaranStruk)
        );
      }

      // Update UI
      removeConfirmedNotif(idPesanan);
      setOpenModal(false);
      // Putar suara sukses
      const successSound = new Audio("/suksesOrder.mp3");
      successSound.play().catch((err) => {
        console.warn("Gagal memutar suara sukses:", err);
      });
      // Tampilkan modal sukses
      setShowSuccessModal(true);
      fetchOrders();
    } catch (error) {
      console.error("Error processing payment:", error);
      alert("Gagal memproses pembayaran. Silakan coba lagi.");
    }
  };

  useEffect(() => {
    const confirmed = JSON.parse(
      localStorage.getItem("confirmedNotifs") || "[]"
    );
    updateProcessedOrderIds(new Set(confirmed));

    fetchOrders();

    const eventSource = new EventSource(
      `${process.env.REACT_APP_API_URL}/stream/pesanan/baru`
    );

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      const alreadyProcessed = processedOrderIdsRef.current.has(data.idPesanan);

      // 🔍 Pastikan ejaan "Take away" benar, sama seperti di database
      if (
        !alreadyProcessed &&
        ["Dine in", "Take away", "Prasmanan"].includes(data.jenisPesanan)
      ) {
        setNewOrder(data);
        setShowNotification(true);

        const sound = new Audio("/orderNew.mp3");
        sound.play().catch((err) => {
          console.warn("Gagal memutar suara:", err);
        });
      }
    };

    eventSource.onerror = (err) => {
      console.error("SSE error:", err);
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, [fetchOrders]);

  // Calculate total
  const totalBayar = parseFloat(orderDetails?.totalHarga || 0);
  //orderdetails case

  const renderOrderTypeSpecificInfo = () => {
    if (!orderDetails) return null;

    switch (orderDetails.jenisPesanan) {
      case "Dine in":
        return (
          <div className="grid grid-cols-2 gap-6">
            {/* Kolom kiri: Customer */}
            <div className="border-b border-gray-200 pb-3">
              <p className="text-xs text-gray-500 mb-1">Customer</p>
              <p className="text-gray-700">{orderDetails.namaPelanggan}</p>
            </div>

            {/* Kolom kanan: Jenis */}
            <div className="border-b border-gray-200 pb-3">
              <p className="text-xs text-gray-500 mb-1">Jenis</p>
              <p className="text-gray-700">{orderDetails.jenisPesanan}</p>
            </div>

            {/* Kolom kiri: Table */}
            <div className="border-b border-gray-200 pb-3">
              <p className="text-xs text-gray-500 mb-1">Table</p>
              <p className="text-gray-700">{orderDetails.nomorMeja}</p>
            </div>

            {/* Kolom kanan: Date */}
            <div className="border-b border-gray-200 pb-3">
              <p className="text-xs text-gray-500 mb-1">Date</p>
              <p className="text-gray-700">
                {formatDate(orderDetails.tanggal)}
              </p>
            </div>
          </div>
        );

      case "Take away":
        return (
          <div className="grid grid-cols-2 gap-6">
            <div className="border-b border-gray-200 pb-3">
              <p className="text-xs text-gray-500 mb-1">Customer</p>
              <p className="text-gray-700">{orderDetails.namaPelanggan}</p>
            </div>
            <div className="border-b border-gray-200 pb-3">
              <p className="text-xs text-gray-500 mb-1">Date</p>
              <p className="text-gray-700">
                {formatDate(orderDetails.tanggal)}
              </p>
            </div>
            <div className="border-b border-gray-200 pb-3">
              <p className="text-xs text-gray-500 mb-1">Jenis</p>
              <p className="text-gray-700">{orderDetails.jenisPesanan}</p>
            </div>
          </div>
        );

      case "Prasmanan":
        return (
          <div className="grid grid-cols-2 gap-6">
            {/* Customer */}
            <div className="border-b border-gray-200 pb-3">
              <p className="text-xs text-gray-500 mb-1">Customer</p>
              <p className="text-gray-700">{orderDetails.namaPelanggan}</p>
            </div>

            {/* Jenis */}
            <div className="border-b border-gray-200 pb-3">
              <p className="text-xs text-gray-500 mb-1">Jenis</p>
              <p className="text-gray-700">{orderDetails.jenisPesanan}</p>
            </div>

            {/* Order Date */}
            <div className="border-b border-gray-200 pb-3">
              <p className="text-xs text-gray-500 mb-1">Order Date</p>
              <p className="text-gray-700">
                {formatDate(orderDetails.tanggal)}
              </p>
            </div>

            {/* Telepon */}
            <div className="border-b border-gray-200 pb-3">
              <p className="text-xs text-gray-500 mb-1">Telepon</p>
              <p className="text-gray-700">{orderDetails.nomorTelepon}</p>
            </div>

            {/* Kehadiran */}
            <div className="border-b border-gray-200 pb-3">
              <p className="text-xs text-gray-500 mb-1">Kehadiran</p>
              <p className="text-gray-700">
                {formatDate(orderDetails.tanggalKehadiran)}
              </p>
            </div>

            {/* Jam */}
            <div className="border-b border-gray-200 pb-3">
              <p className="text-xs text-gray-500 mb-1">Jam</p>
              <p className="text-gray-700">
                {formatTime(orderDetails.tanggalKehadiran)}
              </p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const formatRupiah = (value) =>
    `Rp ${Number(value)
      .toFixed(0)
      .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

  return (
    <div className="flex h-screen overflow-hidden bg-gray-100">
      <SidebarKasirResto />
      <div className="flex flex-col flex-1 overflow-hidden">
        <NavbarKasirResto />
        <div className="flex h-full">
          <div className="flex flex-1 overflow-hidden p-4 gap-4">
            {/* Order list section */}
            <div className="w-2/3 flex flex-col h-full gap-6">
              <div className="bg-white p-6 rounded-xl shadow-sm">
                <div className="flex items-center gap-4 mb-6">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      placeholder="Search orders by name or ID"
                      className="w-full p-3 pl-10 rounded-lg bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <div className="absolute left-3 top-3 text-gray-400">
                      <Search size={20} />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {orderTypes.map((type) => (
                      <button
                        key={type}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                          activeFilter === type
                            ? "bg-blue-600 text-white shadow-sm"
                            : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                        }`}
                        onClick={() => setActiveFilter(type)}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-y-auto max-h-[calc(100vh-250px)] pr-2 -mr-2">
                  {loading ? (
                    <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                      <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                      </div>
                      <p className="text-lg font-medium text-gray-700">
                        Loading orders...
                      </p>
                    </div>
                  ) : filteredOrders.length > 0 ? (
                    <div className="space-y-4">
                      {filteredOrders.map((order) => {
                        const statusColor = getStatusColor(
                          order.statusPembayaran
                        );
                        return (
                          <div
                            key={order.idPesanan}
                            className={`bg-white border rounded-xl transition-all hover:shadow-md cursor-pointer ${
                              selectedOrder?.idPesanan === order.idPesanan
                                ? "border-blue-300 ring-2 ring-blue-100"
                                : "border-gray-200"
                            }`}
                            onClick={() => handlePayNow(order)}
                          >
                            <div className="flex items-center justify-between p-5">
                              <div className="flex items-center gap-4">
                                <div className="w-14 h-14 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center text-white font-semibold text-lg shadow-sm">
                                  {order.id}
                                </div>
                                <div>
                                  <div className="text-lg font-medium text-gray-800">
                                    {order.namaPelanggan}
                                  </div>
                                  <div className="flex items-center text-gray-500 mt-1 text-sm">
                                    <span className="font-medium">
                                      {order.idPesanan}
                                    </span>
                                    <span className="mx-2 text-gray-300">
                                      •
                                    </span>
                                    <span>{order.jenisPesanan}</span>
                                    {order.noMeja !== "-" && (
                                      <>
                                        <span className="mx-2 text-gray-300">
                                          •
                                        </span>
                                        <span>{order.noMeja}</span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-4">
                                <div
                                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm ${statusColor.bg} ${statusColor.text}`}
                                >
                                  <div
                                    className={`w-2 h-2 rounded-full ${statusColor.dot}`}
                                  ></div>
                                  {order.statusPembayaran
                                    .charAt(0)
                                    .toUpperCase() +
                                    order.statusPembayaran.slice(1)}
                                </div>
                                <button
                                  className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-1 transition-colors font-medium text-sm shadow-sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handlePayNow(order);
                                  }}
                                >
                                  Pay <ArrowRight size={16} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                      <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                        <Search size={24} className="text-gray-400" />
                      </div>
                      <p className="text-lg font-medium text-gray-700">
                        Tidak ada pesanan yang ditemukan
                      </p>
                      <p className="text-center mt-1 text-gray-500">
                        Cobalah untuk menyesuaikan pencarian atau kriteria
                        filter Anda
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
            {/* Bagiann kiri */}
            <div className="w-1/3 h-[calc(100vh-64px)] bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100">
              {orderDetails ? (
                <div className="h-full flex flex-col">
                  {/* Scrollable Main Content */}
                  <div className="p-5 space-y-6 bg-gray-50 rounded-xl overflow-y-auto flex-1">
                    {/* Header */}
                    <div className="space-y-2 text-center border-b border-gray-200 pb-3">
                      <h2 className="text-xl font-semibold text-gray-800">
                        Order Details
                      </h2>
                      <div className="inline-flex items-center gap-2 bg-yellow-100 px-3 py-1 rounded-full text-sm text-yellow-800">
                        <div className="w-2.5 h-2.5 rounded-full bg-yellow-500 animate-pulse"></div>
                        {orderDetails.statusPembayaran.charAt(0).toUpperCase() +
                          orderDetails.statusPembayaran.slice(1)}
                      </div>
                      <p className="text-sm text-gray-500">
                        ID Pesanan: {orderDetails.idPesanan}
                      </p>
                    </div>

                    {/* Order Info */}
                    <div className="bg-white p-4 rounded-xl border border-gray-200">
                      {renderOrderTypeSpecificInfo()}
                    </div>

                    {/* Order Items */}
                    <div className="bg-white p-4 rounded-xl border border-gray-200 mb-6">
                      <h3 className="text-gray-700 text-base mb-4 font-medium flex items-center gap-2">
                        <FaClipboardList size={16} className="text-blue-500" />
                        Order Items
                      </h3>

                      <div className="space-y-3 max-h-64 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                        {orderDetails.detailMenu.map((item, index) => (
                          <div
                            key={index}
                            className="rounded-lg p-4 bg-gray-50 border border-gray-200 shadow-sm"
                          >
                            {/* Nama Menu */}
                            <div className="mb-1 text-gray-800 font-medium">
                              {item.namaMenu}
                            </div>

                            {/* Qty dan Harga */}
                            <div className="flex justify-between items-center text-sm text-gray-500">
                              <div className="flex items-center gap-1">
                                <FaShoppingBasket
                                  size={14}
                                  className="text-gray-400"
                                />
                                Qty: {item.jumlahItemPesan}
                              </div>
                              <div className="text-blue-600 font-semibold">
                                {formatRupiah(item.hargaPermenu)}
                              </div>
                            </div>

                            {/* Catatan */}
                            <div className="text-gray-600 text-xs mt-2 italic bg-gray-50 rounded-md p-2 border-l-4 border-blue-200">
                              <span className="text-gray-500">Catatan:</span>{" "}
                              {item.catatanPesanan?.trim()
                                ? item.catatanPesanan
                                : "Tidak ada catatan"}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Payment Summary */}
                    <div className="bg-white rounded-xl p-5 border border-gray-200 space-y-3">
                      <div className="flex justify-between text-gray-600 text-sm">
                        <span>Total Bayar</span>
                        <span>{formatRupiah(totalBayar)}</span>
                      </div>
                      <div className="flex justify-between text-gray-600 text-sm">
                        <span>Total Qty</span>
                        <span>
                          {orderDetails.detailMenu.reduce(
                            (acc, item) => acc + item.jumlahItemPesan,
                            0
                          )}{" "}
                          items
                        </span>
                      </div>
                      <div className="h-px bg-gray-200"></div>
                      <div className="flex justify-between text-blue-600 text-base font-semibold">
                        <span>Total</span>
                        <span>{formatRupiah(totalBayar)}</span>
                      </div>
                    </div>
                  </div>
                  {/* Action Buttons */}
                  <div className="p-5 border-t border-gray-200 bg-white">
                    <div className="grid grid-cols-2 gap-4">
                      <button
                        className="w-full py-3 px-4 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
                        onClick={() => {
                          setSelectedOrder(null);
                          setOrderDetails(null); // Tambahkan ini agar detail hilang
                        }}
                      >
                        <FaTimes size={16} />
                        Cancel
                      </button>

                      <button
                        onClick={() => handleOpenModal(orderDetails)}
                        className="w-full py-3 px-4 bg-green-600 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2"
                      >
                        <FaFileInvoiceDollar size={16} />
                        Bayar
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-gray-500 p-6">
                  <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-5 shadow-inner">
                    <FaFileInvoiceDollar size={40} className="text-gray-400" />
                  </div>
                  <p className="text-xl font-bold text-gray-700 mb-2 text-center">
                    Belum ada pesanan dipilih
                  </p>
                  <p className="text-center text-gray-500">
                    Pilih salah satu pesanan dari daftar untuk melakukan
                    pembayaran
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      {/* Modal Pembayaran */}
      {openModal && orderDetails && (
        <ModalPembayaran
          isOpen={openModal}
          onClose={() => setOpenModal(false)}
          pesanan={orderDetails}
          onSubmit={handleSubmitPembayaran}
        />
      )}
      {/* New Order Notification using imported component */}
      {showNotification && newOrder ? (
        <NotifikasiKasir
          newOrder={newOrder}
          onConfirm={handleNotificationConfirm}
        />
      ) : null}
      {showSuccessModal && orderDetails && (
        <ModalPembayaranBerhasil
          isOpen={showSuccessModal}
          onClose={() => {
            setShowSuccessModal(false);
            setSelectedOrder(null);
            setOrderDetails(null);
          }}
          onLihatStruk={() => {
            setShowSuccessModal(false);
            // Instead of opening in a new tab, show the receipt modal
            setShowReceiptModal(true);
          }}
          orderDetails={orderDetails}
        />
      )}
      {showReceiptModal && orderDetails && (
        <ModalStrukPembayaran
          isOpen={showReceiptModal}
          onClose={() => {
            setShowReceiptModal(false);
            setSelectedOrder(null);
            setOrderDetails(null);
          }}
          idPesanan={orderDetails.idPesanan}
          orderDetails={orderDetails}
        />
      )}
    </div>
  );
}
