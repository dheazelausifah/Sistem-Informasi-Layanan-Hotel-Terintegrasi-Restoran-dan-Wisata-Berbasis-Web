import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Search, ShoppingCart } from "lucide-react";
import SidebarPelanggan, {
  MobileMenuButton,
} from "../SidebarPelanggan/SidebarPelanggan";
// import axios from "axios";

const MenuWisataPelanggan = () => {
  const [reguler, setReguler] = useState([]);
  const [paket, setPaket] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("all"); // all, reguler, paket
  const [searchTerm, setSearchTerm] = useState("");
  const [cartCount, setCartCount] = useState(0);
  // const [notificationCount, setNotificationCount] = useState(0);
  const [userName, setUserName] = useState("");
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const navigate = useNavigate();

  // Make the updateCartCount function available globally
  useEffect(() => {
    window.updateCartCount = (count) => {
      setCartCount(count);
    };

    return () => {
      delete window.updateCartCount;
    };
  }, []);

  // Check authentication
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginpelanggan");
    } else {
      // Get user data from sessionStorage
      const userData = JSON.parse(sessionStorage.getItem("userData") || "{}");
      setUserName(userData.namaPelanggan || "");

      // Get cart items count from ALL storage keys
      const tourismItems = JSON.parse(
        sessionStorage.getItem("rincianPesanan") || "[]"
      );
      const restoItems = JSON.parse(
        sessionStorage.getItem("rincianPesananResto") || "[]"
      );
      const hotelItems = JSON.parse(
        sessionStorage.getItem("rincianPesananHotel") || "[]"
      );

      // Total cart count - combined from tourism, restaurant and hotel items
      const totalCount =
        tourismItems.length + restoItems.length + hotelItems.length;
      console.log(
        "Total cart items:",
        totalCount,
        "(Tourism:",
        tourismItems.length,
        "Resto:",
        restoItems.length,
        "Hotel:",
        hotelItems.length,
        ")"
      );

      setCartCount(totalCount);
    }
  }, [navigate]);

  // Fetch notification count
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

  // Fetch wisata data on mount
  useEffect(() => {
    const fetchWisata = async () => {
      try {
        setLoading(true);
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/menuwisata`
        );

        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const data = await response.json();

        // Filter: Only show if status !== NONAKTIF
        const aktifData = data.filter(
          (item) => item.statusKetersediaan.toUpperCase() !== "NONAKTIF"
        );

        const wisataReguler = aktifData.filter(
          (item) => item.jenisWisata.toLowerCase() === "reguler"
        );

        const wisataPaket = aktifData.filter(
          (item) => item.jenisWisata.toLowerCase() === "paket"
        );

        setReguler(wisataReguler);
        setPaket(wisataPaket);
        setLoading(false);
      } catch (error) {
        console.error("Gagal mengambil data wisata:", error);
        setError("Gagal memuat data wisata. Silakan coba lagi nanti.");
        setLoading(false);
      }
    };

    fetchWisata();
  }, []);

  const filterWisata = () => {
    let filteredItems = [];

    if (activeTab === "all") {
      filteredItems = [...reguler, ...paket];
    } else if (activeTab === "reguler") {
      filteredItems = reguler;
    } else if (activeTab === "paket") {
      filteredItems = paket;
    }

    if (searchTerm) {
      filteredItems = filteredItems.filter((item) =>
        item.namaWisata.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    return filteredItems;
  };

  const renderWisataCards = () => {
    const filteredItems = filterWisata();

    if (filteredItems.length === 0) {
      return (
        <div className="flex justify-center items-center h-32">
          <p className="text-gray-500">Tidak ada wisata tersedia</p>
        </div>
      );
    }

    return (
      // Updated grid to be responsive - 2 columns on mobile, 3 on tablet, 4 on laptop
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filteredItems.map((item) => {
          const isAvailable =
            item.statusKetersediaan.toUpperCase() === "TERSEDIA" &&
            item.jumlahKetersediaan > 0;

          return (
            <div
              key={item.idWisata}
              className="bg-white rounded-lg shadow overflow-hidden flex flex-col h-full"
            >
              <div className="relative h-40 md:h-36 lg:h-40">
                <img
                  src={`${process.env.REACT_APP_API_URL}${item.fotoWisata}`}
                  alt={item.namaWisata}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.src = "/placeholder.jpg";
                  }}
                />
              </div>
              <div className="p-3 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-bold text-gray-800 mb-1">
                    {item.namaWisata}
                  </h3>
                  <p className="text-xs text-gray-500 mb-2 line-clamp-2">
                    {item.deskripsiWisata}
                  </p>
                  <p className="text-sm font-semibold text-green-600 mb-1">
                    Rp. {parseInt(item.hargaWisata).toLocaleString()}
                  </p>
                </div>
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-xs text-green-500">
                      Tersedia {item.jumlahKetersediaan} Tiket
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      navigate(`/pesanWisataPelanggan/${item.idWisata}`)
                    }
                    className={`w-full px-3 py-2 rounded text-xs text-white font-medium ${
                      isAvailable
                        ? "bg-blue-500 hover:bg-blue-600"
                        : "bg-gray-400 cursor-not-allowed"
                    }`}
                    disabled={!isAvailable}
                  >
                    Pilih
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen bg-gray-100">
        <SidebarPelanggan userName={userName} />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-gray-600">Memuat data wisata...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen bg-gray-100">
        <SidebarPelanggan userName={userName} />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-red-500">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden md:block">
        <SidebarPelanggan userName={userName} />
      </div>

      {/* Mobile Sidebar - With visibility controlled by parent */}
      <div className="md:hidden">
        <SidebarPelanggan
          userName={userName}
          isVisible={sidebarVisible}
          onToggleSidebar={toggleSidebar}
        />
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header */}
        <div className="bg-white shadow-md">
          <div className="max-w-7xl mx-auto flex justify-between items-center p-4">
            <div className="flex items-center space-x-3">
              {/* Mobile menu button - inside white area */}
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

          {/* Search bar */}
          <div className="max-w-7xl mx-auto px-4 py-2">
            <div className="relative">
              <input
                type="text"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-10 py-2 border border-purple-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search size={18} className="text-gray-400" />
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="max-w-7xl mx-auto px-4 py-3">
            <h2 className="text-lg font-semibold mb-2">Jenis Wisata</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 sm:gap-6 md:flex md:space-x-4">
              <button
                onClick={() => setActiveTab("reguler")}
                className={`py-3 px-4 text-center rounded-lg border font-medium md:flex-1 ${
                  activeTab === "reguler"
                    ? "bg-blue-500 text-white border-blue-500"
                    : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                }`}
              >
                Wisata Reguler
              </button>
              <button
                onClick={() => setActiveTab("paket")}
                className={`py-3 px-4 text-center rounded-lg border font-medium md:flex-1 ${
                  activeTab === "paket"
                    ? "bg-blue-500 text-white border-blue-500"
                    : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                }`}
              >
                Wisata Paket
              </button>
            </div>
          </div>
        </div>

        {/* Wisata content with constrained width on larger screens */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">Wisata</h2>
              <button
                onClick={() => setActiveTab("all")}
                className="text-sm text-blue-500 font-medium hover:text-blue-700"
              >
                Show All
              </button>
            </div>

            {renderWisataCards()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MenuWisataPelanggan;
