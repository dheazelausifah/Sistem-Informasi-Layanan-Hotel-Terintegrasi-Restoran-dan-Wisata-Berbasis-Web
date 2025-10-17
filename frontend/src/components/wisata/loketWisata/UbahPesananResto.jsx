import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../sidebar/sidebarLoket";
import TambahBerhasil from "../../resto/alert/TambahBerhasil";
import { Bell, User2 } from "lucide-react";

const UbahPesananResto = () => {
  const navigate = useNavigate();

  const [pesanan, setPesanan] = useState(null);
  const [menu, setMenu] = useState(null);
  const [mejaList, setMejaList] = useState([]);
  const [tanggalKehadiran, setTanggalKehadiran] = useState("");
  const [jenisPesanan, setJenisPesanan] = useState(""); // Dine in atau Take away
  const [nomorMeja, setNomorMeja] = useState("");
  const [jumlahPesan, setJumlahPesan] = useState(1);
  const [catatanPesanan, setCatatanPesanan] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showNotifications, setShowNotifications] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // ID Petugas yang sedang login (diasumsikan dari session/localstorage)
  const [idPetugas, setIdPetugas] = useState("");
  // ID Pelanggan (bisa dari form lain atau default untuk pelanggan umum)
  const [idPelanggan, setIdPelanggan] = useState("pelanggan-umum");

  // Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  const totalBayar =
    menu && jumlahPesan > 0 ? parseInt(menu.hargaMenu) * jumlahPesan : 0;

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

  // Format tanggal untuk input datetime-local
  const formatDateForInput = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toISOString().slice(0, 16); // Format: YYYY-MM-DDThh:mm
  };

  // Toggle notifikasi saat lonceng diklik
  const toggleNotifications = () => {
    setShowNotifications(!showNotifications);
  };

  useEffect(() => {
    const fetchPesananData = () => {
      try {
        setIsLoading(true);

        // Mengambil index dari localStorage
        const index = sessionStorage.getItem("editPesananRestoIndex");
        const allPesanan =
          JSON.parse(sessionStorage.getItem("rincianPesanan")) || [];

        if (index === null || !allPesanan[index]) {
          console.error("Pesanan resto tidak ditemukan di sessionStorage");
          alert("Data pesanan resto tidak ditemukan");
          navigate("/loket/rincianpesanan");
          return;
        }

        const selectedPesanan = allPesanan[index];

        // Validasi bahwa ini adalah pesanan resto (bukan wisata)
        // Pesanan resto memiliki properti 'idMenu', 'namaMenu', dll
        // Pesanan wisata memiliki properti 'idWisata', 'namaWisata', dll
        if (selectedPesanan.idWisata || selectedPesanan.namaWisata) {
          console.error(
            "Data yang ditemukan adalah pesanan wisata, bukan resto!"
          );
          alert("Terjadi kesalahan: Jenis pesanan salah (wisata)");
          navigate("/loket/rincianpesanan");
          return;
        }

        console.log("Data pesanan resto yang ditemukan:", selectedPesanan);

        // Buat deep copy dari selectedPesanan untuk menghindari referensi
        const selectedCopy = JSON.parse(JSON.stringify(selectedPesanan));
        setPesanan(selectedCopy);

        // Ambil data menu dari pesanan
        const menuData = {
          id: selectedCopy.idMenu,
          _id: selectedCopy.idMenu,
          namaMenu: selectedCopy.namaMenu,
          deskripsiMenu: selectedCopy.deskripsiMenu,
          hargaMenu: selectedCopy.hargaMenu,
          jenisMenu: selectedCopy.jenisMenu,
          kategoriMenu: selectedCopy.kategoriMenu,
        };

        setMenu(menuData);

        // Set semua state berdasarkan data yang diambil
        setTanggalKehadiran(formatDateForInput(selectedCopy.tanggalKehadiran));
        setJenisPesanan(selectedCopy.jenisPesanan || "");
        setNomorMeja(
          selectedCopy.nomorMeja !== "-" ? selectedCopy.nomorMeja : ""
        );
        setJumlahPesan(parseInt(selectedCopy.jumlahPesan) || 1);
        setCatatanPesanan(selectedCopy.catatanPesanan || "");
      } catch (err) {
        console.error("Gagal mengambil data pesanan resto:", err);
        alert("Terjadi kesalahan saat mengambil data pesanan");
      } finally {
        setIsLoading(false);
      }
    };
    const fetchMejaData = async () => {
      try {
        setIsLoading(true);
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/allmeja`
        );
        const data = await response.json();
        console.log("Data meja yang diterima:", data);
        setMejaList(data);
      } catch (err) {
        console.error("Gagal mengambil data meja:", err);
      } finally {
        setIsLoading(false);
      }
    };

    // Mendapatkan ID petugas dari localStorage
    const userInfo = JSON.parse(sessionStorage.getItem("userInfo") || "{}");
    if (userInfo && userInfo.id) {
      setIdPetugas(userInfo.id);
    }

    fetchPesananData();
    fetchMejaData();

    // Update tanggal setiap menit
    const intervalId = setInterval(() => {
      setCurrentDate(new Date());
    }, 60000);

    // Cleanup interval ketika komponen unmount
    return () => clearInterval(intervalId);
  }, [navigate]);

  // Validasi jumlah pesanan
  const handleJumlahPesanChange = (value) => {
    const jumlah = parseInt(value) || 1;
    if (jumlah < 1) {
      setErrorMessage("Jumlah pesanan minimal 1");
      setJumlahPesan(1);
    } else {
      setErrorMessage("");
      setJumlahPesan(jumlah);
    }
  };

  const handleJenisPesananChange = (e) => {
    const value = e.target.value;
    console.log("Changing jenisPesanan to:", value);
    setJenisPesanan(value);

    // Reset nomor meja jika pilih jenis "take away" atau yang mengandung "Take away"
    if (value.toLowerCase().includes("take away")) {
      setNomorMeja("");
    }
  };

  const handleUbah = async () => {
    if (jenisPesanan?.toLowerCase().includes("dine in") && !nomorMeja) {
      setErrorMessage("Silakan pilih nomor meja untuk layanan dine in");
      return;
    }

    try {
      setIsSubmitting(true);

      const allPesanan =
        JSON.parse(sessionStorage.getItem("rincianPesanan")) || [];
      const index = sessionStorage.getItem("editPesananRestoIndex");

      if (index !== null) {
        const updatedPesanan = {
          ...allPesanan[index],
          tanggalKehadiran,
          jenisPesanan,
          nomorMeja: jenisPesanan?.toLowerCase().includes("dine in")
            ? nomorMeja
            : "-",
          jumlahPesan,
          catatanPesanan,
          totalBayar,
          tanggalUpdate: new Date().toLocaleDateString("id-ID"),
        };

        allPesanan[index] = updatedPesanan;
        sessionStorage.setItem("rincianPesanan", JSON.stringify(allPesanan));
        sessionStorage.removeItem("editPesananRestoIndex");

        // ✅ Update status meja jika dine in
        if (jenisPesanan?.toLowerCase().includes("dine in")) {
          try {
            await fetch(
              `${process.env.REACT_APP_API_URL}/updateMeja/${nomorMeja}`,
              {
                method: "PUT",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({ statusMeja: "Terpakai" }),
              }
            );
          } catch (err) {
            console.error("Gagal mengupdate status meja:", err);
          }
        }

        console.log("Data berhasil diperbarui:", updatedPesanan);
        setIsSuccessModalOpen(true);
      } else {
        console.error("Pesanan tidak ditemukan saat menyimpan perubahan");
        alert(
          "Terjadi kesalahan saat menyimpan perubahan. Pesanan tidak ditemukan."
        );
      }
    } catch (error) {
      console.error("Error saat mengubah pesanan:", error);
      alert("Terjadi kesalahan saat mengubah pesanan. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) return <div className="p-8 text-center">Memuat data...</div>;
  if (!menu) return <div className="p-8 text-center">Memuat data menu...</div>;
  // Filter meja yang tersedia (status "tersedia")
  const tersediaMeja = mejaList.filter(
    (meja) => meja.statusMeja === "tersedia"
  );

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
              UBAH PESANAN RESTO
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
                  <div className="text-sm font-semibold">Loket Resto</div>
                  <div className="text-xs text-gray-500">
                    {formatDate(currentDate)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sub-header */}
          <div className="bg-sky-300 p-4 shadow-inner">
            <h2 className="font-semibold text-gray-800">UBAH PESANAN RESTO</h2>
          </div>
        </div>

        {/* Scrollable main content */}
        <div className="flex-1 overflow-y-auto p-8 bg-gray-50">
          <div className="bg-sky-100 shadow-lg rounded-2xl p-8 max-w-2xl mx-auto space-y-6">
            {/* Judul pemesanan dan tanggal */}
            <div className="flex justify-between items-center pb-4 border-b">
              <h3 className="font-bold text-lg">Ubah Pesanan Menu Resto</h3>
              <p className="text-gray-600">
                {formatDate(currentDate).replace(/^./, (match) =>
                  match.toUpperCase()
                )}
              </p>
            </div>

            <div className="space-y-4 text-sm text-gray-700">
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Nama Menu</span>
                <span className="font-semibold">{menu.namaMenu}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Deskripsi Menu</span>
                <span className="text-right font-semibold">
                  {menu.deskripsiMenu}
                </span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Harga Menu</span>
                <span className="text-black font-semibold">
                  Rp.{parseInt(menu.hargaMenu).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Jenis Menu</span>
                <span className="text-black font-semibold capitalize">
                  {menu.jenisMenu || "Belum tersedia"}
                </span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="font-medium text-black">Kategori Menu</span>
                <span className="text-black font-semibold capitalize">
                  {menu.kategoriMenu || "Belum tersedia"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 text-sm text-gray-700">
              <div>
                <label className="block mb-1 font-medium text-black">
                  Tanggal & Jam Kehadiran
                </label>
                <input
                  type="datetime-local"
                  className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300"
                  value={tanggalKehadiran}
                  onChange={(e) => setTanggalKehadiran(e.target.value)}
                />
              </div>

              <div>
                <label className="block mb-1 font-medium text-black">
                  Jenis Pesanan
                </label>
                <select
                  className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300 text-gray-600"
                  value={jenisPesanan}
                  onChange={handleJenisPesananChange}
                >
                  <option value="">-----Pilih Jenis Pesanan-----</option>
                  <option value="dine in">Dine In</option>
                  <option value="take away">Take Away</option>
                  <option value="layanan wisata (Take away)">
                    Layanan Wisata (Take Away)
                  </option>
                  <option value="layanan wisata (Dine in)">
                    Layanan Wisata (Dine In)
                  </option>
                  <option value="layanan hotel (Take away)">
                    Layanan Hotel (Take Away)
                  </option>
                  <option value="layanan hotel (Dine in)">
                    Layanan Hotel (Dine In)
                  </option>
                </select>
              </div>

              {/* Nomor meja hanya muncul jika jenis pesanan mengandung "Dine in" */}
              {jenisPesanan && jenisPesanan.includes("Dine in") && (
                <div>
                  <label className="block mb-1 font-medium text-black">
                    Nomor Meja
                  </label>

                  {tersediaMeja.length > 0 ? (
                    <div className="grid grid-cols-4 gap-2 mt-1">
                      {mejaList.map((meja) => (
                        <div
                          key={meja.idMeja}
                          onClick={() => {
                            if (meja.statusMeja === "tersedia") {
                              setNomorMeja(meja.idMeja);
                              console.log(
                                "Meja terpilih:",
                                meja.idMeja,
                                meja.nomorMeja
                              );
                            }
                          }}
                          className={`
      py-2 px-3 rounded-md text-center font-medium cursor-pointer transition-all
      ${
        meja.statusMeja === "tersedia"
          ? nomorMeja === meja.idMeja
            ? "bg-blue-500 text-white border-2 border-blue-600"
            : "bg-green-100 text-green-800 border border-green-300 hover:bg-green-200"
          : "bg-red-100 text-red-500 border border-red-300 opacity-70 cursor-not-allowed"
      }
    `}
                        >
                          {meja.nomorMeja}
                          <div className="text-xs mt-1">
                            {meja.statusMeja === "tersedia"
                              ? "Tersedia"
                              : "Terpakai"}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="w-full border rounded-md px-3 py-2 bg-red-50 text-red-600">
                      Maaf, semua meja sedang terpakai
                    </div>
                  )}

                  {jenisPesanan &&
                    jenisPesanan.includes("Dine in") &&
                    tersediaMeja.length === 0 && (
                      <p className="text-red-500 text-xs mt-1">
                        Tidak ada meja yang tersedia. Silakan pilih pesanan Take
                        away atau coba lagi nanti.
                      </p>
                    )}
                </div>
              )}
              <div>
                <label className="block mb-1 font-medium text-black">
                  Catatan Pesanan
                </label>
                <textarea
                  className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300"
                  value={catatanPesanan}
                  onChange={(e) => setCatatanPesanan(e.target.value)}
                  placeholder="Masukkan catatan tambahan (opsional)"
                  rows="3"
                />
              </div>

              <div className="grid grid-cols-2 gap-4 items-center mt-2">
                <div>
                  <label className="block mb-1 font-medium text-black">
                    Jumlah Pesan
                  </label>
                  <input
                    type="number"
                    min="1"
                    className={`w-full border rounded-md px-3 py-2 text-center focus:outline-none focus:ring-2 ${
                      errorMessage
                        ? "border-red-500 focus:ring-red-300"
                        : "focus:ring-blue-300"
                    }`}
                    value={jumlahPesan}
                    onChange={(e) => handleJumlahPesanChange(e.target.value)}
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
                onClick={() => navigate("/loket/rincianpesanan")}
                disabled={isSubmitting}
              >
                BATAL
              </button>
              <button
                className={`bg-green-500 hover:bg-green-600 text-white px-5 py-2 rounded-md font-semibold shadow-md transition-all ${
                  isSubmitting ? "opacity-70 cursor-not-allowed" : ""
                }`}
                onClick={handleUbah}
                disabled={
                  isSubmitting ||
                  !tanggalKehadiran ||
                  !jenisPesanan ||
                  (jenisPesanan.toLowerCase().includes("dine in") &&
                    !nomorMeja) ||
                  jumlahPesan < 1 ||
                  errorMessage
                }
              >
                {isSubmitting ? "Memproses..." : "SIMPAN PERUBAHAN"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal sukses */}
      {isSuccessModalOpen && (
        <TambahBerhasil onClose={() => navigate("/loket/rincianpesanan")} />
      )}
    </div>
  );
};

export default UbahPesananResto;
