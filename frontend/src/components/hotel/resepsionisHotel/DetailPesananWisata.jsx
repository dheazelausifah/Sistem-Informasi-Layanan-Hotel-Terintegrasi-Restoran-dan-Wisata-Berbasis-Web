import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { format } from "date-fns";
import Header from "./HeaderResepsionis";
import SidebarResepsionis from "./SidebarResepsionis";
import axios from "axios";

const DetailPesananWisata = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [pesananData, setPesananData] = useState(null);
  const [idPesananWisata, setIdPesananWisata] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Get data from navigation state
    if (location.state?.pesananData) {
      setPesananData(location.state.pesananData);

      // Generate ID Pesanan Wisata di sini
      const today = new Date();
      const generatedId = `RSTK-${format(today, "yyyyMMddHHmmss")}`;
      setIdPesananWisata(generatedId);
    } else {
      // If no data, redirect back to order form
      navigate("/resepsionis/hotel/tiket-wisata");
    }
  }, [location, navigate]);

  const handleKembaliEdit = () => {
    // Navigate back to order form with current data
    navigate("/resepsionis/hotel/tiket-wisata", {
      state: { pesananData },
    });
  };

  const handleLanjutPembayaran = async () => {
    if (!pesananData) {
      alert("Data pesanan tidak valid");
      return;
    }

    setLoading(true);

    try {
      // Validate detail data
      if (!pesananData.detail || pesananData.detail.length === 0) {
        alert("Detail pesanan tidak boleh kosong");
        setLoading(false);
        return;
      }

      // Validate nama pelanggan
      if (
        !pesananData.namaPelanggan ||
        pesananData.namaPelanggan.trim() === ""
      ) {
        alert("Nama pelanggan harus diisi");
        setLoading(false);
        return;
      }

      // Transform detail data to match controller expectations
      const detailPesanan = pesananData.detail.map((item, index) => {
        // Validate required fields
        if (!item.idWisata || !item.hargaPertiket || !item.jumlahTiket) {
          throw new Error(`Data tidak lengkap pada item ${index + 1}`);
        }

        return {
          idWisata: item.idWisata,
          namaWisata: item.namaWisata, // PERBAIKAN: Sertakan nama wisata
          jenisWisata: item.jenisWisata, // PERBAIKAN: Sertakan jenis wisata
          hargaPertiket: parseInt(item.hargaPertiket) || 0,
          VerifyTiket: item.VerifyTiket || false,
          jumlahTiket: parseInt(item.jumlahTiket) || 0,
          subtotalBayar:
            parseInt(item.subtotalBayar) ||
            parseInt(item.hargaPertiket) * parseInt(item.jumlahTiket),
        };
      });

      // Prepare data for pesanan wisata sesuai dengan struktur controller
      const pesananWisataData = {
        idPesananWisata: idPesananWisata, // ID dibuat di frontend ini
        namaPelanggan: pesananData.namaPelanggan.trim(), // Kirim nama pelanggan ke controller
        idPetugas: "PTG02", // DEFAULT ID PETUGAS
        detailPesanan: detailPesanan,
        tanggalPesan:
          pesananData.tanggalPesan || new Date().toISOString().split("T")[0],
        tanggalKunjungan: pesananData.tanggalKunjungan,
        jamMulaiKunjungan: pesananData.jamMulaiKunjungan || "09:00",
        jamSelesaiKunjungan: pesananData.jamSelesaiKunjungan || "17:00",
        totalTiketKeseluruhan: parseInt(pesananData.totalTiketKeseluruhan) || 0,
        totalBayar: parseInt(pesananData.totalBayar) || 0,
        jenisPesanan: "hotel", // Set default hotel untuk jenis pesanan
      };

      // Validate required fields
      if (!pesananWisataData.tanggalKunjungan) {
        alert("Tanggal kunjungan harus diisi");
        setLoading(false);
        return;
      }

      console.log("Sending pesanan wisata data:", pesananWisataData);

      // Save to database using the correct endpoint
      const response = await axios.post(
        `${process.env.REACT_APP_API_URL}/create/pesananwisata`,
        pesananWisataData,
        {
          headers: {
            "Content-Type": "application/json",
          },
          timeout: 30000, // 30 second timeout
        }
      );

      if (response.status === 201) {
        console.log("Response data:", response.data);

        // PERBAIKAN: Simpan ID pesanan wisata ke sessionStorage untuk dibaca di halaman pembayaran
        sessionStorage.setItem("latestPesananId", idPesananWisata);

        // PERBAIKAN: Siapkan data detail dengan nama wisata yang benar dari response
        const detailPesananWithNames =
          response.data.data.detailPesanan ||
          pesananData.detail.map((item, index) => ({
            ...item,
            // Generate ID detail dengan format DWLH jika tidak ada di response
            idDetailPesanan: `DWLH-${format(new Date(), "yyyyMMddHHmmss")}${
              index > 0 ? `-${(index + 1).toString().padStart(2, "0")}` : ""
            }`,
            namaWisata: item.namaWisata,
            jenisWisata: item.jenisWisata,
          }));

        // Navigate to payment page dengan route yang benar dan data yang tepat
        navigate("/bayar-pesanan", {
          state: {
            // Data utama untuk pembayaran
            idPesananWisata: idPesananWisata,
            idPelanggan: response.data.data.pelanggan.idPelanggan,
            totalBayar: pesananWisataData.totalBayar,

            // Data lengkap pesanan untuk referensi
            pesananWisataData: {
              ...pesananWisataData,
              idPelanggan: response.data.data.pelanggan.idPelanggan,
            },

            // PERBAIKAN: Data detail dengan nama wisata yang sudah benar
            pesananDetail: {
              namaPelanggan: pesananData.namaPelanggan,
              detail: detailPesananWithNames, // Gunakan data yang sudah diperbaiki
              tanggalKunjungan: pesananData.tanggalKunjungan,
              totalBayar: pesananData.totalBayar,
            },

            // Flag untuk menandai ini adalah pesanan wisata saja
            jenisTransaksi: "wisata",
          },
        });
      } else {
        alert("Gagal menyimpan pesanan. Silakan coba lagi.");
      }
    } catch (error) {
      console.error("Error saving pesanan wisata:", error);

      let errorMessage = "Gagal menyimpan pesanan. ";

      if (error.response) {
        // Server responded with error status
        console.error("Response error:", error.response.data);
        errorMessage +=
          error.response.data.msg ||
          error.response.data.message ||
          "Terjadi kesalahan di server.";

        // Show detailed error in development
        if (error.response.data.details) {
          console.error("Error details:", error.response.data.details);
        }
      } else if (error.request) {
        // Request was made but no response received
        console.error("Request error:", error.request);
        errorMessage +=
          "Tidak dapat terhubung ke server. Periksa koneksi internet Anda.";
      } else if (error.message) {
        // Error in setting up request or validation error
        console.error("Setup error:", error.message);
        errorMessage += error.message;
      } else {
        errorMessage += "Terjadi kesalahan yang tidak diketahui.";
      }

      alert(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price) => {
    const numPrice = parseInt(price) || 0;
    return `Rp ${numPrice.toLocaleString("id-ID")}`;
  };

  if (!pesananData) {
    return (
      <div className="flex h-screen bg-gray-100">
        {/* Fixed Sidebar */}
        <div className="fixed left-0 top-0 h-full z-10">
          <SidebarResepsionis />
        </div>
        {/* Main Content with left margin to account for fixed sidebar */}
        <div className="flex-1 flex flex-col overflow-hidden ml-64">
          <Header />
          <div className="max-w-4xl mx-auto mt-24 p-6 text-center">
            <div className="animate-pulse">Memuat data...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-100 text-sm">
      {/* Fixed Sidebar */}
      <div className="fixed left-0 top-0 h-full z-10">
        <SidebarResepsionis />
      </div>

      {/* Main Content with left margin to account for fixed sidebar */}
      <div className="flex-1 ml-64">
        <Header />
        <div className="max-w-4xl mx-auto mt-24 p-6">
          {/* Header */}
          <div className="flex items-center mb-6">
            <button
              onClick={handleKembaliEdit}
              className="flex items-center text-gray-600 hover:text-gray-800"
            >
              <svg
                className="w-5 h-5 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              Detail Pesanan
            </button>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-6">Konfirmasi Pesanan</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Data Pelanggan */}
              <div>
                <h3 className="font-semibold mb-4 text-gray-800">
                  Data Pelanggan
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex">
                    <span className="w-24">Nama:</span>
                    <span className="font-medium">
                      {pesananData.namaPelanggan || "-"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Detail Pesanan */}
              <div>
                <h3 className="font-semibold mb-4 text-gray-800">
                  Detail Pesanan
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex">
                    <span className="w-32">Tanggal:</span>
                    <span>
                      {pesananData.tanggalKunjungan
                        ? new Date(
                            pesananData.tanggalKunjungan
                          ).toLocaleDateString("id-ID")
                        : "-"}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-32">Id Pesanan:</span>
                    <span className="font-medium">{idPesananWisata}</span>
                  </div>
                  <div className="flex">
                    <span className="w-32">ID Petugas:</span>
                    <span className="font-medium text-blue-600"></span>
                  </div>
                  <div className="flex">
                    <span className="w-32">Jenis Pemesanan:</span>
                    <span className="font-medium text-blue-600">Hotel</span>
                  </div>
                  <div className="flex">
                    <span className="w-32">Total Item:</span>
                    <span>{pesananData.totalTiketKeseluruhan || 0}</span>
                  </div>
                  <div className="flex">
                    <span className="w-32">Jam Kunjungan:</span>
                    <span>
                      {pesananData.jamMulaiKunjungan || "09:00"} -{" "}
                      {pesananData.jamSelesaiKunjungan || "17:00"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Item Pesanan */}
            <div className="mt-8">
              <h3 className="font-semibold mb-4 text-gray-800">Item Pesanan</h3>

              <div className="space-y-3">
                {pesananData.detail && pesananData.detail.length > 0 ? (
                  pesananData.detail.map((item, index) => (
                    <div key={index} className="bg-gray-50 p-4 rounded-lg">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-medium text-gray-800">
                          {item.namaWisata || `Wisata ${item.idWisata}`}
                        </h4>
                        <div className="text-right">
                          <span className="text-sm text-gray-600">
                            {item.jumlahTiket || 0} x{" "}
                            {formatPrice(item.hargaPertiket || 0)}
                          </span>
                          <div className="font-medium text-blue-600">
                            {formatPrice(item.subtotalBayar || 0)}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded">
                          {item.jenisWisata || "Wisata"}
                        </span>
                        <span className="px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded">
                          Hotel
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-gray-500 py-4">
                    Tidak ada item pesanan
                  </div>
                )}
              </div>
            </div>

            {/* Total Pembayaran */}
            <div className="mt-8 pt-6 border-t">
              <div className="flex justify-between items-center text-lg font-semibold">
                <span>Total Pembayaran:</span>
                <span className="text-blue-600">
                  {formatPrice(pesananData.totalBayar || 0)}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4 mt-8">
              <button
                onClick={handleKembaliEdit}
                disabled={loading}
                className="flex-1 bg-gray-500 hover:bg-gray-600 text-white py-3 rounded-lg font-medium disabled:bg-gray-400 transition-colors"
              >
                <svg
                  className="w-5 h-5 inline mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
                Kembali Edit
              </button>

              <button
                onClick={handleLanjutPembayaran}
                disabled={loading}
                className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-3 rounded-lg font-medium disabled:bg-blue-400 transition-colors"
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg
                      className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    Menyimpan...
                  </span>
                ) : (
                  <>
                    Lanjut Pembayaran
                    <svg
                      className="w-5 h-5 inline ml-2"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DetailPesananWisata;
