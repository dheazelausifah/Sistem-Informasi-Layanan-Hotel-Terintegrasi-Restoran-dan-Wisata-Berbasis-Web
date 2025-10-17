import React, { useState, useEffect, useCallback } from "react";
import SidebarKasirResto from "../sidebarResto/SidebarKasirResto";
import NavbarKasirResto from "../navbarResto/NavbarKasir";
import {
  Search,
  Calendar,
  Phone,
  User,
  Coffee,
  Eye,
  Filter,
  ChevronDown,
  ChevronUp,
  RefreshCw,
} from "lucide-react";
import { FaClipboardList, FaMoneyBillWave } from "react-icons/fa";
import { useNavigate } from "react-router-dom";

const RiwayatTransaksiKasir = () => {
  const [daftarTransaksi, setDaftarTransaksi] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [expandedRows, setExpandedRows] = useState(new Set());
  const navigate = useNavigate(); // ✅ Deklarasikan navigate di dalam komponen
  // ✅ Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/login/resto");
    } else {
      setLoading(false);
    }
  }, [navigate]);
  // Get today's date for initial filter
  const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  // Initial filter state - always use today's date
  const getInitialFilters = () => ({
    tanggalMulai: getTodayDate(),
    tanggalSelesai: getTodayDate(),
    statusPembayaran: "Semua",
    search: "",
    page: 1,
    limit: 20,
  });

  const [filters, setFilters] = useState(getInitialFilters());

  // Fetch data
  const fetchRiwayatTransaksi = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (key === "statusPembayaran") {
          params.append(key, value); // selalu kirim meskipun "Semua"
        } else if (value) {
          params.append(key, value);
        }
      });

      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/resto/riwayat/transaksi/kasir?${params}`
      );
      const data = await response.json();

      if (data.success) {
        setDaftarTransaksi(data.data);
      } else {
        setError("Gagal mengambil data transaksi");
      }
    } catch (err) {
      setError("Terjadi kesalahan saat mengambil data");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchRiwayatTransaksi();
  }, [fetchRiwayatTransaksi]);

  // Handle filter changes
  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: 1,
    }));
  };

  // Handle refresh - reset filters to today's date and refetch
  const handleRefresh = () => {
    const todayFilters = getInitialFilters();
    setFilters(todayFilters);
    // Clear expanded rows on refresh
    setExpandedRows(new Set());
    // The useEffect will trigger fetchRiwayatTransaksi when filters change
  };

  // Toggle row expansion
  const toggleRowExpansion = (id) => {
    setExpandedRows((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Get status badge color
  const getStatusBadgeColor = (status) => {
    switch (status?.toLowerCase()) {
      case "selesai":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "berjalan":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "dibatalkan":
        return "bg-red-50 text-red-700 border-red-200";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  // Get payment type badge color
  const getPaymentTypeBadgeColor = (type) => {
    switch (type?.toLowerCase()) {
      case "dp":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "penuh":
        return "bg-green-50 text-green-700 border-green-200";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <SidebarKasirResto />
      <div className="flex flex-col flex-1 overflow-hidden">
        <NavbarKasirResto />
        <div className="flex-1 overflow-auto p-4 md:p-6">
          {/* Filters Card */}
          <div className="bg-white rounded-2xl shadow border border-gray-200 p-4 md:p-6 mb-6">
            {/* Header */}
            <div className="flex items-center gap-2 mb-6">
              <Filter className="w-5 h-5 text-blue-600" />
              <h2 className="text-lg font-semibold text-gray-800">
                Filter Transaksi
              </h2>
            </div>

            {/* Filter Fields + Refresh Button */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4 mb-4">
              {/* Search */}
              <div className="relative col-span-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Cari berdasarkan ID atau nama pelanggan"
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  value={filters.search}
                  onChange={(e) => handleFilterChange("search", e.target.value)}
                />
              </div>

              {/* Start Date */}
              <div className="relative col-span-1">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="date"
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  value={filters.tanggalMulai}
                  onChange={(e) =>
                    handleFilterChange("tanggalMulai", e.target.value)
                  }
                />
              </div>

              {/* End Date */}
              <div className="relative col-span-1">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="date"
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  value={filters.tanggalSelesai}
                  onChange={(e) =>
                    handleFilterChange("tanggalSelesai", e.target.value)
                  }
                />
              </div>

              {/* Status Pembayaran */}
              <div className="col-span-1">
                <select
                  className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  value={filters.statusPembayaran}
                  onChange={(e) =>
                    handleFilterChange("statusPembayaran", e.target.value)
                  }
                >
                  <option value="Semua">Semua Status</option>
                  <option value="selesai">Selesai</option>
                  <option value="berjalan">Berjalan</option>
                  <option value="dibatalkan">Dibatalkan</option>
                </select>
              </div>

              {/* Refresh Button */}
              <div className="col-span-1 flex items-center">
                <button
                  onClick={handleRefresh}
                  disabled={loading}
                  className="flex items-center gap-2 w-full justify-center px-1 py-2.5 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  title="Reset filter ke hari ini dan muat ulang data"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
                  />
                  Refresh
                </button>
              </div>
            </div>

            {/* Info jumlah hasil */}
            <div>
              <p className="text-sm text-gray-500">
                Menampilkan{" "}
                <span className="font-medium text-gray-700">
                  {daftarTransaksi.length}
                </span>{" "}
                hasil pesanan
                {filters.tanggalMulai === filters.tanggalSelesai ? (
                  <span className="ml-2">
                    • Tanggal:{" "}
                    {new Date(filters.tanggalMulai).toLocaleDateString("id-ID")}
                  </span>
                ) : (
                  <span className="ml-2">
                    • Periode:{" "}
                    {new Date(filters.tanggalMulai).toLocaleDateString("id-ID")}{" "}
                    -{" "}
                    {new Date(filters.tanggalSelesai).toLocaleDateString(
                      "id-ID"
                    )}
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Main Content */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            {/* Table Header */}
            <div className="px-4 md:px-6 py-4 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <FaClipboardList className="w-4 h-4 text-blue-600" />
                <h3 className="text-base font-medium text-gray-800">
                  Daftar Transaksi
                </h3>
              </div>
            </div>

            {/* Loading State */}
            {loading && (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                <span className="ml-3 text-gray-600 text-sm">
                  Memuat data...
                </span>
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="p-6 text-center">
                <div className="text-red-600 mb-2 text-sm">{error}</div>
                <button
                  onClick={fetchRiwayatTransaksi}
                  className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Coba Lagi
                </button>
              </div>
            )}

            {/* Table Content - Responsive */}
            {!loading && !error && (
              <div className="overflow-x-auto">
                {/* Desktop Table */}
                <div className="hidden md:block">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          No
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          ID Pesanan
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Pelanggan
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Jenis
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Total
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {daftarTransaksi.map((transaksi) => (
                        <React.Fragment key={transaksi.idPesanan}>
                          {/* Main Row */}
                          <tr className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                              {transaksi.no}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-800">
                                {transaksi.idPesanan}
                              </div>
                              <div className="text-xs text-gray-500">
                                {formatDate(transaksi.tanggalPesan)}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <User className="w-4 h-4 text-gray-400 mr-2" />
                                <div>
                                  <div className="text-sm text-gray-800">
                                    {transaksi.namaPelanggan}
                                  </div>
                                  <div className="text-xs text-gray-500 flex items-center">
                                    <Phone className="w-3 h-3 mr-1" />
                                    {transaksi.nomorTelepon}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-800">
                                {transaksi.jenisPesanan}
                              </div>
                              <div className="text-xs text-gray-500">
                                {transaksi.noMeja}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-800">
                                {formatCurrency(transaksi.totalBayar)}
                              </div>
                              <div className="text-xs text-gray-500">
                                {transaksi.totalItem} item
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span
                                className={`inline-flex px-2 py-1 text-xs font-medium rounded-full border ${getStatusBadgeColor(
                                  transaksi.statusPembayaran
                                )}`}
                              >
                                {transaksi.statusPembayaran}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              <button
                                onClick={() =>
                                  toggleRowExpansion(transaksi.idPesanan)
                                }
                                className="flex items-center gap-2 px-3 py-1.5 text-xs bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors"
                              >
                                <Eye className="w-3 h-3" />
                                Detail
                                {expandedRows.has(transaksi.idPesanan) ? (
                                  <ChevronUp className="w-3 h-3" />
                                ) : (
                                  <ChevronDown className="w-3 h-3" />
                                )}
                              </button>
                            </td>
                          </tr>

                          {/* Expanded Row */}
                          {expandedRows.has(transaksi.idPesanan) && (
                            <tr>
                              <td colSpan="7" className="px-6 py-4 bg-gray-50">
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                  {/* Menu Details */}
                                  <div className="bg-white rounded-lg p-4 border border-gray-200">
                                    <h4 className="flex items-center gap-2 text-base font-medium text-gray-800 mb-3">
                                      <Coffee className="w-4 h-4 text-orange-600" />
                                      Detail Menu
                                    </h4>
                                    <div className="space-y-3">
                                      {transaksi.detailMenu.map(
                                        (menu, index) => (
                                          <div
                                            key={index}
                                            className="flex justify-between items-start p-3 bg-gray-50 rounded-lg"
                                          >
                                            <div className="flex-1">
                                              <div className="font-medium text-gray-800 text-sm">
                                                {menu.namaMenu}
                                              </div>
                                              <div className="text-xs text-gray-500">
                                                Kategori: {menu.kategoriMenu}
                                              </div>
                                              <div className="text-xs text-gray-500">
                                                Jumlah: {menu.jumlahItemPesan}x
                                              </div>
                                              {menu.catatanPesanan !== "-" && (
                                                <div className="text-xs text-blue-600 mt-1">
                                                  Catatan: {menu.catatanPesanan}
                                                </div>
                                              )}
                                            </div>
                                            <div className="text-right">
                                              <div className="font-medium text-gray-800 text-sm">
                                                {formatCurrency(
                                                  menu.subtotalBayar
                                                )}
                                              </div>
                                              <div className="text-xs text-gray-500">
                                                {formatCurrency(
                                                  menu.hargaPermenu
                                                )}
                                                /item
                                              </div>
                                            </div>
                                          </div>
                                        )
                                      )}
                                    </div>
                                  </div>

                                  {/* Payment Details */}
                                  <div className="bg-white rounded-lg p-4 border border-gray-200">
                                    <h4 className="flex items-center gap-2 text-base font-medium text-gray-800 mb-3">
                                      <FaMoneyBillWave className="w-4 h-4 text-green-600" />
                                      Detail Pembayaran
                                    </h4>
                                    <div className="space-y-3">
                                      <div className="grid grid-cols-2 gap-4 p-3 bg-gray-50 rounded-lg">
                                        <div>
                                          <div className="text-xs text-gray-500">
                                            ID Pembayaran
                                          </div>
                                          <div className="font-medium text-sm">
                                            {transaksi.idPembayaran}
                                          </div>
                                        </div>
                                        <div>
                                          <div className="text-xs text-gray-500">
                                            Tanggal Bayar
                                          </div>
                                          <div className="font-medium text-sm">
                                            {transaksi.tanggalPembayaran
                                              ? formatDate(
                                                  transaksi.tanggalPembayaran
                                                )
                                              : "-"}
                                          </div>
                                        </div>
                                      </div>

                                      <div className="grid grid-cols-2 gap-4 p-3 bg-gray-50 rounded-lg">
                                        <div>
                                          <div className="text-xs text-gray-500">
                                            Jenis Pembayaran
                                          </div>
                                          <span
                                            className={`inline-flex px-2 py-1 text-xs font-medium rounded-full border ${getPaymentTypeBadgeColor(
                                              transaksi.jenisPembayaran
                                            )}`}
                                          >
                                            {transaksi.jenisPembayaran}
                                          </span>
                                        </div>
                                        <div>
                                          <div className="text-xs text-gray-500">
                                            Status Pembayaran
                                          </div>
                                          <span
                                            className={`inline-flex px-2 py-1 text-xs font-medium rounded-full border ${getStatusBadgeColor(
                                              transaksi.statusPembayaran
                                            )}`}
                                          >
                                            {transaksi.statusPembayaran}
                                          </span>
                                        </div>
                                      </div>

                                      <div className="space-y-2">
                                        <div className="text-sm font-medium text-gray-700">
                                          Metode Pembayaran:
                                        </div>
                                        {transaksi.detailPembayaran.map(
                                          (detail, index) => (
                                            <div
                                              key={index}
                                              className="flex justify-between items-center p-2 bg-green-50 rounded-lg border border-green-200"
                                            >
                                              <span className="text-sm text-gray-700">
                                                {detail.metodePembayaran}
                                              </span>
                                              <span className="font-medium text-green-700 text-sm">
                                                {formatCurrency(
                                                  detail.nominalBayar
                                                )}
                                              </span>
                                            </div>
                                          )
                                        )}
                                      </div>

                                      <div className="pt-3 border-t border-gray-200">
                                        <div className="flex justify-between items-center">
                                          <span className="text-base font-medium text-gray-800">
                                            Total Pembayaran
                                          </span>
                                          <span className="text-base font-semibold text-green-600">
                                            {formatCurrency(
                                              transaksi.totalBayar
                                            )}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden">
                  {daftarTransaksi.map((transaksi) => (
                    <div
                      key={transaksi.idPesanan}
                      className="border-b border-gray-200 last:border-b-0"
                    >
                      {/* Mobile Card */}
                      <div className="p-4">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <div className="text-sm font-medium text-gray-800">
                              {transaksi.idPesanan}
                            </div>
                            <div className="text-xs text-gray-500">
                              {formatDate(transaksi.tanggalPesan)}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-medium text-gray-800">
                              {formatCurrency(transaksi.totalBayar)}
                            </div>
                            <div className="text-xs text-gray-500">
                              {transaksi.totalItem} item
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center mb-3">
                          <User className="w-4 h-4 text-gray-400 mr-2" />
                          <div className="flex-1">
                            <div className="text-sm text-gray-800">
                              {transaksi.namaPelanggan}
                            </div>
                            <div className="text-xs text-gray-500">
                              {transaksi.jenisPesanan} • {transaksi.noMeja}
                            </div>
                          </div>
                        </div>

                        <div className="flex justify-between items-center">
                          <div className="flex gap-1">
                            <span
                              className={`inline-flex px-2 py-1 text-xs font-medium rounded-full border ${getStatusBadgeColor(
                                transaksi.statusPembayaran
                              )}`}
                            >
                              {transaksi.statusPembayaran}
                            </span>
                          </div>
                          <button
                            onClick={() =>
                              toggleRowExpansion(transaksi.idPesanan)
                            }
                            className="flex items-center gap-1 px-2 py-1 text-xs bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors"
                          >
                            <Eye className="w-3 h-3" />
                            Detail
                            {expandedRows.has(transaksi.idPesanan) ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Mobile Expanded */}
                      {expandedRows.has(transaksi.idPesanan) && (
                        <div className="p-4 bg-gray-50 border-t border-gray-200">
                          <div className="space-y-4">
                            {/* Menu Details Mobile */}
                            <div className="bg-white rounded-lg p-3 border border-gray-200">
                              <h4 className="flex items-center gap-2 text-sm font-medium text-gray-800 mb-2">
                                <Coffee className="w-4 h-4 text-orange-600" />
                                Detail Menu
                              </h4>
                              <div className="space-y-2">
                                {transaksi.detailMenu.map((menu, index) => (
                                  <div
                                    key={index}
                                    className="p-2 bg-gray-50 rounded-lg"
                                  >
                                    <div className="flex justify-between items-start">
                                      <div className="flex-1">
                                        <div className="text-sm font-medium text-gray-800">
                                          {menu.namaMenu}
                                        </div>
                                        <div className="text-xs text-gray-500">
                                          {menu.kategoriMenu} •{" "}
                                          {menu.jumlahItemPesan}x
                                        </div>
                                        {menu.catatanPesanan !== "-" && (
                                          <div className="text-xs text-blue-600 mt-1">
                                            {menu.catatanPesanan}
                                          </div>
                                        )}
                                      </div>
                                      <div className="text-right">
                                        <div className="text-sm font-medium text-gray-800">
                                          {formatCurrency(menu.subtotalBayar)}
                                        </div>
                                        <div className="text-xs text-gray-500">
                                          {formatCurrency(menu.hargaPermenu)}
                                          /item
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Payment Details Mobile */}
                            <div className="bg-white rounded-lg p-3 border border-gray-200">
                              <h4 className="flex items-center gap-2 text-sm font-medium text-gray-800 mb-2">
                                <FaMoneyBillWave className="w-4 h-4 text-green-600" />
                                Detail Pembayaran
                              </h4>
                              <div className="space-y-2">
                                <div className="grid grid-cols-2 gap-2 text-xs">
                                  <div>
                                    <span className="text-gray-500">ID: </span>
                                    <span className="text-gray-800">
                                      {transaksi.idPembayaran}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-gray-500">
                                      Jenis:{" "}
                                    </span>
                                    <span
                                      className={`inline-flex px-1 py-0.5 text-xs font-medium rounded border ${getPaymentTypeBadgeColor(
                                        transaksi.jenisPembayaran
                                      )}`}
                                    >
                                      {transaksi.jenisPembayaran}
                                    </span>
                                  </div>
                                </div>
                                {transaksi.detailPembayaran.map(
                                  (detail, index) => (
                                    <div
                                      key={index}
                                      className="flex justify-between items-center p-2 bg-green-50 rounded-lg"
                                    >
                                      <span className="text-xs text-gray-700">
                                        {detail.metodePembayaran}
                                      </span>
                                      <span className="text-xs font-medium text-green-700">
                                        {formatCurrency(detail.nominalBayar)}
                                      </span>
                                    </div>
                                  )
                                )}
                                <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                                  <span className="text-sm font-medium text-gray-800">
                                    Total
                                  </span>
                                  <span className="text-sm font-semibold text-green-600">
                                    {formatCurrency(transaksi.totalBayar)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Empty State */}
                {daftarTransaksi.length === 0 && !loading && (
                  <div className="text-center py-12">
                    <FaClipboardList className="w-8 h-8 text-gray-400 mx-auto mb-3" />
                    <h3 className="text-base font-medium text-gray-800 mb-1">
                      Tidak ada transaksi
                    </h3>
                    <p className="text-gray-500 text-sm">
                      Belum ada transaksi yang sesuai dengan filter yang
                      dipilih.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RiwayatTransaksiKasir;
