import React, { useEffect, useState } from "react";
import { HiSearch, HiOutlineMenuAlt2 } from "react-icons/hi";
import { FiRefreshCw, FiClock, FiCalendar, FiInfo } from "react-icons/fi";
import {
  MdTableRestaurant,
  MdRestaurantMenu,
  MdDeliveryDining,
  MdPayment,
  MdOutlinePerson,
} from "react-icons/md";
import { BiDish } from "react-icons/bi";
import SidebarOperatorDapur from "../sidebarResto/SidebarDapur";
import NavbarOperatorDapur from "../navbarResto/NavbarDapur";
import { useNavigate } from "react-router-dom";
const RiwayatPesananDapur = () => {
  const [pesananData, setPesananData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [jenisFilter, setJenisFilter] = useState("Semua");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);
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
    setLoading(true);
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/dapur/resto/pesanan/komplit`
      );
      const data = await response.json();

      if (data.status && data.data) {
        const formattedData = data.data.map((pesanan) => {
          return {
            ...pesanan,
            formattedDate: new Date(
              pesanan.tanggalKehadiran
            ).toLocaleDateString(),
          };
        });
        setPesananData(formattedData);
        console.log(
          "Updated pesananData (full):",
          JSON.stringify(formattedData, null, 2)
        );
      } else {
        console.error("Failed to fetch data:", data.message);
      }
    } catch (error) {
      console.error("Error fetching pesanan:", error);
    } finally {
      setLoading(false);
    }
  };

  // Filter logic - Only showing komplit orders
  const filteredData = pesananData
    .filter((pesanan) => {
      // Only show completed orders
      return pesanan.statusPesananResto.toLowerCase() === "diantar";
    })
    .filter((pesanan) => {
      const searchLower = searchTerm.toLowerCase();
      return (
        (pesanan.idPesanan || "").toLowerCase().includes(searchLower) ||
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
      return pesanan.jenisPesanan === jenisFilter;
    });

  const sortedFilteredData = filteredData.sort(
    (a, b) => new Date(b.tanggalPesan) - new Date(a.tanggalPesan)
  );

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
    switch (status.toLowerCase()) {
      case "pending":
        return "bg-yellow-100 text-yellow-800";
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
    switch (jenis.toLowerCase()) {
      case "dine in":
        return "bg-blue-100 text-blue-800";
      case "take away":
        return "bg-purple-100 text-purple-800";
      case "prasmanan":
        return "bg-orange-100 text-orange-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  // Function to get pesanan status color
  const getPesananStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case "menunggu":
        return "bg-yellow-100 text-yellow-800 border-yellow-300";
      case "sedang dibuat":
        return "bg-blue-100 text-blue-800 border-blue-300";
      case "menunggu konfirmasi":
        return "bg-indigo-100 text-indigo-800 border-indigo-300";
      case "diantar":
        return "bg-green-100 text-green-800 border-green-300";
      default:
        return "bg-gray-100 text-gray-800 border-gray-300";
    }
  };

  // Function to get jenis pesanan icon
  const getJenisPesananIcon = (jenis) => {
    switch (jenis.toLowerCase()) {
      case "dine in":
        return <MdTableRestaurant className="mr-1" />;
      case "take away":
        return <MdDeliveryDining className="mr-1" />;
      case "prasmanan":
        return <BiDish className="mr-1" />;
      default:
        return <FiInfo className="mr-1" />;
    }
  };

  // Function to format time
  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Function to format date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Get status label for menu item
  const getStatusLabel = (status) => {
    switch (status.toLowerCase()) {
      case "menunggu":
        return "bg-yellow-100 text-yellow-800 border-yellow-300";
      case "di proses":
        return "bg-blue-100 text-blue-800 border-blue-300";
      case "selesai":
        return "bg-green-100 text-green-800 border-green-300";
      default:
        return "bg-gray-100 text-gray-800 border-gray-300";
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <SidebarOperatorDapur />
      <div className="flex flex-col flex-1 overflow-hidden">
        <div className="w-full">
          <NavbarOperatorDapur />
        </div>
        <div className="flex h-full">
          <div className="w-full p-4">
            {/* Info Alert */}
            <div className="bg-sky-50 border border-sky-300 p-4 mb-4 rounded-lg shadow-sm">
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0">
                  <div className="h-10 w-10 rounded-full bg-sky-100 flex items-center justify-center">
                    <svg
                      className="h-6 w-6 text-sky-500"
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
                  <p className="text-sky-700 font-semibold text-base">
                    Informasi Data
                  </p>
                  <p className="text-gray-600 text-sm">
                    Terdapat{" "}
                    <span className="font-bold text-sky-700">
                      {sortedFilteredData.length}
                    </span>{" "}
                    data pesanan yang sudah komplit.
                  </p>
                </div>
              </div>
            </div>

            {/* FILTERS */}
            <div className="bg-white py-3 px-3 rounded-lg border border-gray-200 shadow-sm mb-2">
              <div className="flex flex-col md:flex-row md:items-center md:space-x-4 space-y-4 md:space-y-0 ">
                {/* Search Input */}
                <div className="relative flex-grow">
                  <HiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Cari Nama Pelanggan..."
                    className="pl-10 pr-4 py-2 border rounded-lg w-full focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>

                {/* Date Filter */}
                <div className="relative w-full md:w-48">
                  <input
                    type="date"
                    className="pl-4 pr-10 py-2 border rounded-lg w-full focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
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
                    <option value="Dine in">Dine In</option>
                    <option value="Take away">Take Away</option>
                    <option value="Prasmanan">Prasmanan</option>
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
                      : "bg-blue-500 hover:bg-blue-600"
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

            {/* Loading State */}
            {loading && (
              <div className="flex justify-center items-center py-8">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
              </div>
            )}

            {/* Card Grid */}
            <div className="mt-4 max-h-96 overflow-y-auto">
              <div className="grid grid-cols-1 gap-4">
                {!loading && sortedFilteredData.length > 0 ? (
                  sortedFilteredData.map((pesanan, index) => (
                    <div key={pesanan.idPesanan}>
                      <div className="bg-white border border-gray-200 shadow-lg hover:shadow-md transition-shadow duration-300 flex flex-row h-auto">
                        {/* Left Side - Header Info (Lebih Lebar) */}
                        <div className="flex flex-col w-1/3 p-4 border-r border-gray-200">
                          {pesanan.namaPetugas && (
                            <div className="bg-orange-100 text-orange-800 text-sm font-medium px-4 py-2 rounded-sm flex items-center mb-2">
                              <MdOutlinePerson className="mr-2 text-lg" />
                              Pelayan: {pesanan.namaPetugas}
                            </div>
                          )}
                          <div className="flex justify-between items-start mb-2">
                            {/* Kiri: Index + Nama Pelanggan */}
                            <div className="flex items-center">
                              <div className="bg-blue-500 text-white rounded-full w-8 h-8 flex items-center justify-center mr-2 text-sm font-bold shadow-sm">
                                {index + 1}
                              </div>
                              <span className="font-semibold text-gray-800 truncate">
                                {pesanan.namaPelanggan || "-"}
                              </span>
                            </div>

                            {/* Kanan: Nomor Meja */}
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
                              <span>{formatTime(pesanan.tanggalPesan)}</span>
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
                        </div>

                        {/* Right Side - Detail Menu (Lebih Sempit) */}
                        <div className="w-2/3 p-4 overflow-y-auto max-h-96">
                          <h4 className="text-sm font-medium flex items-center mb-2 text-gray-700">
                            <MdRestaurantMenu className="mr-1" /> Detail Pesanan
                          </h4>

                          <div className="space-y-2">
                            {pesanan.detailMenu &&
                            pesanan.detailMenu.length > 0 ? (
                              pesanan.detailMenu.map((item, index) => (
                                <div
                                  key={index}
                                  className="p-2 border border-gray-100 rounded-md bg-gray-50"
                                >
                                  <div className="flex justify-between items-start">
                                    <div className="flex-1 pr-2">
                                      <div className="flex justify-between">
                                        <span className="font-medium text-gray-800">
                                          {item.namaMenu}
                                        </span>
                                        <span className="font-medium">
                                          x{item.jumlahItemPesan}
                                        </span>
                                      </div>
                                      <div className="flex justify-between text-sm text-gray-600 mt-1">
                                        <span>
                                          Rp{" "}
                                          {Number(
                                            item.hargaPermenu
                                          ).toLocaleString("id-ID")}
                                        </span>
                                        <span className="font-medium text-gray-700">
                                          Rp{" "}
                                          {Number(
                                            item.subtotalBayar
                                          ).toLocaleString("id-ID")}
                                        </span>
                                      </div>
                                      {item.catatanPesanan && (
                                        <div className="text-xs italic text-gray-500 mt-1">
                                          Catatan: {item.catatanPesanan}
                                        </div>
                                      )}
                                    </div>

                                    <div className="ml-2 flex-shrink-0">
                                      <span
                                        className={`text-xs px-3 py-1.5 rounded-md border ${getStatusLabel(
                                          item.statusMakanan
                                        )}`}
                                      >
                                        {item.statusMakanan}
                                      </span>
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
                      </div>

                      {/* Footer - Total & Status Button */}
                      <div className="px-4 pb-4 pt-2 bg-white border border-t-0 rounded-b-lg flex justify-between items-center">
                        <div>
                          <span className="text-xs text-gray-500">
                            Total Qty:
                          </span>
                          <span className="ml-1 font-medium">
                            {pesanan.qty}
                          </span>
                          <span className="ml-4 text-xs text-gray-500">
                            Total:
                          </span>
                          <span className="ml-1 font-semibold text-gray-800">
                            Rp {Number(pesanan.total).toLocaleString("id-ID")}
                          </span>
                        </div>

                        <div
                          className={`px-3 py-2 rounded-md border ${getPesananStatusColor(
                            pesanan.statusPesananResto
                          )}`}
                        >
                          <div className="flex items-center gap-2 text-sm">
                            <span>Status: {pesanan.statusPesananResto}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="col-span-full text-center py-8 text-gray-500">
                    {loading
                      ? "Sedang memuat data..."
                      : "Tidak ada data pesanan yang ditemukan"}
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

export default RiwayatPesananDapur;
