import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import SidebarPelanggan, {
  MobileMenuButton,
} from "../SidebarPelanggan/SidebarPelanggan";
import TambahBerhasil from "../../resto/alert/TambahBerhasil";
import {
  Bell,
  Calendar,
  MinusCircle,
  PlusCircle,
  ShoppingCart,
  Clock,
} from "lucide-react";

const PesanWisataPelanggan = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  // State for sidebar visibility - updated to match MenuWisataPelanggan
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const toggleSidebar = () => setSidebarVisible(!sidebarVisible);

  const [wisata, setWisata] = useState(null);
  const [tanggalKunjungan, setTanggalKunjungan] = useState("");
  // Tetapkan jam operasional sebagai nilai tetap
  const jamOperasional = {
    Senin: "08:00-18:00",
    Selasa: "08:00-18:00",
    Rabu: "08:00-18:00",
    Kamis: "08:00-18:00",
    Jumat: "08:00-18:00",
    Sabtu: "08:00-18:00",
    Minggu: "08:00-18:00",
  };

  // Default jenisPesanan to "reservasi" as requested
  const [jenisPesanan] = useState("reservasi");
  const [jumlahTiket, setJumlahTiket] = useState(1); // Start with 1 ticket

  // New states for time selection (only for paket tourism)
  const [jamMulai, setJamMulai] = useState("08:00");
  const [jamAkhir, setJamAkhir] = useState("18:00");

  const [errorMessage, setErrorMessage] = useState("");
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  // const [showNotifications, setShowNotifications] = useState(false);
  const [userName, setUserName] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  // Calculate total based on ticket price and quantity
  const totalBayar =
    wisata && jumlahTiket > 0 ? parseInt(wisata.hargaWisata) * jumlahTiket : 0;

  // Check if current wisata is paket type
  const isPaketWisata =
    wisata &&
    wisata.jenisWisata &&
    wisata.jenisWisata.toLowerCase() === "paket";

  // Generate time options (08:00 to 18:00)
  const generateTimeOptions = () => {
    const times = [];
    for (let hour = 8; hour <= 18; hour++) {
      const timeString = `${hour.toString().padStart(2, "0")}:00`;
      times.push(timeString);
    }
    return times;
  };

  // Validate time selection
  const validateTimeSelection = () => {
    if (!isPaketWisata) return true; // No validation needed for reguler

    const startTime = parseInt(jamMulai.split(":")[0]);
    const endTime = parseInt(jamAkhir.split(":")[0]);

    if (startTime < 8 || startTime > 18) {
      return "Jam mulai harus antara 08:00 - 18:00";
    }

    if (endTime < 8 || endTime > 18) {
      return "Jam akhir harus antara 08:00 - 18:00";
    }

    if (startTime >= endTime) {
      return "Jam mulai harus lebih awal dari jam akhir";
    }

    return true;
  };

  // Handle jam mulai change
  const handleJamMulaiChange = (newJamMulai) => {
    setJamMulai(newJamMulai);

    // Auto-adjust jam akhir if it's not greater than jam mulai
    const startHour = parseInt(newJamMulai.split(":")[0]);
    const endHour = parseInt(jamAkhir.split(":")[0]);

    if (endHour <= startHour) {
      // Set jam akhir to at least 1 hour after jam mulai, but not exceed 18:00
      const newEndHour = Math.min(startHour + 1, 18);
      setJamAkhir(`${newEndHour.toString().padStart(2, "0")}:00`);
    }

    setErrorMessage("");
  };

  // Handle jam akhir change
  const handleJamAkhirChange = (newJamAkhir) => {
    setJamAkhir(newJamAkhir);
    setErrorMessage("");
  };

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
  }, [navigate]);

  // Toggle notifications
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

  // Fetch wisata data
  useEffect(() => {
    const fetchWisataById = async () => {
      try {
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/wisata/${id}`
        );
        const data = await response.json();

        // Set default availability if not provided
        if (!data.jumlahKetersediaan && data.jumlahKetersediaan !== 0) {
          data.jumlahKetersediaan = 100;
        }

        setWisata(data);
      } catch (err) {
        console.error("Gagal mengambil data wisata:", err);
      }
    };

    fetchWisataById();
  }, [id]);

  // Handle ticket quantity changes
  const handleDecreaseTiket = () => {
    if (jumlahTiket > 1) {
      setJumlahTiket(jumlahTiket - 1);
      setErrorMessage("");
    }
  };

  const handleIncreaseTiket = () => {
    if (wisata && jumlahTiket < wisata.jumlahKetersediaan) {
      setJumlahTiket(jumlahTiket + 1);
      setErrorMessage("");
    } else if (wisata) {
      setErrorMessage(
        `Jumlah tiket tidak boleh melebihi ketersediaan (${wisata.jumlahKetersediaan})`
      );
    }
  };

  // Handle form submission
  const handleLanjutkan = () => {
    // Validation
    if (!tanggalKunjungan) {
      setErrorMessage("Tanggal kunjungan harus diisi");
      return;
    }

    if (jumlahTiket < 1) {
      setErrorMessage("Minimal pembelian 1 tiket");
      return;
    }

    if (wisata && jumlahTiket > wisata.jumlahKetersediaan) {
      setErrorMessage(
        `Jumlah tiket tidak boleh melebihi ketersediaan (${wisata.jumlahKetersediaan})`
      );
      return;
    }

    // Validate time selection for paket wisata
    const timeValidation = validateTimeSelection();
    if (timeValidation !== true) {
      setErrorMessage(timeValidation);
      return;
    }

    // Prepare data to save
    const dataBaru = {
      idWisata: wisata._id || wisata.id || wisata.idWisata,
      namaWisata: wisata.namaWisata,
      deskripsiWisata: wisata.deskripsiWisata,
      hargaWisata: parseInt(wisata.hargaWisata),
      fotoWisata: wisata.fotoWisata,
      jenisWisata: wisata.jenisWisata,
      tanggalKunjungan,
      jamMulai: isPaketWisata ? jamMulai : "08:00",
      jamAkhir: isPaketWisata ? jamAkhir : "18:00",
      jenisPesanan, // Default to reservasi
      jumlahTiket,
      totalBayar,
      tanggalPesan: new Date().toLocaleDateString("id-ID"),
    };
    console.log(dataBaru);

    // Save to sessionStorage
    const existing = JSON.parse(
      sessionStorage.getItem("rincianPesanan") || "[]"
    );
    existing.push(dataBaru);
    sessionStorage.setItem("rincianPesanan", JSON.stringify(existing));
    // Get all items for complete cart count
    const restoItems = JSON.parse(
      sessionStorage.getItem("rincianPesananResto") || "[]"
    );
    const hotelItems = JSON.parse(
      sessionStorage.getItem("rincianPesananHotel") || "[]"
    );

    // Update cart count with TOTAL items from all categories
    const totalCount = existing.length + restoItems.length + hotelItems.length;
    setCartCount(totalCount);

    // Show success modal
    setIsSuccessModalOpen(true);
  };

  const handleBatal = () => {
    navigate("/menuWisataPelanggan");
  };

  if (!wisata)
    return (
      <div className="flex h-screen bg-gray-100">
        {/* Desktop Sidebar - Fixed positioning */}
        <div className="hidden md:block md:w-64 md:fixed md:left-0 md:top-0 md:h-full md:z-30">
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

        {/* Main content area with proper margin for desktop sidebar */}
        <div className="flex-1 flex flex-col md:ml-64">
          <header className="bg-white shadow-sm p-4 flex items-center">
            <div className="md:hidden">
              <MobileMenuButton onClick={toggleSidebar} />
            </div>
            <h1 className="ml-2">Memuat data wisata...</h1>
          </header>
        </div>
      </div>
    );

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Desktop Sidebar - Fixed positioning with proper z-index */}
      <div className="hidden md:block md:w-64 md:fixed md:left-0 md:top-0 md:h-full md:z-30">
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

      {/* Main content area with proper margin and scrolling */}
      <div className="flex-1 flex flex-col md:ml-64 h-screen">
        {/* Header - Fixed at top */}
        <header className="bg-white shadow-sm flex-shrink-0 z-20 relative">
          <div className="flex justify-between items-center p-4">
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
              <div className="relative">
                <button className="relative">
                  <div className="h-6 w-6 rounded-full bg-blue-100 flex items-center justify-center">
                    <span className="text-blue-500 text-xs">
                      {userName.charAt(0).toUpperCase()}
                    </span>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Subheader - Fixed below main header */}
        <div className="bg-white p-4 border-t border-b border-gray-200 flex-shrink-0">
          <h2 className="font-medium text-gray-700">Pemesanan Wisata</h2>
        </div>

        {/* Scrollable Main Content */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-4">
            <div className="bg-white rounded-lg shadow-md p-4 md:p-6 border border-blue-200 max-w-4xl mx-auto">
              <h3 className="text-lg font-medium border-b pb-2 mb-4">
                Informasi Pemesanan Wisata
              </h3>

              <div className="space-y-4">
                {/* Nama Wisata */}
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">
                    Nama Wisata
                  </label>
                  <input
                    type="text"
                    value={wisata.namaWisata}
                    readOnly
                    className="w-full border border-gray-300 rounded p-2 bg-gray-50"
                  />
                </div>

                {/* Jenis Wisata Badge */}
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">
                    Jenis Wisata
                  </label>
                  <div className="flex items-center">
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-medium ${
                        isPaketWisata
                          ? "bg-purple-100 text-purple-800"
                          : "bg-blue-100 text-blue-800"
                      }`}
                    >
                      {wisata.jenisWisata}
                    </span>
                  </div>
                </div>

                {/* Deskripsi Wisata */}
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">
                    Deskripsi Wisata
                  </label>
                  <textarea
                    value={wisata.deskripsiWisata}
                    readOnly
                    className="w-full border border-gray-300 rounded p-2 bg-gray-50 h-20"
                  />
                </div>

                {/* Ketersediaan Tiket */}
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">
                    Ketersediaan Tiket
                  </label>
                  <div className="flex items-center bg-gray-50 border border-gray-300 rounded p-2">
                    <span className="text-blue-600 font-bold">
                      {wisata.jumlahKetersediaan}
                    </span>
                    <span className="text-gray-600 ml-2">tiket tersedia</span>
                  </div>
                </div>

                {/* Jumlah Beli Tiket */}
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">
                    Jumlah Beli Tiket
                  </label>
                  <div className="border border-gray-300 rounded p-2 bg-gray-50">
                    <div className="text-sm font-medium mb-1">Harga Tiket</div>
                    <div className="flex justify-between items-center">
                      <div>
                        <span className="text-blue-600 font-bold">
                          Rp.{parseInt(wisata.hargaWisata).toLocaleString()}
                        </span>
                        <div className="text-xs text-gray-500">
                          *Minimal Pembelian 1 Tiket
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={handleDecreaseTiket}
                          className="text-blue-600 disabled:text-gray-400"
                          disabled={jumlahTiket <= 1}
                        >
                          <MinusCircle size={20} />
                        </button>
                        <span className="font-bold">{jumlahTiket}</span>
                        <button
                          onClick={handleIncreaseTiket}
                          className="text-blue-600 disabled:text-gray-400"
                          disabled={
                            wisata && jumlahTiket >= wisata.jumlahKetersediaan
                          }
                        >
                          <PlusCircle size={20} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Total Harga */}
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">
                    Total Harga
                  </label>
                  <div className="flex items-center bg-blue-50 border border-blue-300 rounded p-3">
                    <span className="text-blue-700 font-bold text-lg">
                      Rp.{totalBayar.toLocaleString()}
                    </span>
                    <span className="text-blue-600 ml-2">
                      ({jumlahTiket} tiket x Rp.
                      {parseInt(wisata.hargaWisata).toLocaleString()})
                    </span>
                  </div>
                </div>

                {/* Tanggal Kunjungan */}
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">
                    Tanggal Kunjungan
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      value={tanggalKunjungan}
                      onChange={(e) => setTanggalKunjungan(e.target.value)}
                      className="w-full border border-gray-300 rounded p-2 pr-10"
                      placeholder="DD/MM/YYYY"
                    />
                    <Calendar
                      className="absolute right-3 top-2.5 text-gray-400"
                      size={18}
                    />
                  </div>
                  <div className="text-xs text-gray-500">
                    *Pilih Tanggal Kunjungan di wisata tujuan
                  </div>
                </div>

                {/* Time Selection - Only for Paket Wisata */}
                {isPaketWisata && (
                  <div className="space-y-3 p-4 bg-purple-50 rounded-lg border border-purple-200">
                    <div className="flex items-center space-x-2 mb-2">
                      <Clock size={18} className="text-purple-600" />
                      <span className="text-sm font-medium text-purple-800">
                        Pilih Waktu Kunjungan
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Jam Mulai */}
                      <div className="space-y-1">
                        <label className="block text-sm font-medium text-gray-700">
                          Jam Mulai Kunjungan
                        </label>
                        <select
                          value={jamMulai}
                          onChange={(e) => handleJamMulaiChange(e.target.value)}
                          className="w-full border border-gray-300 rounded p-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        >
                          {generateTimeOptions().map((time) => (
                            <option key={time} value={time}>
                              {time}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Jam Akhir */}
                      <div className="space-y-1">
                        <label className="block text-sm font-medium text-gray-700">
                          Jam Akhir Kunjungan
                        </label>
                        <select
                          value={jamAkhir}
                          onChange={(e) => handleJamAkhirChange(e.target.value)}
                          className="w-full border border-gray-300 rounded p-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        >
                          {generateTimeOptions()
                            .filter((time) => {
                              const hour = parseInt(time.split(":")[0]);
                              const startHour = parseInt(
                                jamMulai.split(":")[0]
                              );
                              return hour > startHour;
                            })
                            .map((time) => (
                              <option key={time} value={time}>
                                {time}
                              </option>
                            ))}
                        </select>
                      </div>
                    </div>

                    <div className="text-xs text-purple-600">
                      *Untuk wisata paket, Anda dapat memilih waktu kunjungan
                      sesuai kebutuhan (08:00 - 18:00)
                    </div>
                  </div>
                )}

                {/* Jam Operasional */}
                <div className="space-y-1 p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="text-sm font-medium mb-2">
                    Jam Operasional {wisata.namaWisata}
                    {!isPaketWisata && (
                      <span className="text-xs text-gray-500 block">
                        *Wisata reguler otomatis menggunakan jam operasional
                        penuh
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm">
                    {Object.entries(jamOperasional).map(([day, hours]) => (
                      <div key={day} className="flex">
                        <span className="w-16 font-medium">{day}</span>
                        <span>: {hours}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Error Message */}
                {errorMessage && (
                  <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded">
                    {errorMessage}
                  </div>
                )}

                {/* Buttons */}
                <div className="flex flex-col md:flex-row justify-between pt-4 gap-3">
                  <button
                    onClick={handleBatal}
                    className="bg-red-500 hover:bg-red-600 text-white py-3 md:py-2 rounded font-medium shadow-sm w-full md:w-1/2"
                  >
                    Batal
                  </button>
                  <button
                    onClick={handleLanjutkan}
                    className="bg-green-500 hover:bg-green-600 text-white py-3 md:py-2 rounded font-medium shadow-sm w-full md:w-1/2"
                    disabled={
                      !tanggalKunjungan || jumlahTiket < 1 || errorMessage
                    }
                  >
                    Lanjutkan
                  </button>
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

export default PesanWisataPelanggan;
