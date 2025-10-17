import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import SidebarPelanggan, {
  MobileMenuButton,
} from "../SidebarPelanggan/SidebarPelanggan";
import TambahBerhasil from "../../resto/alert/TambahBerhasil";
import {
  Bell,
  ShoppingCart,
  ArrowLeft,
  Wifi,
  Tv,
  Bath,
  Car,
  Coffee,
  Phone,
} from "lucide-react";

const EditPesananHotel = () => {
  const { id, index } = useParams(); // Get both hotel ID and index of the item
  const navigate = useNavigate();

  const [sidebarVisible, setSidebarVisible] = useState(false);
  const toggleSidebar = () => setSidebarVisible(!sidebarVisible);

  const [typeKamar, setTypeKamar] = useState(null);
  const [tanggalCheckin, setTanggalCheckin] = useState("");
  const [tanggalCheckout, setTanggalCheckout] = useState("");
  const [jumlahTamu, setJumlahTamu] = useState(1);
  const [jumlahPesanKamar, setJumlahPesanKamar] = useState(1);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [userName, setUserName] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [originalItem, setOriginalItem] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [jumlahKamarTersedia, setJumlahKamarTersedia] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  // Calculate total based on room price, quantity, and duration
  const calculateDuration = () => {
    if (!tanggalCheckin || !tanggalCheckout) return 0;

    const checkin = new Date(tanggalCheckin);
    const checkout = new Date(tanggalCheckout);

    // Calculate difference in milliseconds, convert to days
    const diffTime = Math.abs(checkout - checkin);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return diffDays;
  };

  const totalBayar =
    typeKamar && jumlahPesanKamar > 0
      ? parseInt(typeKamar.hargaKamar) * jumlahPesanKamar * calculateDuration()
      : 0;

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

  // Check authentication and load existing cart item
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginpelanggan");
      return;
    }

    // Get user data from sessionStorage
    const userData = JSON.parse(sessionStorage.getItem("userData") || "{}");
    setUserName(userData.namaPelanggan || "Pelanggan");

    // Get cart count from sessionStorage - wisata, resto, and hotel
    const wisataItems = JSON.parse(
      sessionStorage.getItem("rincianPesanan") || "[]"
    );
    const restoItems = JSON.parse(
      sessionStorage.getItem("rincianPesananResto") || "[]"
    );
    const hotelItems = JSON.parse(
      sessionStorage.getItem("rincianPesananHotel") || "[]"
    );
    setCartCount(wisataItems.length + restoItems.length + hotelItems.length);

    // Get the specific item being edited
    if (hotelItems.length > 0 && index !== undefined) {
      const itemIndex = parseInt(index);
      if (itemIndex >= 0 && itemIndex < hotelItems.length) {
        const item = hotelItems[itemIndex];
        setOriginalItem(item);
        setTanggalCheckin(item.tanggalCheckin || "");
        setTanggalCheckout(item.tanggalCheckout || "");
        setJumlahTamu(item.jumlahTamu || 1);
        setJumlahPesanKamar(item.jumlahPesanKamar || 1);

        console.log("Original item loaded:", item);
      } else {
        console.error("Invalid item index:", itemIndex);
        navigate("/keranjangPelanggan");
      }
    } else {
      console.error("No hotel items in cart or missing index");
      navigate("/keranjangPelanggan");
    }
  }, [navigate, index]);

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

  // Fetch hotel room type data from API
  useEffect(() => {
    const fetchTypeKamarById = async () => {
      try {
        setIsLoading(true);
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/TypeKamar/${id}`
        );

        if (!response.ok) {
          throw new Error(`HTTP Error: ${response.status}`);
        }

        const data = await response.json();

        // Set default availability if not provided
        if (!data.jumlahKamarTersedia && data.jumlahKamarTersedia !== 0) {
          data.jumlahKamarTersedia = 10;
        }

        console.log("TypeKamar data fetched:", data);
        setTypeKamar(data);
        setJumlahKamarTersedia(data.jumlahKamarTersedia || 0);
        setIsLoading(false);
      } catch (err) {
        console.error("Gagal mengambil data tipe kamar:", err);
        setErrorMessage(`Error fetching room type data: ${err.message}`);
        setIsLoading(false);
      }
    };

    if (id) {
      fetchTypeKamarById();
    }
  }, [id]);

  // Handle room quantity changes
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

  // Handle guest quantity changes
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

  // Handle checkout date changes
  const handleTanggalCheckoutChange = (date) => {
    if (tanggalCheckin && new Date(date) <= new Date(tanggalCheckin)) {
      setErrorMessage("Tanggal checkout harus setelah tanggal checkin");
      setTanggalCheckout("");
    } else {
      setErrorMessage("");
      setTanggalCheckout(date);
    }
  };

  // Update the cart with edited data
  const handleSimpanPerubahan = async () => {
    // Validation
    if (!tanggalCheckin || !tanggalCheckout) {
      setErrorMessage("Tanggal check-in dan check-out harus diisi");
      return;
    }

    if (jumlahPesanKamar < 1) {
      setErrorMessage("Minimal pemesanan 1 kamar");
      return;
    }

    if (jumlahPesanKamar > jumlahKamarTersedia) {
      setErrorMessage(
        `Jumlah kamar tidak boleh melebihi ketersediaan (${jumlahKamarTersedia})`
      );
      return;
    }

    if (new Date(tanggalCheckout) <= new Date(tanggalCheckin)) {
      setErrorMessage("Tanggal checkout harus setelah tanggal checkin");
      return;
    }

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

    try {
      // Update existing item in sessionStorage first
      const existing = JSON.parse(
        sessionStorage.getItem("rincianPesananHotel") || "[]"
      );
      const itemIndex = parseInt(index);

      if (itemIndex >= 0 && itemIndex < existing.length) {
        // Prepare updated data for session storage
        const updatedItem = {
          ...existing[itemIndex], // Keep existing properties
          idTypeKamar: typeKamar._id || typeKamar.id || typeKamar.idTypeKamar,
          namaTypeKamar: typeKamar.namaTypeKamar,
          fasilitasKamar: typeKamar.fasilitasKamar,
          hargaKamar: parseInt(typeKamar.hargaKamar),
          kapasitasKamar: parseInt(typeKamar.kapasitasKamar),
          fotoHotel: typeKamar.imageTypeKamar,
          tanggalCheckin,
          tanggalCheckout,
          jumlahTamu,
          jumlahPesanKamar,
          totalBayar,
          durasi: calculateDuration(),
          tanggalBooking:
            existing[itemIndex].tanggalBooking ||
            new Date().toISOString().split("T")[0],
          updatedAt: new Date().toISOString(),
        };

        // Update the item in the sessionStorage array
        existing[itemIndex] = updatedItem;
        sessionStorage.setItem("rincianPesananHotel", JSON.stringify(existing));

        console.log("Session storage updated:", updatedItem);

        // Check if we need to update the server with a backend API call
        if (originalItem && originalItem.idBookingHotel) {
          // Prepare the data format expected by the controller
          const updateData = {
            idBookingHotel: originalItem.idBookingHotel,
            tanggalBooking: existing[itemIndex].tanggalBooking,
            tanggalCheckin: tanggalCheckin,
            tanggalCheckout: tanggalCheckout,
            jumlahTamu: jumlahTamu,
            jumlahPesanKamar: jumlahPesanKamar,
            totalBayar: totalBayar,
            statusBooking: originalItem.statusBooking || "Booking",
            detailBooking: [
              {
                idDetailBooking:
                  originalItem.idDetailBooking || `detail-${Date.now()}`,
                idBookingHotel: originalItem.idBookingHotel,
                idTypeKamar:
                  typeKamar._id || typeKamar.id || typeKamar.idTypeKamar,
                hargaPerMalam: parseInt(typeKamar.hargaKamar),
                jumlahKamar: jumlahPesanKamar,
                subtotalBayar: totalBayar,
                tanggalCheckin: tanggalCheckin,
                tanggalCheckout: tanggalCheckout,
              },
            ],
          };

          console.log("Sending update to server:", updateData);

          // Make API call to update the backend
          const response = await fetch(
            `${process.env.REACT_APP_API_URL}/bookinghotel/update`,
            {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${sessionStorage.getItem(
                  "accessToken"
                )}`,
              },
              body: JSON.stringify(updateData),
            }
          );

          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(
              errorData.msg || "Failed to update hotel booking on server"
            );
          }

          const responseData = await response.json();
          console.log("Server update successful:", responseData);
        } else {
          console.log("No server update needed (local cart item only)");
        }

        // Show success modal
        setIsSuccessModalOpen(true);
      } else {
        throw new Error("Invalid item index");
      }
    } catch (error) {
      console.error("Error updating hotel booking:", error);
      setErrorMessage(
        `Terjadi kesalahan saat menyimpan perubahan: ${error.message}`
      );
    }
  };

  const handleBatal = () => {
    navigate("/keranjangPelanggan");
  };

  // Loading state
  if (isLoading || !typeKamar)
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

        <div className="flex-1 flex flex-col h-full overflow-hidden">
          <header className="bg-white shadow-sm p-4 flex items-center flex-shrink-0">
            <div className="md:hidden">
              <MobileMenuButton onClick={toggleSidebar} />
            </div>
            <h1 className="ml-2">Memuat data tipe kamar...</h1>
          </header>
          <div className="flex-1 flex justify-center items-center overflow-auto">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
              <p className="mt-4 text-gray-600">Memuat data kamar...</p>
            </div>
          </div>
        </div>
      </div>
    );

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
        {/* Header - Fixed */}
        <header className="bg-white shadow-sm flex-shrink-0">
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

        {/* Subheader - Fixed */}
        <div className="bg-white p-4 border-t border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center">
            <button onClick={handleBatal} className="mr-2 text-gray-600">
              <ArrowLeft size={20} />
            </button>
            <h2 className="font-medium text-gray-700">Edit Pemesanan Hotel</h2>
          </div>
        </div>

        {/* Main Content - Scrollable */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-4">
            <div className="bg-white rounded-lg shadow-md p-4 md:p-6 border border-blue-200 max-w-4xl mx-auto mb-6">
              <h3 className="text-lg font-medium border-b pb-2 mb-4">
                Informasi Pemesanan Hotel
              </h3>

              {/* Hotel Room Display */}
              <div className="bg-gray-50 rounded-lg p-4 mb-6 border border-gray-200">
                <div className="md:flex">
                  <div className="md:w-1/3 mb-4 md:mb-0">
                    <img
                      src={`${process.env.REACT_APP_API_URL}${typeKamar.imageTypeKamar}`}
                      alt={typeKamar.namaTypeKamar}
                      className="w-full h-48 object-cover rounded-lg"
                      onError={(e) => {
                        e.target.src = "/placeholder.jpg";
                      }}
                    />
                  </div>
                  <div className="md:w-2/3 md:pl-4">
                    <h4 className="text-lg font-semibold text-gray-800 mb-2">
                      {typeKamar.namaTypeKamar}
                    </h4>

                    <div className="grid grid-cols-2 gap-2 mb-3">
                      <div className="text-sm text-gray-600">
                        <span className="font-medium">Kapasitas:</span>{" "}
                        {typeKamar.kapasitasKamar} orang/kamar
                      </div>
                      <div className="text-sm text-gray-600">
                        <span className="font-medium">Harga:</span> Rp{" "}
                        {parseInt(typeKamar.hargaKamar).toLocaleString()}/malam
                      </div>
                      <div className="text-sm text-gray-600">
                        <span className="font-medium">Tersedia:</span>{" "}
                        {jumlahKamarTersedia} kamar
                      </div>
                    </div>

                    {/* Facilities */}
                    <div>
                      <span className="text-sm font-medium text-gray-700">
                        Fasilitas:
                      </span>
                      <div className="flex flex-wrap gap-1 mt-1">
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

              <div className="space-y-4">
                {/* Tanggal Check-in dan Check-out */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-sm font-medium text-gray-700">
                      Tanggal Check-in
                    </label>
                    <input
                      type="date"
                      value={tanggalCheckin}
                      onChange={(e) => setTanggalCheckin(e.target.value)}
                      className="w-full border border-gray-300 rounded p-2"
                      min={new Date().toISOString().split("T")[0]}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-sm font-medium text-gray-700">
                      Tanggal Check-out
                    </label>
                    <input
                      type="date"
                      value={tanggalCheckout}
                      onChange={(e) =>
                        handleTanggalCheckoutChange(e.target.value)
                      }
                      className="w-full border border-gray-300 rounded p-2"
                      min={
                        tanggalCheckin || new Date().toISOString().split("T")[0]
                      }
                    />
                  </div>
                </div>

                {/* Jumlah Kamar dan Tamu */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-sm font-medium text-gray-700">
                      Jumlah Kamar{" "}
                      <span className="text-xs text-gray-500">
                        (Maks: {jumlahKamarTersedia})
                      </span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={jumlahKamarTersedia}
                      value={jumlahPesanKamar}
                      onChange={(e) =>
                        handleJumlahPesanKamarChange(e.target.value)
                      }
                      className="w-full border border-gray-300 rounded p-2"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-sm font-medium text-gray-700">
                      Jumlah Tamu{" "}
                      <span className="text-xs text-gray-500">
                        (Maks:{" "}
                        {jumlahPesanKamar > 0
                          ? parseInt(typeKamar.kapasitasKamar) *
                            jumlahPesanKamar
                          : 0}{" "}
                        orang)
                      </span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={
                        jumlahPesanKamar > 0
                          ? parseInt(typeKamar.kapasitasKamar) *
                            jumlahPesanKamar
                          : 0
                      }
                      value={jumlahTamu}
                      onChange={(e) => handleJumlahTamuChange(e.target.value)}
                      className="w-full border border-gray-300 rounded p-2"
                    />
                  </div>
                </div>

                {/* Summary */}
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                  <h4 className="text-sm font-medium mb-3">
                    Ringkasan Pemesanan
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Harga per malam</span>
                      <span>
                        Rp {parseInt(typeKamar.hargaKamar).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Jumlah kamar</span>
                      <span>{jumlahPesanKamar}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Durasi menginap</span>
                      <span>{calculateDuration()} malam</span>
                    </div>
                    <div className="border-t border-gray-300 pt-2 flex justify-between font-semibold">
                      <span>Total Bayar</span>
                      <span className="text-green-600">
                        Rp {totalBayar.toLocaleString()}
                      </span>
                    </div>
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
                    onClick={handleSimpanPerubahan}
                    className="bg-green-500 hover:bg-green-600 text-white py-3 md:py-2 rounded font-medium shadow-sm w-full md:w-1/2"
                    disabled={
                      !tanggalCheckin ||
                      !tanggalCheckout ||
                      calculateDuration() === 0 ||
                      errorMessage
                    }
                  >
                    Simpan Perubahan
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Success Modal */}
      {isSuccessModalOpen && (
        <TambahBerhasil
          title="Perubahan Berhasil Disimpan"
          message="Pesanan hotel berhasil diperbarui"
          onClose={() => navigate("/keranjangPelanggan")}
        />
      )}
    </div>
  );
};

export default EditPesananHotel;
