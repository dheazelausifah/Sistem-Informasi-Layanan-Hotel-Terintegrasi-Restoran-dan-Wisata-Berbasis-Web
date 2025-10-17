import React, { useEffect, useState } from "react";
import { HiSearch, HiOutlineMenuAlt2 } from "react-icons/hi";
import { FiRefreshCw, FiClock, FiCalendar, FiInfo } from "react-icons/fi";
import {
  MdTableRestaurant,
  MdRestaurantMenu,
  MdDeliveryDining,
  MdPayment,
  MdOutlineInfo,
  MdOutlinePerson,
  MdHotel,
} from "react-icons/md";
import { BiDish } from "react-icons/bi";
import SidebarRestoPelayan from "../sidebarResto/SidebarPelayanResto";
import NavbarPelayan from "../navbarResto/NavbarPelayan";
import { useNavigate } from "react-router-dom";
const RiwayatPesananPelayan = () => {
  const [pesananData, setPesananData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [jenisFilter, setJenisFilter] = useState("Semua");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate(); // ✅ Deklarasikan navigate di dalam komponen
  // ✅ Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/login/resto");
    } else {
      setLoading(false); // lanjut render kalau token ada
    }
  }, [navigate]);

  useEffect(() => {
    fetchPesanan();
  }, []);

  const fetchPesanan = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/pelayan/daftar/pesanan/diantar`
      );
      const result = await response.json();

      console.log("API Response:", result); // Debug log

      if (result.status && Array.isArray(result.data)) {
        setPesananData(result.data);
      } else if (Array.isArray(result)) {
        // Fallback jika response langsung array
        setPesananData(result);
      } else {
        console.error("Unexpected response format:", result);
        setPesananData([]);
        setError("Format response tidak sesuai");
      }
    } catch (error) {
      console.error("Error fetching pesanan:", error);
      setPesananData([]);
      setError("Gagal mengambil data pesanan");
    } finally {
      setLoading(false);
    }
  };

  // Pastikan pesananData adalah array sebelum filtering
  const filteredData = Array.isArray(pesananData)
    ? pesananData
        .filter((pesanan) => {
          const searchLower = searchTerm.toLowerCase();
          return (
            (pesanan.idPesanan || "")
              .toString()
              .toLowerCase()
              .includes(searchLower) ||
            (pesanan.namaPelanggan || "").toLowerCase().includes(searchLower)
          );
        })
        .filter((pesanan) => {
          if (!selectedDate) return true;
          const pesananDate = new Date(pesanan.tanggalPesan);
          const selected = new Date(selectedDate);
          return pesananDate.toDateString() === selected.toDateString();
        })
        .filter((pesanan) => {
          if (jenisFilter === "Semua") return true;
          return (
            pesanan.jenisPesanan?.toLowerCase() === jenisFilter.toLowerCase()
          );
        })
    : [];

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setSearchTerm("");
    setSelectedDate("");
    setJenisFilter("Semua");

    await fetchPesanan();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  // Function to get status color
  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "berjalan":
        return "bg-blue-100 text-blue-800";
      case "selesai":
        return "bg-green-100 text-green-800";
      case "dibatalkan":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  // Function to get jenis pesanan color
  const getJenisPesananColor = (jenis) => {
    switch (jenis?.toLowerCase()) {
      case "dine in":
        return "bg-blue-100 text-blue-800";
      case "take away":
        return "bg-purple-100 text-purple-800";
      case "prasmanan":
        return "bg-orange-100 text-orange-800";
      case "layanan wisata (take away)":
        return "bg-cyan-100 text-cyan-800";
      case "layanan wisata (dine in)":
        return "bg-teal-100 text-teal-800";
      case "layanan hotel (room service)":
        return "bg-emerald-100 text-emerald-800";
      case "layanan hotel (dine in)":
        return "bg-pink-100 text-pink-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  // Function to get jenis pesanan icon
  const getJenisPesananIcon = (jenis) => {
    switch (jenis?.toLowerCase()) {
      case "dine in":
      case "layanan wisata (dine in)":
      case "layanan hotel (dine in)":
        return <MdTableRestaurant className="mr-1" />;
      case "take away":
      case "layanan wisata (take away)":
      case "layanan hotel (room service)":
        return <MdDeliveryDining className="mr-1" />;
      case "prasmanan":
        return <BiDish className="mr-1" />;
      default:
        return <FiInfo className="mr-1" />;
    }
  };

  // Function to format time
  const formatTime = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Function to format date
  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Check if pesanan is room service
  const isRoomService = (jenisPesanan) => {
    return jenisPesanan?.toLowerCase().includes("layanan hotel");
  };

  const sortedFilteredData = filteredData.sort(
    (a, b) => new Date(a.tanggalPesan) - new Date(b.tanggalPesan)
  );

  if (loading) {
    return (
      <div className="flex h-screen bg-gray-50">
        <SidebarRestoPelayan />
        <div className="flex flex-col flex-1 h-full">
          <div className="flex-shrink-0">
            <NavbarPelayan />
          </div>
          <div className="flex h-full items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
              <p className="text-gray-600">Memuat data pesanan...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <SidebarRestoPelayan />

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 h-full">
        {/* Header - Fixed at top */}
        <div className="flex-shrink-0">
          <NavbarPelayan />
        </div>

        {/* Content Container */}
        <div className="flex flex-col flex-1 p-4 min-h-0">
          {/* Fixed Header Content - Alerts and Filters */}
          <div className="flex-shrink-0 space-y-4">
            {/* Error Alert */}
            {error && (
              <div className="bg-red-50 border border-red-300 p-4 rounded-lg shadow-sm">
                <div className="flex items-center space-x-3">
                  <div className="flex-shrink-0">
                    <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center">
                      <svg
                        className="h-6 w-6 text-red-500"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    </div>
                  </div>
                  <div>
                    <p className="text-red-700 font-semibold text-base">
                      Error
                    </p>
                    <p className="text-gray-600 text-sm">{error}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Info Alert */}
            <div className="bg-green-50 border border-green-300 p-4 rounded-lg shadow-sm">
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0">
                  <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center">
                    <svg
                      className="h-6 w-6 text-green-500"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13 16h-1v-4h-1m1-4h.01M12 18h.01M2 12a10 10 0 1020 0 10 10 0 00-20 0z"
                      />
                    </svg>
                  </div>
                </div>
                <div>
                  <p className="text-green-700 font-semibold text-base">
                    Informasi Data
                  </p>
                  <p className="text-gray-600 text-sm">
                    Terdapat{" "}
                    <span className="font-bold text-green-700">
                      {sortedFilteredData.length}
                    </span>{" "}
                    data riwayat pesanan.
                  </p>
                </div>
              </div>
            </div>

            {/* FILTERS */}
            <div className="bg-white py-3 px-3 rounded-lg border border-gray-200 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center md:space-x-4 space-y-4 md:space-y-0">
                {/* Search Input */}
                <div className="relative flex-grow">
                  <HiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Cari ID Pesanan atau Nama Pelanggan..."
                    className="pl-10 pr-4 py-2 border rounded-lg w-full focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>

                {/* Date Filter */}
                <div className="relative w-full md:w-48">
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="pl-4 pr-4 py-2 border rounded-lg w-full focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400"
                  />
                </div>

                {/* Jenis Filter */}
                <div className="relative w-full md:w-48">
                  <select
                    value={jenisFilter}
                    onChange={(e) => setJenisFilter(e.target.value)}
                    className="pl-4 pr-10 py-2 border rounded-lg w-full focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400 appearance-none"
                  >
                    <option value="Semua">Semua Jenis</option>
                    <option value="dine in">Dine In</option>
                    <option value="take away">Take Away</option>
                    <option value="prasmanan">Prasmanan</option>
                    <option value="layanan wisata (take away)">
                      Layanan Wisata (Take Away)
                    </option>
                    <option value="layanan wisata (dine in)">
                      Layanan Wisata (Dine In)
                    </option>
                    <option value="layanan hotel (room service)">
                      Layanan Hotel (Room Service)
                    </option>
                    <option value="layanan hotel (dine in)">
                      Layanan Hotel (Dine In)
                    </option>
                  </select>
                  <HiOutlineMenuAlt2 className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5 pointer-events-none" />
                </div>

                {/* Refresh Button */}
                <button
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                  title="Reset Filter"
                  className={`flex items-center justify-center p-2 rounded-lg text-white ${
                    isRefreshing
                      ? "bg-gray-400 cursor-not-allowed"
                      : "bg-green-500 hover:bg-green-600"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <FiRefreshCw
                      size={18}
                      className={isRefreshing ? "animate-spin" : ""}
                    />
                    Reset
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Scrollable Content Area - Card Grid */}
          <div className="flex-1 mt-4 overflow-y-auto border border-gray-200 rounded-lg">
            <div className="p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sortedFilteredData.length > 0 ? (
                  sortedFilteredData.map((pesanan, index) => (
                    <div
                      key={pesanan.idPesanan}
                      className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow duration-300 flex flex-col h-full max-h-[600px]"
                    >
                      {/* Petugas Alert */}
                      {pesanan.namaPetugas && pesanan.namaPetugas !== "-" && (
                        <div className="bg-emerald-100 text-emerald-800 text-sm font-medium px-4 py-2 border-b border-emerald-200 flex items-center">
                          <MdOutlinePerson className="mr-2 text-lg" />
                          Pelayan: {pesanan.namaPetugas}
                        </div>
                      )}

                      {/* Card Header */}
                      <div className="bg-green-50 p-4 border-b border-gray-200 flex-shrink-0">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-semibold text-gray-800 flex items-center">
                            <div className="bg-blue-500 text-white rounded-full w-8 h-8 flex items-center justify-center mr-2 text-sm font-bold shadow-sm">
                              {index + 1}
                            </div>
                            <span className="truncate">
                              {pesanan.namaPelanggan || "-"}
                            </span>
                          </h3>

                          {pesanan.noMeja && pesanan.noMeja !== "-" && (
                            <div className="flex items-center px-2 py-1 bg-amber-100 text-amber-800 rounded-lg text-sm font-medium">
                              <MdTableRestaurant className="mr-1" />
                              <span>{pesanan.noMeja}</span>
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div className="flex items-center text-gray-600 px-2 py-1">
                            <FiCalendar className="mr-1 text-blue-500" />
                            <span>{formatDate(pesanan.tanggalPesan)}</span>
                          </div>
                          <div className="flex items-center justify-end text-gray-600 px-2 py-1">
                            <FiClock className="mr-1 text-blue-500" />
                            <span>{formatTime(pesanan.tanggalKehadiran)}</span>
                          </div>

                          <div className="col-span-2 flex justify-between items-center mt-1">
                            <span
                              className={`flex items-center px-3 py-1.5 rounded-full text-xs font-medium ${getJenisPesananColor(
                                pesanan.jenisPesanan
                              )}`}
                            >
                              {getJenisPesananIcon(pesanan.jenisPesanan)}
                              {pesanan.jenisPesanan}
                            </span>

                            <span
                              className={`inline-block px-3 py-1.5 text-xs rounded-full ${getStatusColor(
                                pesanan.statusPembayaran
                              )} flex items-center`}
                            >
                              <MdPayment className="mr-1" />
                              {pesanan.statusPembayaran}
                            </span>
                          </div>
                        </div>

                        {/* Room Service Information */}
                        {isRoomService(pesanan.jenisPesanan) && (
                          <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                            <div className="flex items-center mb-2">
                              <MdHotel className="mr-2 text-emerald-600" />
                              <span className="text-sm font-medium text-emerald-800">
                                Informasi Kamar
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-sm">
                              <div>
                                <span className="text-gray-600">
                                  Tipe Kamar:
                                </span>
                                <div className="font-medium text-emerald-800">
                                  {pesanan.namaTypeKamar || "-"}
                                </div>
                              </div>
                              <div>
                                <span className="text-gray-600">
                                  No. Kamar:
                                </span>
                                <div className="font-medium text-emerald-800">
                                  {pesanan.nomorKamar || "-"}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Card Body - Menu Details - Scrollable */}
                      <div className="p-4 flex-1 overflow-hidden flex flex-col">
                        <h4 className="text-sm font-medium flex items-center mb-2 text-gray-700 flex-shrink-0">
                          <MdRestaurantMenu className="mr-1" /> Detail Pesanan
                        </h4>

                        <div
                          className="space-y-2 overflow-y-auto flex-1 pr-2"
                          style={{ maxHeight: "200px" }}
                        >
                          {pesanan.detailMenu &&
                          pesanan.detailMenu.length > 0 ? (
                            pesanan.detailMenu.map((item, index) => (
                              <div
                                key={index}
                                className="p-2 border border-gray-100 rounded-md bg-gray-50"
                              >
                                <div className="flex justify-between">
                                  <span className="font-medium text-gray-800">
                                    {item.namaMenu || "-"}
                                  </span>
                                  <span className="font-medium">
                                    x{item.jumlahItemPesan || 0}
                                  </span>
                                </div>
                                <div className="flex justify-between text-sm text-gray-600 mt-1">
                                  <span>
                                    Rp{" "}
                                    {Number(
                                      item.hargaPermenu || 0
                                    ).toLocaleString("id-ID")}
                                  </span>
                                  <span className="font-medium text-gray-700">
                                    Rp{" "}
                                    {Number(
                                      item.subtotalBayar || 0
                                    ).toLocaleString("id-ID")}
                                  </span>
                                </div>
                                <div className="mt-1 flex justify-between items-center">
                                  {/* Catatan di kiri */}
                                  <div className="text-xs italic text-gray-500 flex-1">
                                    {item.catatanPesanan &&
                                    item.catatanPesanan !== "-"
                                      ? `Catatan: ${item.catatanPesanan}`
                                      : ""}
                                  </div>

                                  {/* Status di kanan */}
                                  <div className="ml-4">
                                    {item.statusMakanan &&
                                    item.statusMakanan !== "-" ? (
                                      <span
                                        className={`text-xs px-2 py-1 rounded-full ${
                                          item.statusMakanan?.toLowerCase() ===
                                          "menunggu"
                                            ? "bg-yellow-100 text-yellow-800"
                                            : item.statusMakanan?.toLowerCase() ===
                                              "siap"
                                            ? "bg-green-100 text-green-800"
                                            : "bg-blue-100 text-blue-800"
                                        }`}
                                      >
                                        {item.statusMakanan}
                                      </span>
                                    ) : (
                                      <div className="w-16" /> // Placeholder biar posisi tetap
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="text-center py-2 text-gray-500 text-sm">
                              Detail menu tidak tersedia
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Card Footer */}
                      <div className="bg-gray-50 p-4 border-t border-gray-200 flex-shrink-0">
                        <div className="flex justify-between items-center mb-2">
                          <div>
                            <span className="text-xs text-gray-500">
                              Total Qty:
                            </span>
                            <span className="ml-1 font-medium">
                              {pesanan.qty || 0}
                            </span>
                          </div>
                          <div>
                            <span className="text-xs text-gray-500">
                              Total:
                            </span>
                            <span className="ml-1 font-semibold text-gray-800">
                              Rp{" "}
                              {Number(pesanan.total || 0).toLocaleString(
                                "id-ID"
                              )}
                            </span>
                          </div>
                        </div>
                        <div className="mt-2 px-4 py-2 rounded-md text-sm font-medium flex items-center justify-center bg-green-100 text-green-800 border border-green-300">
                          <MdOutlineInfo className="mr-2 text-lg" />
                          <span>
                            Status pesanan sudah:{" "}
                            {pesanan.statusPesananResto || "diantar"}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="col-span-full">
                    <div className="bg-white rounded-lg border border-gray-200 p-8 flex flex-col items-center justify-center text-center">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-16 w-16 text-gray-400 mb-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1}
                          d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M12 16V8m-4.154-.69A6 6 0 0110 6h4a6 6 0 014.154 1.31L12 12l-4.154-4.69z"
                        />
                      </svg>
                      <p className="text-xl font-medium text-gray-700 mb-1">
                        Tidak ada data pesanan tersedia.
                      </p>
                      <p className="text-gray-500">
                        Silakan periksa filter atau coba refresh data.
                      </p>
                      <button
                        onClick={handleRefresh}
                        className="mt-4 px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 transition-colors duration-300 flex items-center"
                      >
                        <FiRefreshCw className="mr-2" />
                        Refresh Data
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RiwayatPesananPelayan;
