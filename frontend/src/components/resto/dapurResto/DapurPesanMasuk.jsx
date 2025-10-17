import React, { useEffect, useState } from "react";
import { HiSearch, HiOutlineMenuAlt2 } from "react-icons/hi";
import { PiInfo } from "react-icons/pi";
import {
  FaClipboardList,
  FaUtensils,
  FaCheckCircle,
  FaClock,
} from "react-icons/fa";
import { FiRefreshCw, FiClock, FiCalendar, FiInfo } from "react-icons/fi";
import {
  MdTableRestaurant,
  MdRestaurantMenu,
  MdDeliveryDining,
  MdPayment,
  MdOutlinePerson,
  MdRoomService,
  MdHotel,
} from "react-icons/md";
import { BiDish } from "react-icons/bi";
import SidebarOperatorDapur from "../sidebarResto/SidebarDapur";
import NavbarOperatorDapur from "../navbarResto/NavbarDapur";
import { useNavigate } from "react-router-dom";

const DapurPesananMasuk = () => {
  const [pesananData, setPesananData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [jenisFilter, setJenisFilter] = useState("Semua");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [updateSuccess, setUpdateSuccess] = useState(null);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [newOrderNotification, setNewOrderNotification] = useState(null);
  const [audioRef, setAudioRef] = useState(null);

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

  useEffect(() => {
      // Inisialisasi audio
      const audio = new Audio('/pesanMasukdapur.mp3'); // pastikan file audio ada di folder public
      audio.preload = 'auto';
      setAudioRef(audio);
  
      return () => {
        if (audio) {
          audio.pause();
          audio.currentTime = 0;
        }
      };
    }, []);
  
    useEffect(() => {
    let eventSource = null;
     const connectSSE = () => {
    try {
      eventSource = new EventSource(`${process.env.REACT_APP_API_URL}/stream/notifikasi/dapur/resto`);
      
      eventSource.addEventListener('message', (event) => {
        console.log('SSE Data received:', event.data);
        
        try {
          const notificationData = JSON.parse(event.data);
          console.log('Parsed notification:', notificationData);
          
          // Set data notifikasi ke state
          setNewOrderNotification(notificationData);
          
          // Tampilkan modal
          setShowNotificationModal(true);
          
          // Putar audio notifikasi
          if (audioRef) {
            audioRef.currentTime = 0; // Reset audio ke awal
            audioRef.play().catch(err => {
              console.log('Error playing audio:', err);
            });
          }
          
        } catch (parseError) {
          console.error('Error parsing SSE data:', parseError);
        }
      });

      eventSource.addEventListener('open', () => {
        console.log('SSE connection opened for dapur notifications');
      });

      eventSource.addEventListener('error', (error) => {
        console.error('SSE connection error:', error);
        
        // Reconnect after 3 seconds
        setTimeout(() => {
          if (eventSource.readyState === EventSource.CLOSED) {
            console.log('Attempting to reconnect SSE...');
            connectSSE();
          }
        }, 3000);
      });

    } catch (error) {
      console.error('Error creating SSE connection:', error);
    }
  };

  // Start SSE connection
  connectSSE();

  // Cleanup function
  return () => {
    if (eventSource) {
      eventSource.close();
      console.log('SSE connection closed');
    }
  };
}, [audioRef]); 

const handleAcceptNotification = () => {
  setShowNotificationModal(false);
  setNewOrderNotification(null);
  
  // Stop audio jika masih playing
  if (audioRef && !audioRef.paused) {
    audioRef.pause();
    audioRef.currentTime = 0;
  }
  
  // Refresh data pesanan untuk mendapatkan pesanan terbaru
  fetchPesanan();
};

const handleDismissNotification = () => {
  setShowNotificationModal(false);
  setNewOrderNotification(null);
  
  // Stop audio jika masih playing
  if (audioRef && !audioRef.paused) {
    audioRef.pause();
    audioRef.currentTime = 0;
  }
};

  const fetchPesanan = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/dapur/resto/pesanan/masuk`
      );
      const data = await response.json();

      if (data.status && data.data) {
        const formattedData = data.data.map((pesanan) => {
          // Proses data langsung di sini
          return {
            ...pesanan,
            formattedDate: new Date(
              pesanan.tanggalKehadiran || pesanan.tanggalPesan
            ).toLocaleDateString(),
            // Format atau tambah properti lain sesuai kebutuhan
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

  // Update status for a menu item
  const updateStatusMakanan = async (idDetailPesanan, newStatus, pesananId) => {
    try {
      // 1) Update item di backend
      const resp = await fetch(
        `${process.env.REACT_APP_API_URL}/dapur/resto/update/status/makanan/${idDetailPesanan}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ statusMakanan: newStatus }),
        }
      );

      if (!resp.ok) throw new Error(await resp.text());
      const data = await resp.json();
      if (!data.status) throw new Error("Backend gagal update item");

      // 2) Ambil pesanan & bangun updatedDetailMenu
      const pesanan = pesananData.find((p) => p.idPesanan === pesananId);
      const updatedDetailMenu = pesanan.detailMenu.map((item) =>
        item.idDetailPesanan === idDetailPesanan
          ? { ...item, statusMakanan: newStatus }
          : item
      );

      console.log(
        "[updateStatusMakanan] updatedDetailMenu:",
        updatedDetailMenu
      );

      // 3) Dapatkan status pesanan dari respons backend
      // Backend sudah menentukan status pesanan yang tepat
      const newOrderStatus = data.newStatusPesanan || "menunggu";

      // Deteksi kalau semua selesai, untuk UI saja
      const allSelesai = updatedDetailMenu.every(
        (item) => item.statusMakanan.toLowerCase() === "selesai"
      );
      const finalStatusPesanan = allSelesai
        ? "menunggu konfirmasi"
        : newOrderStatus;

      // 4) Update state frontend saja
      setPesananData((prev) =>
        prev.map((p) =>
          p.idPesanan === pesananId
            ? {
                ...p,
                detailMenu: updatedDetailMenu,
                statusPesananResto: finalStatusPesanan, // tampilkan status yang tepat di UI
              }
            : p
        )
      );

      setUpdateSuccess("Status makanan berhasil diperbarui!");
      setTimeout(() => setUpdateSuccess(null), 3000);

      return true;
    } catch (err) {
      console.error("Error updating status makanan:", err);
      setUpdateSuccess("Gagal memperbarui status makanan!");
      setTimeout(() => setUpdateSuccess(null), 3000);
      return false;
    }
  };

  // Fungsi untuk konfirmasi bahwa pesanan sudah komplit
  const confirmOrderComplete = async (idPesananResto) => {
    try {
      // Call API to update order status - perbaiki endpoint sesuai dengan controller
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/dapur/resto/update/status/pesanan/${idPesananResto}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          // Tidak perlu mengirim body karena status akan ditentukan di backend
        }
      );

      const result = await response.json();

      if (!result.status) {
        setUpdateSuccess(result.message || "Gagal mengonfirmasi pesanan");
        setTimeout(() => setUpdateSuccess(null), 3000);
        return false;
      }

      // Update local state - set status to "komplit"
      setPesananData((prevData) => {
        // Option 2: Keep the order but update its status
        return prevData.map((pesanan) =>
          pesanan.idPesanan === idPesananResto
            ? {
                ...pesanan,
                statusPesananResto: "komplit",
              }
            : pesanan
        );
      });

      setUpdateSuccess("Pesanan berhasil dikonfirmasi komplit!");
      setTimeout(() => setUpdateSuccess(null), 3000);
      return true;
    } catch (error) {
      console.error("Error confirming order:", error);
      setUpdateSuccess("Terjadi kesalahan saat mengonfirmasi pesanan");
      setTimeout(() => setUpdateSuccess(null), 3000);
      return false;
    }
  };

  // Check if all menu items in an order are ready
  const areAllMenuItemsReady = (detailMenu) => {
    if (!detailMenu || detailMenu.length === 0) return false;
    return detailMenu.every(
      (item) => item.statusMakanan.toLowerCase() === "selesai"
    );
  };

  // Filter logic
  const filteredData = pesananData
    .filter((pesanan) => {
      // Filter out completed orders
      return pesanan.statusPesananResto.toLowerCase() !== "komplit";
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
      // Gunakan tanggalKehadiran untuk filtering, fallback ke tanggalPesan
      const pesananDate = new Date(
        pesanan.tanggalKehadiran || pesanan.tanggalPesan
      );
      const selected = new Date(selectedDate);
      return pesananDate.toDateString() === selected.toDateString();
    })
    .filter((pesanan) => {
      if (jenisFilter === "Semua") return true;
      return pesanan.jenisPesanan === jenisFilter;
    });

  // Data sudah diurutkan dari backend berdasarkan tanggalKehadiran, tidak perlu sorting ulang
  const sortedFilteredData = filteredData;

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
    switch (jenis.toLowerCase()) {
      case "dine in":
        return "bg-blue-100 text-blue-800";
      case "take away":
        return "bg-purple-100 text-purple-800";
      case "prasmanan":
        return "bg-orange-100 text-orange-800";
      case "layanan hotel (room service)":
        return "bg-teal-100 text-teal-800";
      case "layanan hotel (dine in)":
        return "bg-cyan-100 text-cyan-800";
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
      case "dijadwalkan":
        return "bg-purple-100 text-purple-800 border-purple-300";
      case "menunggu konfirmasi":
        return "bg-indigo-100 text-indigo-800 border-indigo-300";
      case "komplit":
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
      case "layanan hotel (room service)":
        return <MdRoomService className="mr-1" />;
      case "layanan hotel (dine in)":
        return <MdHotel className="mr-1" />;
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

  // Function to handle status change for a menu item
  const handleStatusChange = async (idDetailPesanan, newStatus, pesananId) => {
    await updateStatusMakanan(idDetailPesanan, newStatus, pesananId);
  };

  // Perhitungan statistik dapur
  const totalPesanan = sortedFilteredData.length;

  const totalItemSedangDibuat = sortedFilteredData.reduce((total, pesanan) => {
    return (
      total +
      pesanan.detailMenu.filter((item) => item.statusMakanan === "di proses")
        .length
    );
  }, 0);

  const totalItemSelesai = sortedFilteredData.reduce((total, pesanan) => {
    return (
      total +
      pesanan.detailMenu.filter((item) => item.statusMakanan === "selesai")
        .length
    );
  }, 0);

  const totalItemMenunggu = sortedFilteredData.reduce((total, pesanan) => {
    return (
      total +
      pesanan.detailMenu.filter((item) => item.statusMakanan === "menunggu")
        .length
    );
  }, 0);

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <SidebarOperatorDapur />

      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Fixed Header */}
        <div className="w-full sticky top-0 z-10 bg-white shadow-sm">
          <NavbarOperatorDapur />
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Fixed Content: Info Dapur & Filters */}
          <div className="flex-shrink-0 p-4 bg-gray-50">
            {/* Success Alert */}
            {updateSuccess && (
              <div className="bg-green-50 border border-green-300 p-4 mb-4 rounded-lg shadow-sm">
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
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    </div>
                  </div>
                  <div>
                    <p className="text-green-700 font-semibold text-base">
                      {updateSuccess}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Info Dapur */}
            <div className="bg-white border border-gray-200 rounded-xl shadow mb-6">
              {/* Header */}
              <div className="bg-blue-50 rounded-t-xl px-4 py-2 flex items-center space-x-3">
                <div className="bg-blue-100 p-1 rounded-full">
                  <PiInfo className="text-blue-500 text-lg" />
                </div>
                <h2 className="text-gray-800 text-sm font-semibold">
                  Info Dapur
                </h2>
              </div>

              {/* Info grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-4 px-6 py-5 text-sm text-gray-700 ml-8 justify-end">
                <div className="flex items-center space-x-2">
                  <FaClipboardList className="text-blue-500" />
                  <span>
                    Pesanan:{" "}
                    <strong className="text-blue-600">{totalPesanan}</strong>
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <FaUtensils className="text-orange-500" />
                  <span>
                    Dibuat:{" "}
                    <strong className="text-orange-600">
                      {totalItemSedangDibuat}
                    </strong>
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <FaCheckCircle className="text-green-600" />
                  <span>
                    Selesai:{" "}
                    <strong className="text-green-600">
                      {totalItemSelesai}
                    </strong>
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <FaClock className="text-gray-600" />
                  <span>
                    Menunggu:{" "}
                    <strong className="text-gray-800">
                      {totalItemMenunggu}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* FILTERS */}
            <div className="bg-white py-3 px-3 rounded-lg border border-gray-200 shadow-sm">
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
                    <option value="layanan wisata (Dine in)">
                      Layanan Wista Dine In
                    </option>
                    <option value="layanan wisata (Take away)">
                      Layanan Wista Take Away
                    </option>
                    <option value="layanan hotel (Room service)">
                      Layanan Hotel Room Service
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
                      : "bg-blue-500 hover:bg-blue-600"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <FiRefreshCw
                      size={18}
                      className={isRefreshing ? "animate-spin" : ""}
                    />
                    Refresh
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Scrollable Content: Card Grid */}
          <div className="flex-1 overflow-y-auto px-4 pb-4">
            {/* Loading State */}
            {loading && (
              <div className="flex justify-center items-center py-8">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
              </div>
            )}

            {/* Card Grid */}
            <div className="grid grid-cols-1 gap-4">
              {!loading && sortedFilteredData.length > 0 ? (
                sortedFilteredData.map((pesanan, index) => (
                  <div key={pesanan.idPesanan}>
                    <div className="bg-white border border-gray-200 rounded-t-xl hover:shadow-md transition-shadow duration-300 flex flex-row h-auto">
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
                            <span>
                              {formatDate(
                                pesanan.tanggalKehadiran || pesanan.tanggalPesan
                              )}
                            </span>
                          </div>
                          <div className="flex items-center justify-end text-gray-600 px-2 py-1">
                            <FiClock className="mr-1 text-blue-500" />
                            <span>
                              {formatTime(
                                pesanan.tanggalKehadiran || pesanan.tanggalPesan
                              )}
                            </span>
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
                      <div className="w-2/3 p-4">
                        <h4 className="text-sm font-medium flex items-center mb-2 text-gray-700">
                          <MdRestaurantMenu className="mr-1" /> Detail Pesanan
                        </h4>

                        <div className="space-y-2 max-h-64 overflow-y-auto">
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

                                    {/* Tambahan deskripsi menu */}
                                    {item.deskripsiMenu && (
                                      <div className="text-xs text-gray-500 mt-1">
                                        {item.deskripsiMenu}
                                      </div>
                                    )}

                                    {item.catatanPesanan && (
                                      <div className="text-xs italic text-gray-500 mt-1">
                                        Catatan: {item.catatanPesanan}
                                      </div>
                                    )}
                                  </div>

                                  <div className="ml-2 flex-shrink-0">
                                    <select
                                      value={item.statusMakanan}
                                      onChange={(e) =>
                                        handleStatusChange(
                                          item.idDetailPesanan,
                                          e.target.value,
                                          pesanan.idPesanan
                                        )
                                      }
                                      className={`text-xs px-2 py-1 rounded-md border focus:outline-none focus:ring-1 focus:ring-gray-100 ${
                                        item.statusMakanan.toLowerCase() ===
                                        "menunggu"
                                          ? "bg-yellow-100 text-yellow-800 border-yellow-300"
                                          : item.statusMakanan.toLowerCase() ===
                                            "selesai"
                                          ? "bg-green-100 text-green-800 border-green-300"
                                          : item.statusMakanan.toLowerCase() ===
                                            "di proses"
                                          ? "bg-blue-100 text-blue-800 border-blue-300"
                                          : "bg-gray-100 text-gray-800 border-gray-300"
                                      }`}
                                    >
                                      <option value="menunggu">Menunggu</option>
                                      <option value="di proses">
                                        Di proses
                                      </option>
                                      <option value="selesai">Selesai</option>
                                    </select>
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
                        <span className="ml-1 font-medium">{pesanan.qty}</span>
                        <span className="ml-4 text-xs text-gray-500">
                          Total:
                        </span>
                        <span className="ml-1 font-semibold text-gray-800">
                          Rp {Number(pesanan.total).toLocaleString("id-ID")}
                        </span>
                      </div>

                      {/* Conditional rendering based on menu items status */}
                      {areAllMenuItemsReady(pesanan.detailMenu) &&
                      pesanan.statusPesananResto.toLowerCase() !== "komplit" ? (
                        <button
                          onClick={() =>
                            confirmOrderComplete(pesanan.idPesanan)
                          }
                          className="py-2 px-4 bg-green-500 hover:bg-green-600 text-white text-sm font-medium rounded-md flex items-center transition-colors"
                        >
                          <svg
                            className="w-4 h-4 mr-2"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M5 13l4 4L19 7"
                            ></path>
                          </svg>
                          Konfirmasi Pesanan Komplit
                        </button>
                      ) : (
                        <div
                          className={`px-3 py-2 rounded-md border ${getPesananStatusColor(
                            pesanan.statusPesananResto
                          )}`}
                        >
                          <div className="flex items-center gap-2 text-sm">
                            <span>Status: {pesanan.statusPesananResto}</span>
                          </div>
                        </div>
                      )}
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
      {/* Notification Modal */}
      {showNotificationModal && newOrderNotification && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-6 py-4 rounded-t-lg">
              <div className="flex items-center">
                <div className="bg-white bg-opacity-20 rounded-full p-2 mr-3">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-5 5v-5zM9 7H4l5-5v5z"/>
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Pesanan Baru Masuk!</h3>
                  <p className="text-blue-100 text-sm">Ada pesanan yang perlu segera diproses</p>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="px-6 py-4">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 text-sm">ID Pesanan:</span>
                  <span className="font-semibold text-gray-800">{newOrderNotification.idPesanan}</span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 text-sm">Nama Pelanggan:</span>
                  <span className="font-medium text-gray-800">{newOrderNotification.namaPelanggan}</span>
                </div>
                
                {newOrderNotification.noMeja && newOrderNotification.noMeja !== "-" && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600 text-sm">No. Meja:</span>
                    <span className="font-medium text-gray-800">{newOrderNotification.noMeja}</span>
                  </div>
                )}
                
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 text-sm">Jumlah Item:</span>
                  <span className="font-medium text-gray-800">{newOrderNotification.jumlahItem} item</span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 text-sm">Status:</span>
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                    {newOrderNotification.status}
                  </span>
                </div>
              </div>
              
              <div className="mt-4 p-3 bg-orange-50 rounded-lg border border-orange-200">
                <p className="text-orange-800 text-sm font-medium flex items-center">
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16c-.77.833.192 2.5 1.732 2.5z"/>
                  </svg>
                  {newOrderNotification.keterangan}
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="px-6 py-4 bg-gray-50 rounded-b-lg flex justify-end space-x-3">
              <button
                onClick={handleDismissNotification}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 font-medium text-sm transition-colors"
              >
                Tutup
              </button>
              <button
                onClick={handleAcceptNotification}
                className="px-6 py-2 bg-green-500 hover:bg-green-600 text-white font-medium text-sm rounded-lg transition-colors"
              >
                Konfirmasi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DapurPesananMasuk;
