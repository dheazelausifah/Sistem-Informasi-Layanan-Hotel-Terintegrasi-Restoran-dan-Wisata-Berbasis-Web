import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  Bell,
  ShoppingCart,
  Wifi,
  Tv,
  Bath,
  Car,
  Coffee,
  Phone,
} from "lucide-react";
import SidebarPelanggan, {
  MobileMenuButton,
} from "../SidebarPelanggan/SidebarPelanggan";

const PesanHotelPelanggan = () => {
  const { idTypeKamar } = useParams();
  const navigate = useNavigate();

  // State Management
  const [userName, setUserName] = useState("");
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  // Hotel room data
  const [typeKamar, setTypeKamar] = useState(null);
  const [jumlahKamarTersedia, setJumlahKamarTersedia] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // Booking form data
  const [tanggalBooking] = useState(new Date().toISOString().split("T")[0]);
  const [tanggalCheckin, setTanggalCheckin] = useState("");
  const [tanggalCheckout, setTanggalCheckout] = useState("");
  const [jumlahTamu, setJumlahTamu] = useState(1);
  const [jumlahPesanKamar, setJumlahPesanKamar] = useState(1);
  const [totalBayar, setTotalBayar] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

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
      return;
    }

    // Get user data from sessionStorage
    const userData = JSON.parse(sessionStorage.getItem("userData") || "{}");
    setUserName(userData.namaPelanggan || "");

    // Get cart items count from all storage keys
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

    setCartCount(totalCount);
  }, [navigate]);

  // Fetch hotel room type data
  useEffect(() => {
    const fetchHotelById = async () => {
      // Validate idTypeKamar
      if (!idTypeKamar) {
        setErrorMessage("ID Tipe Kamar tidak valid");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");

        // Fetch type kamar
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/TypeKamar/${idTypeKamar}`
        );
        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const data = await response.json();
        console.log("Data tipe kamar yang diterima:", data);

        // Mengambil jumlahKamarTersedia langsung dari typeKamar
        const tersedia = data.jumlahKamarTersedia || 0;
        console.log("Jumlah kamar tersedia dari typeKamar:", tersedia);

        setJumlahKamarTersedia(tersedia);
        setTypeKamar(data);
        setLoading(false);
      } catch (error) {
        console.error("Gagal mengambil data hotel:", error);
        setErrorMessage("Gagal memuat data hotel. Silakan coba lagi nanti.");
        setJumlahKamarTersedia(0);
        setLoading(false);
      }
    };

    // Only fetch if idTypeKamar is present
    if (idTypeKamar) {
      fetchHotelById();
    }
  }, [idTypeKamar]);

  // Update totalBayar automatically when related data changes
  useEffect(() => {
    if (typeKamar && jumlahPesanKamar > 0) {
      const duration = calculateDuration();
      const newTotalBayar =
        parseInt(typeKamar.hargaKamar) * jumlahPesanKamar * duration;
      setTotalBayar(newTotalBayar);
    } else {
      setTotalBayar(0);
    }
  }, [typeKamar, jumlahPesanKamar, tanggalCheckin, tanggalCheckout]);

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

  // Helper function to calculate duration in days
  const calculateDuration = () => {
    if (!tanggalCheckin || !tanggalCheckout) return 0;

    const checkin = new Date(tanggalCheckin);
    const checkout = new Date(tanggalCheckout);

    // Calculate difference in milliseconds, convert to days
    const diffTime = Math.abs(checkout - checkin);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return diffDays;
  };

  // Helper function to render facility icons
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

  // Event handlers
  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  const handleBack = () => {
    navigate(-1);
  };

  // Validate that jumlah pesan kamar doesn't exceed availability
  const handleJumlahPesanKamarChange = (value) => {
    const jumlah = parseInt(value) || 0;
    if (jumlahKamarTersedia > 0 && jumlah > jumlahKamarTersedia) {
      setErrorMessage(
        `Jumlah kamar tidak boleh melebihi ketersediaan (${jumlahKamarTersedia})`
      );
      setJumlahPesanKamar(jumlahKamarTersedia);
    } else {
      setErrorMessage("");
      setJumlahPesanKamar(jumlah);
    }
  };

  // Validate that jumlah tamu doesn't exceed total room capacity
  const handleJumlahTamuChange = (value) => {
    const jumlah = parseInt(value) || 0;
    if (typeKamar && jumlahPesanKamar > 0) {
      const kapasitasTotal =
        parseInt(typeKamar.kapasitasKamar) * jumlahPesanKamar;
      if (jumlah > kapasitasTotal) {
        setErrorMessage(
          `Jumlah tamu tidak boleh melebihi kapasitas total (${kapasitasTotal} orang)`
        );
        setJumlahTamu(kapasitasTotal);
      } else {
        setErrorMessage("");
        setJumlahTamu(jumlah);
      }
    } else {
      setJumlahTamu(jumlah);
    }
  };

  // Validate that checkout date isn't before checkin date
  const handleTanggalCheckoutChange = (date) => {
    if (tanggalCheckin && new Date(date) < new Date(tanggalCheckin)) {
      setErrorMessage("Tanggal checkout tidak boleh sebelum tanggal checkin");
      setTanggalCheckout("");
    } else {
      setErrorMessage("");
      setTanggalCheckout(date);
    }
  };

  // Handle add to cart
  const handleTambah = () => {
    // Validate before adding order
    if (!tanggalCheckin || !tanggalCheckout) {
      setErrorMessage("Tanggal check-in dan check-out harus diisi");
      return;
    }

    if (jumlahPesanKamar > jumlahKamarTersedia) {
      setErrorMessage(
        `Jumlah kamar tidak boleh melebihi ketersediaan (${jumlahKamarTersedia})`
      );
      return;
    }

    if (new Date(tanggalCheckout) < new Date(tanggalCheckin)) {
      setErrorMessage("Tanggal checkout tidak boleh sebelum tanggal checkin");
      return;
    }

    // Validate room capacity
    if (typeKamar && jumlahPesanKamar > 0) {
      const kapasitasTotal =
        parseInt(typeKamar.kapasitasKamar) * jumlahPesanKamar;
      if (jumlahTamu > kapasitasTotal) {
        setErrorMessage(
          `Jumlah tamu tidak boleh melebihi kapasitas total (${kapasitasTotal} orang)`
        );
        return;
      }
    }

    const dataBaru = {
      idTypeKamar: typeKamar._id || typeKamar.id || typeKamar.idTypeKamar,
      namaTypeKamar: typeKamar.namaTypeKamar,
      fasilitasKamar: typeKamar.fasilitasKamar,
      hargaKamar: parseInt(typeKamar.hargaKamar),
      kapasitasKamar: parseInt(typeKamar.kapasitasKamar),
      fotoHotel: typeKamar.imageTypeKamar,
      tanggalBooking,
      tanggalCheckin,
      tanggalCheckout,
      jumlahTamu,
      jumlahPesanKamar,
      asalBooking: "Web", // Default "Web"
      totalBayar,
      statusBooking: "Booking", // Default "Booking"
      durasi: calculateDuration(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    console.log(dataBaru);
    // Get existing data (if any)
    const existing = JSON.parse(
      sessionStorage.getItem("rincianPesananHotel") || "[]"
    );
    existing.push(dataBaru);
    sessionStorage.setItem("rincianPesananHotel", JSON.stringify(existing));

    // Update cart count in parent window if available
    const tourismItems = JSON.parse(
      sessionStorage.getItem("rincianPesanan") || "[]"
    );
    const restoItems = JSON.parse(
      sessionStorage.getItem("rincianPesananResto") || "[]"
    );
    const hotelItems = existing;

    if (window && window.updateCartCount) {
      window.updateCartCount(
        tourismItems.length + restoItems.length + hotelItems.length
      );
    }

    // Redirect to cart
    navigate("/keranjangPelanggan");
  };

  // Render loading state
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

  // Render error state if no room type is found
  if (!typeKamar) {
    return (
      <div className="flex min-h-screen bg-gray-100">
        <SidebarPelanggan userName={userName} />
        <div className="flex-1 flex items-center justify-center flex-col space-y-4">
          <p className="text-red-500">
            {errorMessage || "Tipe kamar tidak ditemukan"}
          </p>
          <div className="flex space-x-4">
            <button
              onClick={() => navigate("/menuHotelPelanggan")}
              className="bg-indigo-500 text-white px-4 py-2 rounded hover:bg-indigo-600 transition-colors"
            >
              Kembali ke Daftar Kamar
            </button>
            <button
              onClick={handleBack}
              className="bg-gray-200 text-gray-800 px-4 py-2 rounded hover:bg-gray-300 transition-colors"
            >
              Halaman Sebelumnya
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main render method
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
        </div>

        {/* Page Header */}
        <div className="bg-indigo-50 shadow-sm">
          <div className="flex items-center p-4">
            <button onClick={handleBack} className="mr-2">
              <ChevronLeft size={24} className="text-gray-700" />
            </button>
            <h2 className="text-lg font-semibold text-indigo-800">
              Pesan Kamar Hotel
            </h2>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="max-w-4xl mx-auto">
            {/* Hotel Room Card */}
            <div className="bg-white rounded-lg shadow-md overflow-hidden mb-6">
              <div className="md:flex">
                <div className="md:w-1/3">
                  <img
                    src={`${process.env.REACT_APP_API_URL}${typeKamar.imageTypeKamar}`}
                    alt={typeKamar.namaTypeKamar}
                    className="w-full h-48 md:h-full object-cover"
                    onError={(e) => {
                      e.target.src = "/placeholder.jpg";
                    }}
                  />
                </div>
                <div className="p-4 md:w-2/3">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="text-xl font-bold text-gray-800">
                      {typeKamar.namaTypeKamar}
                    </h3>
                    <div className="text-right">
                      <div className="text-xs text-gray-500">
                        Harga per malam
                      </div>
                      <div className="text-lg font-bold text-green-600">
                        Rp {parseInt(typeKamar.hargaKamar).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <div className="text-sm text-gray-600">
                      <span className="font-medium">Kapasitas:</span>{" "}
                      {typeKamar.kapasitasKamar} orang/kamar
                    </div>
                    <div className="text-sm text-gray-600">
                      <span className="font-medium">Tersedia:</span>{" "}
                      {jumlahKamarTersedia} kamar
                    </div>
                  </div>

                  {/* Facilities */}
                  <div className="mb-4">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">
                      Fasilitas Kamar:
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {typeKamar.fasilitasKamar &&
                        typeKamar.fasilitasKamar
                          .split(",")
                          .map((facility, index) => (
                            <div
                              key={index}
                              className="flex items-center bg-blue-50 text-blue-700 px-2 py-1 rounded-full text-xs"
                            >
                              {renderFacilityIcon(facility.trim())}
                              <span className="ml-1">{facility.trim()}</span>
                            </div>
                          ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Booking Form */}
            <div className="bg-white rounded-lg shadow-md p-6 mb-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 border-b pb-2">
                Detail Pemesanan
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tanggal Check-in
                  </label>
                  <input
                    type="date"
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={tanggalCheckin}
                    onChange={(e) => setTanggalCheckin(e.target.value)}
                    min={new Date().toISOString().split("T")[0]}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tanggal Check-out
                  </label>
                  <input
                    type="date"
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={tanggalCheckout}
                    onChange={(e) =>
                      handleTanggalCheckoutChange(e.target.value)
                    }
                    min={
                      tanggalCheckin || new Date().toISOString().split("T")[0]
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Jumlah Kamar{" "}
                    <span className="text-xs text-gray-500">
                      (Maks: {jumlahKamarTersedia})
                    </span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={jumlahKamarTersedia}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={jumlahPesanKamar}
                    onChange={(e) =>
                      handleJumlahPesanKamarChange(e.target.value)
                    }
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Jumlah Tamu{" "}
                    <span className="text-xs text-gray-500">
                      (Maks:{" "}
                      {jumlahPesanKamar > 0
                        ? parseInt(typeKamar.kapasitasKamar) * jumlahPesanKamar
                        : 0}{" "}
                      orang)
                    </span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={
                      jumlahPesanKamar > 0
                        ? parseInt(typeKamar.kapasitasKamar) * jumlahPesanKamar
                        : 0
                    }
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={jumlahTamu}
                    onChange={(e) => handleJumlahTamuChange(e.target.value)}
                  />
                </div>
              </div>

              {/* Summary */}
              <div className="bg-gray-50 p-4 rounded-lg mb-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-gray-700">
                    Harga per malam
                  </span>
                  <span className="text-sm font-medium">
                    Rp {parseInt(typeKamar.hargaKamar).toLocaleString()}
                  </span>
                </div>

                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-gray-700">
                    Jumlah kamar
                  </span>
                  <span className="text-sm font-medium">
                    {jumlahPesanKamar}
                  </span>
                </div>

                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-gray-700">
                    Durasi menginap
                  </span>
                  <span className="text-sm font-medium">
                    {calculateDuration()} malam
                  </span>
                </div>

                <div className="border-t border-gray-200 mt-2 pt-2 flex justify-between items-center">
                  <span className="text-base font-semibold text-gray-800">
                    Total Bayar
                  </span>
                  <span className="text-lg font-bold text-green-600">
                    Rp {totalBayar.toLocaleString()}
                  </span>
                </div>
              </div>

              {errorMessage && (
                <div className="bg-red-50 text-red-600 p-3 rounded-md mb-4">
                  {errorMessage}
                </div>
              )}

              <div className="flex justify-between">
                <button
                  onClick={handleBack}
                  className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-2 px-4 rounded-md transition-colors"
                >
                  Kembali
                </button>

                <button
                  onClick={handleTambah}
                  className={`bg-indigo-500 hover:bg-indigo-600 text-white font-medium py-2 px-6 rounded-md transition-colors ${
                    !tanggalCheckin ||
                    !tanggalCheckout ||
                    calculateDuration() === 0 ||
                    errorMessage
                      ? "opacity-50 cursor-not-allowed"
                      : ""
                  }`}
                  disabled={
                    !tanggalCheckin ||
                    !tanggalCheckout ||
                    calculateDuration() === 0 ||
                    !!errorMessage
                  }
                >
                  Tambah ke Keranjang
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PesanHotelPelanggan;
