import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Header from "./HeaderResepsionis";
import SidebarResepsionis from "./SidebarResepsionis";
import {
  Search,
  Filter,
  Calendar,
  PieChart,
  FileText,
  Download,
} from "lucide-react";
import { IoPrint } from "react-icons/io5";
import logoUgul from "../../../assets/img/logo_ugul.png";
import jsPDF from "jspdf";
import "jspdf-autotable";
import * as XLSX from "xlsx";
import autoTable from "jspdf-autotable";

const RiwayatPesananHotel = () => {
  const [dataPesanan, setDataPesanan] = useState([]);
  const [filteredData, setFilteredData] = useState([]); // New state for filtered data
  const [showModal, setShowModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedPesanan, setSelectedPesanan] = useState(null);
  const [printData, setPrintData] = useState(null);
  const [showFilter, setShowFilter] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [filters, setFilters] = useState({
    search: "",
    startDate: "",
    endDate: "",
    idTipeKamar: "",
    asalPesan: "",
    statusBayar: "",
    metodePembayaran: "",
  });

  const filterButtonRef = useRef(null);
  const [filterPosition, setFilterPosition] = useState({ top: 0, left: 0 });

  const [uniqueTipeKamar, setUniqueTipeKamar] = useState([]);
  const [uniqueAsalPesan, setUniqueAsalPesan] = useState([]);
  const [uniqueStatusBayar, setUniqueStatusBayar] = useState([]);
  const [uniqueMetodePembayaran, setUniqueMetodePembayaran] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    totalPesanan: 0,
    totalPendapatan: 0,
    topAsalBooking: "-",
  });

  // Report state variables
  const [reportType, setReportType] = useState("harian");
  const [reportDate, setReportDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [reportMonth, setReportMonth] = useState(
    new Date().toISOString().slice(0, 7)
  );
  const [reportYear, setReportYear] = useState(
    new Date().getFullYear().toString()
  );
  const [reportFormat, setReportFormat] = useState("PDF");
  const [reportWeek, setReportWeek] = useState(getWeekNumber(new Date()));
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [showReportPreview, setShowReportPreview] = useState(false);
  const [reportPreviewData, setReportPreviewData] = useState(null);

  const navigate = useNavigate();
  const reportContentRef = useRef(null);

  // Function to get week number of the year
  function getWeekNumber(d) {
    d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
    return weekNo;
  }

  // Function to properly format the price - ensure it's in hundreds of thousands, not millions
  const formatPrice = (priceString) => {
    // If price is already a number, return it
    if (typeof priceString === "number") return priceString;

    // First remove any non-numeric characters
    const numericValue = parseInt(priceString?.replace(/[^\d]/g, "") || "0");

    // If the value seems too large (in millions when it should be thousands)
    // we'll adjust by dividing by 100
    if (numericValue > 1000000) {
      return Math.round(numericValue / 100);
    }

    return numericValue;
  };

  // Fungsi untuk mendapatkan metode pembayaran dengan penanganan yang lebih baik
  const getMetodePembayaran = (item) => {
    // Console log for debugging
    console.log(`Processing payment method for item:`, item.idDetail);

    // Check directly from fullData.pembayarans array first (most reliable source)
    if (item.fullData?.pembayarans && item.fullData.pembayarans.length > 0) {
      // Check at pembayaran level first
      if (
        item.fullData.pembayarans[0].metodePembayaran &&
        item.fullData.pembayarans[0].metodePembayaran !== "-"
      ) {
        return item.fullData.pembayarans[0].metodePembayaran;
      }

      // Then check in detailPembayaran
      if (
        item.fullData.pembayarans[0].detailPembayaran &&
        item.fullData.pembayarans[0].detailPembayaran.metodePembayaran &&
        item.fullData.pembayarans[0].detailPembayaran.metodePembayaran !== "-"
      ) {
        return item.fullData.pembayarans[0].detailPembayaran.metodePembayaran;
      }
    }

    // Check root metodePembayaran property
    if (item.metodePembayaran && item.metodePembayaran !== "-") {
      return item.metodePembayaran;
    }

    // Check in fullData directly
    if (
      item.fullData?.metodePembayaran &&
      item.fullData.metodePembayaran !== "-"
    ) {
      return item.fullData.metodePembayaran;
    }

    // Try to match from paymentMethods (fallback)
    if (item.metodePembayaran) {
      const paymentMethod = paymentMethods.find(
        (method) =>
          method.id.toLowerCase() === item.metodePembayaran.toLowerCase()
      );

      if (paymentMethod) {
        return paymentMethod.metodePembayaran;
      }
    }

    // Nothing found
    return "-";
  };

  // Fungsi untuk memperbaiki format tanggal
  const formatDate = (dateString) => {
    if (!dateString || dateString === "-") return "-";
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString;
      return date.toLocaleDateString("id-ID", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      });
    } catch (e) {
      return dateString;
    }
  };

  // Fungsi untuk menghitung statistik
  const calculateStats = (data) => {
    if (!data || data.length === 0) {
      setStats({
        totalPesanan: 0,
        totalPendapatan: 0,
        topAsalBooking: "-",
      });
      return;
    }

    // Hitung total pesanan
    const totalPesanan = data.length;

    // Hitung total pendapatan
    const totalPendapatan = data.reduce((sum, item) => {
      const subtotal = formatPrice(item.subtotal);
      return sum + subtotal;
    }, 0);

    // Cari asal booking terbanyak
    const bookingSources = {};
    data.forEach((item) => {
      const source = item.asalBooking;
      if (source) {
        bookingSources[source] = (bookingSources[source] || 0) + 1;
      }
    });

    let topAsalBooking = "-";
    let maxCount = 0;

    Object.keys(bookingSources).forEach((source) => {
      if (bookingSources[source] > maxCount) {
        maxCount = bookingSources[source];
        topAsalBooking = source;
      }
    });

    setStats({
      totalPesanan,
      totalPendapatan,
      topAsalBooking,
    });
  };

  useEffect(() => {
    const fetchRiwayatPesanan = async () => {
      try {
        setLoading(true);

        // Ambil data riwayat
        const response = await axios.get(
          `${process.env.REACT_APP_API_URL}/riwayatPesanan`
        );
        const data = response.data;

        // Ambil metode pembayaran
        const metodeResponse = await axios.get(
          `${process.env.REACT_APP_API_URL}/metodePembayaran`
        );
        setPaymentMethods(metodeResponse.data);

        // Debug untuk memeriksa apakah metodePembayaran tersedia
        console.log("Data pertama:", data[0]);

        // Enhanced debugging of payment methods
        if (data[0]) {
          console.log("Metode pembayaran langsung:", data[0]?.metodePembayaran);
          console.log(
            "Metode pembayaran di fullData:",
            data[0]?.fullData?.metodePembayaran
          );

          if (
            data[0]?.fullData?.pembayarans &&
            data[0].fullData.pembayarans.length > 0
          ) {
            console.log("Pembayaran:", data[0].fullData.pembayarans[0]);
            console.log(
              "Metode pembayaran di pembayarans:",
              data[0].fullData.pembayarans[0]?.metodePembayaran
            );
            console.log(
              "Metode pembayaran di detailPembayaran:",
              data[0].fullData.pembayarans[0]?.detailPembayaran
                ?.metodePembayaran
            );
          }
        }

        console.log("Payment methods:", metodeResponse.data);

        setDataPesanan(data);
        setFilteredData(data); // Initialize filtered data with all data

        // Ekstraksi nilai unik
        const tipeKamar = [
          ...new Set(
            data
              .map((item) => item.tipeKamar || item.fullData?.namaTypeKamar)
              .filter(Boolean)
          ),
        ];

        const asalPesan = [
          ...new Set(data.map((item) => item.asalBooking).filter(Boolean)),
        ];

        const statusBayar = [
          ...new Set(
            data
              .map((item) => {
                if (item?.fullData?.pembayarans?.length > 0) {
                  return item.fullData.pembayarans[0]?.statusPembayaran;
                }
                return null;
              })
              .filter(Boolean)
          ),
        ];

        // Use the improved getMetodePembayaran function
        const metodePembayaran = [
          ...new Set(
            data
              .map((item) => getMetodePembayaran(item))
              .filter((m) => m !== "-")
          ),
        ];

        // Debug metode pembayaran yg ditemukan
        console.log("Extracted payment methods:", metodePembayaran);

        // Simpan ke state filter
        setUniqueTipeKamar(tipeKamar);
        setUniqueAsalPesan(asalPesan);
        setUniqueStatusBayar(statusBayar);
        setUniqueMetodePembayaran(metodePembayaran);

        // Hitung statistik jika ada
        calculateStats(data);
      } catch (err) {
        console.error("Error fetching riwayat pesanan:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchRiwayatPesanan();
  }, []);

  // Tampilan loading
  if (loading) {
    return (
      <div className="text-center py-5">Memuat data riwayat pesanan...</div>
    );
  }

  // Tampilan error
  if (error) {
    return (
      <div className="text-center py-5 text-red-500">
        Terjadi kesalahan: {error}
      </div>
    );
  }

  const handleLihatDetail = (item) => {
    setSelectedPesanan(item);
    setShowModal(true);
  };

  const handleCetakNota = (item) => {
    console.log("Printing nota for item:", item);

    // Get payment data with improved handling
    const pembayarans = item.fullData?.pembayarans || [];
    const pembayaran = pembayarans.length > 0 ? pembayarans[0] : {};

    // Get payment method using the improved function
    const metodePembayaran = getMetodePembayaran(item);

    // Get customer data
    const pelanggan = item.fullData?.pelanggan || {};

    // Get booking details
    const booking = {
      idBooking: item.idPesanan,
      tanggalBooking: item.fullData?.tanggalBooking || "-",
      tanggalCheckin: item.fullData?.tanggalCheckin || "-",
      tanggalCheckout: item.fullData?.tanggalCheckout || "-",
      durasi: item.durasi || "-",
    };

    // Format date for the nota
    const date = new Date().toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });

    // Format items for the nota
    const items = [
      {
        tipeKamar: item.tipeKamar || "-",
        deskripsi: `${item.tipeKamar || "-"} - ${
          item.fullData?.jumlahTamu || 1
        } tamu | Check-in: ${booking.tanggalCheckin} - Check-out: ${
          booking.tanggalCheckout
        }`,
        jumlah: item.fullData?.jumlahPesanKamar || 1,
        satuan:
          Number(item.fullData?.subtotal || 0) /
          (item.fullData?.jumlahPesanKamar || 1),
        total: Number(item.fullData?.subtotal || 0),
      },
    ];

    // Prepare data for NotaHotel component
    const notaData = {
      idOrder: item.idPesanan,
      date: date,
      name: pelanggan.namaPelanggan || "-",
      email: pelanggan.email || "-",
      phone: pelanggan.nomorTelepon || "-",
      idPembayaran: pembayaran.idPembayaran || "-",
      metodePembayaran: metodePembayaran,
      statusPembayaran: pembayaran.statusPembayaran || "-",
      durasi: booking.durasi,
      items: items,
      total: Number(item.fullData?.totalBayar || 0),
    };

    // Navigate to the NotaHotel component with data
    navigate("/resepsionis/hotel/cetak-nota", { state: notaData });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleFilterChange = (e) => {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value,
    });
  };

  const toggleFilter = () => {
    if (filterButtonRef.current) {
      const rect = filterButtonRef.current.getBoundingClientRect();
      setFilterPosition({
        top: rect.bottom,
        left: rect.left,
      });
    }
    setShowFilter(!showFilter);
  };

  const handleReportClick = () => {
    setShowReportModal(true);
  };

  const handleGenerateReport = () => {
    setIsGeneratingReport(true);

    setTimeout(() => {
      // Prepare report data based on filters and reportType
      const filteredData = [...filteredDataPesanan];

      // Menentukan judul laporan berdasarkan jenis
      let reportTitle = "";
      let reportPeriod = "";

      if (reportType === "harian") {
        reportTitle = "Laporan Harian Pesanan Hotel";
        reportPeriod = `Tanggal: ${formatDate(reportDate)}`;
      } else if (reportType === "mingguan") {
        reportTitle = "Laporan Mingguan Pesanan Hotel";
        reportPeriod = `Minggu ke-${reportWeek}, Tahun ${reportYear}`;
      } else if (reportType === "bulanan") {
        const [year, month] = reportMonth.split("-");
        const monthName = new Date(year, month - 1).toLocaleString("id-ID", {
          month: "long",
        });
        reportTitle = "Laporan Bulanan Pesanan Hotel";
        reportPeriod = `${monthName} ${year}`;
      } else if (reportType === "tahunan") {
        reportTitle = "Laporan Tahunan Pesanan Hotel";
        reportPeriod = `Tahun ${reportYear}`;
      }

      // Calculate summary data
      const totalPesanan = filteredData.length;
      const totalPendapatan = filteredData.reduce(
        (sum, item) => sum + formatPrice(item.subtotal),
        0
      );

      // Group by booking source
      const bookingSources = {};
      filteredData.forEach((item) => {
        const source = item.asalBooking || "Tidak diketahui";
        bookingSources[source] = (bookingSources[source] || 0) + 1;
      });

      // Group by room type
      const roomTypes = {};
      filteredData.forEach((item) => {
        const roomType =
          item.tipeKamar || item.fullData?.namaTypeKamar || "Tidak diketahui";
        roomTypes[roomType] = (roomTypes[roomType] || 0) + 1;
      });

      // Create the report preview data
      const reportData = {
        title: reportTitle,
        period: reportPeriod,
        generatedDate: formatDate(new Date().toISOString().slice(0, 10)),
        summary: {
          totalPesanan,
          totalPendapatan,
          bookingSources,
          roomTypes,
        },
        details: filteredData,
      };

      setReportPreviewData(reportData);
      setShowReportPreview(true);
      setShowReportModal(false);
      setIsGeneratingReport(false);
    }, 1000);
  };

  const handlePrintReport = () => {
    window.print();
  };

  const handleDownloadReport = () => {
    if (reportFormat === "PDF") {
      // Create a new jsPDF instance
      const doc = new jsPDF();

      // Add title
      doc.setFontSize(16);
      doc.text(reportPreviewData.title, 105, 20, { align: "center" });
      doc.setFontSize(12);
      doc.text(reportPreviewData.period, 105, 30, { align: "center" });

      // Add summary statistics
      doc.setFontSize(14);
      doc.text("Ringkasan", 14, 45);
      doc.setFontSize(10);
      doc.text(
        `Total Pesanan: ${reportPreviewData.summary.totalPesanan}`,
        14,
        55
      );
      doc.text(
        `Total Pemasukan: Rp${reportPreviewData.summary.totalPendapatan.toLocaleString(
          "id-ID"
        )}`,
        14,
        65
      );

      // Add transaction table
      const tableColumn = [
        "ID Pesanan",
        "Nama Tamu",
        "Tipe Kamar",
        "Asal Booking",
        "Subtotal",
      ];
      const tableRows = [];

      reportPreviewData.details.forEach((item) => {
        const subtotal = formatPrice(item.subtotal);
        const formattedSubtotal = `Rp${subtotal.toLocaleString("id-ID")}`;

        const rowData = [
          item.idPesanan,
          item.namaTamu,
          item.fullData?.namaTypeKamar || "-",
          item.asalBooking,
          formattedSubtotal,
        ];
        tableRows.push(rowData);
      });

      // IMPORTANT: Use autoTable function directly, NOT as a method of doc
      autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
        startY: 75,
        theme: "grid",
        styles: { fontSize: 8 },
      });

      // Save PDF
      doc.save(
        `Laporan_Hotel_${reportPreviewData.period.replace(/\s/g, "_")}.pdf`
      );
    } else if (reportFormat === "Excel") {
      // Generate Excel
      const worksheet = XLSX.utils.json_to_sheet(
        reportPreviewData.details.map((item) => ({
          "ID Pesanan": item.idPesanan,
          "Nama Tamu": item.namaTamu,
          "Tipe Kamar": item.fullData?.namaTypeKamar || "-",
          "Asal Booking": item.asalBooking,
          Subtotal: formatPrice(item.subtotal),
        }))
      );

      // Add header rows for title and summary
      XLSX.utils.sheet_add_aoa(
        worksheet,
        [
          [reportPreviewData.title],
          [reportPreviewData.period],
          [""],
          ["Total Pesanan", reportPreviewData.summary.totalPesanan],
          [
            "Total Pendapatan",
            `Rp${reportPreviewData.summary.totalPendapatan.toLocaleString(
              "id-ID"
            )}`,
          ],
          [""],
          ["Detail Transaksi:"],
        ],
        { origin: "A1" }
      );

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Laporan");

      // Save Excel file
      XLSX.writeFile(
        workbook,
        `Laporan_Hotel_${reportPreviewData.period.replace(/\s/g, "_")}.xlsx`
      );
    }
  };
  const resetFilters = () => {
    setFilters({
      search: "",
      startDate: "",
      endDate: "",
      idTipeKamar: "",
      asalPesan: "",
      statusBayar: "",
      metodePembayaran: "",
    });
    setShowFilter(false);
  };

  const filteredDataPesanan = dataPesanan.filter((item) => {
    // Search filter
    const searchMatch = filters.search
      ? item.idPesanan?.toLowerCase().includes(filters.search.toLowerCase()) ||
        item.fullData?.pelanggan?.namaPelanggan
          ?.toLowerCase()
          .includes(filters.search.toLowerCase())
      : true;

    // Date range filter - perbaiki dengan validasi tanggal yang lebih baik
    let dateMatch = true;

    if (filters.startDate || filters.endDate) {
      const startDateObj = filters.startDate
        ? new Date(filters.startDate)
        : null;
      const endDateObj = filters.endDate ? new Date(filters.endDate) : null;

      // Coba ambil tanggal booking dan pastikan valid
      let itemDateObj = null;
      try {
        if (item.fullData?.tanggalBooking) {
          itemDateObj = new Date(item.fullData.tanggalBooking);
          if (isNaN(itemDateObj.getTime())) itemDateObj = null;
        }
      } catch (err) {
        console.log("Error parsing date:", err);
        itemDateObj = null;
      }

      // Jika tidak ada tanggal item atau tanggal tidak valid, item tidak sesuai filter
      if (!itemDateObj) {
        dateMatch = false;
      } else {
        // Bandingkan dengan range tanggal
        if (startDateObj && itemDateObj < startDateObj) dateMatch = false;
        if (endDateObj && itemDateObj > endDateObj) dateMatch = false;
      }
    }

    // Room type filter
    const tipeKamarMatch =
      !filters.idTipeKamar ||
      item.fullData?.namaTypeKamar === filters.idTipeKamar;

    // Booking source filter
    const asalPesanMatch =
      !filters.asalPesan || item.asalBooking === filters.asalPesan;

    // Payment status filter
    const statusBayarMatch =
      !filters.statusBayar ||
      item.fullData?.pembayarans?.[0]?.statusPembayaran === filters.statusBayar;

    // Payment method filter dengan getMetodePembayaran
    const metodePembayaranMatch =
      !filters.metodePembayaran ||
      getMetodePembayaran(item) === filters.metodePembayaran;

    return (
      searchMatch &&
      dateMatch &&
      tipeKamarMatch &&
      asalPesanMatch &&
      statusBayarMatch &&
      metodePembayaranMatch
    );
  });

  // Calculate total from all subtotals with correct price formatting
  const calculateTotal = () => {
    return filteredDataPesanan.reduce((total, item) => {
      const subtotal = formatPrice(item.subtotal);
      return total + subtotal;
    }, 0);
  };

  const totalAmount = calculateTotal();

  return (
    <div className="flex h-screen bg-gray-100 text-sm">
      <SidebarResepsionis />
      <div className="flex-1 flex flex-col overflow-hidden h-screen">
        <Header />
        <main className="flex-1 overflow-y-auto mt-4 px-4 pb-10 space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-semibold text-gray-800">
              Riwayat Pesanan Hotel
            </h2>
            <button
              onClick={handleReportClick}
              className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-2 rounded-md text-sm flex items-center gap-2"
            >
              <Calendar size={16} />
              Buat Laporan
            </button>
          </div>

          {/* Statistik Dashboard */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-blue-50/70 to-blue-100/50 backdrop-blur-sm border border-white/20 p-4 rounded-lg shadow-sm">
              <h3 className="text-blue-600/80 text-xs font-medium uppercase">
                Total Pesanan
              </h3>
              <p className="text-2xl font-semibold text-gray-800">
                {stats.totalPesanan}
              </p>
            </div>
            <div className="bg-gradient-to-br from-green-50/70 to-green-100/50 backdrop-blur-sm border border-white/20 p-4 rounded-lg shadow-sm">
              <h3 className="text-green-600/80 text-xs font-medium uppercase">
                Total Pemasukan
              </h3>
              <p className="text-2xl font-semibold text-gray-800">
                Rp{stats.totalPendapatan.toLocaleString("id-ID")}
              </p>
            </div>
            <div className="bg-gradient-to-br from-purple-50/70 to-purple-100/50 backdrop-blur-sm border border-white/20 p-4 rounded-lg shadow-sm">
              <h3 className="text-purple-600/80 text-xs font-medium uppercase">
                Top Asal Booking
              </h3>
              <p className="text-2xl font-semibold text-gray-800">
                {stats.topAsalBooking}
              </p>
            </div>
          </div>

          {/* Search and Filter Bar */}
          <div className="space-y-4">
            <div className="flex gap-4 items-center flex-wrap">
              <div className="relative w-full max-w-xs">
                <input
                  type="text"
                  placeholder="Search"
                  name="search"
                  value={filters.search}
                  onChange={handleFilterChange}
                  className="w-full pl-10 pr-4 py-2 border rounded-md shadow-sm focus:ring-green-500 focus:outline-none"
                />
                <Search
                  className="absolute left-3 top-2.5 text-gray-500"
                  size={18}
                />
              </div>

              <div className="relative">
                <button
                  ref={filterButtonRef}
                  onClick={toggleFilter}
                  className="flex items-center gap-2 px-4 py-2 border rounded-md shadow-sm bg-white hover:bg-gray-50"
                >
                  <Filter className="text-gray-600" size={18} />
                  <span>Filter</span>
                </button>

                {/* Filter Dropdown Panel */}
                {showFilter && (
                  <div
                    className="absolute z-10 mt-1 w-64 bg-white rounded-md shadow-md p-4 border"
                    style={{
                      left: "0",
                      top: "100%",
                    }}
                  >
                    <div className="space-y-4">
                      <div>
                        <label className="block text-gray-700 mb-1 font-medium">
                          Tipe Kamar
                        </label>
                        <select
                          name="idTipeKamar"
                          value={filters.idTipeKamar}
                          onChange={handleFilterChange}
                          className="w-full border px-3 py-2 rounded-md shadow-sm focus:outline-none"
                        >
                          <option value="">Semua</option>
                          {uniqueTipeKamar.map((type, index) => (
                            <option key={index} value={type}>
                              {type}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-gray-700 mb-1 font-medium">
                          Asal Pesan
                        </label>
                        <select
                          name="asalPesan"
                          value={filters.asalPesan}
                          onChange={handleFilterChange}
                          className="w-full border px-3 py-2 rounded-md shadow-sm focus:outline-none"
                        >
                          <option value="">Semua</option>
                          {uniqueAsalPesan.map((source, index) => (
                            <option key={index} value={source}>
                              {source}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-gray-700 mb-1 font-medium">
                          Metode Pembayaran
                        </label>
                        <select
                          name="metodePembayaran"
                          value={filters.metodePembayaran}
                          onChange={handleFilterChange}
                          className="w-full border px-3 py-2 rounded-md shadow-sm focus:outline-none"
                        >
                          <option value="">Semua</option>
                          {uniqueMetodePembayaran.map((method, index) => (
                            <option key={index} value={method}>
                              {method}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex justify-between pt-2">
                        <button
                          onClick={resetFilters}
                          className="text-sm text-gray-600 hover:text-gray-800"
                        >
                          Reset
                        </button>
                        <button
                          onClick={() => setShowFilter(false)}
                          className="bg-green-500 text-white px-3 py-1 rounded text-sm hover:bg-green-600"
                        >
                          Terapkan
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Date range inputs */}
            <div className="flex items-center gap-2">
              <input
                type="date"
                name="startDate"
                value={filters.startDate}
                onChange={handleFilterChange}
                className="border px-3 py-2 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
              <span className="text-gray-500">sampai</span>
              <input
                type="date"
                name="endDate"
                value={filters.endDate}
                onChange={handleFilterChange}
                className="border px-3 py-2 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
          </div>

          {/* Hasil Filter */}
          <div className="bg-white p-3 rounded-md shadow-sm">
            <p className="text-sm text-gray-600">
              Menampilkan {filteredDataPesanan.length} dari {dataPesanan.length}{" "}
              pesanan
              {(filters.startDate || filters.endDate) && (
                <span>
                  {" "}
                  • Periode: {filters.startDate || "awal"} s/d{" "}
                  {filters.endDate || "akhir"}
                </span>
              )}
              {filters.asalPesan && <span> • Asal: {filters.asalPesan}</span>}
              {filters.metodePembayaran && (
                <span> • Pembayaran: {filters.metodePembayaran}</span>
              )}
              {filters.idTipeKamar && (
                <span> • Tipe Kamar: {filters.idTipeKamar}</span>
              )}
            </p>
          </div>

          {/* Table Section */}
          <div className="overflow-x-auto bg-white rounded-lg shadow">
            <table className="min-w-full table-auto overflow-hidden text-gray-700">
              <thead className="bg-gray-200">
                <tr>
                  <th className="text-center px-4 py-3">No</th>
                  <th className="text-left px-4 py-3">ID Detail</th>
                  <th className="text-left px-4 py-3">ID Pesanan</th>
                  <th className="text-center px-4 py-3">Nama Tamu</th>
                  <th className="text-center px-4 py-3">Metode Pembayaran</th>
                  <th className="text-center px-4 py-3">Asal Booking</th>
                  <th className="text-center px-4 py-3">Subtotal</th>
                  <th className="text-center px-4 py-3">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredDataPesanan.map((item, index) => (
                  <tr key={item.idDetail} className="border-b hover:bg-gray-50">
                    <td className="p-2 text-center">{index + 1}</td>
                    <td className="p-2 text-left">{item.idDetail}</td>
                    <td className="p-2 text-left">{item.idPesanan}</td>
                    <td className="p-2 text-center">{item.namaTamu}</td>
                    <td className="px-4 py-3 text-center">
                      {getMetodePembayaran(item)}
                    </td>
                    <td className="p-2 text-center">{item.asalBooking}</td>
                    <td className="p-2 text-center">{item.subtotal}</td>
                    <td className="p-2 flex gap-1 justify-center">
                      <button
                        onClick={() => handleLihatDetail(item)}
                        className="bg-green-500 text-white px-2 py-1 rounded text-sm"
                      >
                        Lihat
                      </button>
                      <button
                        onClick={() => handleCetakNota(item)}
                        className="bg-blue-500 text-white px-2 py-1 rounded text-sm"
                      >
                        <IoPrint />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Detail Modal */}
          {showModal && selectedPesanan && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
              <div className="bg-white w-full max-w-md p-4 rounded-lg shadow-lg relative">
                <h3 className="text-xl font-bold text-center mb-2">
                  Detail Pesanan
                </h3>
                <p className="text-right text-xs">
                  Date:{" "}
                  {selectedPesanan?.fullData?.tanggalBooking?.slice(0, 10) ||
                    "-"}
                </p>

                <div className="mt-2 border-t pt-2 space-y-1 text-sm">
                  <h4 className="font-semibold">Informasi Pelanggan</h4>
                  <p>
                    Nama:{" "}
                    {selectedPesanan?.fullData?.pelanggan?.namaPelanggan || "-"}
                  </p>
                  <p>
                    Email: {selectedPesanan?.fullData?.pelanggan?.email || "-"}
                  </p>
                  <p>
                    Telepon:{" "}
                    {selectedPesanan?.fullData?.pelanggan?.nomorTelepon || "-"}
                  </p>
                </div>

                <div className="mt-2 border-t pt-2 space-y-1 text-sm">
                  <h4 className="font-semibold">Rincian Pesanan</h4>
                  <p>
                    ID Pesanan: {selectedPesanan?.fullData?.idBooking || "-"}
                  </p>
                  <p>
                    Tipe Kamar:{" "}
                    {selectedPesanan?.fullData?.namaTypeKamar || "-"}
                  </p>
                  <p>Nomor Kamar: 101</p>
                  <p>
                    Check-in:{" "}
                    {selectedPesanan?.fullData?.tanggalCheckin?.slice(0, 10) ||
                      "-"}
                  </p>
                  <p>
                    Check-out:{" "}
                    {selectedPesanan?.fullData?.tanggalCheckout?.slice(0, 10) ||
                      "-"}
                  </p>
                  <p>
                    Jumlah Tamu: {selectedPesanan?.fullData?.jumlahTamu || "-"}
                  </p>
                  <p>
                    Harga per Kamar: Rp
                    {formatPrice(
                      selectedPesanan?.fullData?.subtotal
                    ).toLocaleString("id-ID")}
                  </p>
                  <p>
                    Jumlah Kamar:{" "}
                    {selectedPesanan?.fullData?.jumlahPesanKamar || "-"}
                  </p>
                  <p>
                    Asal Booking:{" "}
                    {selectedPesanan?.fullData?.asalBooking || "-"}
                  </p>
                  <p>
                    Metode Pembayaran: {getMetodePembayaran(selectedPesanan)}
                  </p>
                  <p>
                    Total Bayar: Rp
                    {formatPrice(
                      selectedPesanan?.fullData?.totalBayar
                    ).toLocaleString("id-ID")}
                  </p>
                </div>

                <div className="mt-4 flex justify-end space-x-3">
                  <button
                    onClick={() => setShowModal(false)}
                    className="bg-red-500 text-white px-4 py-2 rounded-md text-xs"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Print Modal */}
          {showPrintModal && printData && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
              <div className="bg-white w-full max-w-2xl p-6 rounded-lg shadow-lg">
                <div className="print-content" id="print-content">
                  <div className="flex justify-between items-center mb-4">
                    <div className="flex items-center">
                      <img
                        src={logoUgul}
                        alt="Hotel Logo"
                        className="h-12 mr-3"
                      />
                      <div>
                        <h2 className="text-xl font-bold">Hotel Ugul-Ugul</h2>
                        <p className="text-xs text-gray-600">
                          Jl. Ps. Butuh, Kabupaten Sleman, Daerah Istimewa
                          Yogyakarta 55583
                        </p>
                        <p className="text-xs text-gray-600">
                          Telepon: (021) 29707601
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <h3 className="text-lg font-semibold">INVOICE</h3>
                      <p className="text-sm text-gray-600">
                        #{printData.idPembayaran}
                      </p>
                      <p className="text-xs text-gray-600">
                        Tanggal: {printData.date}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-b border-gray-300 py-3 my-3">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="font-semibold">Kepada:</p>
                        <p>{printData.name}</p>
                        <p>{printData.email}</p>
                        <p>{printData.phone}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">Detail Pembayaran:</p>
                        <p>ID Pesanan: {printData.idOrder}</p>
                        <p>Metode: {printData.metodePembayaran}</p>
                        <p>Status: {printData.statusPembayaran}</p>
                      </div>
                    </div>
                  </div>

                  <div className="my-4">
                    <p className="font-semibold mb-2">
                      Durasi Menginap: {printData.durasi}
                    </p>
                    <table className="w-full text-sm">
                      <thead className="bg-gray-100 text-left">
                        <tr>
                          <th className="p-2">Item</th>
                          <th className="p-2">Deskripsi</th>
                          <th className="p-2 text-center">Qty</th>
                          <th className="p-2 text-right">Harga</th>
                          <th className="p-2 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {printData.items.map((item, index) => (
                          <tr key={index} className="border-b">
                            <td className="p-2">{item.tipeKamar}</td>
                            <td className="p-2">{item.deskripsi}</td>
                            <td className="p-2 text-center">{item.jumlah}</td>
                            <td className="p-2 text-right">
                              Rp{item.satuan.toLocaleString("id-ID")}
                            </td>
                            <td className="p-2 text-right">
                              Rp{item.total.toLocaleString("id-ID")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr>
                          <td
                            colSpan="4"
                            className="p-2 text-right font-semibold"
                          >
                            Total:
                          </td>
                          <td className="p-2 text-right font-bold">
                            Rp{printData.total.toLocaleString("id-ID")}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  <div className="mt-6 text-center text-sm text-gray-600">
                    <p>Terima kasih telah memilih Hotel Ugul!</p>
                    <p>Untuk pertanyaan, hubungi reservasi@hotelugul.com</p>
                  </div>
                </div>

                <div className="flex justify-end gap-2 mt-4 print:hidden">
                  <button
                    onClick={() => setShowPrintModal(false)}
                    className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded"
                  >
                    Tutup
                  </button>
                  <button
                    onClick={handlePrint}
                    className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded flex items-center gap-2"
                  >
                    <IoPrint size={16} />
                    Cetak
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Report Modal */}
          {showReportModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
              <div className="bg-white w-full max-w-md p-6 rounded-lg shadow-lg">
                <h3 className="text-xl font-bold mb-4">Buat Laporan</h3>

                <div className="space-y-4">
                  <div>
                    <label className="block text-gray-700 mb-1 font-medium">
                      Jenis Laporan
                    </label>
                    <select
                      value={reportType}
                      onChange={(e) => setReportType(e.target.value)}
                      className="w-full border px-3 py-2 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    >
                      <option value="harian">Harian</option>
                      <option value="mingguan">Mingguan</option>
                      <option value="bulanan">Bulanan</option>
                      <option value="tahunan">Tahunan</option>
                    </select>
                  </div>

                  {reportType === "harian" && (
                    <div>
                      <label className="block text-gray-700 mb-1 font-medium">
                        Tanggal
                      </label>
                      <input
                        type="date"
                        value={reportDate}
                        onChange={(e) => setReportDate(e.target.value)}
                        className="w-full border px-3 py-2 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                      />
                    </div>
                  )}

                  {reportType === "mingguan" && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-gray-700 mb-1 font-medium">
                          Minggu ke-
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="53"
                          value={reportWeek}
                          onChange={(e) => setReportWeek(e.target.value)}
                          className="w-full border px-3 py-2 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                        />
                      </div>
                      <div>
                        <label className="block text-gray-700 mb-1 font-medium">
                          Tahun
                        </label>
                        <input
                          type="number"
                          min="2020"
                          max="2030"
                          value={reportYear}
                          onChange={(e) => setReportYear(e.target.value)}
                          className="w-full border px-3 py-2 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                        />
                      </div>
                    </div>
                  )}

                  {reportType === "bulanan" && (
                    <div>
                      <label className="block text-gray-700 mb-1 font-medium">
                        Bulan
                      </label>
                      <input
                        type="month"
                        value={reportMonth}
                        onChange={(e) => setReportMonth(e.target.value)}
                        className="w-full border px-3 py-2 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                      />
                    </div>
                  )}

                  {reportType === "tahunan" && (
                    <div>
                      <label className="block text-gray-700 mb-1 font-medium">
                        Tahun
                      </label>
                      <input
                        type="number"
                        min="2020"
                        max="2030"
                        value={reportYear}
                        onChange={(e) => setReportYear(e.target.value)}
                        className="w-full border px-3 py-2 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-gray-700 mb-1 font-medium">
                      Format Laporan
                    </label>
                    <select
                      value={reportFormat}
                      onChange={(e) => setReportFormat(e.target.value)}
                      className="w-full border px-3 py-2 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    >
                      <option value="PDF">PDF</option>
                      <option value="Excel">Excel</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 mt-6">
                  <button
                    onClick={() => setShowReportModal(false)}
                    className="bg-red-500 hover:bg-gray-600 text-white px-4 py-2 rounded"
                  >
                    Batal
                  </button>
                  <button
                    onClick={handleGenerateReport}
                    disabled={isGeneratingReport}
                    className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded flex items-center gap-2"
                  >
                    {isGeneratingReport ? "Generating..." : "Generate Report"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Report Preview */}
          {showReportPreview && reportPreviewData && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
              <div className="bg-white w-full max-w-4xl h-5/6 overflow-y-auto p-6 rounded-lg shadow-lg">
                <div ref={reportContentRef} className="print-content">
                  <div className="flex justify-between items-center mb-4">
                    <div className="flex items-center">
                      <img
                        src={logoUgul}
                        alt="Hotel Logo"
                        className="h-12 mr-3"
                      />
                      <div>
                        <h2 className="text-xl font-bold">Hotel Ugul-Ugul</h2>
                        <p className="text-xs text-gray-600">
                          Jl. Ps. Butuh, Kabupaten Sleman, Daerah Istimewa
                          Yogyakarta 55583
                        </p>
                        <p className="text-xs text-gray-600">
                          Telepon: (021) 29707601
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-600">
                        Dibuat pada: {reportPreviewData.generatedDate}
                      </p>
                    </div>
                  </div>

                  <div className="text-center my-4">
                    <h3 className="text-xl font-bold">
                      {reportPreviewData.title}
                    </h3>
                    <p className="text-gray-600">{reportPreviewData.period}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-6">
                    <div className="bg-gray-50 p-4 rounded-lg border">
                      <h4 className="font-semibold text-gray-700">
                        Total Pesanan
                      </h4>
                      <p className="text-2xl font-bold">
                        {reportPreviewData.summary.totalPesanan}
                      </p>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-lg border">
                      <h4 className="font-semibold text-gray-700">
                        Total Pendapatan
                      </h4>
                      <p className="text-2xl font-bold">
                        Rp
                        {reportPreviewData.summary.totalPendapatan.toLocaleString(
                          "id-ID"
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="my-6">
                    <h4 className="font-semibold text-gray-700 mb-2">
                      Distribusi Asal Booking
                    </h4>
                    <table className="w-full text-sm">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="p-2 text-left">Asal Booking</th>
                          <th className="p-2 text-right">Jumlah</th>
                          <th className="p-2 text-right">Persentase</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(
                          reportPreviewData.summary.bookingSources
                        ).map(([source, count], index) => (
                          <tr key={index} className="border-b">
                            <td className="p-2">{source}</td>
                            <td className="p-2 text-right">{count}</td>
                            <td className="p-2 text-right">
                              {(
                                (count /
                                  reportPreviewData.summary.totalPesanan) *
                                100
                              ).toFixed(1)}
                              %
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="my-6">
                    <h4 className="font-semibold text-gray-700 mb-2">
                      Detail Transaksi
                    </h4>
                    <table className="w-full text-sm">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="p-2  text-center">ID Pesanan</th>
                          <th className="p-2  text-center">Nama Tamu</th>
                          <th className="p-2  text-center">
                            Metode Pembayaran
                          </th>
                          <th className="p-2  text-center">Tipe Kamar</th>
                          <th className="p-2  text-center">Asal Booking</th>
                          <th className="p-2 text-right">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reportPreviewData.details
                          .slice(0, 15)
                          .map((item, index) => (
                            <tr key={index} className="border-b">
                              <td className="p-2  text-left">
                                {item.idPesanan}
                              </td>
                              <td className="p-2  text-center">
                                {item.namaTamu}
                              </td>
                              <td className="p-2  text-center">
                                {item.metodePembayaran}
                              </td>
                              <td className="p-2  text-center">
                                {item.fullData?.namaTypeKamar || "-"}
                              </td>
                              <td className="p-2  text-center">
                                {item.asalBooking}
                              </td>
                              <td className="p-2 text-right">
                                Rp
                                {formatPrice(item.subtotal).toLocaleString(
                                  "id-ID"
                                )}
                              </td>
                            </tr>
                          ))}
                        {reportPreviewData.details.length > 15 && (
                          <tr>
                            <td colSpan="5" className="p-2 text-center italic">
                              ...dan {reportPreviewData.details.length - 15}{" "}
                              transaksi lainnya
                            </td>
                          </tr>
                        )}
                      </tbody>
                      <tfoot>
                        <tr className="font-bold">
                          <td colSpan="4" className="p-2 text-right">
                            Total:
                          </td>
                          <td className="p-2 text-right">
                            Rp
                            {reportPreviewData.summary.totalPendapatan.toLocaleString(
                              "id-ID"
                            )}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>

                <div className="flex justify-end gap-2 mt-6 print:hidden">
                  <button
                    onClick={() => setShowReportPreview(false)}
                    className="bg-red-500 hover:bg-gray-600 text-white px-4 py-2 rounded"
                  >
                    Tutup
                  </button>
                  <button
                    onClick={handlePrintReport}
                    className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded flex items-center gap-2"
                  >
                    <IoPrint size={16} />
                    Cetak
                  </button>
                  <button
                    onClick={handleDownloadReport}
                    className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded flex items-center gap-2"
                  >
                    <Download size={16} />
                    Download
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default RiwayatPesananHotel;
