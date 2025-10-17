import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Sidebar from "../sidebar/sidebarLoket";
import TambahBerhasil from "../../resto/alert/TambahBerhasil"; // Import modal sukses
import { Bell, User2 } from "lucide-react";

const DataPesananWisata = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [wisata, setWisata] = useState(null);
  const [tanggalKunjungan, setTanggalKunjungan] = useState("");
  // Tetapkan jam mulai dan jam akhir sebagai nilai tetap
  const jamMulai = "08:00";
  const jamAkhir = "17:00";
  // Set jenisPesanan langsung ke "loket" sebagai default dan tidak perlu diubah
  const jenisPesanan = "loket";
  const [jumlahTiket, setJumlahTiket] = useState("1");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false); // State modal sukses
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showNotifications, setShowNotifications] = useState(false);

  // Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  const totalBayar =
    wisata &&
    jumlahTiket !== "" &&
    !isNaN(parseInt(jumlahTiket)) &&
    parseInt(jumlahTiket) > 0
      ? parseInt(wisata.hargaWisata) * parseInt(jumlahTiket)
      : 0;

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

  useEffect(() => {
    const fetchWisataById = async () => {
      try {
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/wisata/${id}`
        );
        const data = await response.json();
        console.log("Data wisata yang diterima:", data);

        // Pastikan wisata memiliki properti jumlahKetersediaan
        if (!data.jumlahKetersediaan && data.jumlahKetersediaan !== 0) {
          data.jumlahKetersediaan = 100; // Nilai default jika tidak ada
          console.warn(
            "Wisata tidak memiliki properti jumlahKetersediaan, menggunakan nilai default"
          );
        }

        setWisata(data);
      } catch (err) {
        console.error("Gagal mengambil data wisata:", err);
      }
    };

    fetchWisataById();

    // Update tanggal setiap menit
    const intervalId = setInterval(() => {
      setCurrentDate(new Date());
    }, 60000);

    // Cleanup interval ketika komponen unmount
    return () => clearInterval(intervalId);
  }, [id]);

  // Validasi jumlah tiket tidak melebihi ketersediaan
  const handleJumlahTiketChange = (value) => {
    // Allow empty string to clear the input
    if (value === "") {
      setJumlahTiket("");
      return;
    }

    // Only accept numeric input
    if (!/^\d*$/.test(value)) {
      return;
    }

    const jumlah = parseInt(value);

    if (wisata && jumlah > wisata.jumlahKetersediaan) {
      setErrorMessage(
        `Jumlah tiket tidak boleh melebihi ketersediaan (${wisata.jumlahKetersediaan})`
      );
      setJumlahTiket(wisata.jumlahKetersediaan.toString());
    } else {
      setErrorMessage("");
      setJumlahTiket(value);
    }
  };

  const handleTambah = () => {
    // Validasi sekali lagi sebelum menambahkan pesanan
    if (
      jumlahTiket === "" ||
      isNaN(parseInt(jumlahTiket)) ||
      parseInt(jumlahTiket) < 1
    ) {
      setErrorMessage(`Jumlah tiket harus minimal 1`);
      return;
    }

    if (wisata && parseInt(jumlahTiket) > wisata.jumlahKetersediaan) {
      setErrorMessage(
        `Jumlah tiket tidak boleh melebihi ketersediaan (${wisata.jumlahKetersediaan})`
      );
      return;
    }

    const dataBaru = {
      idWisata: wisata._id || wisata.id || wisata.idWisata, // Gunakan ID yang tersedia
      namaWisata: wisata.namaWisata,
      deskripsiWisata: wisata.deskripsiWisata,
      hargaWisata: parseInt(wisata.hargaWisata),
      fotoWisata: wisata.fotoWisata,
      jenisWisata: wisata.jenisWisata, // Simpan jenis wisata (reguler/paket)
      tanggalKunjungan,
      jamMulai,
      jamAkhir,
      jenisPesanan: jenisPesanan, // Selalu "loket"
      jumlahTiket: parseInt(jumlahTiket),
      totalBayar,
      tanggalPesan: new Date().toLocaleDateString("id-ID"),
    };

    console.log("Data yang akan disimpan:", dataBaru);

    const existing = JSON.parse(sessionStorage.getItem("rincianPesanan")) || [];
    existing.push(dataBaru);
    sessionStorage.setItem("rincianPesanan", JSON.stringify(existing));

    // Tampilkan modal sukses
    setIsSuccessModalOpen(true);
  };

  if (!wisata) return <div className="p-8">Memuat data wisata...</div>;

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar - removed the extra container div */}
      <Sidebar />

      {/* Main content area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header tetap di atas */}
        <div className="bg-sky-100 shadow-md z-10">
          <div className="flex justify-between items-center p-4 border-b">
            <div className="text-xl font-bold text-gray-800">
              PEMESANAN WISATA
            </div>
            <div className="flex items-center space-x-4">
              {/* User Profile */}
              <div className="flex items-center">
                <div className="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center">
                  <User2 className="h-5 w-5 text-gray-700" />
                </div>
                <div className="ml-2">
                  <div className="text-sm font-semibold">Loket Wisata</div>
                  <div className="text-xs text-gray-500">
                    {formatDate(currentDate)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sub-header */}
          <div className="bg-sky-300 p-4 shadow-inner">
            <h2 className="font-semibold text-gray-800">DATA PESANAN WISATA</h2>
          </div>
        </div>

        {/* Scrollable main content */}
        <div className="flex-1 overflow-y-auto p-8 bg-gray-50">
          <div className="bg-sky-100 shadow-lg rounded-2xl p-8 max-w-2xl mx-auto space-y-6">
            {/* Judul pemesanan dan tanggal */}
            <div className="pb-4 border-b">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-bold text-lg">Pemesanan Tiket Wisata</h3>
                <p className="text-gray-600">
                  {formatDate(currentDate).replace(/^./, (match) =>
                    match.toUpperCase()
                  )}
                </p>
              </div>
              <div className="flex items-center text-sm text-gray-700">
                <span className="font-medium">Jam Operasional:</span>
                <span className="ml-2 bg-sky-50 px-3 py-1 rounded-md text-blue-700 font-medium">
                  08:00 - 17:00
                </span>
              </div>
            </div>

            <div className="space-y-4 text-sm text-gray-700">
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Nama Wisata</span>
                <span className="font-semibold">{wisata.namaWisata}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Deskripsi Wisata</span>
                <span className="text-right font-semibold">
                  {wisata.deskripsiWisata}
                </span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Harga Wisata</span>
                <span className="text-black font-semibold">
                  Rp.{parseInt(wisata.hargaWisata).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">
                  Ketersediaan Tiket
                </span>
                <span className="text-black font-semibold">
                  {wisata.jumlahKetersediaan} tiket
                </span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Jenis Wisata</span>
                <span className="text-black font-semibold capitalize">
                  {wisata.jenisWisata || "Belum tersedia"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 text-sm text-gray-700">
              <div>
                <label className="block mb-1 font-medium text-black">
                  Tanggal Kunjungan
                </label>
                <input
                  type="date"
                  className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300"
                  value={tanggalKunjungan}
                  onChange={(e) => setTanggalKunjungan(e.target.value)}
                />
              </div>

              {/* Jenis Pemesanan yang tidak bisa diubah */}
              <div>
                <label className="block mb-1 font-medium text-black">
                  Jenis Pemesanan Wisata
                </label>
                <div className="w-full border rounded-md px-3 py-2 bg-gray-100 text-gray-700 font-medium capitalize">
                  {jenisPesanan}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 items-center mt-2">
                <div>
                  <label className="block mb-1 font-medium text-black">
                    Jumlah Tiket{" "}
                    <span className="text-xs text-gray-500">
                      (Max: {wisata.jumlahKetersediaan})
                    </span>
                  </label>
                  <input
                    type="text"
                    className={`w-full border rounded-md px-3 py-2 text-center focus:outline-none focus:ring-2 ${
                      errorMessage
                        ? "border-red-500 focus:ring-red-300"
                        : "focus:ring-blue-300"
                    }`}
                    value={jumlahTiket}
                    onChange={(e) => handleJumlahTiketChange(e.target.value)}
                    style={{ appearance: "textfield" }}
                    onClick={(e) => e.target.select()}
                    onFocus={(e) => e.target.select()}
                  />
                  {errorMessage && (
                    <p className="text-red-500 text-xs mt-1">{errorMessage}</p>
                  )}
                </div>
                <div>
                  <label className="block mb-1 font-medium text-black">
                    Total Bayar
                  </label>
                  <div className="bg-white rounded-md px-3 py-2 text-green-700 font-semibold text-center">
                    Rp.{totalBayar.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-between pt-4">
              <button
                className="bg-red-500 hover:bg-red-600 text-white px-5 py-2 rounded-md font-semibold shadow-md transition-all"
                onClick={() => navigate("/loket/menuwisata")}
              >
                BATAL
              </button>
              <button
                className="bg-green-500 hover:bg-green-600 text-white px-5 py-2 rounded-md font-semibold shadow-md transition-all"
                onClick={handleTambah}
                disabled={
                  !tanggalKunjungan ||
                  jumlahTiket === "" ||
                  isNaN(parseInt(jumlahTiket)) ||
                  parseInt(jumlahTiket) < 1 ||
                  (wisata &&
                    parseInt(jumlahTiket) > wisata.jumlahKetersediaan) ||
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
        <TambahBerhasil onClose={() => navigate("/loket/menuwisata")} />
      )}
    </div>
  );
};

export default DataPesananWisata;
