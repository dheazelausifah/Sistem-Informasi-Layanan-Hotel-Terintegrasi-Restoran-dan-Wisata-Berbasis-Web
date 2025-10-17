import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../sidebar/sidebarLoket";
import EditBerhasil from "../../resto/alert/EditBerhasil";
import { Bell, User2 } from "lucide-react";

const UbahPesananHotel = () => {
  const navigate = useNavigate();

  // State for hotel data
  const [hotelData, setHotelData] = useState(null);
  const [tanggalBooking, setTanggalBooking] = useState("");
  const [tanggalCheckin, setTanggalCheckin] = useState("");
  const [typeKamar, setTypeKamar] = useState(null); // <- ini yang kurang
  const [tanggalCheckout, setTanggalCheckout] = useState("");
  const [jumlahTamu, setJumlahTamu] = useState(1);
  const [jumlahPesanKamar, setJumlahPesanKamar] = useState(1);
  const [asalBooking, setAsalBooking] = useState("Loket Wisata");
  const [statusBooking, setStatusBooking] = useState("Booking");
  const [totalBayar, setTotalBayar] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showNotifications, setShowNotifications] = useState(false);
  const [jumlahKamarTersedia, setJumlahKamarTersedia] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  // Format tanggal ke format Indonesia (Senin, 3 Desember 2024)
  const formatDate = (date) => {
    const options = {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    };
    return date.toLocaleDateString("id-ID", options);
  };

  // Toggle notifikasi saat lonceng diklik
  const toggleNotifications = () => {
    setShowNotifications(!showNotifications);
  };

  // Format date for input fields
  const formatDateForInput = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toISOString().slice(0, 10); // Format: YYYY-MM-DD
  };

  // Hitung durasi menginap dalam hari
  const calculateDuration = () => {
    if (!tanggalCheckin || !tanggalCheckout) return 0;

    const checkin = new Date(tanggalCheckin);
    const checkout = new Date(tanggalCheckout);

    // Hitung selisih dalam milidetik, konversi ke hari
    const diffTime = Math.abs(checkout - checkin);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return diffDays;
  };

  // Update totalBayar otomatis saat data terkait berubah
  useEffect(() => {
    if (hotelData && jumlahPesanKamar > 0) {
      const duration = calculateDuration();
      const newTotalBayar =
        parseInt(hotelData.hargaKamar) * jumlahPesanKamar * duration;
      setTotalBayar(newTotalBayar);
    } else {
      setTotalBayar(0);
    }
  }, [hotelData, jumlahPesanKamar, tanggalCheckin, tanggalCheckout]);

  useEffect(() => {
    const fetchHotelData = async () => {
      try {
        setIsLoading(true);

        const index = sessionStorage.getItem("editPesananHotelIndex");
        if (index === null) {
          alert("Data pesanan hotel tidak ditemukan");
          navigate("/loket/rincianpesanan");
          return;
        }

        const allPesanan =
          JSON.parse(sessionStorage.getItem("rincianPesanan")) || [];
        const selectedBooking = allPesanan[parseInt(index)];
        if (!selectedBooking) {
          alert("Data pesanan hotel tidak ditemukan");
          navigate("/loket/rincianpesanan");
          return;
        }

        const selectedCopy = JSON.parse(JSON.stringify(selectedBooking));
        setHotelData(selectedCopy);

        // Ambil data type kamar dari DB (real jumlah kamar tersedia)
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/TypeKamar/${selectedCopy.idTypeKamar}`
        );
        const typeKamarData = await response.json();
        setTypeKamar(typeKamarData);

        const tersediaDB = parseInt(typeKamarData.jumlahKamarTersedia || 0);
        const sebelumnyaDipesan = parseInt(selectedCopy.jumlahPesanKamar || 0);

        // Kembalikan kamar sebelumnya ke stok
        setJumlahKamarTersedia(tersediaDB);

        // Set state lainnya
        setTanggalBooking(formatDateForInput(selectedCopy.tanggalBooking));
        setTanggalCheckin(formatDateForInput(selectedCopy.tanggalCheckin));
        setTanggalCheckout(formatDateForInput(selectedCopy.tanggalCheckout));
        setJumlahTamu(parseInt(selectedCopy.jumlahTamu) || 1);
        setJumlahPesanKamar(sebelumnyaDipesan);
        setAsalBooking(selectedCopy.asalBooking || "Loket Wisata");
        setStatusBooking(selectedCopy.statusBooking || "Booking");
      } catch (err) {
        console.error("Gagal mengambil data pesanan hotel:", err);
        alert("Terjadi kesalahan saat mengambil data pesanan hotel");
      } finally {
        setIsLoading(false);
      }
    };

    fetchHotelData();

    const intervalId = setInterval(() => {
      setCurrentDate(new Date());
    }, 60000);

    return () => clearInterval(intervalId);
  }, [navigate]);

  // Validasi jumlah pesan kamar tidak melebihi ketersediaan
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

  // Validasi jumlah tamu tidak melebihi kapasitas total kamar
  const handleJumlahTamuChange = (value) => {
    const jumlah = parseInt(value) || 0;
    if (hotelData && jumlahPesanKamar > 0) {
      const kapasitasTotal =
        parseInt(hotelData.kapasitasKamar) * jumlahPesanKamar;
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

  // Validasi tanggal checkout tidak boleh sebelum tanggal checkin
  const handleTanggalCheckoutChange = (date) => {
    if (tanggalCheckin && new Date(date) < new Date(tanggalCheckin)) {
      setErrorMessage("Tanggal checkout tidak boleh sebelum tanggal checkin");
      setTanggalCheckout("");
    } else {
      setErrorMessage("");
      setTanggalCheckout(date);
    }
  };

  const handleSimpanPerubahan = () => {
    try {
      // Validasi sekali lagi sebelum menambahkan pesanan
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

      // Validasi kapasitas kamar
      if (hotelData && jumlahPesanKamar > 0) {
        const kapasitasTotal =
          parseInt(hotelData.kapasitasKamar) * jumlahPesanKamar;
        if (jumlahTamu > kapasitasTotal) {
          setErrorMessage(
            `Jumlah tamu tidak boleh melebihi kapasitas total (${kapasitasTotal} orang)`
          );
          return;
        }
      }

      // Get all bookings and index
      const allPesanan =
        JSON.parse(sessionStorage.getItem("rincianPesanan")) || [];
      const index = parseInt(sessionStorage.getItem("editPesananHotelIndex"));

      if (isNaN(index) || index < 0 || index >= allPesanan.length) {
        console.error("Index pesanan hotel tidak valid saat menyimpan:", index);
        alert("Data pesanan hotel tidak ditemukan");
        return;
      }

      // Create updated booking
      const updatedBooking = {
        ...allPesanan[index], // Keep all original fields
        tanggalBooking,
        tanggalCheckin,
        tanggalCheckout,
        jumlahTamu,
        jumlahPesanKamar,
        asalBooking,
        statusBooking,
        totalBayar,
        updatedAt: new Date().toISOString(),
      };

      // Update the booking in the array
      allPesanan[index] = updatedBooking;

      // Save back to localStorage
      sessionStorage.setItem("rincianPesanan", JSON.stringify(allPesanan));

      console.log("Data pesanan hotel berhasil diperbarui:", updatedBooking);
      setShowSuccessModal(true);
    } catch (error) {
      console.error("Error saat mengubah pesanan hotel:", error);
      alert("Terjadi kesalahan saat mengubah pesanan hotel");
    }
  };

  // Handle close alert
  const handleCloseAlert = () => {
    setShowSuccessModal(false);
    sessionStorage.removeItem("editPesananHotelIndex"); // Remove the reference when navigating away
    navigate("/loket/rincianpesanan");
  };

  if (isLoading) {
    return (
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center bg-gray-50">
          <div className="text-center p-8">
            <div className="text-xl font-medium text-gray-700">
              Memuat data...
            </div>
            <div className="mt-2 text-gray-500">Mohon tunggu sebentar</div>
          </div>
        </div>
      </div>
    );
  }

  if (!hotelData) {
    return (
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center bg-gray-50">
          <div className="text-center p-8 text-red-500 font-semibold">
            Data pesanan hotel tidak ditemukan.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <Sidebar />

      {/* Main content area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header tetap di atas */}
        <div className="bg-sky-100 shadow-md z-10">
          <div className="flex justify-between items-center p-4 border-b">
            <div className="text-xl font-bold text-gray-800">
              PEMESANAN HOTEL
            </div>
            <div className="flex items-center space-x-4">
              {/* Bell Icon */}
              {/* <div className="relative cursor-pointer" onClick={toggleNotifications}>
                <Bell className="h-6 w-6 text-gray-700" />
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-64 bg-white border rounded-md shadow-lg z-10">
                    <div className="p-3 border-b">
                      <h3 className="font-semibold">Notifikasi</h3>
                    </div>
                    <div className="p-3">
                      <p className="text-sm text-gray-600">Tidak ada notifikasi baru</p>
                    </div>
                  </div>
                )}
              </div> */}
              {/* User Profile */}
              <div className="flex items-center">
                <div className="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center">
                  <User2 className="h-5 w-5 text-gray-700" />
                </div>
                <div className="ml-2">
                  <div className="text-sm font-semibold">Loket Hotel</div>
                  <div className="text-xs text-gray-500">
                    {formatDate(currentDate)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sub-header */}
          <div className="bg-sky-300 p-4 shadow-inner">
            <h2 className="font-semibold text-gray-800">UBAH PESANAN HOTEL</h2>
          </div>
        </div>

        {/* Scrollable main content */}
        <div className="flex-1 overflow-y-auto p-8 bg-gray-50">
          <div className="bg-sky-100 shadow-lg rounded-2xl p-8 max-w-2xl mx-auto space-y-6">
            {/* Judul pemesanan dan tanggal */}
            <div className="flex justify-between items-center pb-4 border-b">
              <h3 className="font-bold text-lg">Ubah Pesanan Kamar Hotel</h3>
              <p className="text-gray-600">
                {formatDate(currentDate).replace(/^./, (match) =>
                  match.toUpperCase()
                )}
              </p>
            </div>

            <div className="space-y-4 text-sm text-gray-700">
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Nama Kamar</span>
                <span className="font-semibold">{hotelData.namaTypeKamar}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Fasilitas Hotel</span>
                <span className="text-right font-semibold">
                  {hotelData.fasilitasKamar}
                </span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Harga Kamar</span>
                <span className="text-black font-semibold">
                  Rp.{parseInt(hotelData.hargaKamar).toLocaleString()} / kamar
                </span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Kapasitas Kamar</span>
                <span className="text-black font-semibold">
                  {parseInt(hotelData.kapasitasKamar)} orang / kamar
                </span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">
                  Ketersediaan Kamar
                </span>
                <span className="text-black font-semibold">
                  {jumlahKamarTersedia} kamar
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 text-sm text-gray-700">
              <div>
                <label className="block mb-1 font-medium text-black">
                  Tanggal Booking
                </label>
                <input
                  type="date"
                  className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300"
                  value={tanggalBooking}
                  onChange={(e) => setTanggalBooking(e.target.value)}
                  min={new Date().toISOString().split("T")[0]} // Minimal hari ini
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-medium text-black">
                    Tanggal Check-in
                  </label>
                  <input
                    type="date"
                    className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300"
                    value={tanggalCheckin}
                    onChange={(e) => setTanggalCheckin(e.target.value)}
                    min={new Date().toISOString().split("T")[0]} // Minimal hari ini
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium text-black">
                    Tanggal Check-out
                  </label>
                  <input
                    type="date"
                    className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300"
                    value={tanggalCheckout}
                    onChange={(e) =>
                      handleTanggalCheckoutChange(e.target.value)
                    }
                    min={
                      tanggalCheckin || new Date().toISOString().split("T")[0]
                    } // Minimal tanggal check-in atau hari ini
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-medium text-black">
                    Jumlah Kamar{" "}
                    <span className="text-xs text-gray-500">
                      (Max: {jumlahKamarTersedia})
                    </span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={jumlahKamarTersedia}
                    className={`w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 ${
                      errorMessage && errorMessage.includes("kamar")
                        ? "border-red-500 focus:ring-red-300"
                        : "focus:ring-blue-300"
                    }`}
                    value={jumlahPesanKamar}
                    onChange={(e) =>
                      handleJumlahPesanKamarChange(e.target.value)
                    }
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium text-black">
                    Jumlah Tamu{" "}
                    <span className="text-xs text-gray-500">
                      (Max:{" "}
                      {jumlahPesanKamar > 0
                        ? parseInt(hotelData.kapasitasKamar) * jumlahPesanKamar
                        : 0}{" "}
                      orang)
                    </span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={
                      jumlahPesanKamar > 0
                        ? parseInt(hotelData.kapasitasKamar) * jumlahPesanKamar
                        : 0
                    }
                    className={`w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 ${
                      errorMessage && errorMessage.includes("tamu")
                        ? "border-red-500 focus:ring-red-300"
                        : "focus:ring-blue-300"
                    }`}
                    value={jumlahTamu}
                    onChange={(e) => handleJumlahTamuChange(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1 font-medium text-black">
                  Asal Booking
                </label>
                <input
                  type="text"
                  className="w-full border rounded-md px-3 py-2 bg-gray-100 text-gray-700 font-semibold cursor-not-allowed"
                  value={asalBooking}
                  readOnly
                />
              </div>

              <div>
                <label className="block mb-1 font-medium text-black">
                  Status Booking
                </label>
                <input
                  type="text"
                  className="w-full border rounded-md px-3 py-2 bg-gray-100 text-gray-700 font-semibold cursor-not-allowed"
                  value={statusBooking}
                  readOnly
                />
              </div>

              <div className="mt-4">
                {calculateDuration() > 0 && (
                  <div className="flex justify-between border-b pb-2 text-sm">
                    <span className="font-medium text-black">
                      Durasi Menginap
                    </span>
                    <span className="text-black font-semibold">
                      {calculateDuration()} malam
                    </span>
                  </div>
                )}
                <div className="flex justify-between pt-2">
                  <span className="font-medium text-black text-lg">
                    Total Bayar
                  </span>
                  <span className="text-green-700 font-bold text-lg">
                    Rp.{totalBayar.toLocaleString()}
                  </span>
                </div>
                {errorMessage && (
                  <p className="text-red-500 text-xs mt-2">{errorMessage}</p>
                )}
              </div>
            </div>

            <div className="flex justify-between pt-4">
              <button
                className="bg-red-500 hover:bg-red-600 text-white px-5 py-2 rounded-md font-semibold shadow-md transition-all"
                onClick={() => {
                  sessionStorage.removeItem("editPesananHotelIndex");
                  navigate("/loket/rincianpesanan");
                }}
              >
                BATAL
              </button>
              <button
                className="bg-green-500 hover:bg-green-600 text-white px-5 py-2 rounded-md font-semibold shadow-md transition-all"
                onClick={handleSimpanPerubahan}
                disabled={
                  !tanggalBooking ||
                  !tanggalCheckin ||
                  !tanggalCheckout ||
                  jumlahTamu < 1 ||
                  jumlahPesanKamar < 1 ||
                  jumlahPesanKamar > jumlahKamarTersedia ||
                  (jumlahPesanKamar > 0 &&
                    jumlahTamu >
                      parseInt(hotelData.kapasitasKamar) * jumlahPesanKamar) ||
                  errorMessage
                }
              >
                SIMPAN PERUBAHAN
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal sukses */}
      {showSuccessModal && <EditBerhasil onClose={handleCloseAlert} />}
    </div>
  );
};

export default UbahPesananHotel;
