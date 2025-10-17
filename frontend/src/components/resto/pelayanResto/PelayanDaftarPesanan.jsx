import React, { useEffect, useState, useRef } from "react";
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
import { IoNotificationsOutline } from "react-icons/io5";
import { IoCheckmarkDoneCircle } from "react-icons/io5";
import SidebarRestoPelayan from "../sidebarResto/SidebarPelayanResto";
import NavbarPelayan from "../navbarResto/NavbarPelayan";
import NotificationModal from "./modals/NotifikasiPesananSiap";
import { toast, ToastContainer } from "react-toastify";
import { useNavigate } from "react-router-dom";
import "react-toastify/dist/ReactToastify.css";

// PERBAIKAN: Buat variabel global untuk memastikan SSE hanya diinisialisasi satu kali
// Ini memastikan koneksi SSE tetap aktif di seluruh aplikasi meskipun navigasi berubah
let globalEventSource = null;
let globalNotifications = [];
let globalUnreadCount = 0;

// PERBAIKAN: Buat objek untuk menyimpan fungsi callback notifikasi
// yang akan digunakan untuk menampilkan modal dari komponen lain
const notificationCallbacks = {
  onNewNotification: null,
  showModal: null,
};

const PelayanDaftarPesanan = () => {
  const [pesananData, setPesananData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  const [selectedDate, setSelectedDate] = useState("");
  const [jenisFilter, setJenisFilter] = useState("Semua");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(false); // State untuk loading saat konfirmasi

  // State untuk notifikasi
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const navigate = useNavigate(); // ✅ Deklarasikan navigate di dalam komponen
  // ✅ Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/login/resto");
    } else {
      setIsLoading(false); // lanjut render kalau token ada
    }
  }, [navigate]);
  // Ref untuk menyimpan audio
  const audioRef = useRef(null);

  // PERBAIKAN: Inisialisasi audio saat komponen dimuat
  useEffect(() => {
    // Inisialisasi audio setelah komponen di-mount
    audioRef.current = new Audio("/pesananSiap.mp3");

    // PERBAIKAN: Daftarkan fungsi callback untuk menampilkan modal
    notificationCallbacks.showModal = () => {
      setShowNotificationModal(true);
    };

    // PERBAIKAN: Daftarkan fungsi callback untuk memperbarui notifikasi
    notificationCallbacks.onNewNotification = (newNotif) => {
      // Update state lokal
      setNotifications((prev) => [newNotif, ...prev]);
      setUnreadCount((prev) => prev + 1);
    };

    return () => {
      // Hapus callback saat komponen di-unmount, tapi jangan tutup SSE
      notificationCallbacks.showModal = null;
      notificationCallbacks.onNewNotification = null;
    };
  }, []);

  // PERBAIKAN: Efek terpisah untuk mengambil notifikasi dari localStorage
  useEffect(() => {
    fetchPesanan();

    // Load stored notifications from localStorage
    const storedNotifications = localStorage.getItem("pelayanNotifications");
    if (storedNotifications) {
      const parsedNotifications = JSON.parse(storedNotifications);
      setNotifications(parsedNotifications);
      globalNotifications = parsedNotifications;

      // Count unread notifications
      const unreadNotifications = parsedNotifications.filter(
        (notif) => !notif.read
      ).length;
      setUnreadCount(unreadNotifications);
      globalUnreadCount = unreadNotifications;
    }

    // PERBAIKAN: Setup SSE connection jika belum ada
    if (!globalEventSource) {
      setupSSEConnection();
    }
  }, []);

  // PERBAIKAN: Setup SSE Connection untuk notifikasi global di seluruh aplikasi
  const setupSSEConnection = () => {
    // Tutup koneksi yang ada jika diperlukan
    if (globalEventSource && globalEventSource.readyState !== 2) {
      globalEventSource.close();
    }

    console.log("Membuat koneksi SSE baru untuk pelayan");

    // Buat koneksi SSE baru dan simpan dalam variabel global
    const eventSource = new EventSource(
      `${process.env.REACT_APP_API_URL}/stream/pesanan/siap`
    );
    globalEventSource = eventSource;

    // Tangani pesan dari server
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log("SSE message received:", data);

        // PERBAIKAN: Cek role pengguna dari data (opsional jika server mengirim info role)
        // Ini untuk memastikan notifikasi hanya untuk peran pelayan, bukan kasir
        if (data.role && data.role !== "pelayan") {
          console.log("Mengabaikan notifikasi bukan untuk pelayan");
          return;
        }

        // Handle notifikasi "Komplit"
        if (data.status && data.status.toLowerCase() === "komplit") {
          processGlobalNotification(data);
        }

        // Refresh data pesanan jika komponen ini aktif
        fetchPesanan();
      } catch (error) {
        console.error("Error parsing SSE message:", error);
      }
    };

    // Handle koneksi error
    eventSource.onerror = (error) => {
      console.error("SSE connection error:", error);
      // Coba sambung ulang setelah 5 detik
      setTimeout(() => {
        if (globalEventSource.readyState === 2) {
          // Closed
          setupSSEConnection();
        }
      }, 5000);
    };
  };

  // PERBAIKAN: Fungsi untuk memproses notifikasi secara global
  const processGlobalNotification = (data) => {
    console.log("Memproses notifikasi global:", data);

    // Buat ID unik untuk notifikasi
    const notificationId = Date.now().toString();

    // Buat objek notifikasi
    const newNotification = {
      id: notificationId,
      idPesanan: data.idPesananResto || data.idPesanan || "",
      status: data.status || "komplit",
      message: "Pesanan telah siap untuk diantar",
      timestamp: new Date().toISOString(),
      read: false,
      // Tambahkan data yang sebelumnya tidak disimpan
      namaPelanggan: data.namaPelanggan || "Pelanggan",
      jenisPesanan: data.jenisPesanan || "Dine-in",
      nomorMeja: data.nomorMeja || null,
    };

    console.log("Objek notifikasi dibuat:", newNotification);

    // Simpan ke penyimpanan global
    globalNotifications = [newNotification, ...globalNotifications];
    globalUnreadCount++;

    // Simpan ke localStorage
    localStorage.setItem(
      "pelayanNotifications",
      JSON.stringify(globalNotifications)
    );

    // PERBAIKAN: Mainkan suara notification bahkan jika komponen tidak aktif
    playNotificationSound();

    // PERBAIKAN: Perbarui state komponen jika aktif
    if (notificationCallbacks.onNewNotification) {
      notificationCallbacks.onNewNotification(newNotification);
    }

    // PERBAIKAN: Tampilkan modal notifikasi bahkan jika komponen tidak aktif
    if (notificationCallbacks.showModal) {
      notificationCallbacks.showModal();
    }

    // Tampilkan notifikasi desktop jika didukung
    showDesktopNotification(newNotification);
  };

  // PERBAIKAN: Fungsi terpisah untuk memutar suara notifikasi
  const playNotificationSound = () => {
    // Buat objek audio baru untuk setiap pemutaran (menghindari masalah pemutaran berulang)
    const sound = new Audio("/pesananSiap.mp3");
    sound.play().catch((err) => {
      console.warn("Gagal memutar suara:", err);
    });
  };

  // PERBAIKAN: Fungsi untuk menampilkan notifikasi desktop
  const showDesktopNotification = (notification) => {
    if ("Notification" in window) {
      if (Notification.permission === "granted") {
        new Notification("Pesanan Siap Diantar", {
          body: `Pesanan dengan ID ${notification.idPesanan} telah siap dan dapat diantar ke pelanggan.`,
          icon: "/favicon.ico",
        });
      } else if (Notification.permission !== "denied") {
        Notification.requestPermission().then((permission) => {
          if (permission === "granted") {
            new Notification("Pesanan Siap Diantar", {
              body: `Pesanan dengan ID ${notification.idPesanan} telah siap dan dapat diantar ke pelanggan.`,
              icon: "/favicon.ico",
            });
          }
        });
      }
    }
  };

  // Fetch order data
  const fetchPesanan = async () => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/pelayan/daftar/pesanan`
      );
      const data = await response.json();
      setPesananData(data);
    } catch (error) {
      console.error("Error fetching pesanan:", error);
    }
  };

  // Handler untuk konfirmasi bahwa pesanan telah diantar
  const handleKonfirmasiDiantar = async (idPesanan) => {
    try {
      setIsLoading(true);
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/pelayan/konfirmasi/antar/${idPesanan}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Gagal mengubah status pesanan");
      }

      toast.success("Yeah! Pesanan Berhasil Diantar", {
        position: "top-right",
        autoClose: 3000,
        hideProgressBar: false,
        pauseOnHover: true,
      });

      // PERBAIKAN: Hapus notifikasi terkait dari variable global
      globalNotifications = globalNotifications.filter(
        (notif) => notif.idPesanan !== idPesanan
      );
      localStorage.setItem(
        "pelayanNotifications",
        JSON.stringify(globalNotifications)
      );

      // Update state lokal
      setNotifications(globalNotifications);

      // Update unread count globak dan lokal
      const relatedUnreadNotifs = notifications.filter(
        (n) => !n.read && n.idPesanan === idPesanan
      ).length;
      globalUnreadCount = Math.max(0, globalUnreadCount - relatedUnreadNotifs);
      setUnreadCount(globalUnreadCount);

      // Refresh data pesanan
      await fetchPesanan();
    } catch (error) {
      console.error("Error konfirmasi pesanan diantar:", error);
      toast.error(`❌ Gagal mengonfirmasi pesanan: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  // Mark notification as read - UPDATED
  const markNotificationAsRead = (notificationId) => {
    // PERBAIKAN: Update status baca di penyimpanan global
    globalNotifications = globalNotifications.map((notif) =>
      notif.id === notificationId ? { ...notif, read: true } : notif
    );

    // Simpan ke localStorage
    localStorage.setItem(
      "pelayanNotifications",
      JSON.stringify(globalNotifications)
    );

    // Update state lokal
    setNotifications(globalNotifications);

    // Update jumlah notifikasi belum dibaca
    const unreadCount = globalNotifications.filter((n) => !n.read).length;
    globalUnreadCount = unreadCount;
    setUnreadCount(unreadCount);
  };

  // Go to specific order and highlight it
  const goToPesanan = (idPesanan) => {
    console.log("Navigating to pesanan:", idPesanan);

    // Find the element by ID and scroll to it
    const element = document.getElementById(`pesanan-${idPesanan}`);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "center" });

      // Highlight the element temporarily
      element.classList.add(
        "border-2",
        "border-blue-500",
        "ring-2",
        "ring-blue-300"
      );
      setTimeout(() => {
        element.classList.remove(
          "border-2",
          "border-blue-500",
          "ring-2",
          "ring-blue-300"
        );
      }, 3000);
      fetchPesanan();
    }
  };

  // Filter data to show relevant orders
  const filteredData = pesananData
    .filter((pesanan) => {
      // Only show orders with status "menunggu", "sedang dibuat", or "Komplit"
      // Exclude orders with status "diantar" or any other status
      return ["menunggu", "sedang dibuat", "komplit"].includes(
        pesanan.statusPesananResto.toLowerCase()
      );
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
      case "layanan wisata (dine in)":
        return "bg-blue-100 text-blue-800";
      case "take away":
      case "layanan wisata (take away)":
        return "bg-purple-100 text-purple-800";
      case "prasmanan":
        return "bg-orange-100 text-orange-800";
      case "layanan hotel (room service)":
        return "bg-emerald-100 text-emerald-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  // Function to get jenis pesanan icon
  const getJenisPesananIcon = (jenis) => {
    switch (jenis.toLowerCase()) {
      case "dine in":
      case "layanan wisata (dine in)":
        return <MdTableRestaurant className="mr-1" />;
      case "take away":
      case "layanan wisata (take away)":
        return <MdDeliveryDining className="mr-1" />;
      case "prasmanan":
        return <BiDish className="mr-1" />;
      case "layanan hotel (room service)":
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

  // Check if pesanan is ready to be delivered (status "Komplit" from kitchen)
  const isReadyForDelivery = (pesanan) => {
    return pesanan.statusPesananResto.toLowerCase() === "komplit";
  };

  // Check if pesanan is room service
  const isRoomService = (jenisPesanan) => {
    return jenisPesanan.toLowerCase() === "layanan hotel (room service)";
  };

  // Sort data by date
  const sortedFilteredData = filteredData.sort(
    (a, b) => new Date(a.tanggalPesan) - new Date(b.tanggalPesan)
  );

  // For debugging notifications
  console.log("Current notifications:", notifications);
  console.log("Modal visible:", showNotificationModal);

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Kelas Tailwind untuk efek highlight */}
      <div className="hidden">
        <div className="animate-pulse border-2 border-blue-500 ring-4 ring-blue-300"></div>
      </div>

      <SidebarRestoPelayan />

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 h-full">
        {/* Header - Fixed at top */}
        <div className="flex-shrink-0">
          <NavbarPelayan
            notificationCount={unreadCount}
            onNotificationClick={() => setShowNotificationModal(true)}
          />
        </div>

        <ToastContainer position="top-right" autoClose={3000} />

        {/* Content Container */}
        <div className="flex flex-col flex-1 p-4 min-h-0">
          {/* Fixed Header Content - Alert and Filters */}
          <div className="flex-shrink-0 space-y-4">
            {/* Alert */}
            <div className="bg-sky-50 border border-sky-300 p-4 rounded-lg shadow-sm">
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
                    data pesanan yang sedang berjalan.
                    {unreadCount > 0 && (
                      <span className="ml-2 text-green-600 font-semibold">
                        {unreadCount} pesanan siap untuk diantar!
                      </span>
                    )}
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
                    placeholder="Cari Nama Pelanggan..."
                    className="pl-10 pr-4 py-2 border rounded-lg w-full focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>

                {/* Jenis Filter */}
                <div className="relative w-full md:w-64">
                  <select
                    value={jenisFilter}
                    onChange={(e) => setJenisFilter(e.target.value)}
                    className="pl-4 pr-10 py-2 border rounded-lg w-full focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400 appearance-none"
                  >
                    <option value="Semua">Semua Jenis</option>
                    <option value="Dine in">Dine In</option>
                    <option value="Take away">Take Away</option>
                    <option value="Prasmanan">Prasmanan</option>
                    <option value="layanan wisata (Take away)">
                      Layanan Wisata (Take Away)
                    </option>
                    <option value="layanan wisata (Dine in)">
                      Layanan Wisata (Dine In)
                    </option>
                    <option value="layanan hotel (Room service)">
                      Layanan Hotel (Room Service)
                    </option>
                  </select>
                  <HiOutlineMenuAlt2 className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5 pointer-events-none" />
                </div>

                {/* Notification Button */}
                <button
                  onClick={() => setShowNotificationModal(true)}
                  title="Lihat Notifikasi"
                  className="flex items-center justify-center p-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white position-relative transition-all duration-200"
                >
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <IoNotificationsOutline
                        className={`h-5 w-5 ${
                          unreadCount > 0 ? "animate-pulse" : ""
                        }`}
                      />
                      {unreadCount > 0 && (
                        <span className="absolute -top-2 -right-2 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white transform translate-x-1/2 -translate-y-1/2 bg-red-600 rounded-full">
                          {unreadCount}
                        </span>
                      )}
                    </div>
                    Notifikasi
                  </div>
                </button>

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
          </div>

          {/* Scrollable Content Area - Card Grid */}
          <div className="flex-1 mt-4 overflow-y-auto border border-gray-200 rounded-lg">
            <div className="p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sortedFilteredData.length > 0 ? (
                  sortedFilteredData.map((pesanan, index) => (
                    <div
                      key={pesanan.idPesanan}
                      id={`pesanan-${pesanan.idPesanan}`}
                      className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow duration-300 flex flex-col h-full max-h-[600px] highlight-pesanan:animate-pulse highlight-pesanan:border-2 highlight-pesanan:border-blue-500 highlight-pesanan:ring-2 highlight-pesanan:ring-blue-300"
                    >
                      {/* Petugas Alert */}
                      {pesanan.namaPetugas && (
                        <div className="bg-indigo-100 text-indigo-800 text-sm font-medium px-4 py-2 border-b border-indigo-200 flex items-center">
                          <MdOutlinePerson className="mr-2 text-lg" />
                          Pelayan: {pesanan.namaPetugas}
                        </div>
                      )}

                      {/* Card Header */}
                      <div className="bg-blue-50 p-4 border-b border-gray-200 flex-shrink-0">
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
                          <div className="flex items-center text-gray-600  px-2 py-1 ">
                            <FiCalendar className="mr-1 text-blue-500" />
                            <span>{formatDate(pesanan.tanggalPesan)}</span>
                          </div>
                          <div className="flex items-center justify-end text-gray-600  px-2 py-1 ">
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

                      {/* Card Body - Menu Details - Now Scrollable */}
                      <div className="p-4 flex-1 overflow-hidden flex flex-col">
                        <h4 className="text-sm font-medium flex items-center mb-2 text-gray-700 flex-shrink-0">
                          <MdRestaurantMenu className="mr-1" /> Detail Pesanan
                        </h4>

                        <div
                          className="space-y-2 overflow-y-auto flex-1 pr-2"
                          style={{ maxHeight: "200px" }}
                        >
                          {pesanan.detailMenu &&
                            pesanan.detailMenu.map((item, index) => (
                              <div
                                key={index}
                                className="p-2 border border-gray-100 rounded-md bg-gray-50"
                              >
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
                                    {Number(item.hargaPermenu).toLocaleString(
                                      "id-ID"
                                    )}
                                  </span>
                                  <span className="font-medium text-gray-700">
                                    Rp{" "}
                                    {Number(item.subtotalBayar).toLocaleString(
                                      "id-ID"
                                    )}
                                  </span>
                                </div>
                                <div className="mt-1 flex justify-between items-center">
                                  {/* Catatan di kiri */}
                                  <div className="text-xs italic text-gray-500 flex-1">
                                    {item.catatanPesanan
                                      ? `Catatan: ${item.catatanPesanan}`
                                      : ""}
                                  </div>

                                  {/* Status di kanan */}
                                  <div className="ml-4">
                                    {item.statusMakanan ? (
                                      <span
                                        className={`text-xs px-2 py-1 rounded-full ${
                                          item.statusMakanan === "Menunggu"
                                            ? "bg-yellow-100 text-yellow-800"
                                            : item.statusMakanan === "Siap"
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
                            ))}
                        </div>

                        {(!pesanan.detailMenu ||
                          pesanan.detailMenu.length === 0) && (
                          <div className="text-center py-2 text-gray-500 text-sm">
                            Detail menu tidak tersedia
                          </div>
                        )}
                      </div>

                      {/* Card Footer */}
                      <div className="bg-gray-50 p-4 border-t border-gray-200 flex-shrink-0">
                        <div className="flex justify-between items-center mb-2">
                          <div>
                            <span className="text-xs text-gray-500">
                              Total Qty:
                            </span>
                            <span className="ml-1 font-medium">
                              {pesanan.qty}
                            </span>
                          </div>
                          <div>
                            <span className="text-xs text-gray-500">
                              Total:
                            </span>
                            <span className="ml-1 font-semibold text-gray-800">
                              Rp {Number(pesanan.total).toLocaleString("id-ID")}
                            </span>
                          </div>
                        </div>
                        <div
                          className={`mt-2 px-4 py-2 rounded-md text-sm font-medium flex items-center justify-center
                          ${
                            pesanan.statusPesananResto === "menunggu"
                              ? "bg-yellow-100 text-yellow-800"
                              : pesanan.statusPesananResto === "sedang dibuat"
                              ? "bg-blue-100 text-blue-800"
                              : pesanan.statusPesananResto === "komplit"
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          <MdOutlineInfo className="mr-2" />
                          Status Pesanan: {pesanan.statusPesananResto}
                        </div>

                        {/* Tombol Konfirmasi Pesanan Diantar - hanya tampil jika status "Komplit" */}
                        {isReadyForDelivery(pesanan) && (
                          <button
                            onClick={() =>
                              handleKonfirmasiDiantar(pesanan.idPesanan)
                            }
                            disabled={isLoading}
                            className={`mt-3 w-full flex items-center justify-center py-2.5 px-4 rounded-md
                              ${
                                isLoading
                                  ? "bg-gray-300 text-gray-600 cursor-not-allowed"
                                  : "bg-green-500 hover:bg-green-600 text-white font-medium"
                              } transition-colors duration-200`}
                          >
                            <IoCheckmarkDoneCircle className="mr-2 text-lg" />
                            {isLoading
                              ? "Memproses..."
                              : "Konfirmasi Pesanan Diantar"}
                          </button>
                        )}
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
                        className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors duration-300 flex items-center"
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

      {/* Notification Modal - Make sure this renders even with zero notifications */}
      {/* PERBAIKAN: Modal akan selalu di-render di komponen ini */}
      <NotificationModal
        isOpen={showNotificationModal}
        onClose={() => {
          setShowNotificationModal(false);
          console.log("Modal closed");
        }}
        notifications={notifications || []}
        markAsRead={markNotificationAsRead}
        goToPesanan={goToPesanan}
      />
    </div>
  );
};

// PERBAIKAN: Tambahkan fungsi statis untuk mendapatkan notifikasi dan membuka modal dari file lain
// Ini memungkinkan komponen lain untuk mengakses notifikasi dan menampilkan modal
PelayanDaftarPesanan.getNotifications = () => globalNotifications;
PelayanDaftarPesanan.getUnreadCount = () => globalUnreadCount;
PelayanDaftarPesanan.showNotificationModal = () => {
  if (notificationCallbacks.showModal) {
    notificationCallbacks.showModal();
    return true;
  }
  return false;
};

// PERBAIKAN: Expor juga objek notifikasi global agar dapat diakses dari komponen lain
export {
  globalEventSource,
  globalNotifications,
  globalUnreadCount,
  notificationCallbacks,
};
export default PelayanDaftarPesanan;
