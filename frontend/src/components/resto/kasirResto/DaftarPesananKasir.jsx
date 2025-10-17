import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { format } from "date-fns";
import SidebarKasirResto from "../sidebarResto/SidebarKasirResto";
import NavbarKasirResto from "../navbarResto/NavbarKasir";
import {
  Search,
  Calendar,
  Filter,
  Receipt,
  X,
  RefreshCw,
  Eye,
  Lock,
} from "lucide-react";
import ModalStrukPembayaran from "./modalsKasir/StrukPembayaranResto";
import ModalStrukPelunasan from "./modalsKasir/StrukPelunasanResto";
import { FaReceipt, FaFileInvoiceDollar } from "react-icons/fa";
import { useNavigate } from "react-router-dom";

export default function DaftarPesananKasir() {
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Filter states
  const [selectedDate, setSelectedDate] = useState(
    format(new Date(), "yyyy-MM-dd")
  );
  const [selectedOrderType, setSelectedOrderType] = useState("Semua");
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState("Semua");

  // Modal states
  const [showStrukModal, setShowStrukModal] = useState(false);
  const [showPelunasanModal, setShowPelunasanModal] = useState(false);
  const [selectedTransaksi, setSelectedTransaksi] = useState(null);

  // Order types and payment statuses
  const orderTypes = [
    "Semua",
    "Dine in",
    "Take away",
    "Prasmanan",
    "Layanan wisata (Take away)",
    "Layanan wisata (Dine in)",
    "Layanan hotel (Room service)",
    "Layanan hotel (Dine in)",
  ];
  const paymentStatuses = [
    "Semua",
    "Pending",
    "Berjalan",
    "Selesai",
    "Dibatalkan",
  ];

  const navigate = useNavigate(); // ✅ Deklarasikan navigate di dalam komponen

  // ✅ Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/login/resto");
    }
  }, [navigate]);
  // Tambahkan fungsi untuk mengambil data pembayaran
  const getDataPembayaran = (idPesanan) => {
    const savedData = localStorage.getItem(`pembayaran_${idPesanan}`);
    if (savedData) {
      try {
        return JSON.parse(savedData);
      } catch (error) {
        console.error("Error parsing payment data:", error);
        return null;
      }
    }
    return null;
  };

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get(
        `${process.env.REACT_APP_API_URL}/resto/daftar/pesanan/kasir?tanggal=${selectedDate}`
      );
      setOrders(res.data);
      applyFilters(
        res.data,
        searchQuery,
        selectedOrderType,
        selectedPaymentStatus
      );
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, selectedDate, selectedOrderType, selectedPaymentStatus]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const applyFilters = (data, search, orderType, paymentStatus) => {
    let result = [...data];

    // Apply order type filter
    if (orderType !== "Semua") {
      result = result.filter((order) => order.jenisPesanan === orderType);
    }

    // Apply payment status filter
    if (paymentStatus !== "Semua") {
      result = result.filter(
        (order) =>
          order.statusPembayaran.toLowerCase() === paymentStatus.toLowerCase()
      );
    }

    // Apply search filter
    if (search) {
      const query = search.toLowerCase();
      result = result.filter(
        (order) =>
          order.namaPelanggan.toLowerCase().includes(query) ||
          order.idPesanan.toLowerCase().includes(query)
      );
    }

    setFilteredOrders(result);
  };

  useEffect(() => {
    applyFilters(orders, searchQuery, selectedOrderType, selectedPaymentStatus);
  }, [orders, searchQuery, selectedOrderType, selectedPaymentStatus]);

  const handleSearch = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleDateChange = (e) => {
    setSelectedDate(e.target.value);
  };

  const handleOrderTypeChange = (type) => {
    setSelectedOrderType(type);
  };

  const handlePaymentStatusChange = (status) => {
    setSelectedPaymentStatus(status);
  };

  // Saat memanggil modal struk, kirim data pembayaran juga
  const handleOpenStruk = (transaksi) => {
    const dataPembayaran = getDataPembayaran(transaksi.idPesanan);

    // Set transaksi dengan data pembayaran jika ada
    const transaksiWithPayment = {
      ...transaksi,
      dataPembayaran: dataPembayaran,
    };

    setSelectedTransaksi(transaksiWithPayment);
    setShowStrukModal(true);
  };

  const handleViewReceipt = (order) => {
    handleOpenStruk(order);
  };

  const handleViewSettlement = (order) => {
    const dataPembayaran = getDataPembayaran(order.idPesanan);

    // Set transaksi dengan data pembayaran jika ada
    const transaksiWithPayment = {
      ...order,
      dataPembayaran: dataPembayaran,
    };

    setSelectedTransaksi(transaksiWithPayment);
    setShowPelunasanModal(true);
  };

  const formatRupiah = (value) => {
    return `Rp ${Number(value)
      .toFixed(0)
      .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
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
      case "berjalan":
        return {
          bg: "bg-blue-50",
          text: "text-blue-700",
          border: "border-blue-200",
          dot: "bg-blue-500",
        };
      case "selesai":
        return {
          bg: "bg-emerald-50",
          text: "text-emerald-700",
          border: "border-emerald-200",
          dot: "bg-emerald-500",
        };
      case "dibatalkan":
        return {
          bg: "bg-red-50",
          text: "text-red-700",
          border: "border-red-200",
          dot: "bg-red-500",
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

  // Function to check if payment receipt can be viewed
  const canViewPaymentReceipt = (order) => {
    return order.statusPembayaran.toLowerCase() !== "pending";
  };

  // Function to check if settlement receipt can be viewed
  const canViewSettlementReceipt = (order) => {
    return (
      order.statusPembayaran.toLowerCase() === "selesai" &&
      order.jenisPesanan === "Prasmanan"
    );
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <SidebarKasirResto />
      <div className="flex flex-col flex-1 overflow-hidden">
        <NavbarKasirResto />
        <div className="flex-1 overflow-y-auto p-4">
          <div className="max-w-7xl mx-auto">
            {/* Filters Section */}
            <div className="bg-white p-4 rounded-lg border border-gray-200 mb-6 space-y-4">
              {/* Search Bar */}
              <div className="relative">
                <input
                  type="text"
                  placeholder="Cari pesanan berdasarkan nama pelanggan atau ID pesanan..."
                  className="w-full p-3 pl-10 rounded-lg bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all placeholder-gray-400 text-sm"
                  value={searchQuery}
                  onChange={handleSearch}
                />
                <div className="absolute left-3 top-3 text-gray-400">
                  <Search size={18} />
                </div>
              </div>

              {/* Filter Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* Date Filter */}
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-700 flex items-center gap-1">
                    <Calendar size={14} className="text-blue-500" />
                    Tanggal Pesanan
                  </label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={handleDateChange}
                    className="w-full p-2 border border-gray-200 rounded-md focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm"
                  />
                </div>

                {/* Order Type Filter */}
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-700 flex items-center gap-1">
                    <Filter size={14} className="text-green-500" />
                    Jenis Pesanan
                  </label>
                  <select
                    value={selectedOrderType}
                    onChange={(e) => handleOrderTypeChange(e.target.value)}
                    className="w-full p-2 border border-gray-200 rounded-md focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm"
                  >
                    {orderTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Payment Status Filter */}
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-700 flex items-center gap-1">
                    <Receipt size={14} className="text-purple-500" />
                    Status Pembayaran
                  </label>
                  <select
                    value={selectedPaymentStatus}
                    onChange={(e) => handlePaymentStatusChange(e.target.value)}
                    className="w-full p-2 border border-gray-200 rounded-md focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm"
                  >
                    {paymentStatuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Refresh Button */}
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-700 flex items-center gap-1">
                    <RefreshCw size={14} className="text-indigo-500" />
                    Aksi
                  </label>
                  <button
                    onClick={fetchOrders}
                    disabled={loading}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-3 py-2 rounded-md flex items-center justify-center gap-2 transition-colors text-sm font-medium"
                  >
                    <RefreshCw
                      size={14}
                      className={loading ? "animate-spin" : ""}
                    />
                    {loading ? "Memuat..." : "Refresh"}
                  </button>
                </div>
              </div>

              {/* Filter Stats */}
              <div className="flex flex-wrap items-center justify-between pt-3 border-t border-gray-100">
                <div className="text-xs text-gray-600 font-medium">
                  Menampilkan{" "}
                  <span className="text-blue-600 font-semibold">
                    {filteredOrders.length}
                  </span>{" "}
                  dari{" "}
                  <span className="text-gray-900 font-semibold">
                    {orders.length}
                  </span>{" "}
                  pesanan
                </div>
                <div className="flex flex-wrap gap-2 mt-2 sm:mt-0">
                  {selectedOrderType !== "Semua" && (
                    <div className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 px-2 py-1 rounded-md text-xs font-medium border border-blue-200">
                      <Filter size={10} />
                      {selectedOrderType}
                      <button
                        onClick={() => setSelectedOrderType("Semua")}
                        className="hover:text-blue-900"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  )}
                  {selectedPaymentStatus !== "Semua" && (
                    <div className="inline-flex items-center gap-1 bg-green-50 text-green-700 px-2 py-1 rounded-md text-xs font-medium border border-green-200">
                      <Receipt size={10} />
                      {selectedPaymentStatus}
                      <button
                        onClick={() => setSelectedPaymentStatus("Semua")}
                        className="hover:text-green-900"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Orders List */}
            <div className="space-y-3">
              {loading ? (
                <div className="bg-white p-12 rounded-lg border border-gray-200 flex flex-col items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center mb-4 border border-blue-100">
                    <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-500 border-t-transparent"></div>
                  </div>
                  <p className="text-lg font-medium text-gray-900 mb-1">
                    Memuat daftar pesanan...
                  </p>
                  <p className="text-sm text-gray-500">
                    Silakan tunggu sebentar
                  </p>
                </div>
              ) : filteredOrders.length > 0 ? (
                filteredOrders.map((order) => {
                  const statusColor = getStatusColor(order.statusPembayaran);
                  const isPrasmanan = order.jenisPesanan === "Prasmanan";
                  const canViewPayment = canViewPaymentReceipt(order);
                  const canViewSettlement = canViewSettlementReceipt(order);

                  return (
                    <div
                      key={order.idPesanan}
                      className="bg-white rounded-lg border border-gray-200 hover:border-gray-300 transition-all duration-200 overflow-hidden"
                    >
                      <div className="grid grid-cols-1 lg:grid-cols-5">
                        {/* Order Info Section */}
                        <div className="lg:col-span-4 p-4">
                          <div className="flex flex-col lg:flex-row lg:items-center lg:gap-4">
                            {/* Order ID Badge */}
                            <div className="mb-3 lg:mb-0 flex-shrink-0">
                              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white font-semibold text-xs border border-blue-700">
                                {order.jenisPesanan === "Dine in"
                                  ? "DI"
                                  : order.jenisPesanan === "Take away"
                                  ? "TA"
                                  : order.jenisPesanan === "Prasmanan"
                                  ? "PR"
                                  : "OT"}
                              </div>
                            </div>

                            {/* Main Information */}
                            <div className="flex-grow">
                              <div className="flex items-center flex-wrap gap-2 mb-2">
                                <h3 className="text-lg font-semibold text-gray-900">
                                  {order.namaPelanggan}
                                </h3>
                                <div
                                  className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium border ${statusColor.bg} ${statusColor.text} ${statusColor.border}`}
                                >
                                  <div
                                    className={`w-1.5 h-1.5 rounded-full ${statusColor.dot}`}
                                  ></div>
                                  {order.statusPembayaran
                                    .charAt(0)
                                    .toUpperCase() +
                                    order.statusPembayaran.slice(1)}
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 text-xs text-gray-600 mb-3">
                                <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-md border border-gray-100">
                                  <span className="text-gray-500 font-medium">
                                    ID:
                                  </span>
                                  <span className="font-semibold text-gray-900">
                                    {order.idPesanan}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-md border border-gray-100">
                                  <span className="text-gray-500 font-medium">
                                    Jenis:
                                  </span>
                                  <span className="font-semibold text-gray-900">
                                    {order.jenisPesanan}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-md border border-gray-100">
                                  <span className="text-gray-500 font-medium">
                                    Tanggal:
                                  </span>
                                  <span className="font-semibold text-gray-900">
                                    {formatDate(order.tanggalKehadiran)}{" "}
                                    {formatTime(order.tanggalKehadiran)}
                                  </span>
                                </div>
                              </div>

                              {/* Additional information based on order type */}
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 text-xs text-gray-600">
                                {order.jenisPesanan === "Dine in" && (
                                  <div className="flex items-center gap-2 bg-blue-50 p-2 rounded-md border border-blue-200">
                                    <span className="text-blue-600 font-medium">
                                      Meja:
                                    </span>
                                    <span className="font-semibold text-blue-800">
                                      {order.noMeja || "-"}
                                    </span>
                                  </div>
                                )}
                                {order.jenisPesanan === "Prasmanan" && (
                                  <>
                                    <div className="flex items-center gap-2 bg-purple-50 p-2 rounded-md border border-purple-200">
                                      <span className="text-purple-600 font-medium">
                                        Kehadiran:
                                      </span>
                                      <span className="font-semibold text-purple-800">
                                        {order.tanggalKehadiran
                                          ? formatDate(order.tanggalKehadiran)
                                          : "-"}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2 bg-green-50 p-2 rounded-md border border-green-200">
                                      <span className="text-green-600 font-medium">
                                        Telepon:
                                      </span>
                                      <span className="font-semibold text-green-800">
                                        {order.nomorTelepon || "-"}
                                      </span>
                                    </div>
                                  </>
                                )}
                                <div className="flex items-center gap-2 bg-emerald-50 p-2 rounded-md border border-emerald-200">
                                  <span className="text-emerald-600 font-medium">
                                    Total:
                                  </span>
                                  <span className="font-semibold text-emerald-800 text-sm">
                                    {formatRupiah(order.totalBayar || 0)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Actions Section */}
                        <div className="lg:col-span-1 bg-gray-50 p-4 flex flex-col justify-center border-t lg:border-t-0 lg:border-l border-gray-200">
                          {isPrasmanan ? (
                            <div className="space-y-2">
                              {/* Payment Receipt Button */}
                              <button
                                onClick={() =>
                                  canViewPayment && handleViewReceipt(order)
                                }
                                disabled={!canViewPayment}
                                className={`w-full py-2 px-3 rounded-md transition-all duration-200 flex items-center justify-center gap-2 text-xs font-medium border ${
                                  canViewPayment
                                    ? "bg-blue-600 hover:bg-blue-700 text-white border-blue-600 hover:border-blue-700 shadow-sm"
                                    : "bg-gray-300 text-gray-500 cursor-not-allowed border-gray-300"
                                }`}
                              >
                                {canViewPayment ? (
                                  <FaReceipt size={12} />
                                ) : (
                                  <Lock size={12} />
                                )}
                                Struk DP
                              </button>

                              {/* Settlement Receipt Button */}
                              <button
                                onClick={() =>
                                  canViewSettlement &&
                                  handleViewSettlement(order)
                                }
                                disabled={!canViewSettlement}
                                className={`w-full py-2 px-3 rounded-md transition-all duration-200 flex items-center justify-center gap-2 text-xs font-medium border ${
                                  canViewSettlement
                                    ? "bg-green-600 hover:bg-green-700 text-white border-green-600 hover:border-green-700 shadow-sm"
                                    : "bg-gray-300 text-gray-500 cursor-not-allowed border-gray-300"
                                }`}
                              >
                                {canViewSettlement ? (
                                  <FaFileInvoiceDollar size={12} />
                                ) : (
                                  <Lock size={12} />
                                )}
                                Struk Pelunasan
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() =>
                                canViewPayment && handleViewReceipt(order)
                              }
                              disabled={!canViewPayment}
                              className={`w-full py-2.5 px-4 rounded-md transition-all duration-200 flex items-center justify-center gap-2 text-xs font-medium border ${
                                canViewPayment
                                  ? "bg-blue-600 hover:bg-blue-700 text-white border-blue-600 hover:border-blue-700 shadow-sm"
                                  : "bg-gray-300 text-gray-500 cursor-not-allowed border-gray-300"
                              }`}
                            >
                              {canViewPayment ? (
                                <Eye size={14} />
                              ) : (
                                <Lock size={14} />
                              )}
                              {canViewPayment
                                ? "Lihat Struk"
                                : "Menunggu Pembayaran"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="bg-white p-12 rounded-lg border border-gray-200 flex flex-col items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center mb-4 border border-gray-200">
                    <Search size={24} className="text-gray-400" />
                  </div>
                  <p className="text-lg font-medium text-gray-900 mb-1">
                    Tidak ada pesanan yang ditemukan
                  </p>
                  <p className="text-center text-sm text-gray-500 max-w-md">
                    Cobalah untuk menyesuaikan pencarian atau kriteria filter
                    Anda untuk menemukan pesanan yang diinginkan
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Components - unchanged */}
      {showStrukModal && selectedTransaksi && (
        <ModalStrukPembayaran
          isOpen={showStrukModal}
          onClose={() => {
            setShowStrukModal(false);
            setSelectedTransaksi(null);
          }}
          idPesanan={selectedTransaksi.idPesanan}
          orderDetails={selectedTransaksi}
          dataPembayaran={selectedTransaksi.dataPembayaran}
        />
      )}

      {showPelunasanModal && selectedTransaksi && (
        <ModalStrukPelunasan
          isOpen={showPelunasanModal}
          onClose={() => {
            setShowPelunasanModal(false);
            setSelectedTransaksi(null);
          }}
          idPesanan={selectedTransaksi.idPesanan}
          orderDetails={selectedTransaksi}
          dataPembayaran={selectedTransaksi.dataPembayaran}
        />
      )}
    </div>
  );
}
