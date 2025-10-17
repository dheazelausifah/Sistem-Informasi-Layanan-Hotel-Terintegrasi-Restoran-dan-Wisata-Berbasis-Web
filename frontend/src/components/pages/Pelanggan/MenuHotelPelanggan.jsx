import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  Search,
  ShoppingCart,
  Wifi,
  Tv,
  Bath,
  Car,
  Coffee,
  Phone,
  User,
} from "lucide-react";
import SidebarPelanggan, {
  MobileMenuButton,
} from "../SidebarPelanggan/SidebarPelanggan";

const MenuHotelPelanggan = () => {
  const [typeKamar, setTypeKamar] = useState([]);
  const [availableRooms, setAvailableRooms] = useState({});
  const [reservedRooms, setReservedRooms] = useState({}); // Track reserved rooms
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [userName, setUserName] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const navigate = useNavigate();

  // Make the updateCartCount function available globally
  useEffect(() => {
    window.updateCartCount = (count) => {
      setCartCount(count);
    };

    // Add function to update room availability when booking is made or cancelled
    window.updateRoomAvailability = (idTypeKamar, change) => {
    console.log(`Updating room availability for ${idTypeKamar}: ${change}`); // Debug log
    setReservedRooms(prev => {
      const updated = {
        ...prev,
        [idTypeKamar]: Math.max(0, (prev[idTypeKamar] || 0) + change)
      };
      console.log("Updated reserved rooms:", updated); // Debug log
      return updated;
    });
  };


    // Add function to refresh room availability
    window.refreshRoomAvailability = () => {
      fetchRoomAvailability();
    };

    return () => {
      delete window.updateCartCount;
      delete window.updateRoomAvailability;
      delete window.refreshRoomAvailability;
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

      // Get cart items count from BOTH storage keys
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
      
      // Calculate reserved rooms from cart
      calculateReservedRoomsFromCart(hotelItems);
    }
  }, [navigate]);

  // Function to calculate reserved rooms from cart items
  const calculateReservedRoomsFromCart = (hotelItems) => {
  const reserved = {};
  hotelItems.forEach(item => {
    if (item.idTypeKamar) {
      // Pastikan jumlahPesanKamar adalah angka yang valid
      const jumlahPesan = parseInt(item.jumlahPesanKamar) || 1;
      reserved[item.idTypeKamar] = (reserved[item.idTypeKamar] || 0) + jumlahPesan;
    }
  });
  console.log("Reserved rooms from cart:", reserved); // Debug log
  setReservedRooms(reserved);
};

  // Fetch notifications
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        // Get user data from sessionStorage
        const userData = JSON.parse(sessionStorage.getItem("userData") || "{}");
        const idPelanggan = userData.idPelanggan;

        if (!idPelanggan) return;

        // Fetch notifikasi
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/notifikasipelanggan/${idPelanggan}`
        );

        if (response.ok) {
          const result = await response.json();
          if (result && result.success) {
            const notifications = result.data;

            // Get read notifications from sessionStorage
            const readNotifIds = JSON.parse(
              sessionStorage.getItem(`readNotifications_${idPelanggan}`) || "[]"
            );

            // Count unread notifications
            const unreadNotifications = notifications.filter(
              (notif) =>
                !readNotifIds.includes(
                  notif.id || `${notif.type}_${notif.tanggal}`
                )
            );

            setUnreadCount(unreadNotifications.length);

            // Make the updateNotificationCount function available globally
            if (window.updateNotificationCount) {
              window.updateNotificationCount(unreadNotifications.length);
            }
          }
        }
      } catch (error) {
        console.error("Error fetching notifications:", error);
      }
    };

    fetchNotifications();
  }, []);

  // Function to fetch room availability
  const fetchRoomAvailability = async () => {
  try {
    // Fetch active reservations/bookings jika diperlukan
    const reservationResponse = await fetch(
      `${process.env.REACT_APP_API_URL}/activeReservations`
    );
    
    let activeReservations = [];
    if (reservationResponse.ok) {
      const reservationData = await reservationResponse.json();
      activeReservations = reservationData.data || [];
    }

    // Calculate availability from typeKamar.jumlahKamarTersedia
    const availabilityMap = {};
    const activeReservationMap = {};

    typeKamar.forEach((type) => {
      // Use jumlahKamarTersedia from typeKamar table
      const totalAvailableRooms = type.jumlahKamarTersedia || 0;

      // Count actively reserved rooms (confirmed bookings) - optional
      const activelyReserved = activeReservations
        .filter(reservation => 
          reservation.idTypeKamar === type.idTypeKamar && 
          reservation.status !== 'cancelled' &&
          reservation.status !== 'completed'
        )
        .reduce((sum, reservation) => sum + (reservation.jumlahKamar || 1), 0);

      availabilityMap[type.idTypeKamar] = totalAvailableRooms;
      activeReservationMap[type.idTypeKamar] = activelyReserved;
    });

    setAvailableRooms(availabilityMap);
    
    // PERBAIKAN: Pisahkan cart reservations dari active reservations
    // Hanya update reserved rooms dengan cart items, bukan menambahkan active reservations
    const hotelItems = JSON.parse(
      sessionStorage.getItem("rincianPesananHotel") || "[]"
    );
    calculateReservedRoomsFromCart(hotelItems);

  } catch (error) {
    console.error("Error fetching room availability:", error);
    throw error;
  }
};

  // Fetch hotel room types data
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        // Fetch type kamar (sudah include jumlahKamarTersedia)
        const typeResponse = await fetch(
          `${process.env.REACT_APP_API_URL}/allTypeKamar`
        );
        if (!typeResponse.ok) {
          throw new Error(`HTTP error! Status: ${typeResponse.status}`);
        }
        const typeData = await typeResponse.json();
        setTypeKamar(typeData);

        // Set initial availability from typeKamar.jumlahKamarTersedia
        const initialAvailability = {};
        typeData.forEach((type) => {
          initialAvailability[type.idTypeKamar] = type.jumlahKamarTersedia || 0;
        });
        setAvailableRooms(initialAvailability);

        setLoading(false);
      } catch (error) {
        console.error("Gagal mengambil data hotel:", error);
        setError("Gagal memuat data hotel. Silakan coba lagi nanti.");
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Update fetchRoomAvailability to depend on typeKamar
  useEffect(() => {
    if (typeKamar.length > 0) {
      // Get cart items to calculate reserved rooms
      const hotelItems = JSON.parse(
        sessionStorage.getItem("rincianPesananHotel") || "[]"
      );
      calculateReservedRoomsFromCart(hotelItems);
    }
  }, [typeKamar]);

  // Add function updateNotificationCount pada window
  useEffect(() => {
    window.updateNotificationCount = (count) => {
      setUnreadCount(count);
    };

    return () => {
      delete window.updateNotificationCount;
    };
  }, []);

  // Listen for storage changes to update cart and room availability
  useEffect(() => {
  const handleStorageChange = () => {
    console.log("Storage changed, updating cart and room availability"); // Debug log
    
    // Update cart count
    const tourismItems = JSON.parse(
      sessionStorage.getItem("rincianPesanan") || "[]"
    );
    const restoItems = JSON.parse(
      sessionStorage.getItem("rincianPesananResto") || "[]"
    );
    const hotelItems = JSON.parse(
      sessionStorage.getItem("rincianPesananHotel") || "[]"
    );

    const totalCount = tourismItems.length + restoItems.length + hotelItems.length;
    setCartCount(totalCount);
    
    // Update reserved rooms from cart
    calculateReservedRoomsFromCart(hotelItems);
  };

  // Listen for custom events
  window.addEventListener('cartUpdated', handleStorageChange);
  window.addEventListener('storage', handleStorageChange); // Tambahkan listener untuk storage events

  return () => {
    window.removeEventListener('cartUpdated', handleStorageChange);
    window.removeEventListener('storage', handleStorageChange);
  };
}, []);

  // Helper function untuk menampilkan ikon fasilitas
  const renderFacilityIcon = (facility) => {
    const facilityLower = facility.toLowerCase();
    if (facilityLower.includes("wifi"))
      return <Wifi size={16} className="text-blue-500" />;
    if (facilityLower.includes("tv"))
      return <Tv size={16} className="text-blue-500" />;
    if (facilityLower.includes("kamar mandi"))
      return <Bath size={16} className="text-blue-500" />;
    if (facilityLower.includes("parkir"))
      return <Car size={16} className="text-blue-500" />;
    if (facilityLower.includes("kopi"))
      return <Coffee size={16} className="text-blue-500" />;
    if (facilityLower.includes("telpon"))
      return <Phone size={16} className="text-blue-500" />;
    return null;
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  // Calculate actual available rooms considering reservations
  const getActualAvailableRooms = (idTypeKamar) => {
  const totalAvailable = availableRooms[idTypeKamar] || 0;
  const reserved = reservedRooms[idTypeKamar] || 0;
  const actual = Math.max(0, totalAvailable - reserved);
  
  console.log(`Room ${idTypeKamar}: Total=${totalAvailable}, Reserved=${reserved}, Actual=${actual}`);
  
  return actual;
};

  // Filter hotel rooms based on search
  const filteredHotelRooms = typeKamar.filter((item) =>
    item.namaTypeKamar.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex min-h-screen bg-gray-100">
        <SidebarPelanggan userName={userName} />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-gray-600">Memuat data hotel...</p>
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
                onClick={() => navigate("/notifikasipelanggan/${idPelanggan}")}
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
          <div className="px-4 py-2">
            <div className="relative">
              <input
                type="text"
                placeholder="Cari kamar hotel..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-10 py-2 border border-purple-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search size={18} className="text-gray-400" />
              </div>
            </div>
          </div>

          {/* Hotel Banner */}
          <div className="px-4 py-3 bg-indigo-50">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-indigo-800">
                  Pilihan Kamar Hotel
                </h2>
                <p className="text-sm text-indigo-600">
                  Temukan kenyamanan untuk liburan Anda
                </p>
              </div>
              <div className="hidden md:block">
                <User size={24} className="text-indigo-500" />
              </div>
            </div>
          </div>
        </div>

        {/* Hotel room content */}
        <div className="flex-1 overflow-y-auto p-4">
          {filteredHotelRooms.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredHotelRooms.map((item) => {
                const actualAvailable = getActualAvailableRooms(item.idTypeKamar);
                const isAvailable = actualAvailable > 0;
                const reservedCount = reservedRooms[item.idTypeKamar] || 0;

                return (
                  <div
                    key={item.idTypeKamar}
                    className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300"
                  >
                    {/* Room Image */}
                    <div className="relative h-48">
                      <img
                        src={`${process.env.REACT_APP_API_URL}${item.imageTypeKamar}`}
                        alt={item.namaTypeKamar}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.src = "/placeholder.jpg";
                        }}
                      />
                      {/* Availability badge */}
                      <div
                        className={`absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-medium ${
                          isAvailable
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {isAvailable
                          ? `Tersedia (${actualAvailable})`
                          : "Tidak Tersedia"}
                      </div>
                      
                      {/* Show reserved count if any */}
                      {reservedCount > 0 && (
                        <div className="absolute top-2 left-2 px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                          Dipesan: {reservedCount}
                        </div>
                      )}
                    </div>

                    {/* Room Details */}
                    <div className="p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="text-lg font-semibold text-gray-800">
                          {item.namaTypeKamar}
                        </h3>
                        <div className="text-right">
                          <div className="text-xs text-gray-500">
                            Harga per malam
                          </div>
                          <div className="text-base font-bold text-green-600">
                            Rp {parseInt(item.hargaKamar).toLocaleString()}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center mb-3 text-sm text-gray-600">
                        <span>Kapasitas: {item.kapasitasKamar} orang</span>
                      </div>

                      {/* Room availability details */}
                      <div className="mb-3 text-xs text-gray-500">
                        <div>Total kamar: {item.jumlahKamarTersedia || 0}</div>
                        {reservedCount > 0 && (
                          <div>Sedang dipesan: {reservedCount}</div>
                        )}
                        <div>Tersedia sekarang: {actualAvailable}</div>
                      </div>

                      {/* Facilities */}
                      <div className="mb-4">
                        <h4 className="text-xs font-medium text-gray-500 mb-2">
                          Fasilitas Kamar:
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {item.fasilitasKamar &&
                            item.fasilitasKamar
                              .split(",")
                              .slice(0, 3)
                              .map((facility, index) => (
                                <div
                                  key={index}
                                  className="flex items-center bg-blue-50 text-blue-700 px-2 py-1 rounded-full text-xs"
                                >
                                  {renderFacilityIcon(facility.trim())}
                                  <span className="ml-1">
                                    {facility.trim()}
                                  </span>
                                </div>
                              ))}
                          {item.fasilitasKamar &&
                            item.fasilitasKamar.split(",").length > 3 && (
                              <div className="flex items-center bg-gray-50 text-gray-500 px-2 py-1 rounded-full text-xs">
                                <span>
                                  +{item.fasilitasKamar.split(",").length - 3}{" "}
                                  lainnya
                                </span>
                              </div>
                            )}
                        </div>
                      </div>

                      <button
                        onClick={() =>
                          isAvailable &&
                          navigate(`/pesanHotelPelanggan/${item.idTypeKamar}`)
                        }
                        className={`w-full py-2 px-4 rounded-lg text-white font-medium transition-colors duration-300 ${
                          isAvailable
                            ? "bg-indigo-500 hover:bg-indigo-600"
                            : "bg-gray-300 cursor-not-allowed"
                        }`}
                        disabled={!isAvailable}
                      >
                        {isAvailable ? "Pesan Kamar" : "Kamar Tidak Tersedia"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex justify-center items-center h-64">
              <p className="text-gray-500">
                Tidak ada kamar yang sesuai dengan pencarian Anda
              </p>
            </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default MenuHotelPelanggan;