import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Bell,
  CreditCard,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Plane,
  UtensilsCrossed,
  Hotel,
  ShoppingCart,
  ArrowLeft,
  Calendar,
  RefreshCw,
} from "lucide-react";
import SidebarPelanggan, {
  MobileMenuButton,
} from "../SidebarPelanggan/SidebarPelanggan";

const NotifikasiPelanggan = () => {
  const navigate = useNavigate();

  // Sidebar state
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [userName, setUserName] = useState("");
  const [cartCount, setCartCount] = useState(0);

  // Notifikasi state
  const [notifikasi, setNotifikasi] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("semua");
  const [showDetail, setShowDetail] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  // Sound notification states and refs
  const [previousCount, setPreviousCount] = useState(0);
  const notificationSound = useRef(null);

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

  // Play notification sound
  const playNotificationSound = () => {
    if (notificationSound.current) {
      // Reset the audio position to the beginning
      notificationSound.current.currentTime = 0;

      // Play the notification sound
      notificationSound.current.play().catch((e) => {
        console.error("Error playing notification sound:", e);
      });
    }
  };

  // Watch for changes in notification count to play sound
  useEffect(() => {
    // Only play sound if this isn't the first load and count has increased
    if (previousCount > 0 && notifikasi.length > previousCount) {
      playNotificationSound();
    }

    // Update previous count for next comparison
    setPreviousCount(notifikasi.length);
  }, [notifikasi.length]);

  // Check authentication and load user data
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginpelanggan");
      return;
    }

    try {
      // Get user data from sessionStorage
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

      // Mark notifications as read when this page is opened
      markNotificationsAsRead();
    } catch (error) {
      console.error("Error loading user data:", error);
    }
  }, [navigate]);

  // Fetch notifikasi from API
  useEffect(() => {
    const fetchNotifikasi = async () => {
      try {
        setLoading(true);
        setError(null);

        // Get user data from sessionStorage
        const userData = JSON.parse(sessionStorage.getItem("userData") || "{}");
        const idPelanggan = userData.idPelanggan;

        if (!idPelanggan) {
          throw new Error("ID Pelanggan tidak ditemukan");
        }

        // Fetch notifikasi using the correct endpoint
        const response = await axios.get(
          `${process.env.REACT_APP_API_URL}/notifikasipelanggan/${idPelanggan}`
        );

        if (response.status === 200) {
          if (response.data && response.data.success) {
            setNotifikasi(response.data.data);
          } else {
            setNotifikasi([]);
            console.warn("Unexpected data format received:", response.data);
          }
        } else {
          throw new Error(
            response.data?.message || "Gagal mengambil data notifikasi"
          );
        }
      } catch (error) {
        console.error("Error fetching notifikasi:", error);
        setError(
          error.message || "Terjadi kesalahan saat mengambil notifikasi"
        );
      } finally {
        setLoading(false);
      }
    };

    // Initial fetch
    fetchNotifikasi();

    // Set up polling for new notifications every 15 seconds
    const interval = setInterval(() => {
      fetchNotifikasi();
    }, 15000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  // Filter notifikasi berdasarkan type
  const filteredNotifikasi = notifikasi.filter((item) => {
    if (filter === "semua") return true;
    return item.type.toLowerCase() === filter.toLowerCase();
  });

  // Fungsi untuk mendapatkan icon berdasarkan tipe notifikasi
  const getIcon = (type, pesan) => {
    if (type === "Pembayaran") {
      return pesan.includes("berhasil") ? (
        <CheckCircle className="w-6 h-6 text-green-500" />
      ) : (
        <XCircle className="w-6 h-6 text-red-500" />
      );
    } else {
      // Peringatan - cek jenis layanan dari pesan
      if (pesan.includes("wisata")) {
        return <Plane className="w-6 h-6 text-blue-500" />;
      } else if (pesan.includes("restoran")) {
        return <UtensilsCrossed className="w-6 h-6 text-orange-500" />;
      } else if (pesan.includes("hotel")) {
        return <Hotel className="w-6 h-6 text-purple-500" />;
      }
      return <AlertTriangle className="w-6 h-6 text-yellow-500" />;
    }
  };

  // Fungsi untuk mendapatkan warna background berdasarkan tipe
  const getBgColor = (type, pesan) => {
    if (type === "Pembayaran") {
      return pesan.includes("berhasil")
        ? "bg-green-50 border-green-200 hover:bg-green-100"
        : "bg-red-50 border-red-200 hover:bg-red-100";
    } else {
      // Peringatan berdasarkan layanan
      if (pesan.includes("wisata"))
        return "bg-blue-50 border-blue-200 hover:bg-blue-100";
      if (pesan.includes("restoran"))
        return "bg-orange-50 border-orange-200 hover:bg-orange-100";
      if (pesan.includes("hotel"))
        return "bg-purple-50 border-purple-200 hover:bg-purple-100";
      return "bg-yellow-50 border-yellow-200 hover:bg-yellow-100";
    }
  };

  // Format tanggal
  const formatTanggal = (tanggal) => {
    return new Date(tanggal).toLocaleDateString("id-ID", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Handle refresh
  const handleRefresh = () => {
    window.location.reload();
  };

  // Mark notifications as read when page is opened
  const markNotificationsAsRead = () => {
    const userData = JSON.parse(sessionStorage.getItem("userData") || "{}");
    const idPelanggan = userData.idPelanggan;

    if (idPelanggan && notifikasi.length > 0) {
      // Create unique IDs for each notification
      const notifIds = notifikasi.map(
        (notif) => notif.id || `${notif.type}_${notif.tanggal}`
      );

      // Store read notifications in sessionStorage
      sessionStorage.setItem(
        `readNotifications_${idPelanggan}`,
        JSON.stringify(notifIds)
      );

      // Update unread count to 0
      setUnreadCount(0);

      // Update the global updateCartCount function to also handle notification count
      if (window.updateNotificationCount) {
        window.updateNotificationCount(0);
      }
    }
  };

  // Mark as read when component mounts and notifications are loaded
  useEffect(() => {
    if (notifikasi.length > 0) {
      markNotificationsAsRead();
    }
  }, [notifikasi]);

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
            <XCircle
              size={20}
              className="text-red-500 mr-2 flex-shrink-0 mt-0.5"
            />
            <div>
              <h3 className="font-medium mb-1">Terjadi Kesalahan:</h3>
              <p className="text-sm text-gray-700">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-3 bg-red-600 text-white text-sm py-1 px-3 rounded hover:bg-red-700 transition"
              >
                Coba Lagi
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <>
        {/* Filter */}
        <div className="bg-white rounded-xl shadow-lg p-4 mb-6">
          <div className="flex flex-wrap gap-3">
            {["semua", "pembayaran", "peringatan"].map((filterType) => (
              <button
                key={filterType}
                onClick={() => setFilter(filterType)}
                className={`px-4 py-2 rounded-full font-medium transition-all duration-300 transform hover:scale-105 ${
                  filter === filterType
                    ? "bg-blue-500 text-white shadow-lg"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {filterType.charAt(0).toUpperCase() + filterType.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Notifikasi List */}
        <div className="space-y-4">
          {filteredNotifikasi.length === 0 ? (
            <div className="bg-white rounded-xl shadow-lg p-8 text-center">
              <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-600 mb-2">
                Tidak ada notifikasi
              </h3>
              <p className="text-gray-500">
                {filter === "semua"
                  ? "Belum ada notifikasi untuk ditampilkan"
                  : `Tidak ada notifikasi ${filter}`}
              </p>
            </div>
          ) : (
            filteredNotifikasi.map((item, index) => (
              <div
                key={index}
                className={`bg-white rounded-xl border-2 p-4 transform transition-all duration-300 hover:scale-102 hover:shadow-xl cursor-pointer ${getBgColor(
                  item.type,
                  item.pesan
                )}`}
                onClick={() =>
                  setShowDetail(showDetail === index ? null : index)
                }
              >
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0 p-2 rounded-full bg-white shadow-sm">
                    {getIcon(item.type, item.pesan)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-gray-800 mb-1">
                          {item.type}
                        </h3>
                        <p className="text-gray-600 text-sm leading-relaxed">
                          {item.pesan}
                        </p>
                      </div>
                      <span className="text-xs text-gray-500 whitespace-nowrap ml-4">
                        {formatTanggal(item.tanggal)
                          .split(" ")
                          .slice(-2)
                          .join(" ")}
                      </span>
                    </div>

                    {/* Detail expandable */}
                    {showDetail === index && (
                      <div className="mt-3 pt-3 border-t border-gray-200 animate-fade-in">
                        <div className="text-sm text-gray-600">
                          <strong>Waktu:</strong> {formatTanggal(item.tanggal)}
                        </div>
                        <div className="text-sm text-gray-600 mt-1">
                          <strong>Kategori:</strong> {item.type}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </>
    );
  };

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      {/* Audio element for notification sound */}
      <audio ref={notificationSound} src="/notifplg.mp3" preload="auto" />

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
                className="relative cursor-pointer group"
                onClick={playNotificationSound}
              >
                <div className="p-2 bg-blue-50 rounded-full transition-all duration-300 group-hover:bg-blue-100">
                  <Bell
                    size={20}
                    className="text-gray-700 transition-transform duration-300 group-hover:rotate-12"
                  />
                </div>
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center transform transition-transform duration-300 group-hover:scale-125">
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
        <div className="flex-1 overflow-auto bg-gradient-to-br from-blue-50 via-white to-purple-50">
          <div className="container mx-auto px-4 py-6">
            {/* Page Header */}
            <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <Bell className="w-8 h-8 text-blue-600" />
                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-ping"></div>
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold text-gray-800">
                      Notifikasi
                    </h1>
                    <p className="text-gray-600">
                      Pantau aktivitas dan peringatan Anda
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <div className="text-sm text-gray-500">
                      Total Notifikasi
                    </div>
                    <div className="text-2xl font-bold text-blue-600 animate-bounce">
                      {notifikasi.length}
                    </div>
                  </div>
                  <div className="text-right ml-4">
                    <div className="text-sm text-gray-500">Belum Dibaca</div>
                    <div className="text-2xl font-bold text-red-600">
                      {unreadCount}
                    </div>
                  </div>
                  <button
                    onClick={handleRefresh}
                    className="bg-blue-500 hover:bg-blue-600 text-white rounded-full p-3 shadow-lg transform transition-all duration-300 hover:scale-110"
                  >
                    <RefreshCw className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>

            <MainContent />
          </div>
        </div>
      </div>

      {/* Add animation keyframes to global styles */}
      <style jsx global>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        .animate-fade-in {
          animation: fadeIn 0.3s ease-out;
        }

        .hover:scale-102:hover {
          transform: scale(1.02);
        }

        .animate-bounce {
          animation: bounce 1s infinite;
        }

        @keyframes bounce {
          0%,
          100% {
            transform: translateY(-10%);
            animation-timing-function: cubic-bezier(0.8, 0, 1, 1);
          }
          50% {
            transform: translateY(0);
            animation-timing-function: cubic-bezier(0, 0, 0.2, 1);
          }
        }
      `}</style>
    </div>
  );
};

export default NotifikasiPelanggan;
