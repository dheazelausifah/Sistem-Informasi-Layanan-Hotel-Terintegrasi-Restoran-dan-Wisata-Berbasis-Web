import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import SidebarResepsionis from "./SidebarResepsionis";
import Header from "./HeaderResepsionis";
import logoUgul from "../../../assets/img/logo_ugul.png";

const CetakWisataHotel = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showNotifications, setShowNotifications] = useState(false);
  const [transaksiData, setTransaksiData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Cek autentikasi
  //   useEffect(() => {
  //     const token = sessionStorage.getItem("accessToken");
  //     if (!token) {
  //       navigate("/loginresepsionis");
  //     }
  //   }, [navigate]);

  // Wait for all resources to load before printing
  const handlePrintClick = () => {
    // Check if images are loaded
    const images = document.querySelectorAll("img");
    for (const img of images) {
      if (!img.complete) {
        setTimeout(handlePrintClick, 200);
        return;
      }
    }

    setTimeout(() => {
      window.print();
    }, 300);
  };

  const formatDate = (date) => {
    if (!date) return "-";
    try {
      const options = {
        day: "numeric",
        month: "numeric",
        year: "numeric",
      };
      return new Date(date).toLocaleDateString("id-ID", options);
    } catch (error) {
      return "-";
    }
  };

  const formatFullDate = (date) => {
    if (!date) return "-";
    try {
      const options = {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      };
      return new Date(date).toLocaleDateString("id-ID", options);
    } catch (error) {
      return "-";
    }
  };

  const toggleNotifications = () => {
    setShowNotifications(!showNotifications);
  };

  // PERBAIKAN: Fungsi untuk generate ID detail berdasarkan format DWLH
  const generateDetailId = (baseDate, index = 0) => {
    const date = new Date(baseDate);
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const day = date.getDate().toString().padStart(2, "0");
    const hour = date.getHours().toString().padStart(2, "0");
    const minute = date.getMinutes().toString().padStart(2, "0");
    const second = date.getSeconds().toString().padStart(2, "0");

    const baseId = `DWLH-${year}${month}${day}${hour}${minute}${second}`;

    if (index > 0) {
      return `${baseId}-${(index + 1).toString().padStart(2, "0")}`;
    }

    return baseId;
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        // PRIORITAS 1: Data dari state (DetailPesananWisata -> BayarPesananHotel -> CetakWisataHotel)
        if (location.state && location.state.idPesananWisata) {
          console.log("Processing pesanan wisata from state:", location.state);

          const { idPesananWisata, pesananWisataData, pesananDetail } =
            location.state;

          console.log("pesananDetail:", pesananDetail);
          console.log("pesananWisataData:", pesananWisataData);

          // PERBAIKAN: Proses detail pesanan dengan nama wisata yang benar
          let processedDetail = [];
          if (pesananDetail?.detail && Array.isArray(pesananDetail.detail)) {
            processedDetail = pesananDetail.detail.map((item, index) => {
              // PERBAIKAN: Gunakan ID detail yang sudah ada atau generate baru dengan format DWLH
              let idDetailPesanan = item.idDetailPesanan;
              if (!idDetailPesanan || !idDetailPesanan.startsWith("DWLH-")) {
                idDetailPesanan = generateDetailId(new Date(), index);
              }

              // PERBAIKAN: Pastikan nama wisata tersedia dari berbagai sumber
              let namaWisata = item.namaWisata || item.nama || "-";

              // Jika masih tidak ada nama wisata, coba dari data wisata yang embedded
              if (namaWisata === "-" && item.wisata && item.wisata.namaWisata) {
                namaWisata = item.wisata.namaWisata;
              }

              // Fallback terakhir
              if (namaWisata === "-") {
                namaWisata = `Wisata ${item.idWisata}`;
              }

              console.log(
                `Item ${
                  index + 1
                }: ID Detail = ${idDetailPesanan}, Nama Wisata = ${namaWisata}`
              );

              return {
                ...item,
                idDetailPesanan: idDetailPesanan,
                namaWisata: namaWisata,
                jenisWisata: item.jenisWisata || "Wisata",
              };
            });
          }

          console.log("Processed Detail:", processedDetail);

          // Set data langsung dari state yang sudah diproses
          const processedData = {
            idPesananWisata,
            namaPelanggan:
              pesananDetail?.namaPelanggan ||
              pesananWisataData?.namaPelanggan ||
              "-",
            tanggalPesan:
              pesananWisataData?.tanggalPesan ||
              new Date().toISOString().split("T")[0],
            tanggalKunjungan:
              pesananWisataData?.tanggalKunjungan ||
              pesananDetail?.tanggalKunjungan,
            totalBayar:
              pesananWisataData?.totalBayar || pesananDetail?.totalBayar || 0,
            totalTiketKeseluruhan:
              pesananWisataData?.totalTiketKeseluruhan || 0,
            jenisPesanan: "hotel",
            detailPesanan: processedDetail,
          };

          console.log("Final processed data:", processedData);
          setTransaksiData(processedData);
          setLoading(false);

          // Auto-print after data is loaded
          setTimeout(() => {
            window.print();
          }, 1000);

          return;
        }

        // PRIORITAS 2: Ambil dari URL parameter atau sessionStorage
        const queryParams = new URLSearchParams(location.search);
        const idPesananWisata =
          queryParams.get("id") || sessionStorage.getItem("latestPesananId");

        console.log("ID Pesanan Wisata:", idPesananWisata);

        if (!idPesananWisata) {
          setError("ID Pesanan Wisata tidak ditemukan");
          setLoading(false);
          console.error("Error: ID Pesanan Wisata tidak ditemukan");
          return;
        }

        // Fetch data dari API
        await fetchWisataPesananData(idPesananWisata);
      } catch (err) {
        console.error("Error saat mengambil data:", err);
        setError("Gagal mengambil data pesanan dari server");
        setLoading(false);
      }
    };

    fetchData();

    const intervalId = setInterval(() => {
      setCurrentDate(new Date());
    }, 60000);

    return () => clearInterval(intervalId);
  }, [location.search, location.state]);

  const fetchWisataPesananData = async (idPesananWisata) => {
    try {
      console.log("Mengambil data wisata dengan ID:", idPesananWisata);
      const encodedId = encodeURIComponent(idPesananWisata);
      const pesananResponse = await axios.get(
        `${process.env.REACT_APP_API_URL}/pesananWisata/${encodedId}`
      );

      if (!pesananResponse.data || !pesananResponse.data.data) {
        throw new Error("Data pesanan tidak valid");
      }

      const pesananData = pesananResponse.data.data;
      console.log("Data pesanan wisata diterima:", pesananData);

      // Extract pelanggan data
      let namaPelanggan = "-";
      if (pesananData.pelanggan && pesananData.pelanggan.namaPelanggan) {
        namaPelanggan = pesananData.pelanggan.namaPelanggan;
      }

      // PERBAIKAN: Process detailPesanan dengan lebih teliti dan consistent naming
      let detailPesananLengkap = [];
      if (Array.isArray(pesananData.detailPesanan)) {
        console.log(
          "detailPesanan berupa array dengan",
          pesananData.detailPesanan.length,
          "item"
        );
        detailPesananLengkap = pesananData.detailPesanan.map(
          (detail, index) => {
            console.log("Processing detail item:", detail);

            // PERBAIKAN: Cari nama wisata dari berbagai sumber dengan prioritas
            let namaWisata = "-";
            let idDetailPesanan =
              detail.idDetailPesanan || generateDetailId(new Date(), index);

            // Prioritas 1: Dari relasi wisata
            if (detail.wisata && detail.wisata.namaWisata) {
              namaWisata = detail.wisata.namaWisata;
            }
            // Prioritas 2: Dari field langsung namaWisata
            else if (detail.namaWisata) {
              namaWisata = detail.namaWisata;
            }
            // Prioritas 3: Dari field nama
            else if (detail.nama) {
              namaWisata = detail.nama;
            }
            // Fallback: Fetch individual wisata data jika masih belum ada
            else if (detail.idWisata) {
              // Async call untuk mendapatkan data wisata
              fetchIndividualWisataData(detail.idWisata)
                .then((wisataData) => {
                  if (wisataData && wisataData.namaWisata) {
                    detail.namaWisata = wisataData.namaWisata;
                    console.log(
                      `Updated nama wisata for ${detail.idWisata}: ${wisataData.namaWisata}`
                    );
                  }
                })
                .catch((err) =>
                  console.error(
                    `Error fetching wisata ${detail.idWisata}:`,
                    err
                  )
                );

              namaWisata = `Wisata ${detail.idWisata}`;
            }

            console.log("Nama wisata found:", namaWisata);
            console.log("ID Detail Pesanan:", idDetailPesanan);

            return {
              ...detail,
              namaWisata: namaWisata,
              idDetailPesanan: idDetailPesanan,
              jenisWisata:
                detail.wisata?.jenisWisata || detail.jenisWisata || "Wisata",
            };
          }
        );
      } else if (pesananData.detailPesanan) {
        // If it's a single object, convert to array
        console.log(
          "detailPesanan berupa objek tunggal, mengkonversi ke array"
        );
        let detail = pesananData.detailPesanan;
        let namaWisata = "-";
        let idDetailPesanan =
          detail.idDetailPesanan || generateDetailId(new Date(), 0);

        if (detail.wisata && detail.wisata.namaWisata) {
          namaWisata = detail.wisata.namaWisata;
        } else if (detail.namaWisata) {
          namaWisata = detail.namaWisata;
        } else if (detail.nama) {
          namaWisata = detail.nama;
        } else if (detail.idWisata) {
          namaWisata = `Wisata ${detail.idWisata}`;
        }

        detailPesananLengkap = [
          {
            ...detail,
            namaWisata: namaWisata,
            idDetailPesanan: idDetailPesanan,
            jenisWisata:
              detail.wisata?.jenisWisata || detail.jenisWisata || "Wisata",
          },
        ];
      }

      console.log(
        "Detail pesanan lengkap setelah diproses:",
        detailPesananLengkap
      );

      const finalData = {
        ...pesananData,
        detailPesanan: detailPesananLengkap,
        namaPelanggan: namaPelanggan,
      };

      console.log("Final data untuk ditampilkan:", finalData);
      setTransaksiData(finalData);

      setLoading(false);
      console.log("Data wisata berhasil diproses dan disimpan");

      // Auto-print after all data is loaded
      setTimeout(() => {
        window.print();
      }, 1000);

      return true;
    } catch (error) {
      console.error("Error saat mengambil data transaksi wisata:", error);
      setError("Gagal mengambil data pesanan wisata");
      setLoading(false);
      throw error;
    }
  };

  // PERBAIKAN: Fungsi helper untuk fetch individual wisata data
  const fetchIndividualWisataData = async (idWisata) => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/wisata/${idWisata}`
      );
      return response.data;
    } catch (error) {
      console.error(`Error fetching wisata data for ${idWisata}:`, error);
      return null;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 print:h-auto print:overflow-visible">
      {/* Sidebar - hidden during print */}
      <div className="w-64 flex-shrink-0 print:hidden">
        <SidebarResepsionis />
      </div>

      {/* Main content area */}
      <div className="flex-1 flex flex-col h-screen print:h-auto print:overflow-visible">
        {/* Header - hidden during print */}
        <div className="print:hidden">
          <Header />
        </div>

        {/* Sub Header - hidden during print */}
        <div className="bg-sky-100 shadow-md z-10 print:hidden mt-16"></div>

        {/* Scrollable content area */}
        <div className="flex-1 overflow-y-auto p-6 bg-gray-50 print:overflow-visible print:p-0">
          {error && (
            <div className="max-w-4xl mx-auto mb-4 bg-red-100 border-l-4 border-red-500 text-red-700 p-4 print:hidden">
              <p>{error}</p>
            </div>
          )}

          {loading && (
            <div className="max-w-4xl mx-auto text-center py-10 print:hidden">
              <div className="animate-pulse">
                <p>Memuat data pesanan wisata...</p>
              </div>
            </div>
          )}

          {/* Web view header - hidden during print */}
          <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-md p-6 mb-6 print:hidden">
            <div className="mb-6 text-center">
              <h1 className="text-2xl font-bold text-gray-800 mb-2">
                CETAK TIKET WISATA (HOTEL)
              </h1>
              <p className="text-gray-600">
                Tiket wisata yang dipesan melalui reservasi hotel
              </p>
            </div>
          </div>

          {/* PRINT CONTENT */}
          <div className="print-container">
            {/* TIKET WISATA - Each ticket on its own page */}
            {transaksiData && transaksiData.detailPesanan?.length > 0 ? (
              transaksiData.detailPesanan.map((item, index) => {
                console.log(`Rendering ticket ${index + 1}:`, item);
                console.log(`Item namaWisata: ${item.namaWisata}`);
                console.log(`Item idDetailPesanan: ${item.idDetailPesanan}`);

                return (
                  <div key={`ticket-${index}`} className="print-page-item">
                    <div className="page-content p-4">
                      <h2 className="text-xl font-bold mb-4 print:hidden">
                        Tiket Wisata (Hotel) - {item.namaWisata || "Unknown"}
                      </h2>
                      <div className="tiket-container bg-white border border-gray-300 rounded p-4">
                        <div className="flex border-b border-gray-300">
                          <div className="flex-1 p-4 flex items-center">
                            <div className="mr-3">
                              <img
                                src={logoUgul}
                                alt="Logo"
                                className="h-10 w-10"
                              />
                            </div>
                            <div>
                              <div className="font-bold text-sm">
                                Tiket Masuk Wahana The Ugul-Ugul Kepurun
                              </div>
                              <div className="uppercase font-bold text-lg">
                                {item.namaWisata || "WISATA"}
                              </div>
                              <div className="text-xs text-blue-600 font-medium">
                                Via Reservasi Hotel
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="flex">
                          <div className="flex-1 p-4">
                            <div className="flex mb-2">
                              <div className="w-28">Kode Tiket</div>
                              <div>: {item.idDetailPesanan}</div>
                            </div>
                            <div className="flex mb-2">
                              <div className="w-28">Nama Wisata</div>
                              <div>: {item.namaWisata}</div>
                            </div>
                            <div className="flex mb-2">
                              <div className="w-28">Jenis Wisata</div>
                              <div>: {item.jenisWisata}</div>
                            </div>
                            <div className="flex mb-2">
                              <div className="w-28">Nama Pemesan</div>
                              <div>: {transaksiData.namaPelanggan}</div>
                            </div>
                            <div className="flex mb-2">
                              <div className="w-28">Tanggal Pesan</div>
                              <div>
                                : {formatDate(transaksiData.tanggalPesan)}
                              </div>
                            </div>
                            <div className="flex mb-2">
                              <div className="w-28">Tgl Kunjung</div>
                              <div>
                                :{" "}
                                {formatDate(
                                  transaksiData.tanggalKunjungan ||
                                    item.tanggalKunjungan
                                )}
                              </div>
                            </div>
                            <div className="flex mb-2">
                              <div className="w-28">Tiket Untuk</div>
                              <div>: {item.jumlahTiket} Orang</div>
                            </div>
                            <div className="flex mb-2">
                              <div className="w-28">Jenis Pesanan</div>
                              <div>: Hotel</div>
                            </div>
                            <div className="text-xs mt-2 italic text-red-600">
                              *Tiket hanya berlaku sesuai tanggal tertera
                            </div>
                            <div className="text-xs mt-1 italic text-blue-600">
                              *Dipesan melalui reservasi hotel
                            </div>
                          </div>
                          <div className="w-32 border-l border-gray-300 p-2 flex flex-col items-center justify-center">
                            <div className="transform rotate-90 whitespace-nowrap text-xs text-center">
                              <div className="font-bold">{item.namaWisata}</div>
                              <div>
                                Tanggal:{" "}
                                {formatDate(
                                  transaksiData.tanggalKunjungan ||
                                    item.tanggalKunjungan
                                )}
                              </div>
                              <div>Tiket: {item.jumlahTiket} Orang</div>
                              <div className="text-blue-600">Via Hotel</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-10">
                <p className="text-gray-600">
                  Tidak ada data tiket untuk ditampilkan
                </p>
                <p className="text-sm text-gray-500 mt-2">
                  {transaksiData
                    ? `Detail pesanan: ${
                        transaksiData.detailPesanan?.length || 0
                      } items`
                    : "Data transaksi tidak tersedia"}
                </p>
              </div>
            )}
          </div>

          {/* Loading and Error states */}
          {!loading && !transaksiData && !error && (
            <div className="max-w-4xl mx-auto text-center py-10 print:hidden">
              <div className="bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4">
                <p>Tidak ada data tiket wisata yang tersedia untuk dicetak</p>
                <p className="text-sm mt-2">
                  Pastikan pesanan wisata telah dibuat melalui sistem hotel
                </p>
              </div>
            </div>
          )}

          {/* Print buttons - only visible on web */}
          <div className="flex justify-center gap-4 mt-6 print:hidden mx-auto">
            <button
              onClick={handlePrintClick}
              disabled={!transaksiData || loading}
              className={`py-2 px-6 rounded-md font-semibold ${
                !transaksiData || loading
                  ? "bg-gray-400 text-gray-600 cursor-not-allowed"
                  : "bg-green-500 text-white hover:bg-green-600"
              }`}
            >
              CETAK TIKET
            </button>
            <button
              onClick={() => navigate("/resepsionis/hotel/booking-status")}
              className="bg-blue-500 text-white py-2 px-6 rounded-md font-semibold hover:bg-blue-600"
            >
              KEMBALI KE BOOKING
            </button>
          </div>
        </div>
      </div>

      {/* CSS for print handling */}
      <style jsx global>{`
        /* Base styles */
        .print-container {
          max-width: 800px;
          margin: 0 auto;
        }

        /* Screen display styles */
        @media screen {
          .print-page-item {
            border: 1px dashed #ccc;
            padding: 15px;
            margin-bottom: 30px;
            background-color: #f9f9f9;
            box-shadow: 0 0 5px rgba(0, 0, 0, 0.1);
            border-radius: 5px;
            position: relative;
          }

          .print-page-item::after {
            content: "Halaman Baru";
            position: absolute;
            bottom: -20px;
            left: 50%;
            transform: translateX(-50%);
            background: #e2e2e2;
            padding: 2px 10px;
            border-radius: 3px;
            font-size: 11px;
            color: #666;
          }
        }

        /* Print styles */
        @media print {
          /* Basic page setup */
          @page {
            size: A4;
            margin: 10mm;
          }

          /* Reset body styles for print */
          html,
          body {
            width: 100%;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
            overflow: visible !important;
          }

          /* Hide non-printable elements */
          .print\\:hidden {
            display: none !important;
          }

          /* Remove standard margins/padding */
          .print-container {
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }

          /* CRITICAL: Force each print-page-item to be on a separate page */
          .print-page-item {
            display: block !important;
            width: 100% !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            page-break-after: always !important;
            break-after: page !important;
            position: relative !important;
            overflow: hidden !important;
            box-decoration-break: clone !important;
          }

          /* Ensure the last page doesn't have a page break after */
          .print-page-item:last-child {
            page-break-after: auto !important;
            break-after: auto !important;
          }

          /* Ensure content doesn't break across pages */
          .page-content {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            width: 100% !important;
            height: auto !important;
            max-height: none !important;
            overflow: visible !important;
          }

          /* Make sure container elements don't break */
          .tiket-container {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            width: 100% !important;
            height: auto !important;
          }

          /* Make sure headers/footers are visible */
          h2,
          .border-b {
            page-break-after: avoid !important;
            break-after: avoid !important;
          }

          /* Ensure reasonable text size for print */
          .text-xs {
            font-size: 8pt !important;
          }
          .text-sm {
            font-size: 10pt !important;
          }
          .text-lg {
            font-size: 14pt !important;
          }
          .text-xl {
            font-size: 16pt !important;
          }
        }
      `}</style>
    </div>
  );
};

export default CetakWisataHotel;
