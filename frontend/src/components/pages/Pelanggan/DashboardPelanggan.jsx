import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Search, ShoppingCart, ChevronRight, Menu } from "lucide-react";
import SidebarPelanggan, {
  MobileMenuButton,
} from "../SidebarPelanggan/SidebarPelanggan";
// Note: Make sure your tailwind.config.js includes extended animation classes if needed

const DashboardPelanggan = () => {
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [userName, setUserName] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [recommendedItems, setRecommendedItems] = useState([]);
  const [wisataItems, setWisataItems] = useState([]);
  const [restoItems, setRestoItems] = useState([]);
  const [hotelItems, setHotelItems] = useState([]);
  const [typeKamar, setTypeKamar] = useState([]);
  const [availableRooms, setAvailableRooms] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userData, setUserData] = useState({});
  const navigate = useNavigate();

  // Check authentication
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginpelanggan");
    } else {
      // Get user data from sessionStorage
      const userData = JSON.parse(sessionStorage.getItem("userData") || "{}");
      setUserData(userData);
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

      // Total cart count
      const totalCount =
        tourismItems.length + restoItems.length + hotelItems.length;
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

  // Global handlers for notification and cart updates
  useEffect(() => {
    window.updateNotificationCount = (count) => {
      setUnreadCount(count);
    };

    window.updateCartCount = (count) => {
      setCartCount(count);
    };

    return () => {
      delete window.updateNotificationCount;
      delete window.updateCartCount;
    };
  }, []);

  // Fetch data for dashboard
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        let tempRecommendedList = [];

        // Fetch Wisata (Tourism) data
        const wisataResponse = await fetch(
          `${process.env.REACT_APP_API_URL}/allwisata`
        );
        if (!wisataResponse.ok) {
          throw new Error(`HTTP error! Status: ${wisataResponse.status}`);
        }
        const wisataData = await wisataResponse.json();
        const filteredWisata = wisataData
          .filter(
            (item) => item.statusKetersediaan.toUpperCase() !== "NONAKTIF"
          )
          .slice(0, 4); // Limit to 4 items for display
        setWisataItems(filteredWisata);

        // Add one wisata item to recommendations if available
        if (filteredWisata.length > 0) {
          tempRecommendedList.push({ ...filteredWisata[0], type: "wisata" });
        }

        // Fetch Resto (Restaurant) data
        try {
          const restoResponse = await fetch(
            `${process.env.REACT_APP_API_URL}/allMenu`
          );
          if (restoResponse.ok) {
            const restoData = await restoResponse.json();
            const filteredResto = restoData
              .filter(
                (item) =>
                  item.statusKetersediaan &&
                  item.statusKetersediaan.toUpperCase() !== "NONAKTIF"
              )
              .slice(0, 4); // Limit to 4 items for display
            setRestoItems(filteredResto);

            // Add one resto item to recommendations if available
            if (filteredResto.length > 0) {
              tempRecommendedList.push({ ...filteredResto[0], type: "resto" });
            }
          }
        } catch (error) {
          console.error("Failed to fetch resto data:", error);
        }

        // Fetch hotel data using the provided logic
        try {
          // Fetch type kamar
          const typeResponse = await fetch(
            `${process.env.REACT_APP_API_URL}/allTypeKamar`
          );
          if (!typeResponse.ok) {
            throw new Error(`HTTP error! Status: ${typeResponse.status}`);
          }
          const typeData = await typeResponse.json();
          setTypeKamar(typeData);

          // Fetch kamar untuk mendapatkan status ketersediaan
          const kamarResponse = await fetch(
            `${process.env.REACT_APP_API_URL}/allKamarPelanggan`
          );
          if (!kamarResponse.ok) {
            throw new Error(`HTTP error! Status: ${kamarResponse.status}`);
          }
          const kamarData = await kamarResponse.json();

          // Buat mapping idTypeKamar ke jumlah kamar tersedia
          const tempAvailabilityMap = {};
          typeData.forEach((type) => {
            const availableRoomsForType = kamarData.filter(
              (kamar) =>
                kamar.idTypeKamar === type.idTypeKamar &&
                kamar.statusKamar === "tersedia"
            ).length;
            tempAvailabilityMap[type.idTypeKamar] = availableRoomsForType;
          });

          setAvailableRooms(tempAvailabilityMap);

          // Set hotel items for display (limited to 4)
          const filteredHotel = typeData
            .filter((type) => tempAvailabilityMap[type.idTypeKamar] > 0)
            .slice(0, 4);
          setHotelItems(filteredHotel);

          // Add one hotel item to recommendations if available
          if (filteredHotel.length > 0) {
            tempRecommendedList.push({ ...filteredHotel[0], type: "hotel" });
          }
        } catch (error) {
          console.error("Failed to fetch hotel data:", error);
        }

        // Set the final recommended items list
        setRecommendedItems(tempRecommendedList);
        setLoading(false);
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  const renderRecommendedItems = () => {
    if (recommendedItems.length === 0) {
      return (
        <div className="flex justify-center items-center h-32">
          <p className="text-gray-500">No recommendations available</p>
        </div>
      );
    }

    return (
      <div className="flex overflow-x-auto scrollbar-hide gap-4 pb-2">
        {recommendedItems.map((item, index) => {
          // Handle differences in API responses for different item types
          const itemId = item.idWisata || item.idMenu || item.idKamar;
          const itemName = item.namaWisata || item.namaMenu || item.jenisKamar;
          const itemPrice =
            item.hargaWisata || item.hargaMenu || item.hargaKamar;
          const itemImage =
            item.fotoWisata || item.fotoMenu || item.imageTypeKamar;
          let navigatePath = "/";

          if (item.type === "wisata") {
            navigatePath = `/pesanWisataPelanggan/${item.idWisata}`;
          } else if (item.type === "resto") {
            navigatePath = `/pesanRestoPelanggan/${item.idMenu}`;
          } else if (item.type === "hotel") {
            navigatePath = `/pesanHotelPelanggan/${item.idKamar}`;
          }

          return (
            <div
              key={`${item.type}_${itemId}`}
              className="min-w-[250px] flex-shrink-0 bg-white rounded-lg shadow-md overflow-hidden animate-fadeIn hover:shadow-lg transition-all duration-300"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="relative h-40">
                <div className="absolute top-2 left-2 bg-blue-500 text-white text-xs px-2 py-1 rounded-full z-10">
                  {item.type === "wisata"
                    ? "Wisata"
                    : item.type === "resto"
                    ? "Resto"
                    : "Hotel"}
                </div>
                <img
                  src={`${process.env.REACT_APP_API_URL}${itemImage}`}
                  alt={itemName}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.src = "/placeholder.jpg";
                  }}
                />
              </div>
              <div className="p-3">
                <h3 className="text-sm font-bold text-gray-800 truncate">
                  {itemName}
                </h3>
                <p className="text-sm font-semibold text-green-600 mt-1">
                  Rp. {parseInt(itemPrice).toLocaleString()}
                </p>
                <button
                  onClick={() => navigate(navigatePath)}
                  className="mt-2 w-full px-3 py-1 rounded text-sm text-white font-medium bg-blue-500 hover:bg-blue-600 transition-colors"
                >
                  Pilih
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderWisataItems = () => {
    if (wisataItems.length === 0) {
      return (
        <div className="flex justify-center items-center h-32">
          <p className="text-gray-500">Tidak ada wisata tersedia</p>
        </div>
      );
    }

    return (
      <div className="flex overflow-x-auto scrollbar-hide gap-4 pb-2">
        {wisataItems.map((item, index) => (
          <div
            key={item.idWisata}
            className="min-w-[180px] flex-shrink-0 bg-white rounded-lg shadow-md overflow-hidden opacity-0 animate-fade-in hover:shadow-lg transition-all duration-300"
            style={{
              animationDelay: `${index * 0.1}s`,
              animationFillMode: "forwards",
            }}
          >
            <div className="relative h-32">
              <img
                src={`${process.env.REACT_APP_API_URL}${item.fotoWisata}`}
                alt={item.namaWisata}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.src = "/placeholder.jpg";
                }}
              />
            </div>
            <div className="p-2">
              <h3 className="text-sm font-bold text-gray-800 truncate">
                {item.namaWisata}
              </h3>
              <p className="text-xs text-gray-600 mt-1 line-clamp-1">
                {item.jenisWisata}
              </p>
              <p className="text-sm font-semibold text-green-600 mt-1">
                Rp. {parseInt(item.hargaWisata).toLocaleString()}
              </p>
              <button
                onClick={() =>
                  navigate(`/pesanWisataPelanggan/${item.idWisata}`)
                }
                className="mt-2 w-full px-2 py-1 rounded text-xs text-white font-medium bg-blue-500 hover:bg-blue-600 transition-colors"
              >
                Pilih
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderRestoItems = () => {
    if (restoItems.length === 0) {
      return (
        <div className="flex justify-center items-center h-32">
          <p className="text-gray-500">Tidak ada menu tersedia</p>
        </div>
      );
    }

    return (
      <div className="flex overflow-x-auto scrollbar-hide gap-4 pb-2">
        {restoItems.map((item, index) => (
          <div
            key={item.idMenu}
            className="min-w-[180px] flex-shrink-0 bg-white rounded-lg shadow-md overflow-hidden opacity-0 animate-fade-in hover:shadow-lg transition-all duration-300"
            style={{
              animationDelay: `${index * 0.1}s`,
              animationFillMode: "forwards",
            }}
          >
            <div className="relative h-32">
              <img
                src={`${process.env.REACT_APP_API_URL}${item.fotoMenu}`}
                alt={item.namaMenu}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.src = "/placeholder.jpg";
                }}
              />
            </div>
            <div className="p-2">
              <h3 className="text-sm font-bold text-gray-800 truncate">
                {item.namaMenu}
              </h3>
              <p className="text-xs text-gray-600 mt-1 line-clamp-1">
                {item.kategoriMenu}
              </p>
              <p className="text-sm font-semibold text-green-600 mt-1">
                Rp. {parseInt(item.hargaMenu).toLocaleString()}
              </p>
              <button
                onClick={() => navigate(`/pesanRestoPelanggan/${item.idMenu}`)}
                className="mt-2 w-full px-2 py-1 rounded text-xs text-white font-medium bg-blue-500 hover:bg-blue-600 transition-colors"
              >
                Pilih
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderHotelItems = () => {
    if (hotelItems.length === 0) {
      return (
        <div className="flex justify-center items-center h-32">
          <p className="text-gray-500">Tidak ada kamar tersedia</p>
        </div>
      );
    }

    return (
      <div className="flex overflow-x-auto scrollbar-hide gap-4 pb-2">
        {hotelItems.map((item, index) => (
          <div
            key={item.idKamar}
            className="min-w-[180px] flex-shrink-0 bg-white rounded-lg shadow-md overflow-hidden opacity-0 animate-fade-in hover:shadow-lg transition-all duration-300"
            style={{
              animationDelay: `${index * 0.1}s`,
              animationFillMode: "forwards",
            }}
          >
            <div className="relative h-32">
              <img
                src={`${process.env.REACT_APP_API_URL}${item.imageTypeKamar}`}
                alt={item.jenisKamar}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.src = "/placeholder.jpg";
                }}
              />
            </div>
            <div className="p-2">
              <h3 className="text-sm font-bold text-gray-800 truncate">
                {item.jenisKamar}
              </h3>
              <p className="text-xs text-gray-600 mt-1 line-clamp-1">
                Max {item.kapasitasKamar} orang
              </p>
              <p className="text-sm font-semibold text-green-600 mt-1">
                Rp. {parseInt(item.hargaKamar).toLocaleString()}
              </p>
              <button
                onClick={() => navigate(`/pesanHotelPelanggan/${item.idKamar}`)}
                className="mt-2 w-full px-2 py-1 rounded text-xs text-white font-medium bg-blue-500 hover:bg-blue-600 transition-colors"
              >
                Pilih
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex min-h-screen bg-gray-100">
        <SidebarPelanggan userName={userName} />
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-pulse flex flex-col items-center">
            <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-4 text-gray-600">Memuat data...</p>
          </div>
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

      {/* Mobile Sidebar */}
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
                className="relative cursor-pointer"
                onClick={() =>
                  navigate(`/notifikasiPelanggan/${userData.idPelanggan}`)
                }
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
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center animate-pulse">
                    {cartCount}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Search bar */}
          <div className="px-4 py-2">
            <div className="relative">
              <input
                type="text"
                placeholder="Search..."
                className="w-full px-10 py-2 border border-purple-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search size={18} className="text-gray-400" />
              </div>
            </div>
          </div>
        </div>

        {/* Dashboard Content - Scrollable area */}
        <div className="flex-1 overflow-y-auto bg-gray-50">
          {/* Recommended Section */}
          <div className="px-4 pt-4 pb-2">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-lg font-semibold text-gray-800">
                Recomended
              </h2>
            </div>
            <div className="flex overflow-x-auto scrollbar-hide pb-2 -mx-1 px-1">
              {recommendedItems.length === 0 ? (
                <div className="flex justify-center items-center w-full h-32">
                  <p className="text-gray-500">
                    Tidak ada rekomendasi tersedia
                  </p>
                </div>
              ) : (
                recommendedItems.map((item, index) => {
                  // Handle differences in API responses for different item types
                  const itemId = item.idWisata || item.idMenu || item.idKamar;
                  const itemName =
                    item.namaWisata || item.namaMenu || item.namaTypeKamar;
                  const itemPrice =
                    item.hargaWisata || item.hargaMenu || item.hargaKamar;
                  const itemImage =
                    item.fotoWisata || item.fotoMenu || item.imageTypeKamar;
                  let navigatePath = "/";

                  if (item.type === "wisata") {
                    navigatePath = `/pesanWisataPelanggan/${item.idWisata}`;
                  } else if (item.type === "resto") {
                    navigatePath = `/pesanRestoPelanggan/${item.idMenu}`;
                  } else if (item.type === "hotel") {
                    navigatePath = `/pesanHotelPelanggan/${item.idKamar}`;
                  }

                  return (
                    <div
                      key={`${item.type}_${itemId}`}
                      className="min-w-[280px] flex-shrink-0 bg-white rounded-lg shadow overflow-hidden mx-1"
                    >
                      <div className="relative h-48">
                        <div className="absolute top-2 left-2 bg-blue-500 text-white text-xs px-3 py-1 rounded-full z-10">
                          {item.type === "wisata"
                            ? "Wisata"
                            : item.type === "resto"
                            ? "Resto"
                            : "Hotel"}
                        </div>
                        <img
                          src={`${process.env.REACT_APP_API_URL}${itemImage}`}
                          alt={itemName}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.src = "/placeholder.jpg";
                          }}
                        />
                      </div>
                      <div className="p-3">
                        <h3 className="text-base font-bold text-gray-800">
                          {itemName}
                        </h3>
                        <p className="text-base font-semibold text-green-600 mt-1">
                          Rp. {parseInt(itemPrice).toLocaleString()}
                        </p>
                        <button
                          onClick={() => navigate(navigatePath)}
                          className="mt-2 w-full py-2 rounded text-base text-white font-medium bg-blue-500"
                        >
                          Pilih
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Wisata Section */}
          <div className="px-4 pt-6 pb-4 relative">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-lg font-semibold text-gray-800">Wisata</h2>
              <button
                onClick={() => navigate("/menuwisatapelanggan")}
                className="text-sm text-blue-500 font-medium flex items-center"
              >
                Show All <ChevronRight size={16} />
              </button>
            </div>

            <div className="flex overflow-x-auto scrollbar-hide pb-2 -mx-1 px-1 relative">
              {wisataItems.length === 0 ? (
                <div className="flex justify-center items-center w-full h-32">
                  <p className="text-gray-500">Tidak ada wisata tersedia</p>
                </div>
              ) : (
                wisataItems.map((item, index) => (
                  <div
                    key={item.idWisata}
                    className="min-w-[200px] flex-shrink-0 bg-white rounded-lg shadow overflow-hidden mx-1"
                  >
                    <div className="relative h-32">
                      <div className="absolute top-2 left-2 bg-blue-500 text-white text-xs px-3 py-1 rounded-full z-10">
                        Wisata
                      </div>
                      <img
                        src={`${process.env.REACT_APP_API_URL}${item.fotoWisata}`}
                        alt={item.namaWisata}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.src = "/placeholder.jpg";
                        }}
                      />
                    </div>
                    <div className="p-2">
                      <h3 className="text-base font-bold text-gray-800">
                        {item.namaWisata}
                      </h3>
                      <p className="text-base font-semibold text-green-600 mt-1">
                        Rp. {parseInt(item.hargaWisata).toLocaleString()}
                      </p>
                      <button
                        onClick={() =>
                          navigate(`/pesanWisataPelanggan/${item.idWisata}`)
                        }
                        className="mt-2 w-full py-1 rounded text-base text-white font-medium bg-blue-500"
                      >
                        Pilih
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="absolute left-0 top-1/2 -translate-y-4">
              <div className="w-8 h-8 rounded-full bg-gray-200 bg-opacity-50 flex items-center justify-center cursor-pointer ml-1">
                <ChevronRight size={20} className="transform rotate-180" />
              </div>
            </div>
            <div className="absolute right-0 top-1/2 -translate-y-4">
              <div className="w-8 h-8 rounded-full bg-gray-200 bg-opacity-50 flex items-center justify-center cursor-pointer mr-1">
                <ChevronRight size={20} />
              </div>
            </div>
          </div>

          {/* Menu Resto Section */}
          <div className="px-4 pt-2 pb-4 relative">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-lg font-semibold text-gray-800">
                Menu Resto
              </h2>
              <button
                onClick={() => navigate("/menurestopelanggan")}
                className="text-sm text-blue-500 font-medium flex items-center"
              >
                Show All <ChevronRight size={16} />
              </button>
            </div>

            <div className="flex overflow-x-auto scrollbar-hide pb-2 -mx-1 px-1">
              {restoItems.length === 0 ? (
                <div className="flex justify-center items-center w-full h-32">
                  <p className="text-gray-500">Tidak ada menu tersedia</p>
                </div>
              ) : (
                restoItems.map((item, index) => (
                  <div
                    key={item.idMenu}
                    className="min-w-[200px] flex-shrink-0 bg-white rounded-lg shadow overflow-hidden mx-1"
                  >
                    <div className="relative h-32">
                      <div className="absolute top-2 left-2 bg-blue-500 text-white text-xs px-3 py-1 rounded-full z-10">
                        Resto
                      </div>
                      <img
                        src={`${process.env.REACT_APP_API_URL}${item.fotoMenu}`}
                        alt={item.namaMenu}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.src = "/placeholder.jpg";
                        }}
                      />
                    </div>
                    <div className="p-2">
                      <h3 className="text-base font-bold text-gray-800">
                        {item.namaMenu}
                      </h3>
                      <p className="text-base font-semibold text-green-600 mt-1">
                        Rp. {parseInt(item.hargaMenu).toLocaleString()}
                      </p>
                      <button
                        onClick={() =>
                          navigate(`/pesanRestoPelanggan/${item.idMenu}`)
                        }
                        className="mt-2 w-full py-1 rounded text-base text-white font-medium bg-blue-500"
                      >
                        Pilih
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="absolute left-0 top-1/2 -translate-y-4">
              <div className="w-8 h-8 rounded-full bg-gray-200 bg-opacity-50 flex items-center justify-center cursor-pointer ml-1">
                <ChevronRight size={20} className="transform rotate-180" />
              </div>
            </div>
            <div className="absolute right-0 top-1/2 -translate-y-4">
              <div className="w-8 h-8 rounded-full bg-gray-200 bg-opacity-50 flex items-center justify-center cursor-pointer mr-1">
                <ChevronRight size={20} />
              </div>
            </div>
          </div>

          {/* Kamar Hotel Section */}
          <div className="px-4 pt-2 pb-6 relative">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-lg font-semibold text-gray-800">Kamar</h2>
              <button
                onClick={() => navigate("/menuhotelpelanggan")}
                className="text-sm text-blue-500 font-medium flex items-center"
              >
                Show All <ChevronRight size={16} />
              </button>
            </div>

            <div className="flex overflow-x-auto scrollbar-hide pb-2 -mx-1 px-1">
              {hotelItems.length === 0 ? (
                <div className="flex justify-center items-center w-full h-32">
                  <p className="text-gray-500">Tidak ada kamar tersedia</p>
                </div>
              ) : (
                hotelItems.map((item, index) => (
                  <div
                    key={item.idTypeKamar}
                    className="min-w-[200px] flex-shrink-0 bg-white rounded-lg shadow overflow-hidden mx-1"
                  >
                    <div className="relative h-32">
                      <div className="absolute top-2 left-2 bg-blue-500 text-white text-xs px-3 py-1 rounded-full z-10">
                        Hotel
                      </div>
                      <img
                        src={`${process.env.REACT_APP_API_URL}${item.imageTypeKamar}`}
                        alt={item.jenisKamar}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.src = "/placeholder.jpg";
                        }}
                      />
                    </div>
                    <div className="p-2">
                      <h3 className="text-base font-bold text-gray-800">
                        {item.namaTypeKamar}
                      </h3>
                      <p className="text-base font-semibold text-green-600 mt-1">
                        Rp. {parseInt(item.hargaKamar).toLocaleString()}
                      </p>
                      <button
                        onClick={() =>
                          navigate(`/pesanHotelPelanggan/${item.idTypeKamar}`)
                        }
                        className="mt-2 w-full py-1 rounded text-base text-white font-medium bg-blue-500"
                      >
                        Pilih
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="absolute left-0 top-1/2 -translate-y-4">
              <div className="w-8 h-8 rounded-full bg-gray-200 bg-opacity-50 flex items-center justify-center cursor-pointer ml-1">
                <ChevronRight size={20} className="transform rotate-180" />
              </div>
            </div>
            <div className="absolute right-0 top-1/2 -translate-y-4">
              <div className="w-8 h-8 rounded-full bg-gray-200 bg-opacity-50 flex items-center justify-center cursor-pointer mr-1">
                <ChevronRight size={20} />
              </div>
            </div>
          </div>

          {/* Fun message at bottom */}
          <div className="flex justify-center items-center py-6">
            <div className="bg-blue-500 text-white px-6 py-3 rounded-lg relative">
              <p className="text-center font-medium">Selamat Berlibur! 🌴✨</p>
              <div className="absolute -top-8 -left-8 w-16 h-16 bg-blue-300 rounded-full opacity-20"></div>
              <div className="absolute -bottom-8 -right-8 w-16 h-16 bg-purple-300 rounded-full opacity-20"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPelanggan;
