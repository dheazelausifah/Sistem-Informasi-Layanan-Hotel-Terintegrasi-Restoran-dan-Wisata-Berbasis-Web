import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Minus,
  Plus,
  Bell,
  ShoppingCart,
  Clock,
  Tag,
  Info,
  MapPin,
  Coffee,
} from "lucide-react";
import SidebarPelanggan, {
  MobileMenuButton,
} from "../SidebarPelanggan/SidebarPelanggan";
import TambahBerhasil from "../../resto/alert/TambahBerhasil";

const PesanRestoPelanggan = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  // State for sidebar visibility
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const toggleSidebar = () => setSidebarVisible(!sidebarVisible);

  // User state
  const [userName, setUserName] = useState("");
  const [cartCount, setCartCount] = useState(0);

  // Menu item state
  const [menuItem, setMenuItem] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [jenisPesanan, setJenisPesanan] = useState("");
  const [nomorMeja, setNomorMeja] = useState("");
  const [mejaList, setMejaList] = useState([]);
  const [tersediaMeja, setTersediaMeja] = useState([]);
  const [selectedDateTime, setSelectedDateTime] = useState("");
  const [loading, setLoading] = useState(true);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);

  // Check authentication
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginpelanggan");
      return;
    }

    // Get user data from sessionStorage
    const userData = JSON.parse(sessionStorage.getItem("userData") || "{}");
    setUserName(userData.namaPelanggan || "Pelanggan");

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

  // Fetch menu item data
  useEffect(() => {
    const fetchMenuById = async () => {
      try {
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/menu/${id}`
        );
        if (!response.ok) {
          throw new Error("Menu item not found");
        }
        const data = await response.json();
        setMenuItem(data);
        setLoading(false);
      } catch (err) {
        console.error("Gagal mengambil data menu:", err);
        navigate("/menurestopelanggan");
      }
    };

    fetchMenuById();
  }, [id, navigate]);

  // Fetch meja data
  useEffect(() => {
    const fetchMejaData = async () => {
      try {
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/allmeja`
        );
        const data = await response.json();
        setMejaList(data);
        // Filter meja yang tersedia
        const availableMeja = data.filter(
          (meja) => meja.statusMeja === "tersedia"
        );
        setTersediaMeja(availableMeja);
      } catch (err) {
        console.error("Gagal mengambil data meja:", err);
      }
    };

    fetchMejaData();
  }, []);

  const decreaseQuantity = () => {
    if (quantity > 1) {
      setQuantity(quantity - 1);
      setErrorMessage("");
    }
  };

  const increaseQuantity = () => {
    setQuantity(quantity + 1);
    setErrorMessage("");
  };

  const handleJenisPesananChange = (e) => {
    const value = e.target.value;
    setJenisPesanan(value);
    // Reset nomor meja jika tidak mengandung "Dine in"
    if (!value.includes("Dine in")) {
      setNomorMeja("");
    }
  };

  // Set default min date-time (now)
  const getMinDateTime = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");

    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  // Format date and time for display
  const formatDateTime = (dateTimeStr) => {
    if (!dateTimeStr) return "Tidak ada waktu terpilih";

    const dateTime = new Date(dateTimeStr);

    // Format date in Indonesian format
    const dateOptions = { day: "numeric", month: "long", year: "numeric" };
    const formattedDate = dateTime.toLocaleDateString("id-ID", dateOptions);

    // Format time
    const timeOptions = { hour: "2-digit", minute: "2-digit" };
    const formattedTime = dateTime.toLocaleTimeString("id-ID", timeOptions);

    return `${formattedDate} pukul ${formattedTime}`;
  };

  // Calculate total price
  const totalBayar =
    menuItem && quantity > 0 ? parseInt(menuItem.hargaMenu) * quantity : 0;

  // Handle adding item to cart
  const handleAddToCart = () => {
    // Validation
    if (!selectedDateTime) {
      setErrorMessage("Tanggal dan waktu kehadiran harus diisi");
      return;
    }

    if (!jenisPesanan) {
      setErrorMessage("Jenis pesanan harus dipilih");
      return;
    }

    if (jenisPesanan.includes("Dine in") && !nomorMeja) {
      setErrorMessage("Nomor meja harus dipilih untuk layanan Dine in");
      return;
    }

    // Create the order item with required format
    const orderItem = {
      idMenu: menuItem._id || menuItem.id || menuItem.idMenu,
      namaMenu: menuItem.namaMenu,
      hargaMenu: menuItem.hargaMenu,
      fotoMenu: menuItem.fotoMenu,
      deskripsiMenu: menuItem.deskripsiMenu,
      jumlah: quantity,
      jumlahPesan: quantity,
      totalBayar: Number(menuItem.hargaMenu) * quantity,
      catatan: notes,
      catatanPesanan: notes,
      jenisPesanan,
      nomorMeja: jenisPesanan.includes("Dine in") ? nomorMeja : "-",
      tanggalPesan: new Date().toLocaleDateString("id-ID"),
      tanggalKehadiran: selectedDateTime,
      statusMakanan: "menunggu",
    };

    // Use only one storage key for restaurant items
    const existingItems = JSON.parse(
      sessionStorage.getItem("rincianPesananResto") || "[]"
    );

    // Check if item with same ID already exists
    const existingItemIndex = existingItems.findIndex(
      (existingItem) => existingItem.idMenu === orderItem.idMenu
    );

    if (existingItemIndex >= 0) {
      // Update existing item
      existingItems[existingItemIndex].jumlah += quantity;
      existingItems[existingItemIndex].jumlahPesan += quantity;
      existingItems[existingItemIndex].totalBayar =
        existingItems[existingItemIndex].hargaMenu *
        existingItems[existingItemIndex].jumlah;

      // Update notes if provided
      if (notes) {
        existingItems[existingItemIndex].catatan = notes;
        existingItems[existingItemIndex].catatanPesanan = notes;
      }

      // Update tanggalKehadiran with the selected date and time
      existingItems[existingItemIndex].tanggalKehadiran = selectedDateTime;
    } else {
      // Add new item
      existingItems.push(orderItem);
    }

    // Save the updated items back to sessionStorage
    sessionStorage.setItem(
      "rincianPesananResto",
      JSON.stringify(existingItems)
    );

    // Update cart count
    const tourismItems = JSON.parse(
      sessionStorage.getItem("rincianPesanan") || "[]"
    );
    const hotelItems = JSON.parse(
      sessionStorage.getItem("rincianPesananHotel") || "[]"
    );
    const totalCount =
      tourismItems.length + existingItems.length + hotelItems.length;
    setCartCount(totalCount);

    // Show success modal
    setIsSuccessModalOpen(true);
  };

  const handleBatal = () => {
    navigate("/menurestopelanggan");
  };

  if (loading || !menuItem) {
    return (
      <div className="flex h-screen bg-gray-50 overflow-hidden">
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

        <div className="flex-1 flex flex-col h-full overflow-hidden">
          <header className="bg-white shadow-sm p-4 flex items-center flex-shrink-0">
            <div className="md:hidden">
              <MobileMenuButton onClick={toggleSidebar} />
            </div>
            <div className="flex items-center">
              <div className="animate-pulse bg-gray-200 h-6 w-36 rounded"></div>
            </div>
          </header>
          <div className="flex-1 p-6 flex justify-center items-center overflow-auto">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
              <p className="mt-4 text-gray-600">Memuat data menu...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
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
        {/* Header - Fixed */}
        <header className="bg-white shadow-sm sticky top-0 z-10 flex-shrink-0">
          <div className="flex justify-between items-center px-4 py-3">
            <div className="flex items-center space-x-3">
              {/* Mobile menu button */}
              <div className="md:hidden">
                <MobileMenuButton onClick={toggleSidebar} />
              </div>
              <button
                onClick={handleBatal}
                className="hover:bg-gray-100 p-2 rounded-full transition"
              >
                <ArrowLeft size={20} className="text-gray-700" />
              </button>
              <h1 className="text-lg font-medium">Kembali</h1>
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
              <div className="relative">
                <div className="h-8 w-8 rounded-full bg-gradient-to-r from-blue-400 to-blue-600 flex items-center justify-center">
                  <span className="text-white font-medium">
                    {userName.charAt(0).toUpperCase()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content - Scrollable */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-4 md:p-6">
            <div className="max-w-4xl mx-auto">
              {/* Menu Details Card */}
              <div className="bg-white rounded-xl shadow-md overflow-hidden mb-6">
                {/* Menu Image */}
                <div className="relative h-56 md:h-72 overflow-hidden">
                  <img
                    src={
                      menuItem.fotoMenu
                        ? `${process.env.REACT_APP_API_URL}${menuItem.fotoMenu}`
                        : "/placeholder.jpg"
                    }
                    alt={menuItem.namaMenu}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-4 right-4 bg-gradient-to-r from-green-400 to-green-600 text-white px-3 py-1 rounded-full font-medium text-sm flex items-center shadow-md">
                    <span className="mr-1 h-2 w-2 rounded-full bg-white animate-pulse"></span>
                    {menuItem.statusKetersediaan || "Tersedia"}
                  </div>
                </div>

                {/* Menu Info */}
                <div className="p-5">
                  <h2 className="text-2xl font-bold text-gray-800 mb-2">
                    {menuItem.namaMenu}
                  </h2>
                  <p className="text-gray-600 mb-4 line-clamp-3">
                    {menuItem.deskripsiMenu || "Deskripsi menu tidak tersedia"}
                  </p>

                  <div className="flex items-center space-x-1 mb-2 text-blue-600 font-semibold text-lg">
                    <span>
                      Rp {parseInt(menuItem.hargaMenu).toLocaleString()}
                    </span>
                    <span className="text-gray-400">/porsi</span>
                  </div>
                </div>
              </div>

              {/* Form Card */}
              <div className="bg-white rounded-xl shadow-md overflow-hidden p-5 md:p-6 mb-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-5 flex items-center">
                  <Info size={18} className="mr-2 text-blue-500" />
                  Detail Pemesanan
                </h3>

                <div className="space-y-6">
                  {/* Tanggal & Waktu Kehadiran */}
                  <div className="space-y-2">
                    <label className="flex items-center text-gray-700 font-medium">
                      <Clock size={16} className="mr-2 text-blue-500" />
                      Tanggal & Waktu Kehadiran{" "}
                      <span className="text-red-500 ml-1">*</span>
                    </label>
                    <input
                      type="datetime-local"
                      value={selectedDateTime}
                      onChange={(e) => setSelectedDateTime(e.target.value)}
                      min={getMinDateTime()}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-200"
                    />
                    {selectedDateTime && (
                      <p className="text-sm text-gray-600 mt-1 bg-blue-50 p-2 rounded-md flex items-center">
                        <Clock size={14} className="mr-2 text-blue-500" />
                        {formatDateTime(selectedDateTime)}
                      </p>
                    )}
                  </div>

                  {/* Jenis Pesanan */}
                  <div className="space-y-2">
                    <label className="flex items-center text-gray-700 font-medium">
                      <Tag size={16} className="mr-2 text-blue-500" />
                      Jenis Pesanan <span className="text-red-500 ml-1">*</span>
                    </label>
                    <select
                      className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-200 text-gray-700 bg-white"
                      value={jenisPesanan}
                      onChange={handleJenisPesananChange}
                    >
                      <option value="">Pilih Jenis Pesanan</option>
                      <option value="Dine in">Dine in - Makan di tempat</option>
                      <option value="Take away">Take away - Bawa pulang</option>
                    </select>
                  </div>

                  {/* Nomor Meja */}
                  {jenisPesanan && jenisPesanan.includes("Dine in") && (
                    <div className="space-y-2">
                      <label className="flex items-center text-gray-700 font-medium">
                        <MapPin size={16} className="mr-2 text-blue-500" />
                        Nomor Meja <span className="text-red-500 ml-1">*</span>
                      </label>

                      {tersediaMeja.length > 0 ? (
                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 mt-2">
                          {mejaList.map((meja) => (
                            <div
                              key={meja.idMeja}
                              onClick={() => {
                                if (meja.statusMeja === "tersedia") {
                                  setNomorMeja(meja.idMeja);
                                }
                              }}
                              className={`
                                py-2 px-1 rounded-lg text-center font-medium cursor-pointer transition-all duration-200
                                ${
                                  meja.statusMeja === "tersedia"
                                    ? nomorMeja === meja.idMeja
                                      ? "bg-blue-500 text-white shadow-md transform scale-105"
                                      : "bg-white border border-blue-200 text-blue-700 hover:bg-blue-50"
                                    : "bg-gray-100 text-gray-400 border border-gray-200 opacity-70 cursor-not-allowed"
                                }
                              `}
                            >
                              <div className="text-lg">{meja.nomorMeja}</div>
                              <div className="text-xs mt-1">
                                {meja.statusMeja === "tersedia"
                                  ? "Tersedia"
                                  : "Terpakai"}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="w-full rounded-lg px-4 py-3 bg-red-50 text-red-600 border border-red-100 flex items-center">
                          <span className="mr-2">🚫</span>
                          Maaf, semua meja sedang terpakai
                        </div>
                      )}
                    </div>
                  )}

                  {/* Jumlah Pesanan */}
                  <div className="space-y-2">
                    <label className="flex items-center text-gray-700 font-medium">
                      <Coffee size={16} className="mr-2 text-blue-500" />
                      Jumlah Pesanan
                    </label>
                    <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                      <div className="flex justify-between items-center">
                        <div>
                          <div className="text-gray-700 font-medium mb-1">
                            Harga Menu
                          </div>
                          <div className="text-blue-600 font-bold text-xl">
                            Rp {parseInt(menuItem.hargaMenu).toLocaleString()}
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            *Minimal Pembelian 1 Item
                          </div>
                        </div>
                        <div className="flex items-center space-x-3">
                          <button
                            onClick={decreaseQuantity}
                            className={`
                              h-10 w-10 rounded-full flex items-center justify-center transition-all
                              ${
                                quantity <= 1
                                  ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                                  : "bg-red-100 text-red-500 hover:bg-red-200"
                              }
                            `}
                            disabled={quantity <= 1}
                            aria-label="Kurangi jumlah"
                          >
                            <Minus size={18} />
                          </button>
                          <span className="font-bold text-lg w-8 text-center">
                            {quantity}
                          </span>
                          <button
                            onClick={increaseQuantity}
                            className="h-10 w-10 rounded-full bg-blue-100 text-blue-500 hover:bg-blue-200 flex items-center justify-center transition-all"
                            aria-label="Tambah jumlah"
                          >
                            <Plus size={18} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Total Harga */}
                  <div className="rounded-lg bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 p-4">
                    <div className="flex justify-between items-center">
                      <div className="text-gray-700 font-medium">
                        Total Harga
                      </div>
                      <div className="text-blue-700 font-bold text-2xl">
                        Rp {totalBayar.toLocaleString()}
                      </div>
                    </div>
                    <div className="text-blue-600 text-sm mt-1 text-right">
                      ({quantity} item x Rp{" "}
                      {parseInt(menuItem.hargaMenu).toLocaleString()})
                    </div>
                  </div>

                  {/* Notes */}
                  <div className="space-y-2">
                    <label className="flex items-center text-gray-700 font-medium">
                      <Info size={16} className="mr-2 text-blue-500" />
                      Catatan Tambahan
                    </label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Contoh: Tidak pedas, tanpa bawang, dll."
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-200 min-h-24"
                      rows="3"
                    />
                  </div>

                  {/* Error Message */}
                  {errorMessage && (
                    <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg flex items-center">
                      <span className="mr-2">⚠️</span>
                      {errorMessage}
                    </div>
                  )}

                  {/* Buttons */}
                  <div className="flex flex-col md:flex-row justify-between gap-3 pt-2">
                    <button
                      onClick={handleBatal}
                      className="flex-1 bg-white border border-gray-300 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-50 transition duration-200 flex items-center justify-center"
                    >
                      Batal
                    </button>
                    <button
                      onClick={handleAddToCart}
                      className={`
                        flex-1 py-3 rounded-lg font-medium flex items-center justify-center transition duration-200
                        ${
                          !selectedDateTime ||
                          !jenisPesanan ||
                          (jenisPesanan.includes("Dine in") && !nomorMeja)
                            ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                            : "bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white shadow-md"
                        }
                      `}
                      disabled={
                        !selectedDateTime ||
                        !jenisPesanan ||
                        (jenisPesanan.includes("Dine in") && !nomorMeja)
                      }
                    >
                      <ShoppingCart size={18} className="mr-2" />
                      Tambah ke Keranjang
                    </button>
                  </div>

                  {/* Validation Messages */}
                  {(!selectedDateTime ||
                    !jenisPesanan ||
                    (jenisPesanan.includes("Dine in") && !nomorMeja)) && (
                    <div className="mt-1 text-sm text-red-500">
                      <p>Mohon lengkapi:</p>
                      <ul className="list-disc list-inside ml-2">
                        {!selectedDateTime && (
                          <li>Tanggal & waktu kehadiran</li>
                        )}
                        {!jenisPesanan && <li>Jenis pesanan</li>}
                        {jenisPesanan.includes("Dine in") && !nomorMeja && (
                          <li>Nomor meja</li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Success Modal */}
      {isSuccessModalOpen && (
        <TambahBerhasil onClose={() => navigate("/keranjangPelanggan")} />
      )}
    </div>
  );
};

export default PesanRestoPelanggan;
