import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  Search,
  ShoppingCart,
  Coffee,
  Utensils,
  Package,
  Calendar,
} from "lucide-react";
import SidebarPelanggan, {
  MobileMenuButton,
} from "../SidebarPelanggan/SidebarPelanggan";

const MenuRestoPelanggan = () => {
  const [menuItems, setMenuItems] = useState([]);
  const [filteredItems, setFilteredItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [userName, setUserName] = useState("");
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [activeCategory, setActiveCategory] = useState("all");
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
    console.log("Checking authentication...");
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      console.log("No token found, redirecting to login");
      navigate("/loginpelanggan");
    } else {
      // Get user data from sessionStorage
      const userData = JSON.parse(sessionStorage.getItem("userData") || "{}");
      console.log("User data loaded:", userData);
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

  // Fetch menu data
  useEffect(() => {
    const fetchMenu = async () => {
      try {
        console.log("Fetching menu data...");
        setLoading(true);
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/allMenu`
        );

        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const data = await response.json();
        console.log("Menu data received:", data);
        // Only include available items
        const availableItems = data.filter(
          (item) => item.statusKetersediaan.toLowerCase() === "tersedia"
        );
        console.log("Available items:", availableItems);
        setMenuItems(availableItems);
        setFilteredItems(availableItems);
        setLoading(false);
      } catch (error) {
        console.error("Gagal mengambil data menu:", error);
        setError("Gagal memuat data menu. Silakan coba lagi nanti.");
        setLoading(false);
      }
    };

    fetchMenu();
  }, []);

  // Filter items based on search and category
  useEffect(() => {
    console.log(
      "Filtering items with search:",
      searchQuery,
      "and category:",
      activeCategory
    );
    let result = [...menuItems];

    // Apply search filter
    if (searchQuery) {
      result = result.filter((item) =>
        item.namaMenu.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply category filter
    if (activeCategory !== "all") {
      if (activeCategory === "Makanan") {
        result = result.filter((item) => item.jenisMenu === "Makanan");
      } else if (activeCategory === "Minuman") {
        result = result.filter((item) => item.jenisMenu === "Minuman");
      } else if (activeCategory === "Paket") {
        result = result.filter((item) => item.kategoriMenu === "Paket");
      } else if (activeCategory === "Reguler") {
        result = result.filter((item) => item.kategoriMenu === "Reguler");
      }
    }

    console.log("Filtered results:", result);
    setFilteredItems(result);
  }, [menuItems, searchQuery, activeCategory]);

  const handleSearch = (e) => {
    setSearchQuery(e.target.value);
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  // Navigate to PesanRestoPelanggan with menu item data
  const navigateToPesanResto = (item) => {
    // Store the selected menu item in sessionStorage for the order page
    sessionStorage.setItem("selectedMenuItem", JSON.stringify(item));
    navigate(`/pesanRestoPelanggan/${item.idMenu}`);
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case "Makanan":
        return <Utensils size={20} className="text-red-500" />;
      case "Minuman":
        return <Coffee size={20} className="text-orange-500" />;
      case "Paket":
        return <Package size={20} className="text-yellow-500" />;
      case "Reguler":
        return <Calendar size={20} className="text-blue-500" />;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen bg-gray-100">
        <SidebarPelanggan userName={userName} />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-gray-600">Memuat data menu...</p>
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
      <div className="hidden md:block h-full">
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

      {/* Main content */}
      <div className="flex-1 flex flex-col h-full w-full overflow-hidden">
        {/* Header */}
        <div className="bg-white shadow-md sticky top-0 z-40">
          <div className="max-w-7xl mx-auto flex justify-between items-center p-4">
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

          {/* Search bar */}
          <div className="max-w-7xl mx-auto px-4 py-2">
            <div className="relative">
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={handleSearch}
                className="w-full px-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search size={18} className="text-gray-400" />
              </div>
            </div>
          </div>

          {/* Categories */}
          <div className="max-w-7xl mx-auto px-4 py-3">
            <h2 className="text-sm font-medium mb-2">Kategori & Jenis Menu</h2>
            <div className="grid grid-cols-4 gap-2 sm:gap-4 md:flex md:space-x-4">
              <button
                onClick={() => setActiveCategory("Makanan")}
                className={`flex flex-col items-center p-2 rounded-lg md:flex-1 ${
                  activeCategory === "Makanan"
                    ? "bg-blue-100"
                    : "bg-gray-50 hover:bg-gray-100"
                }`}
              >
                <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center mb-1">
                  {getCategoryIcon("Makanan")}
                </div>
                <span className="text-xs">Makanan</span>
              </button>

              <button
                onClick={() => setActiveCategory("Minuman")}
                className={`flex flex-col items-center p-2 rounded-lg md:flex-1 ${
                  activeCategory === "Minuman"
                    ? "bg-blue-100"
                    : "bg-gray-50 hover:bg-gray-100"
                }`}
              >
                <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center mb-1">
                  {getCategoryIcon("Minuman")}
                </div>
                <span className="text-xs">Minuman</span>
              </button>

              <button
                onClick={() => setActiveCategory("Paket")}
                className={`flex flex-col items-center p-2 rounded-lg md:flex-1 ${
                  activeCategory === "Paket"
                    ? "bg-blue-100"
                    : "bg-gray-50 hover:bg-gray-100"
                }`}
              >
                <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center mb-1">
                  {getCategoryIcon("Paket")}
                </div>
                <span className="text-xs">Paket</span>
              </button>

              <button
                onClick={() => setActiveCategory("Reguler")}
                className={`flex flex-col items-center p-2 rounded-lg md:flex-1 ${
                  activeCategory === "Reguler"
                    ? "bg-blue-100"
                    : "bg-gray-50 hover:bg-gray-100"
                }`}
              >
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center mb-1">
                  {getCategoryIcon("Reguler")}
                </div>
                <span className="text-xs">Reguler</span>
              </button>
            </div>
          </div>
        </div>

        {/* Menu content - scrollable */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">Menu Resto</h2>
              <button
                onClick={() => setActiveCategory("all")}
                className="text-sm text-blue-500 font-medium hover:text-blue-700"
              >
                Show All
              </button>
            </div>

            {/* Menu items grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredItems.length === 0 ? (
                <div className="col-span-full flex justify-center items-center h-32">
                  <p className="text-gray-500">Tidak ada menu yang tersedia</p>
                </div>
              ) : (
                filteredItems.map((item) => (
                  <div
                    key={item.idMenu}
                    className="bg-white rounded-lg shadow overflow-hidden flex flex-col h-full cursor-pointer hover:shadow-lg transition-shadow"
                    onClick={() => navigateToPesanResto(item)}
                  >
                    <div className="h-36 md:h-32 lg:h-40 relative">
                      <img
                        src={`${process.env.REACT_APP_API_URL}${item.fotoMenu}`}
                        alt={item.namaMenu}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          console.log(
                            "Error loading image for:",
                            item.namaMenu
                          );
                          e.target.src = "/placeholder.jpg";
                        }}
                      />
                    </div>
                    <div className="p-3 flex flex-col flex-1">
                      <h3 className="text-sm font-medium mb-1 line-clamp-1">
                        {item.namaMenu}
                      </h3>
                      <p className="text-blue-600 font-semibold mb-2 text-sm">
                        Rp. {parseInt(item.hargaMenu).toLocaleString()}
                      </p>
                      <div className="flex justify-between items-center mb-2">
                        <span
                          className={`text-xs ${
                            item.statusKetersediaan.toLowerCase() === "tersedia"
                              ? "bg-green-100 text-green-700"
                              : "bg-red-100 text-red-700"
                          } px-2 py-0.5 rounded-full`}
                        >
                          {item.statusKetersediaan}
                        </span>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation(); // Prevent triggering the parent onClick
                          navigateToPesanResto(item);
                        }}
                        className="w-full py-1.5 rounded text-white text-xs font-medium transition-all bg-blue-500 hover:bg-blue-600"
                      >
                        Pesan
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MenuRestoPelanggan;
