import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Sidebar from "../sidebar/sidebarLoket";
import TambahBerhasil from "../../resto/alert/TambahBerhasil";
import { Bell, User2 } from "lucide-react";
import { v4 as uuidv4 } from "uuid";

const DataPesananResto = () => {
  const { id } = useParams();
  const navigate = useNavigate();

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

  // Toggle notifikasi saat lonceng diklik
  const toggleNotifications = () => {
    setShowNotifications(!showNotifications);
  };

  useEffect(() => {
    const fetchMenuById = async () => {
      try {
        setIsLoading(true);
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/menu/${id}`
        );
        const data = await response.json();
        console.log("Data menu yang diterima:", data);
        setMenu(data);
      } catch (err) {
        console.error("Gagal mengambil data menu:", err);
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
        console.log("Data mejaList:", data);
      } catch (err) {
        console.error("Gagal mengambil data meja:", err);
      } finally {
        setIsLoading(false);
      }
    };

    // Mendapatkan ID petugas dari localStorage (contoh, sesuaikan dengan sistem autentikasi Anda)
    const userInfo = JSON.parse(sessionStorage.getItem("userInfo") || "{}");
    if (userInfo && userInfo.id) {
      setIdPetugas(userInfo.id);
    }

    fetchMenuById();
    fetchMejaData();

    // Update tanggal setiap menit
    const intervalId = setInterval(() => {
      setCurrentDate(new Date());
    }, 60000);

    // Cleanup interval ketika komponen unmount
    return () => clearInterval(intervalId);
  }, [id]);

  // Validasi jumlah pesanan
  const handleJumlahPesanChange = (e) => {
    // Hanya menerima input angka
    const value = e.target.value.replace(/[^0-9]/g, "");

    // Jika input kosong, set ke empty string untuk memungkinkan penghapusan
    if (value === "") {
      setJumlahPesan("");
      setErrorMessage("");
      return;
    }

    const jumlah = parseInt(value);

    if (jumlah < 1) {
      // Pastikan nilai minimal adalah 1
      setJumlahPesan(1);
      setErrorMessage("Jumlah pesanan minimal 1");
    } else {
      setErrorMessage("");
      setJumlahPesan(jumlah);
    }
  };

  const handleJenisPesananChange = (e) => {
    const value = e.target.value;
    console.log("Changing jenisPesanan to:", value);
    setJenisPesanan(value);

    // Reset nomor meja jika tidak mengandung "Dine in"
    if (!value.includes("Dine in")) {
      setNomorMeja("");
    }
  };

  // Update fungsi handleTambah untuk mengubah status meja menjadi "terpakai" saat pesanan dibuat
  // Perbaikan pada handleTambah di DataPesananResto.jsx
  const handleTambah = async () => {
    // Validasi: kalau jenisPesanan mengandung "Dine in" tapi nomorMeja belum diisi
    if (jenisPesanan && jenisPesanan.includes("Dine in") && !nomorMeja) {
      setErrorMessage("Silakan pilih nomor meja untuk layanan Dine in");
      return;
    }

    try {
      setIsSubmitting(true);

      // Generate ID untuk pesanan
      const idPesananResto = uuidv4();

      // Menemukan meja berdasarkan idMeja yang dipilih (bukan nomorMeja)
      const selectedMeja = mejaList.find((meja) => meja.idMeja === nomorMeja);

      console.log("Data meja yang dipilih:", selectedMeja);
      console.log("nomorMeja yang dipilih:", nomorMeja);

      // Buat data untuk disimpan di localStorage
      const dataBaru = {
        idPesananResto,
        idMenu: menu._id || menu.id || menu.idMenu,
        namaMenu: menu.namaMenu,
        deskripsiMenu: menu.deskripsiMenu,
        hargaMenu: parseInt(menu.hargaMenu),
        fotoMenu: menu.fotoMenu,
        jenisMenu: menu.jenisMenu,
        kategoriMenu: menu.kategoriMenu,
        tanggalKehadiran,
        jenisPesanan,
        // PERBAIKAN: Simpan data meja dengan konsisten
        nomorMeja:
          jenisPesanan && jenisPesanan.includes("Dine in") && selectedMeja
            ? selectedMeja.nomorMeja // Simpan nomor meja untuk tampilan
            : "-",
        idMeja:
          jenisPesanan && jenisPesanan.includes("Dine in") && selectedMeja
            ? selectedMeja.idMeja // Simpan ID meja untuk referensi database
            : null,
        jumlahPesan,
        catatanPesanan,
        totalBayar,
        tanggalPesan: new Date().toLocaleDateString("id-ID"),
        statusMakanan: "menunggu",
      };

      console.log("Data yang akan disimpan ke sessionStorage:", dataBaru);

      const existing =
        JSON.parse(sessionStorage.getItem("rincianPesanan")) || [];
      existing.push(dataBaru);
      sessionStorage.setItem("rincianPesanan", JSON.stringify(existing));

      // Jika ini adalah pesanan Dine in, update status meja menjadi "terpakai"
      if (jenisPesanan && jenisPesanan.includes("Dine in") && selectedMeja) {
        try {
          // PERBAIKAN: Gunakan idMeja untuk update, bukan nomorMeja
          const response = await fetch(
            `${process.env.REACT_APP_API_URL}/updateMeja/${selectedMeja.idMeja}`,
            {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                statusMeja: "terpakai",
              }),
            }
          );

          if (!response.ok) {
            console.error(
              "Gagal mengupdate status meja:",
              await response.text()
            );
          } else {
            console.log("Status meja berhasil diupdate menjadi terpakai");
          }
        } catch (error) {
          console.error("Error saat mengupdate status meja:", error);
        }
      }

      setIsSuccessModalOpen(true);
    } catch (error) {
      console.error("Error saat menyimpan pesanan:", error);
      alert("Terjadi kesalahan saat menyimpan pesanan. Silakan coba lagi.");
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
              PEMESANAN RESTO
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
            <h2 className="font-semibold text-gray-800">DATA PESANAN RESTO</h2>
          </div>
        </div>

        {/* Scrollable main content */}
        <div className="flex-1 overflow-y-auto p-8 bg-gray-50">
          <div className="bg-sky-100 shadow-lg rounded-2xl p-8 max-w-2xl mx-auto space-y-6">
            {/* Judul pemesanan dan tanggal */}
            <div className="flex justify-between items-center pb-4 border-b">
              <h3 className="font-bold text-lg">Pemesanan Menu Resto</h3>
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
                  <option value="Dine in">Dine in</option>
                  <option value="Take away">Take away</option>
                  <option value="layanan wisata (Take away)">
                    Layanan Wisata (Take away)
                  </option>
                  <option value="layanan wisata (Dine in)">
                    Layanan Wisata (Dine in)
                  </option>
                  <option value="layanan hotel (Take away)">
                    Layanan Hotel (Take away)
                  </option>
                  <option value="layanan hotel (Dine in)">
                    Layanan Hotel (Dine in)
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
                    type="text"
                    className={`w-full border rounded-md px-3 py-2 text-center focus:outline-none focus:ring-2 ${
                      errorMessage
                        ? "border-red-500 focus:ring-red-300"
                        : "focus:ring-blue-300"
                    }`}
                    value={jumlahPesan}
                    onChange={handleJumlahPesanChange}
                    placeholder="1"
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
                onClick={() => navigate("/loket/menurestowisata")}
                disabled={isSubmitting}
              >
                BATAL
              </button>
              <button
                className={`bg-green-500 hover:bg-green-600 text-white px-5 py-2 rounded-md font-semibold shadow-md transition-all ${
                  isSubmitting ? "opacity-70 cursor-not-allowed" : ""
                }`}
                onClick={handleTambah}
                disabled={
                  isSubmitting ||
                  !tanggalKehadiran ||
                  !jenisPesanan ||
                  (jenisPesanan.includes("Dine in") && !nomorMeja) ||
                  (jenisPesanan.includes("Dine in") &&
                    tersediaMeja.length === 0) ||
                  jumlahPesan < 1 ||
                  errorMessage
                }
              >
                {isSubmitting ? "Memproses..." : "Lanjutkan"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal sukses */}
      {isSuccessModalOpen && (
        <TambahBerhasil onClose={() => navigate("/loket/menurestowisata")} />
      )}
    </div>
  );
};

export default DataPesananResto;
