import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Sidebar from "../sidebar/sidebarLoket";
import TambahBerhasil from "../../resto/alert/TambahBerhasil";
import { Bell, User2 } from "lucide-react";

const DataPesananHotel = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [typeKamar, setTypeKamar] = useState(null);
  const [tanggalBooking, setTanggalBooking] = useState("");
  const [tanggalCheckin, setTanggalCheckin] = useState("");
  const [tanggalCheckout, setTanggalCheckout] = useState("");
  const [jumlahTamu, setJumlahTamu] = useState(1); // Diubah dari 0 menjadi 1
  const [jumlahPesanKamar, setJumlahPesanKamar] = useState(1); // Diubah dari 0 menjadi 1
  const [asalBooking, setAsalBooking] = useState("Loket Wisata"); // Default yang tidak bisa diubah
  const [totalBayar, setTotalBayar] = useState(0);
  const [statusBooking, setStatusBooking] = useState("Booking"); // Default yang tidak bisa diubah
  const [errorMessage, setErrorMessage] = useState("");
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showNotifications, setShowNotifications] = useState(false);
  const [jumlahKamarTersedia, setJumlahKamarTersedia] = useState(0);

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
    const fetchHotelById = async () => {
      try {
        // Ambil data tipe kamar
        const typeKamarResponse = await fetch(
          `${process.env.REACT_APP_API_URL}/TypeKamar/${id}`
        );
        const typeKamarData = await typeKamarResponse.json();
        console.log("Data tipe kamar yang diterima:", typeKamarData);

        // Mengambil jumlahKamarTersedia langsung dari typeKamar
        // Tidak perlu lagi filter dari allKamar
        const tersedia = typeKamarData.jumlahKamarTersedia || 0;
        console.log("Jumlah kamar tersedia dari typeKamar:", tersedia);

        setJumlahKamarTersedia(tersedia);
        setTypeKamar(typeKamarData);
      } catch (err) {
        console.error("Gagal mengambil data:", err);
        // Fallback jika ada error
        setJumlahKamarTersedia(0);
      }
    };

    fetchHotelById();

    // Update tanggal setiap menit
    const intervalId = setInterval(() => {
      setCurrentDate(new Date());
    }, 60000);

    // Cleanup interval ketika komponen unmount
    return () => clearInterval(intervalId);
  }, [id]);

  // Validasi jumlah pesan kamar tidak melebihi ketersediaan
  const handleJumlahPesanKamarChange = (e) => {
    // Hanya menerima input angka
    const value = e.target.value.replace(/[^0-9]/g, "");

    // Jika input kosong, set ke empty string untuk memungkinkan penghapusan
    if (value === "") {
      setJumlahPesanKamar("");
      setErrorMessage("");
      return;
    }

    const jumlah = parseInt(value);

    // Validasi jumlah tidak melebihi ketersediaan
    if (jumlahKamarTersedia > 0 && jumlah > jumlahKamarTersedia) {
      setErrorMessage(
        `Jumlah kamar tidak boleh melebihi ketersediaan (${jumlahKamarTersedia})`
      );
      setJumlahPesanKamar(jumlahKamarTersedia);
    } else if (jumlah < 1) {
      // Pastikan nilai minimal adalah 1
      setJumlahPesanKamar(1);
      setErrorMessage("");
    } else {
      setErrorMessage("");
      setJumlahPesanKamar(jumlah);
    }
  };

  // Validasi jumlah tamu tidak melebihi kapasitas total kamar
  const handleJumlahTamuChange = (e) => {
    // Hanya menerima input angka
    const value = e.target.value.replace(/[^0-9]/g, "");

    // Jika input kosong, set ke empty string untuk memungkinkan penghapusan
    if (value === "") {
      setJumlahTamu("");
      setErrorMessage("");
      return;
    }

    const jumlah = parseInt(value);

    if (typeKamar && jumlahPesanKamar > 0) {
      const kapasitasTotal =
        parseInt(typeKamar.kapasitasKamar) * jumlahPesanKamar;
      if (jumlah > kapasitasTotal) {
        setErrorMessage(
          `Jumlah tamu tidak boleh melebihi kapasitas total (${kapasitasTotal} orang)`
        );
        setJumlahTamu(kapasitasTotal);
      } else if (jumlah < 1) {
        // Pastikan nilai minimal adalah 1
        setJumlahTamu(1);
        setErrorMessage("");
      } else {
        setErrorMessage("");
        setJumlahTamu(jumlah);
      }
    } else if (jumlah < 1) {
      // Pastikan nilai minimal adalah 1
      setJumlahTamu(1);
      setErrorMessage("");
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

  const handleTambah = () => {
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
      idTypeKamar: typeKamar._id || typeKamar.id || typeKamar.idTypeKamar, // Gunakan ID yang tersedia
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
      asalBooking, // Default "Loket Wisata"
      totalBayar,
      statusBooking, // Default "Booking"
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    console.log("Data yang akan disimpan:", dataBaru);

    const existing = JSON.parse(sessionStorage.getItem("rincianPesanan")) || [];
    existing.push(dataBaru);
    sessionStorage.setItem("rincianPesanan", JSON.stringify(existing));

    // Tampilkan modal sukses
    setIsSuccessModalOpen(true);
  };

  if (!typeKamar) return <div className="p-8">Memuat data hotel...</div>;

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
            <h2 className="font-semibold text-gray-800">DATA PESANAN HOTEL</h2>
          </div>
        </div>

        {/* Scrollable main content */}
        <div className="flex-1 overflow-y-auto p-8 bg-gray-50">
          <div className="bg-sky-100 shadow-lg rounded-2xl p-8 max-w-2xl mx-auto space-y-6">
            {/* Judul pemesanan dan tanggal */}
            <div className="flex justify-between items-center pb-4 border-b">
              <h3 className="font-bold text-lg">Pemesanan Kamar Hotel</h3>
              <p className="text-gray-600">
                {formatDate(currentDate).replace(/^./, (match) =>
                  match.toUpperCase()
                )}
              </p>
            </div>

            <div className="space-y-4 text-sm text-gray-700">
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Nama Kamar</span>
                <span className="font-semibold">{typeKamar.namaTypeKamar}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Fasilitas Hotel</span>
                <span className="text-right font-semibold">
                  {typeKamar.fasilitasKamar}
                </span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Harga Kamar</span>
                <span className="text-black font-semibold">
                  Rp.{parseInt(typeKamar.hargaKamar).toLocaleString()} / kamar
                </span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Kapasitas Kamar</span>
                <span className="text-black font-semibold">
                  {parseInt(typeKamar.kapasitasKamar)} orang / kamar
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
                    type="text"
                    className={`w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 ${
                      errorMessage && errorMessage.includes("kamar")
                        ? "border-red-500 focus:ring-red-300"
                        : "focus:ring-blue-300"
                    }`}
                    value={jumlahPesanKamar}
                    onChange={handleJumlahPesanKamarChange}
                    placeholder="1"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium text-black">
                    Jumlah Tamu{" "}
                    <span className="text-xs text-gray-500">
                      (Max:{" "}
                      {jumlahPesanKamar > 0
                        ? parseInt(typeKamar.kapasitasKamar) * jumlahPesanKamar
                        : 0}{" "}
                      orang)
                    </span>
                  </label>
                  <input
                    type="text"
                    className={`w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 ${
                      errorMessage && errorMessage.includes("tamu")
                        ? "border-red-500 focus:ring-red-300"
                        : "focus:ring-blue-300"
                    }`}
                    value={jumlahTamu}
                    onChange={handleJumlahTamuChange}
                    placeholder="1"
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
                onClick={() => navigate("/loket/menuhotelwisata")}
              >
                BATAL
              </button>
              <button
                className="bg-green-500 hover:bg-green-600 text-white px-5 py-2 rounded-md font-semibold shadow-md transition-all"
                onClick={handleTambah}
                disabled={
                  !tanggalBooking ||
                  !tanggalCheckin ||
                  !tanggalCheckout ||
                  jumlahTamu < 1 ||
                  jumlahPesanKamar < 1 ||
                  jumlahPesanKamar > jumlahKamarTersedia ||
                  (jumlahPesanKamar > 0 &&
                    jumlahTamu >
                      parseInt(typeKamar.kapasitasKamar) * jumlahPesanKamar) ||
                  errorMessage
                }
              >
                Lanjutkan
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal sukses */}
      {isSuccessModalOpen && (
        <TambahBerhasil onClose={() => navigate("/loket/menuhotelwisata")} />
      )}
    </div>
  );
};

export default DataPesananHotel;
