import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import HeaderHotel from "./HeaderHotel";
import SidebarHotel from "./SidebarHotel";
import axios from "axios";
import { FaFilePdf, FaFileExcel, FaPrint, FaFilter } from "react-icons/fa";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { useReactToPrint } from "react-to-print";
import logo from "../../../assets/img/logo.png";

export default function LaporanPesananHotel() {
  const today = new Date().toISOString().split("T")[0];
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [dataPesanan, setDataPesanan] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [filterTipeKamar, setFilterTipeKamar] = useState("");
  const [filterSumberPemesanan, setFilterSumberPemesanan] = useState("");
  const [filterMetodePembayaran, setFilterMetodePembayaran] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);

  const printRef = useRef(null);

  // Load data on component mount
  useEffect(() => {
    fetchData();
  }, []);

  // Fetch Data dari Backend dengan penanganan error yang lebih baik
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const url = `https://server.sistemugul.my.id/laporan?startDate=${encodeURIComponent(
        startDate
      )}&endDate=${encodeURIComponent(endDate)}`;
      console.log("Fetching from:", url);

      const response = await axios.get(url);
      console.log("Data diterima:", response.data);

      if (response.data && response.data.success) {
        setDataPesanan(response.data.data || []);
      } else {
        console.error("Response tidak valid:", response.data);
        setDataPesanan([]);
      }
    } catch (error) {
      console.error("Fetch Error:", error);
      setDataPesanan([]);
      // Tambahkan notifikasi error jika diperlukan
      alert("Gagal mengambil data laporan. Pastikan server backend berjalan.");
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  // Format tanggal agar lebih rapi
  const formatTanggal = (tanggal) => {
    const dateObj = new Date(tanggal);
    return dateObj.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  // Menghitung total halaman
  const entriesPerPage = 5;
  const totalPages = Math.ceil(dataPesanan.length / entriesPerPage);

  // Filter data berdasarkan inputan
  const filteredData = useMemo(() => {
    return dataPesanan.filter((item) => {
      return (
        (!searchQuery ||
          item.idBooking.includes(searchQuery) ||
          item.typeKamar.toLowerCase().includes(searchQuery.toLowerCase())) &&
        (!filterTipeKamar || item.typeKamar === filterTipeKamar) &&
        (!filterSumberPemesanan ||
          item.asalBooking === filterSumberPemesanan) &&
        (!filterMetodePembayaran || item.pembayaran === filterMetodePembayaran)
      );
    });
  }, [
    dataPesanan,
    searchQuery,
    filterTipeKamar,
    filterSumberPemesanan,
    filterMetodePembayaran,
  ]);

  // Data yang akan ditampilkan per halaman
  const displayedData = filteredData.slice(
    (currentPage - 1) * entriesPerPage,
    currentPage * entriesPerPage
  );

  // Set up print functionality with useReactToPrint
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: "Laporan_Pesanan_Hotel",
    onBeforePrint: () => {
      console.log("Preparing to print...");
      return Promise.resolve();
    },
    onAfterPrint: () => {
      console.log("Print completed");
    },
    copyStyles: true,
    pageStyle: `
      @page {
        size: A4;
        margin: 10mm;
      }
      @media print {
        body {
          -webkit-print-color-adjust: exact !important;
          color-adjust: exact !important;
          background-color: white;
        }
        thead {
          display: table-header-group;
        }
        tfoot {
          display: table-footer-group;
        }
        .no-print {
          display: none !important;
        }
        .print-content {
          width: 100% !important;
          margin: 0 !important;
          padding: 20px !important;
        }
        .print-table {
          width: 100% !important;
          border-collapse: collapse !important;
          font-size: 10px !important;
        }
        .print-table th,
        .print-table td {
          border: 1px solid #000 !important;
          padding: 4px !important;
          text-align: center !important;
        }
        .print-table th {
          background-color: #f0f0f0 !important;
          font-weight: bold !important;
        }
      }
    `,
  });

  // Handle print button click
  const handlePrintClick = () => {
    if (filteredData.length === 0) {
      alert(
        "Tidak ada data untuk dicetak. Silakan preview laporan terlebih dahulu."
      );
      return;
    }

    // Show the print content temporarily
    const printElement = printRef.current;
    if (printElement) {
      printElement.style.display = "block";
      handlePrint();
      // Hide it back after a short delay
      setTimeout(() => {
        printElement.style.display = "none";
      }, 100);
    }
  };

  // Ekspor ke PDF
  const exportToPDF = async () => {
    if (filteredData.length === 0) {
      alert(
        "Tidak ada data untuk diekspor. Silakan preview laporan terlebih dahulu."
      );
      return;
    }

    const doc = new jsPDF();

    // Tambahkan logo
    const addImageToPDF = () => {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.src = logo;
        img.onload = () => {
          doc.addImage(img, "PNG", 10, 10, 30, 30);
          resolve();
        };
        img.onerror = (err) => reject("Gagal memuat gambar: " + err);
      });
    };

    try {
      await addImageToPDF();
    } catch (error) {
      console.error(error);
    }

    doc.setFontSize(16);
    doc.text("Laporan Pesanan Hotel Ugul-Ugul", 50, 20);
    doc.setFontSize(12);
    doc.text(
      `Periode: ${formatTanggal(startDate)} - ${formatTanggal(endDate)}`,
      50,
      30
    );

    // Data Pesanan dalam format tabel
    const tableColumn = [
      "ID Pesanan",
      "Tanggal Pesanan",
      "Durasi Menginap",
      "Tipe Kamar",
      "Sumber Pesanan",
      " Metode Pembayaran",
      "Total Bayar",
    ];
    const tableRows = filteredData.map((item) => [
      item.idBooking,
      formatTanggal(item.tanggalBooking),
      `${item.Durasi_Menginap} malam`,
      item.typeKamar,
      item.asalBooking,
      item.pembayaran,
      `Rp ${item.totalBayar.toLocaleString()}`,
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 40,
      theme: "striped",
    });

    doc.save("Laporan_Pesanan_Hotel.pdf");
  };

  // Ekspor ke Excel
  const exportToExcel = () => {
    if (filteredData.length === 0) {
      alert(
        "Tidak ada data untuk diekspor. Silakan preview laporan terlebih dahulu."
      );
      return;
    }

    const formattedData = filteredData.map((item) => ({
      "ID Pesanan": item.idBooking,
      "Tanggal Pesanan": formatTanggal(item.tanggalBooking),
      "Durasi Menginap": `${item.Durasi_Menginap} malam`,
      "Tipe Kamar": item.typeKamar,
      "Sumber Pesanan": item.asalBooking,
      "Metode Pembayaran": item.pembayaran,
      "Total Bayar": `Rp ${item.totalBayar.toLocaleString()}`,
    }));
    const worksheet = XLSX.utils.json_to_sheet(formattedData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Laporan");
    XLSX.writeFile(workbook, "Laporan_Pesanan_Hotel.xlsx");
  };

  return (
    <div className="flex h-screen text-xs md:text-sm">
      <SidebarHotel />
      <div className="flex-1 overflow-auto px-4 py-4 mt-20">
        <HeaderHotel />
        <h2 className="text-lg font-semibold mb-4">Laporan Pesanan Hotel</h2>
        <div className="bg-white p-5 rounded shadow-lg border border-gray-300">
          {/* Filter Tanggal */}
          <div className="flex gap-4 mb-4 items-end">
            <div>
              <label className="block text-sm p-2 font-medium text-gray-700">
                Tanggal Mulai
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="border px-3 py-2 rounded text-sm w-full"
              />
            </div>
            <div>
              <label className="block text-sm p-2 font-medium text-gray-700">
                Tanggal Akhir
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="border px-3 py-2 rounded text-sm w-full"
              />
            </div>
            <button
              onClick={fetchData}
              disabled={loading}
              className="bg-green-500 text-white px-4 py-2 rounded text-sm hover:bg-green-600 disabled:bg-green-300"
            >
              {loading ? "Loading..." : "Preview Laporan"}
            </button>
          </div>

          {/* Tombol Ekspor */}
          <div className="flex gap-2 mt-2">
            <button
              onClick={exportToPDF}
              className="bg-red-500 text-white px-3 py-2 rounded flex items-center gap-2 text-sm hover:bg-red-600"
            >
              <FaFilePdf /> PDF
            </button>
            <button
              onClick={exportToExcel}
              className="bg-green-600 text-white px-3 py-2 rounded flex items-center gap-2 text-sm hover:bg-green-700"
            >
              <FaFileExcel /> Excel
            </button>
            <button
              onClick={handlePrintClick}
              className="bg-blue-500 text-white px-3 py-2 rounded flex items-center gap-2 text-sm hover:bg-blue-600"
            >
              <FaPrint /> Print
            </button>
          </div>

          {/* Search dan Filter */}
          <div className="flex items-center justify-between mb-4">
            {/* Search Input */}
            <div className="flex items-center gap-2 ml-auto mr-2">
              <span>Search:</span>
              <input
                disabled
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="border px-2 py-1 rounded text-sm"
              />
            </div>

            {/* Filter Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowFilter(!showFilter)}
                className="bg-gray-200 px-3 py-2 rounded flex items-center gap-2 text-sm"
              >
                <FaFilter /> Filter
              </button>
              {/* Dropdown Filter */}
              {showFilter && (
                <div className="absolute right-0 top-full mt-1 w-48 bg-white border border-gray-300 rounded shadow-lg p-2 z-10">
                  {/* Tipe Kamar */}
                  <select
                    value={filterTipeKamar}
                    onChange={(e) => setFilterTipeKamar(e.target.value)}
                    className="w-full p-2 mb-2 border rounded"
                  >
                    <option value="">Tipe Kamar</option>
                    <option value="Suite Superior">Suite Superior</option>
                    <option value="Suite Triple">Suite Triple</option>
                    <option value="Standart Double">Standart Double</option>
                  </select>

                  {/* Sumber Pesanan */}
                  <select
                    value={filterSumberPemesanan}
                    onChange={(e) => setFilterSumberPemesanan(e.target.value)}
                    className="w-full p-2 mb-2 border rounded"
                  >
                    <option value="">Sumber Pesanan</option>
                    <option value="Agoda">Agoda</option>
                    <option value="Traveloka">Traveloka</option>
                    <option value="OYO">OYO</option>
                    <option value="Resepsionis">Resepsionis</option>
                    <option value="Web">Web</option>
                    <option value="Loket Wisata">Loket Wisata</option>
                  </select>

                  {/* Metode Pembayaran */}
                  <select
                    value={filterMetodePembayaran}
                    onChange={(e) => setFilterMetodePembayaran(e.target.value)}
                    className="w-full p-2 border rounded"
                  >
                    <option value="">Metode Pembayaran</option>
                    <option value="TransferBank">Transfer Bank</option>
                    <option value="QRIS">QRIS</option>
                    <option value="Cash">Cash</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Tabel Data yang ditampilkan di UI utama */}
          <div className="overflow-x-auto border border-gray-300 rounded mt-4">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-gray-200">
                <tr>
                  <th className="border p-2">No</th>
                  <th className="border p-2">ID Pesanan</th>
                  <th className="border p-2">Tanggal Pesanan</th>
                  <th className="border p-2">Durasi Menginap</th>
                  <th className="border p-2">Tipe Kamar</th>
                  <th className="border p-2">Sumber Pemesanan</th>
                  <th className="border p-2">Metode Pembayaran</th>
                  <th className="border p-2">Total Bayar</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan="8"
                      className="text-center border p-4 text-gray-500"
                    >
                      Loading data...
                    </td>
                  </tr>
                ) : displayedData.length > 0 ? (
                  displayedData.map((item, index) => (
                    <tr key={index} className="text-center">
                      <td className="border p-2">
                        {(currentPage - 1) * entriesPerPage + index + 1}
                      </td>
                      <td className="border p-2">{item.idBooking}</td>
                      <td className="border p-2">
                        {formatTanggal(item.tanggalBooking)}
                      </td>
                      <td className="border p-2">
                        {item.Durasi_Menginap} malam
                      </td>
                      <td className="border p-2">{item.typeKamar}</td>
                      <td className="border p-2">{item.asalBooking}</td>
                      <td className="border p-2">{item.pembayaran}</td>
                      <td className="border p-2 font-semibold">
                        Rp {item.totalBayar.toLocaleString()}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan="8"
                      className="text-center border p-4 text-gray-500"
                    >
                      Tidak ada data ditemukan
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex justify-between items-center mt-4">
            <span>
              Showing {displayedData.length} of {filteredData.length} entries
            </span>
            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <button
                  className="border px-3 py-1 rounded text-sm disabled:opacity-50"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(currentPage - 1)}
                >
                  ←
                </button>
                <span className="px-3 py-1 bg-blue-600 text-white rounded">
                  {currentPage}
                </span>
                <button
                  className="border px-3 py-1 rounded text-sm disabled:opacity-50"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(currentPage + 1)}
                >
                  →
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Hidden Print Content - This will be used for printing */}
        <div
          ref={printRef}
          style={{ display: "none" }}
          className="print-content"
        >
          <div className="flex items-center mb-6">
            <img src={logo} alt="Hotel Ugul-Ugul Logo" className="w-16 h-16" />
            <div className="ml-4">
              <h2 className="text-xl font-bold">
                Laporan Pesanan Hotel Ugul-Ugul
              </h2>
              <p>
                Periode: {formatTanggal(startDate)} - {formatTanggal(endDate)}
              </p>
              <p>
                Dicetak pada:{" "}
                {new Date().toLocaleDateString("id-ID", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>

          <table className="print-table">
            <thead>
              <tr>
                <th>No</th>
                <th>ID Pesanan</th>
                <th>Tanggal Pesanan</th>
                <th>Durasi Menginap</th>
                <th>Tipe Kamar</th>
                <th>Sumber Pemesanan</th>
                <th>Metode Pembayaran</th>
                <th>Total Bayar</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.map((item, index) => (
                <tr key={index}>
                  <td>{index + 1}</td>
                  <td>{item.idBooking}</td>
                  <td>{formatTanggal(item.tanggalBooking)}</td>
                  <td>{item.Durasi_Menginap} malam</td>
                  <td>{item.typeKamar}</td>
                  <td>{item.asalBooking}</td>
                  <td>{item.pembayaran}</td>
                  <td>Rp {item.totalBayar.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-6">
            <p>
              <strong>Total Records: {filteredData.length}</strong>
            </p>
            <p>
              Laporan ini digenerate secara otomatis oleh sistem Hotel Ugul-Ugul
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
