import React, { useState, useEffect } from "react";
import { useLocation, useParams } from "react-router-dom";
import logoUgul from "../../../assets/img/logo_ugul.png";
import Header from "./HeaderResepsionis";
import SidebarResepsionis from "./SidebarResepsionis";

const NotaHotel = () => {
  const { state: locationData } = useLocation();
  const { idPembayaran, idBooking } = useParams();
  const [notaData, setNotaData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  console.log("NotaHotel - Location data:", locationData);
  console.log("NotaHotel - URL params:", { idPembayaran, idBooking });

  // Helper function untuk format currency
  const formatCurrency = (amount) => {
    const numAmount = Math.round(Number(amount) || 0);
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(numAmount);
  };

  // Fetch nota data dari API
  const fetchNotaData = async () => {
    try {
      setLoading(true);
      setError(null);

      let apiUrl = "";

      // Prioritas: idPembayaran dari URL params, lalu dari location state, lalu idBooking
      if (idPembayaran) {
        apiUrl = `${process.env.REACT_APP_API_URL}/nota/${idPembayaran}`;
      } else if (locationData?.idPembayaran) {
        apiUrl = `${process.env.REACT_APP_API_URL}/nota/${locationData.idPembayaran}`;
      } else if (idBooking) {
        apiUrl = `${process.env.REACT_APP_API_URL}/nota/booking/${idBooking}`;
      } else if (locationData?.idBooking || locationData?.idPesanan) {
        const bookingId = locationData.idBooking || locationData.idPesanan;
        apiUrl = `${process.env.REACT_APP_API_URL}/nota/booking/${bookingId}`;
      } else {
        throw new Error("ID Pembayaran atau ID Booking tidak ditemukan");
      }

      console.log("Fetching nota from:", apiUrl);

      const response = await fetch(apiUrl, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-cache",
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.status === "success" && result.data) {
        setNotaData(result.data);
        console.log("Nota data loaded:", result.data);
      } else {
        throw new Error(result.message || "Gagal memuat data nota");
      }
    } catch (err) {
      console.error("Error fetching nota data:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Load data saat komponen mount
  useEffect(() => {
    fetchNotaData();
  }, [idPembayaran, idBooking]);

  // Fallback ke data dari location state jika API gagal
  useEffect(() => {
    if (error && locationData && !notaData) {
      console.log("Using fallback data from location state");
      setNotaData(transformLocationDataToNotaFormat(locationData));
      setError(null);
    }
  }, [error, locationData, notaData]);

  // Transform location data ke format yang diharapkan
  const transformLocationDataToNotaFormat = (data) => {
    return {
      idPembayaran: data.idPembayaran || '-',
      idBooking: data.idBooking || data.idPesanan || '-',
      tanggalPembayaran: data.date || data.tanggalPembayaran || new Date().toLocaleDateString('id-ID'),

      tanggalCheckin: data.tanggalCheckin || data.checkinDate || null,
      tanggalCheckout: data.tanggalCheckout || data.checkoutDate || null,
      durasiMenginap: data.durasiMenginap || data.duration || null,
      
      // ✅ PERBAIKAN: Ambil metode pembayaran yang lebih lengkap
      metodePembayaran: data.metodePembayaran || '',
      allPaymentMethods: data.allPaymentMethods || [],
      rincianPembayaran: data.rincianPembayaran || [],
      
      totalTagihan: data.totalTagihan || data.totalBill || 0,
      totalNominalBayar: data.totalNominalBayar || 0,
      sisaBayar: data.sisaTagihan || data.remainingBill || data.sisaBayar || 0,
      statusPembayaran: data.statusPembayaran || 'pending',
      
      // ✅ PERBAIKAN: Biaya keterlambatan dengan logic yang benar
      biayaKeterlambatan: data.biayaKeterlambatan || data.latePenalty || 0,
      isLateCheckout: data.isLateCheckout || false,
      
      pelanggan: {
        nama: data.pelanggan?.nama || data.name || data.nama || data.namaCustomer || '-',
        email: data.pelanggan?.email || data.email || data.emailCustomer || '-',
        telepon: data.pelanggan?.telepon || data.phone || data.telepon || data.nomorTelepon || '-'
      },
      
      // ✅ PERBAIKAN: Detail tagihan yang lebih lengkap
      detailTagihan: data.detailTagihan || [],
      totalKeseluruhan: data.totalKeseluruhan || data.totalTagihan || data.totalBill || 0,
      
      // ✅ TAMBAHAN: Data pelengkap
      detailPembayaran: data.detailPembayaran || []
    };
  };

  // Loading state
  if (loading) {
    return (
      <div className="flex h-screen bg-gray-100">
        <SidebarResepsionis />
        <div className="flex-1 flex flex-col overflow-hidden h-screen">
          <Header />
          <main className="flex-1 overflow-y-auto mt-24 px-4 pb-10">
            <div className="flex justify-center items-center h-full">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Memuat data nota...</p>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !notaData) {
    return (
      <div className="flex h-screen bg-gray-100">
        <SidebarResepsionis />
        <div className="flex-1 flex flex-col overflow-hidden h-screen">
          <Header />
          <main className="flex-1 overflow-y-auto mt-24 px-4 pb-10">
            <div className="flex justify-center items-center h-full">
              <div className="text-center">
                <div className="text-red-500 mb-4">
                  <svg
                    className="w-16 h-16 mx-auto"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Error
                </h3>
                <p className="text-gray-600 mb-4">{error}</p>
                <button
                  onClick={fetchNotaData}
                  className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition-colors"
                >
                  Coba Lagi
                </button>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (!notaData) {
    return (
      <div className="flex h-screen bg-gray-100">
        <SidebarResepsionis />
        <div className="flex-1 flex flex-col overflow-hidden h-screen">
          <Header />
          <main className="flex-1 overflow-y-auto mt-24 px-4 pb-10">
            <div className="flex justify-center items-center h-full">
              <div className="text-center">
                <p className="text-gray-600">Data nota tidak ditemukan</p>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Print Styles */}
      <style>{`
        @media print {
          * {
            -webkit-print-color-adjust: exact !important;
            color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          
          body {
            margin: 0;
            padding: 0;
            font-family: Arial, sans-serif;
            font-size: 12px;
            line-height: 1.4;
            color: #000;
            background: white;
          }
          
          .print-container {
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 15px !important;
            box-shadow: none !important;
            background: white !important;
          }
          
          .print-hide {
            display: none !important;
          }
          
          .print-show {
            display: block !important;
          }
          
          .print-table {
            border-collapse: collapse !important;
            width: 100% !important;
            margin-bottom: 12px !important;
          }
          
          .print-table th,
          .print-table td {
            border: 1px solid #000 !important;
            padding: 6px 4px !important;
            text-align: left !important;
            font-size: 11px !important;
            line-height: 1.3 !important;
          }
          
          .print-table th {
            background-color: #f5f5f5 !important;
            font-weight: bold !important;
            font-size: 10px !important;
          }
          
          .print-header {
            margin-bottom: 15px !important;
            padding-bottom: 10px !important;
            border-bottom: 2px solid #000 !important;
          }
          
          .print-title {
            font-size: 16px !important;
            font-weight: bold !important;
            text-align: center !important;
            margin: 15px 0 10px 0 !important;
          }
          
          .print-section {
            margin-bottom: 12px !important;
            padding-bottom: 8px !important;
          }
          
          .print-section-title {
            font-weight: bold !important;
            margin-bottom: 6px !important;
            font-size: 12px !important;
          }
          
          .print-section-content {
            padding-left: 0 !important;
            line-height: 1.4 !important;
          }
          
          .print-section-content p {
            margin: 4px 0 !important;
            font-size: 11px !important;
          }
          
          .print-total {
            font-size: 13px !important;
            font-weight: bold !important;
            border-top: 2px solid #000 !important;
            padding-top: 8px !important;
            margin-top: 12px !important;
          }
          
          .print-footer {
            margin-top: 20px !important;
            font-size: 9px !important;
            color: #666 !important;
            border-top: 1px solid #ccc !important;
            padding-top: 10px !important;
            line-height: 1.4 !important;
          }
          
          .status-badge {
            padding: 2px 4px !important;
            border-radius: 2px !important;
            font-size: 9px !important;
            font-weight: bold !important;
          }
          
          .status-lunas {
            background-color: #d4edda !important;
            color: #155724 !important;
            border: 1px solid #c3e6cb !important;
          }
          
          .status-pending {
            background-color: #fff3cd !important;
            color: #856404 !important;
            border: 1px solid #ffeaa7 !important;
          }
          
          .print-info-row {
            display: flex !important;
            justify-content: space-between !important;
            margin-bottom: 10px !important;
          }
          
          .print-info-item {
            flex: 1 !important;
            padding-right: 15px !important;
          }
          
          .print-info-item:last-child {
            padding-right: 0 !important;
            text-align: right !important;
          }
          
          @page {
            size: A4;
            margin: 15mm;
          }
        }
      `}</style>

      <div className="flex h-screen bg-gray-100 text-sm">
        {/* Sidebar */}
        <div className="print-hide">
          <SidebarResepsionis />
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden h-screen">
          {/* Header */}
          <div className="print-hide">
            <Header />
          </div>

          {/* Printable Content */}
          <main className="flex-1 overflow-y-auto mt-24 px-4 pb-10 space-y-6">
            <div
              className="print-container p-8 max-w-[595px] mx-auto text-black bg-white font-sans text-sm print:p-4 print:shadow-none print:max-w-full"
              id="print-content"
            >
              {/* Header Hotel */}
              <div className="print-header flex justify-between items-start border-b pb-4 print:pb-3">
                <div className="flex gap-3 items-center">
                  <img
                    src={logoUgul}
                    alt="Logo Ugul-Ugul"
                    className="w-12 h-12 object-contain print:w-10 print:h-10"
                  />
                  <div className="print-section-content">
                    <h2 className="font-bold text-base print:text-sm">
                      Hotel Ugul-Ugul Kepurun
                    </h2>
                    <p className="mt-1 text-xs">
                      Jl. Ps. Butuh, Kabupatan Sleman,
                      <br />
                      Daerah Istimewa Yogyakarta 55853
                    </p>
                    <p className="mt-1 text-xs">
                      Telepon:{" "}
                      <a href="tel:02129707601" className="underline">
                        (021) 29707601
                      </a>
                    </p>
                  </div>
                </div>
              </div>

              <h1 className="print-title text-lg font-bold text-center mt-4 mb-4 print:mt-4 print:mb-3">
                NOTA PESANAN
              </h1>

              {/* Order Info */}
              <div className="print-info-row flex justify-between mb-4 print:mb-3">
                <div className="print-info-item">
                  <p className="font-semibold mb-1 text-xs">Id Booking</p>
                  <p className="text-xs">
                    {notaData.idBooking || notaData.idPembayaran}
                  </p>
                </div>
                <div className="print-info-item text-right">
                  <p className="font-semibold mb-1 text-xs">Tanggal</p>
                  <p className="text-xs">
                    {new Date(notaData.tanggalPembayaran).toLocaleDateString(
                      "id-ID"
                    )}
                  </p>
                </div>
              </div>

              {/* Customer Detail */}
              <div className="print-section mb-4 print:mb-3">
                <p className="print-section-title font-semibold mb-2 text-xs">
                  Detail Pelanggan
                </p>
                <div className="print-section-content">
                  <p className="text-xs">
                    Nama: {notaData.pelanggan?.nama || "-"}
                  </p>
                  <p className="text-xs">
                    Email: {notaData.pelanggan?.email || "-"}
                  </p>
                  <p className="text-xs">
                    Telepon: {notaData.pelanggan?.telepon || "-"}
                  </p>
                </div>
              </div>

              {/* Booking Dates */}
              <div className="print-section mb-4 print:mb-3">
                <p className="print-section-title font-semibold mb-2 text-xs">
                  Detail Menginap
                </p>
                <div className="print-section-content">
                  {notaData.tanggalCheckin && (
                    <p className="text-xs">
                      Check-in:{" "}
                      {new Date(notaData.tanggalCheckin).toLocaleDateString(
                        "id-ID"
                      )}
                    </p>
                  )}
                  {notaData.tanggalCheckout && (
                    <p className="text-xs">
                      Check-out:{" "}
                      {new Date(notaData.tanggalCheckout).toLocaleDateString(
                        "id-ID"
                      )}
                    </p>
                  )}
                  {notaData.durasiMenginap && (
                    <p className="text-xs">
                      Durasi: {notaData.durasiMenginap} malam
                    </p>
                  )}
                </div>
              </div>

              {/* Payment Detail */}
              <div className="print-section mb-4 print:mb-3">
                <p className="print-section-title font-semibold mb-2 text-xs">
                  Detail Pembayaran
                </p>
                <table className="print-table w-full border-collapse mt-2">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="border px-2 py-2 text-left text-xs">
                        ID Pembayaran
                      </th>
                      <th className="border px-2 py-2 text-left text-xs">
                        Metode Pembayaran
                      </th>
                      <th className="border px-2 py-2 text-left text-xs">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border px-2 py-2 text-xs">
                        {notaData.idPembayaran}
                      </td>
                      <td className="border px-2 py-2 text-xs">
                        {notaData.metodePembayaran || ""}
                      </td>
                      <td className="border px-2 py-2 text-xs">
                        <span
                          className={`status-badge px-1 py-1 rounded text-xs ${
                            notaData.statusPembayaran === "selesai" ||
                            notaData.statusPembayaran === "lunas"
                              ? "status-lunas bg-green-100 text-green-800"
                              : "status-pending bg-yellow-100 text-yellow-800"
                          }`}
                        >
                          {notaData.statusPembayaran}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Detail Order */}
              <div className="print-section">
                <p className="print-section-title font-semibold mb-3">
                  Detail Tagihan
                </p>

                <table className="print-table w-full border-collapse text-sm mt-2">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="border px-3 py-3">No</th>
                      <th className="border px-3 py-3">Jenis Tagihan</th>
                      <th className="border px-3 py-3">Deskripsi</th>
                      <th className="border px-3 py-3">Jumlah</th>
                      <th className="border px-3 py-3">Harga</th>
                      <th className="border px-3 py-3">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {notaData.detailTagihan &&
                    notaData.detailTagihan.length > 0 ? (
                      notaData.detailTagihan.map((detail, index) => (
                        <tr key={index}>
                          <td className="border px-3 py-3 text-center">
                            {index + 1}
                          </td>
                          <td className="border px-3 py-3">{detail.jenis}</td>
                          <td className="border px-3 py-3">
                            {detail.deskripsi}
                          </td>
                          <td className="border px-3 py-3 text-center">
                            {detail.jumlah}
                          </td>
                          <td className="border px-3 py-3 text-right">
                            {formatCurrency(detail.harga)}
                          </td>
                          <td className="border px-3 py-3 text-right">
                            {formatCurrency(detail.total)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          className="border px-3 py-3 text-center"
                          colSpan="6"
                        >
                          <span className="text-gray-500 italic">
                            Tidak ada detail tagihan tersedia
                          </span>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>

                {/* Summary Tagihan */}
                <div className="print-total mt-6 border-t pt-6 print:mt-8 print:pt-8">
                  <div className="flex justify-between items-center text-lg font-bold mb-4">
                    <span>Total Keseluruhan:</span>
                    <span>
                      {formatCurrency(
                        notaData.totalKeseluruhan || notaData.totalTagihan
                      )}
                    </span>
                  </div>

                  {/* Informasi Pembayaran */}
                  {notaData.sisaBayar !== undefined && (
                    <div className="mt-6 p-4 bg-gray-50 rounded print:mt-6 print:p-4">
                      {/* Status Pembayaran */}
                      <div className="flex justify-between items-center mt-2 pt-3 border-t">
                        <span>Status Pembayaran:</span>
                        <span
                          className={`status-badge px-3 py-2 rounded text-xs font-semibold ${
                            notaData.statusPembayaran === "selesai" ||
                            notaData.statusPembayaran === "lunas"
                              ? "status-lunas bg-green-100 text-green-800"
                              : "status-pending bg-yellow-100 text-yellow-800"
                          }`}
                        >
                          {notaData.statusPembayaran === "selesai" ||
                          notaData.statusPembayaran === "lunas"
                            ? "LUNAS"
                            : "BELUM LUNAS"}
                        </span>
                      </div>

                      {/* Biaya Keterlambatan */}
                      {notaData.biayaKeterlambatan > 0 && (
                        <div className="flex justify-between items-center mt-3 pt-3 border-t">
                          {/* <span>Biaya Keterlambatan:</span>
                          <span className="text-red-600 font-semibold">
                            {formatCurrency(notaData.biayaKeterlambatan)}
                          </span> */}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Informasi Tambahan */}
              <div className="print-footer mt-8 text-xs text-gray-600 print:mt-12">
                <p className="mb-2">
                  Terima kasih telah menginap di Hotel Ugul-Ugul Kepurun
                </p>
                <p className="mb-2">
                  Nota ini dicetak pada: {new Date().toLocaleString("id-ID")}
                </p>
                <p className="mb-2">ID Pembayaran: {notaData.idPembayaran}</p>
                {notaData.idBooking && <p>ID Booking: {notaData.idBooking}</p>}
              </div>

              {/* Print Button */}
              <div className="mt-8 text-center print:hidden">
                <button
                  onClick={() => window.print()}
                  className="bg-green-600 text-white px-6 py-3 rounded hover:bg-green-700 transition-colors"
                >
                  Print Nota
                </button>
              </div>
            </div>
          </main>
        </div>
      </div>
    </>
  );
};

export default NotaHotel;
