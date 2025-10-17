import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../sidebar/sidebarLoket";
import EditBerhasil from "../../resto/alert/EditBerhasil";
import { Bell, User2 } from "lucide-react";

const UbahDataPesanan = () => {
  const navigate = useNavigate();
  const [pesanan, setPesanan] = useState(null);
  const [tanggalKunjungan, setTanggalKunjungan] = useState("");

  // Tetapkan jam mulai dan jam akhir sebagai nilai tetap
  const jamMulai = "08:00";
  const jamAkhir = "17:00";

  const [jenisPesanan, setJenisPesanan] = useState(""); // loket atau reservasi
  const [jenisWisata, setJenisWisata] = useState(""); // menggantikan jenisPemesanan
  const [jumlahTiket, setJumlahTiket] = useState(0);
  const [jumlahKetersediaan, setJumlahKetersediaan] = useState(0);
  const [showEditBerhasil, setShowEditBerhasil] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [originalJumlahTiket, setOriginalJumlahTiket] = useState(0); // Track original ticket count

  // Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  // Fungsi untuk mengambil data wisata dari localStorage
  const getWisataDataFromLocal = (wisataId) => {
    try {
      const allWisata = JSON.parse(sessionStorage.getItem("dataWisata")) || [];
      console.log("Data wisata di sessionStorage:", allWisata);

      const wisata = allWisata.find(
        (item) => item.id === wisataId || item._id === wisataId
      );

      if (wisata) {
        console.log("Data wisata ditemukan di sessionStorage:", wisata);
        return wisata;
      }

      return null;
    } catch (error) {
      console.error(
        "Error saat mengambil data wisata dari sessionStorage:",
        error
      );
      return null;
    }
  };

  // Fungsi untuk mengambil data wisata dari API
  const getWisataDataFromAPI = async (wisataId) => {
    try {
      console.log("Mengambil data wisata dari API dengan ID:", wisataId);
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/wisata/${wisataId}`
      );
      const data = await response.json();
      console.log("Data wisata ditemukan di API:", data);
      return data;
    } catch (error) {
      console.error("Error fetching wisata data from API:", error);
      return null;
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const index = parseInt(sessionStorage.getItem("editPesananIndex"));
        const editPesananId = sessionStorage.getItem("editPesananId");
        const data = JSON.parse(sessionStorage.getItem("rincianPesanan")) || [];

        console.log("Index dari sessionStorage:", index);
        console.log("ID Wisata yang akan diedit:", editPesananId);
        console.log("Data lengkap rincian pesanan:", data);

        // Cari pesanan wisata yang benar - berdasarkan idWisata
        const wisataItems = data.filter((item) => item.idWisata);

        // Cari index yang tepat dalam list wisata saja
        const wisataIndex = isNaN(index)
          ? -1
          : wisataItems.findIndex((item) => item.idWisata === editPesananId);

        // Cari juga dalam data lengkap untuk mendapatkan index asli
        const actualIndex = data.findIndex(
          (item) =>
            item.idWisata === editPesananId && !item.idMenu && !item.idTypeKamar
        );

        console.log("Index pesanan wisata dalam list wisata:", wisataIndex);
        console.log("Index pesanan wisata dalam data lengkap:", actualIndex);

        // Jika tidak ditemukan, kembali ke halaman menu wisata
        if (wisataIndex === -1 || actualIndex === -1) {
          console.error("Data pesanan wisata tidak ditemukan");
          alert("Data pesanan wisata tidak ditemukan. Kembali ke menu wisata.");
          navigate("/loket/menuwisata");
          return;
        }

        // Gunakan pesanan wisata yang ditemukan
        const selected = data[actualIndex];
        console.log("Data pesanan wisata dari sessionStorage:", selected);

        // Verifikasi bahwa ini adalah data wisata
        if (!selected.idWisata) {
          console.error(
            "Data yang dipilih bukan data wisata (tidak ada idWisata)"
          );
          alert(
            "Data yang dipilih bukan data wisata. Silakan pilih data wisata yang valid."
          );
          navigate("/loket/menuwisata");
          return;
        }

        // Buat deep copy dari selected untuk menghindari referensi
        const selectedCopy = JSON.parse(JSON.stringify(selected));
        setPesanan(selectedCopy);

        // Simpan jumlah tiket asli untuk perbandingan nanti
        const originalTickets = parseInt(selectedCopy.jumlahTiket) || 0;
        setOriginalJumlahTiket(originalTickets);
        console.log("Jumlah tiket asli:", originalTickets);

        // Ambil ID wisata
        const wisataId = selectedCopy.idWisata;
        console.log("ID Wisata yang digunakan:", wisataId);

        // Dapatkan data ketersediaan dari API terlebih dahulu
        let wisataData = null;
        if (wisataId) {
          // Coba dapatkan dari API
          wisataData = await getWisataDataFromAPI(wisataId);

          // Jika API tidak berhasil, coba dari localStorage
          if (!wisataData || !wisataData.jumlahKetersediaan) {
            console.log(
              "Data dari API tidak lengkap, mencoba dari sessionStorage"
            );
            wisataData = getWisataDataFromLocal(wisataId);
          }
        }

        // Tetapkan ketersediaan tiket
        let ketersediaan = 0;

        // Jika mendapat data dari API atau localStorage
        if (
          wisataData &&
          typeof wisataData.jumlahKetersediaan !== "undefined"
        ) {
          ketersediaan = parseInt(wisataData.jumlahKetersediaan);
          console.log(
            "Ketersediaan dari database/sessionStorage:",
            ketersediaan
          );
        }
        // Jika tidak ada data dari API atau localStorage, gunakan dari pesanan
        else if (
          selectedCopy &&
          typeof selectedCopy.jumlahKetersediaan !== "undefined"
        ) {
          ketersediaan = parseInt(selectedCopy.jumlahKetersediaan);
          console.log("Ketersediaan dari pesanan:", ketersediaan);
        }
        // Fallback ke 100 jika semua tidak tersedia
        else {
          ketersediaan = 100;
          console.log("Menggunakan ketersediaan default:", ketersediaan);
        }

        // Tambahkan jumlah tiket asli ke ketersediaan total
        const totalAvailable = ketersediaan + originalTickets;
        console.log("Total ketersediaan termasuk tiket asli:", totalAvailable);
        setJumlahKetersediaan(totalAvailable);

        // Update pesanan dengan ketersediaan yang benar
        selectedCopy.jumlahKetersediaan = ketersediaan;
        setPesanan(selectedCopy);

        // Set state lainnya
        setTanggalKunjungan(selectedCopy.tanggalKunjungan || "");
        setJenisPesanan(selectedCopy.jenisPesanan || "");
        setJenisWisata(
          selectedCopy.jenisWisata || selectedCopy.jenisPemesanan || ""
        );
        setJumlahTiket(originalTickets);

        console.log("State setelah load data:", {
          tanggalKunjungan: selectedCopy.tanggalKunjungan || "",
          jenisPesanan: selectedCopy.jenisPesanan || "",
          jenisWisata:
            selectedCopy.jenisWisata || selectedCopy.jenisPemesanan || "",
          jumlahTiket: originalTickets,
          jumlahKetersediaan: totalAvailable,
        });

        // Update localStorage dengan indeks yang benar
        sessionStorage.setItem("editPesananIndex", actualIndex.toString());
      } catch (error) {
        console.error("Error saat memuat data:", error);
        navigate("/loket/menuwisata");
      }
    };

    fetchData();

    const intervalId = setInterval(() => {
      setCurrentDate(new Date());
    }, 60000);

    return () => clearInterval(intervalId);
  }, [navigate]);

  if (!pesanan) {
    return (
      <div className="flex h-screen bg-gray-100">
        <Sidebar />
        <div className="flex-1 p-6 text-center">
          <div className="bg-white rounded-lg shadow-lg p-6 max-w-md mx-auto mt-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-gray-700 font-semibold">
              Memuat data pesanan wisata...
            </p>
          </div>
        </div>
      </div>
    );
  }

  const harga = parseInt(pesanan.hargaWisata) || 0;
  const totalBayar = jumlahTiket * harga;

  const formatDate = (date) => {
    const options = {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    };
    return date.toLocaleDateString("id-ID", options);
  };

  const toggleNotifications = () => {
    setShowNotifications(!showNotifications);
  };

  const handleJumlahTiketChange = (value) => {
    const jumlah = parseInt(value, 10);
    console.log("Input jumlah tiket:", value);
    console.log("Jumlah ketersediaan maksimal:", jumlahKetersediaan);

    if (isNaN(jumlah) || jumlah < 0) {
      setJumlahTiket(0);
      setErrorMessage("");
      return;
    }

    if (jumlah > jumlahKetersediaan) {
      setErrorMessage(
        `Jumlah tiket tidak boleh melebihi ketersediaan (${jumlahKetersediaan})`
      );
      setJumlahTiket(jumlahKetersediaan);
    } else {
      setErrorMessage("");
      setJumlahTiket(jumlah);
    }

    console.log(
      "Jumlah tiket setelah validasi:",
      jumlah <= jumlahKetersediaan ? jumlah : jumlahKetersediaan
    );
  };

  const handleSimpanEdit = () => {
    try {
      const index = parseInt(sessionStorage.getItem("editPesananIndex"));
      const data = JSON.parse(sessionStorage.getItem("rincianPesanan")) || [];

      if (isNaN(index) || index < 0 || index >= data.length) {
        console.error("Index pesanan tidak valid:", index);
        alert(
          "Terjadi kesalahan saat mengidentifikasi pesanan. Silakan coba lagi."
        );
        return;
      }

      if (jumlahTiket > jumlahKetersediaan) {
        setErrorMessage(
          `Jumlah tiket tidak boleh melebihi ketersediaan (${jumlahKetersediaan})`
        );
        return;
      }

      // Hitung ketersediaan baru setelah menyelesaikan pesanan
      const baseAvailability = jumlahKetersediaan - originalJumlahTiket; // Ketersediaan dasar tanpa tiket asli
      const newAvailability =
        baseAvailability - (jumlahTiket - originalJumlahTiket); // Ketersediaan setelah perubahan

      console.log("Perhitungan ketersediaan baru:");
      console.log(
        "- Ketersediaan total dengan tiket asli:",
        jumlahKetersediaan
      );
      console.log("- Ketersediaan dasar tanpa tiket asli:", baseAvailability);
      console.log("- Jumlah tiket asli:", originalJumlahTiket);
      console.log("- Jumlah tiket baru:", jumlahTiket);
      console.log("- Ketersediaan setelah perubahan:", newAvailability);

      const updatedData = {
        ...pesanan,
        tanggalKunjungan,
        jamMulai,
        jamAkhir,
        jenisPesanan,
        jenisWisata,
        jumlahTiket,
        totalBayar,
        jumlahKetersediaan: newAvailability >= 0 ? newAvailability : 0,
      };

      console.log("Data yang akan disimpan ke sessionStorage:", updatedData);

      data[index] = updatedData;
      sessionStorage.setItem("rincianPesanan", JSON.stringify(data));
      sessionStorage.removeItem("editPesananIndex");
      sessionStorage.removeItem("editPesananId");
      setShowEditBerhasil(true);
    } catch (error) {
      console.error("Error saat menyimpan perubahan:", error);
      alert("Terjadi kesalahan saat menyimpan perubahan. Silakan coba lagi.");
    }
  };

  const handleCloseAlert = () => {
    setShowEditBerhasil(false);
    navigate("/loket/menuwisata");
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-sky-100 shadow-md">
          <div className="flex justify-between items-center p-4 border-b">
            <div className="text-xl font-bold text-gray-800">
              PEMESANAN WISATA
            </div>
            <div className="flex items-center space-x-4">
              {/* Notifikasi */}
              {/* <div className="relative cursor-pointer" onClick={toggleNotifications}>
                <Bell className="h-6 w-6 text-gray-700" />
                {/* Notification dropdown */}
              {/* {showNotifications && (
                  <div className="absolute right-0 mt-2 w-64 bg-white border rounded-md shadow-lg z-10">
                    <div className="p-3 border-b">
                      <h3 className="font-semibold">Notifikasi</h3>
                    </div>
                    <div className="p-3">
                      <p className="text-sm text-gray-600">Tidak ada notifikasi baru</p>
                    </div>
                  </div>
                )} */}
              {/* </div>  */}
              {/* User Info */}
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
          <div className="bg-sky-300 p-4 shadow-inner">
            <h2 className="font-semibold text-gray-800">
              UBAH DATA PESANAN WISATA
            </h2>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 p-8">
          <div className="bg-sky-100 shadow-lg rounded-2xl p-8 max-w-2xl mx-auto space-y-6">
            {/* Judul pemesanan dan tanggal */}
            <div className="flex justify-between items-center pb-4 border-b">
              <h3 className="font-bold text-lg">Pemesanan Tiket Wisata</h3>
              <p className="text-gray-600">
                {formatDate(currentDate).replace(/^./, (m) => m.toUpperCase())}
              </p>
            </div>

            {/* Jam operasional */}
            <div className="flex items-center text-sm text-gray-700 pb-4 border-b">
              <span className="font-medium">Jam Operasional:</span>
              <span className="ml-2 bg-sky-50 px-3 py-1 rounded-md text-blue-700 font-medium">
                08:00 - 17:00
              </span>
            </div>

            <div className="space-y-4 text-sm text-gray-700">
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Nama Wisata</span>
                <span className="font-semibold">
                  {pesanan.namaWisata || "Tidak tersedia"}
                </span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Deskripsi Wisata</span>
                <span className="font-semibold">
                  {pesanan.deskripsiWisata || "Tidak tersedia"}
                </span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Harga</span>
                <span className="text-black font-semibold">
                  Rp.{harga.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Ketersediaan</span>
                <span className="text-black font-semibold">
                  {jumlahKetersediaan} tiket
                </span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Jenis Wisata</span>
                <span className="text-black font-semibold capitalize">
                  {jenisWisata || "Belum tersedia"}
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
                  value={tanggalKunjungan}
                  onChange={(e) => setTanggalKunjungan(e.target.value)}
                  className="w-full border rounded-md px-3 py-2"
                />
              </div>

              <div>
                <label className="block mb-1 font-medium text-black">
                  Jenis Pesanan
                </label>
                <select
                  value={jenisPesanan}
                  onChange={(e) => setJenisPesanan(e.target.value)}
                  className="w-full border rounded-md px-3 py-2"
                >
                  <option value="">Pilih Jenis Pesanan</option>
                  <option value="loket">Loket</option>
                  <option value="reservasi">Reservasi</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1 font-medium text-black">
                    Jumlah Tiket{" "}
                    <span className="text-xs text-gray-500">
                      (Max: {jumlahKetersediaan})
                    </span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={jumlahKetersediaan}
                    className={`w-full border rounded-md px-3 py-2 text-center focus:outline-none focus:ring-2 ${
                      errorMessage
                        ? "border-red-500 focus:ring-red-300"
                        : "focus:ring-blue-300"
                    }`}
                    value={jumlahTiket}
                    onChange={(e) => handleJumlahTiketChange(e.target.value)}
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
                onClick={() => navigate("/loket/menuwisata")}
                className="bg-red-500 hover:bg-red-600 text-white px-5 py-2 rounded-md font-semibold shadow-md transition-all"
              >
                BATAL
              </button>
              <button
                onClick={handleSimpanEdit}
                className="bg-blue-500 hover:bg-blue-600 text-white px-5 py-2 rounded-md font-semibold shadow-md transition-all"
              >
                SIMPAN PERUBAHAN
              </button>
            </div>
          </div>
        </div>

        {/* Alert Berhasil */}
        {showEditBerhasil && <EditBerhasil onClose={handleCloseAlert} />}
      </div>
    </div>
  );
};

export default UbahDataPesanan;
