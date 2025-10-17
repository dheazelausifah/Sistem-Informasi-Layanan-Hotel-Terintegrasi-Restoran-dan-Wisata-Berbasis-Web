import React, { useState, useEffect } from "react";
import SidebarResepsionis from "./SidebarResepsionis";
import Header from "./HeaderResepsionis";
import { useNavigate } from "react-router-dom";
import DetailPesananWisata from "./DetailPesananWisata";

const PesananTiketbyHotel = () => {
  const navigate = useNavigate();
  const [wisataData, setWisataData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const jenisPemesananWisata = "hotel"; // Default hotel

  const [pesanan, setPesanan] = useState({
    namaPelanggan: "",
    tanggalPesan: new Date().toISOString().split("T")[0],
    tanggalKunjungan: new Date().toISOString().split("T")[0],
    jamMulaiKunjungan: "09:00",
    jamSelesaiKunjungan: "17:00",
    totalTiketKeseluruhan: 0,
    totalBayar: 0,
    jenisPesanan: "hotel", // Default ke hotel
    jenisPemesananWisata: "hotel",
    detail: [],
  });

  const [selectedTickets, setSelectedTickets] = useState({});

  // Fetch wisata data from API
  useEffect(() => {
    const fetchWisata = async () => {
      try {
        setLoading(true);
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/allwisata`
        );

        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const data = await response.json();

        // Filter: Hanya tampilkan jika status !== NONAKTIF
        const aktifData = data.filter(
          (item) => item.statusKetersediaan.toUpperCase() !== "NONAKTIF"
        );

        setWisataData(aktifData);
        setLoading(false);
      } catch (error) {
        console.error("Gagal mengambil data wisata:", error);
        setError("Gagal memuat data wisata. Silakan coba lagi nanti.");
        setLoading(false);
      }
    };

    fetchWisata();
  }, []);

  // Handle customer name input change
  const handleNameChange = (e) => {
    setPesanan({ ...pesanan, namaPelanggan: e.target.value });
  };

  // Handle visit type selection change - Tidak perlu lagi karena akan ambil dari data wisata
  const handleJenisWisataChange = (e) => {
    setPesanan({ ...pesanan, jenisPesanan: e.target.value });
  };

  // Handle ticket quantity change for a specific attraction
  const handleTicketChange = (wisataId, count) => {
    const wisata = wisataData.find((item) => item.idWisata === wisataId);

    // Update the selected tickets count
    setSelectedTickets({
      ...selectedTickets,
      [wisataId]: count,
    });

    // Update the order details
    let newDetail = [...pesanan.detail];
    const existingIndex = newDetail.findIndex(
      (item) => item.idWisata === wisataId
    );

    if (count > 0) {
      const subtotal = wisata.hargaWisata * count;

      if (existingIndex >= 0) {
        // PERBAIKAN: Pastikan semua data wisata disertakan
        newDetail[existingIndex] = {
          idWisata: wisataId,
          namaWisata: wisata.namaWisata, // PERBAIKAN: Pastikan nama wisata ada
          jenisWisata: wisata.jenisWisata, // PERBAIKAN: Pastikan jenis wisata ada
          deskripsiWisata: wisata.deskripsiWisata, // Tambahan info
          hargaPertiket: wisata.hargaWisata,
          jumlahTiket: count,
          subtotalBayar: subtotal,
          VerifyTiket: false, // Default false
        };
      } else {
        // PERBAIKAN: Pastikan semua data wisata disertakan saat menambah item baru
        newDetail.push({
          idWisata: wisataId,
          namaWisata: wisata.namaWisata, // PERBAIKAN: Pastikan nama wisata ada
          jenisWisata: wisata.jenisWisata, // PERBAIKAN: Pastikan jenis wisata ada
          deskripsiWisata: wisata.deskripsiWisata, // Tambahan info
          hargaPertiket: wisata.hargaWisata,
          jumlahTiket: count,
          subtotalBayar: subtotal,
          VerifyTiket: false, // Default false
        });
      }
    } else if (existingIndex >= 0) {
      // Remove the item if count is 0
      newDetail.splice(existingIndex, 1);
    }

    // Calculate totals
    const totalTickets = newDetail.reduce(
      (sum, item) => sum + item.jumlahTiket,
      0
    );
    const totalPayment = newDetail.reduce(
      (sum, item) => sum + item.subtotalBayar,
      0
    );

    setPesanan({
      ...pesanan,
      detail: newDetail,
      totalTiketKeseluruhan: totalTickets,
      totalBayar: totalPayment,
    });
  };

  // Handle form submission - Navigate to detail pesanan instead of saving
  const handleSubmit = () => {
    if (pesanan.detail.length === 0 || !pesanan.namaPelanggan) {
      alert(
        "Silakan lengkapi data pelanggan dan pilih minimal satu tiket wisata."
      );
      return;
    }

    // PERBAIKAN: Validasi data sebelum navigasi
    const validatedDetail = pesanan.detail.map((item) => {
      // Pastikan semua field yang diperlukan ada
      if (!item.namaWisata) {
        const wisata = wisataData.find((w) => w.idWisata === item.idWisata);
        item.namaWisata = wisata
          ? wisata.namaWisata
          : `Wisata ${item.idWisata}`;
      }

      if (!item.jenisWisata) {
        const wisata = wisataData.find((w) => w.idWisata === item.idWisata);
        item.jenisWisata = wisata ? wisata.jenisWisata : "Wisata";
      }

      return item;
    });

    const validatedPesanan = {
      ...pesanan,
      detail: validatedDetail,
    };

    console.log("Data pesanan yang akan dikirim:", validatedPesanan);

    // Navigate to detail pesanan with current order data
    navigate("/resepsionis/hotel/detail-pesanan-wisata", {
      state: { pesananData: validatedPesanan },
    });
  };

  const formatPrice = (price) => {
    return `Rp ${parseInt(price).toLocaleString()}`;
  };

  if (loading) {
    return (
      <div className="flex h-screen bg-gray-100">
        <SidebarResepsionis />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto mt-20 px-4 pb-10 flex items-center justify-center">
            <div className="text-center">
              <p className="text-gray-600">Memuat data wisata...</p>
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen bg-gray-100">
        <SidebarResepsionis />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto mt-20 px-4 pb-10 flex items-center justify-center">
            <div className="text-center">
              <p className="text-red-500">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-4 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded"
              >
                Coba Lagi
              </button>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-100 text-sm">
      <SidebarResepsionis />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto mt-5 px-4 pb-10 space-y-6">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Left Side - Input Form */}
            <div className="bg-white p-4 rounded-lg shadow flex-1">
              <h2 className="text-lg font-semibold mb-4">
                Data Pelanggan Wisata
              </h2>

              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">
                  Nama Pelanggan
                </label>
                <input
                  type="text"
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  value={pesanan.namaPelanggan}
                  onChange={handleNameChange}
                  placeholder="Masukkan nama pelanggan"
                />
              </div>

              {/* Jenis Pemesanan Wisata */}
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">
                  Jenis Pemesanan Wisata
                </label>
                <div className="w-full border border-gray-300 rounded px-3 py-2 bg-blue-50">
                  <span className="font-medium text-blue-600">Hotel</span>
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">
                  Tanggal Kunjungan
                </label>
                <input
                  type="date"
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  value={pesanan.tanggalKunjungan}
                  onChange={(e) =>
                    setPesanan({ ...pesanan, tanggalKunjungan: e.target.value })
                  }
                  min={new Date().toISOString().split("T")[0]} // Minimum hari ini
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {wisataData.map((wisata) => {
                  const isAktif =
                    wisata.statusKetersediaan.toUpperCase() === "TERSEDIA";
                  const isDisabled = !isAktif || wisata.jumlahKetersediaan < 1;

                  return (
                    <div
                      key={wisata.idWisata}
                      className="border rounded-lg overflow-hidden"
                    >
                      <img
                        src={`${process.env.REACT_APP_API_URL}${wisata.fotoWisata}`}
                        alt={wisata.namaWisata}
                        className="w-full h-40 object-cover"
                        onError={(e) => {
                          e.target.src = "/api/placeholder/300/200";
                        }}
                      />
                      <div className="p-3">
                        <h3 className="font-semibold">{wisata.namaWisata}</h3>
                        <p className="text-gray-600 text-xs">
                          {wisata.deskripsiWisata}
                        </p>
                        <p className="font-medium text-blue-600 my-1">
                          {formatPrice(wisata.hargaWisata)}/tiket
                        </p>
                        <p className="text-xs text-gray-500">
                          Tersedia: {wisata.jumlahKetersediaan} Tiket
                        </p>

                        {/* Badge untuk jenis wisata dan jenis pemesanan */}
                        <div className="mt-1 mb-2 flex flex-wrap gap-1">
                          <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded">
                            {wisata.jenisWisata || "Wisata"}
                          </span>
                          <span className="px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded">
                            Hotel
                          </span>
                          <span
                            className={`px-2 py-1 text-xs rounded ${
                              isAktif
                                ? "bg-green-100 text-green-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {wisata.statusKetersediaan}
                          </span>
                        </div>

                        <div className="flex justify-between items-center mt-2">
                          <button
                            className="bg-red-500 text-white px-3 py-1 rounded text-xs disabled:bg-gray-400 disabled:cursor-not-allowed"
                            onClick={() =>
                              handleTicketChange(
                                wisata.idWisata,
                                (selectedTickets[wisata.idWisata] || 0) - 1
                              )
                            }
                            disabled={
                              isDisabled ||
                              (selectedTickets[wisata.idWisata] || 0) <= 0
                            }
                          >
                            Kurang
                          </button>
                          <span className="font-semibold">
                            {selectedTickets[wisata.idWisata] || 0}
                          </span>
                          <button
                            className="bg-green-500 text-white px-3 py-1 rounded text-xs disabled:bg-gray-400 disabled:cursor-not-allowed"
                            onClick={() =>
                              handleTicketChange(
                                wisata.idWisata,
                                (selectedTickets[wisata.idWisata] || 0) + 1
                              )
                            }
                            disabled={
                              isDisabled ||
                              (selectedTickets[wisata.idWisata] || 0) >=
                                wisata.jumlahKetersediaan
                            }
                            title={
                              isDisabled
                                ? "Wisata tidak tersedia"
                                : "Pilih tiket"
                            }
                          >
                            Pilih
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Side - Order Summary */}
            <div className="bg-white p-4 rounded-lg shadow lg:w-96">
              <h2 className="text-lg font-semibold mb-4">Pesanan</h2>

              <div className="mb-4 flex justify-between">
                <span>Tanggal:</span>
                <span>{new Date().toLocaleDateString("id-ID")}</span>
              </div>

              <div className="mb-4">
                <span>Nama Pelanggan:</span>
                <div className="font-medium">
                  {pesanan.namaPelanggan || "-"}
                </div>
              </div>

              {/* Tampilkan Jenis Pemesanan Wisata di Summary */}
              <div className="mb-4 flex justify-between">
                <span>Jenis Pemesanan:</span>
                <span className="font-medium text-blue-600">Hotel</span>
              </div>

              <div className="mb-4 flex justify-between">
                <span>Tanggal Kunjungan:</span>
                <span>
                  {pesanan.tanggalKunjungan
                    ? new Date(pesanan.tanggalKunjungan).toLocaleDateString(
                        "id-ID"
                      )
                    : "-"}
                </span>
              </div>

              <div className="border-t pt-2 mb-2">
                <div className="flex justify-between text-xs font-medium border-b pb-1 mb-2">
                  <span className="w-1/3">Nama Wisata</span>
                  <span className="w-1/3 text-center">Jenis</span>
                  <span className="w-1/6 text-center">Jumlah</span>
                  <span className="w-1/6 text-right">Harga</span>
                </div>

                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {pesanan.detail.map((item, index) => (
                    <div key={index} className="flex justify-between text-xs">
                      <span className="w-1/3 truncate" title={item.namaWisata}>
                        {item.namaWisata}
                      </span>
                      <span
                        className="w-1/3 text-center truncate"
                        title={item.jenisWisata}
                      >
                        {item.jenisWisata || "Wisata"}
                      </span>
                      <span className="w-1/6 text-center">
                        {item.jumlahTiket}
                      </span>
                      <span className="w-1/6 text-right">
                        {formatPrice(item.subtotalBayar)}
                      </span>
                    </div>
                  ))}

                  {pesanan.detail.length === 0 && (
                    <div className="text-gray-500 text-center py-4">
                      Belum ada tiket dipilih
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t pt-3 space-y-2">
                <div className="flex justify-between">
                  <span>Jumlah Tiket</span>
                  <span className="font-medium">
                    {pesanan.totalTiketKeseluruhan}
                  </span>
                </div>

                <div className="flex justify-between text-lg">
                  <span className="font-semibold">Total Pembayaran</span>
                  <span className="font-bold text-blue-600">
                    {formatPrice(pesanan.totalBayar)}
                  </span>
                </div>
              </div>

              <button
                className="w-full bg-blue-500 hover:bg-blue-600 text-white py-2 rounded mt-6 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                onClick={handleSubmit}
                disabled={
                  pesanan.detail.length === 0 || !pesanan.namaPelanggan.trim()
                }
                title={
                  pesanan.detail.length === 0
                    ? "Pilih minimal satu tiket"
                    : !pesanan.namaPelanggan.trim()
                    ? "Masukkan nama pelanggan"
                    : "Lanjut ke detail pesanan"
                }
              >
                Pesan Sekarang
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default PesananTiketbyHotel;
