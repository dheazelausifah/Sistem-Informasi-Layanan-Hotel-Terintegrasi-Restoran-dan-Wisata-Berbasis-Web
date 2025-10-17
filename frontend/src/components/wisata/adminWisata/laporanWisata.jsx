import React, { useState, useEffect } from "react";
import Sidebar from "../sidebar/sidebar";
import { FaRegCalendarAlt } from "react-icons/fa";
import { FiFilter } from "react-icons/fi";
import { HiOutlineCloudDownload } from "react-icons/hi";
import { IoMdArrowDropdown } from "react-icons/io";
import { FaCalendarAlt } from "react-icons/fa";
import axios from "axios";
import { Link } from "react-router-dom";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
// Import the logo
import logoUgul from "../../../assets/img/logo_ugul.png";

const LaporanWisata = () => {
  const [data, setData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [showFilter, setShowFilter] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [detailDataForExport, setDetailDataForExport] = useState({});

  const [filters, setFilters] = useState({
    startDate: "",
    endDate: "",
    wisata: "Semua",
    jenisWisata: "Semua",
    jenisPesanan: "Semua",
    statusPembayaran: "Semua",
    metodePembayaran: "Semua", // Ubah dari jenisPembayaran ke metodePembayaran
  });

  // Fungsi untuk menentukan warna berdasarkan status pembayaran
  const getStatusColor = (status) => {
    const statusLower = status.toLowerCase();

    switch (statusLower) {
      case "lunas":
      case "selesai":
        return "bg-green-100 text-green-800 border-green-200";
      case "belum lunas":
      case "pending":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "dibatalkan":
      case "batal":
      case "cancelled":
        return "bg-red-100 text-red-800 border-red-200";
      case "tidak diketahui":
      case "unknown":
        return "bg-gray-100 text-gray-800 border-gray-200";
      default:
        return "bg-blue-100 text-blue-800 border-blue-200";
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [data, filters]);

  const fetchData = async () => {
    try {
      const pesananResponse = await axios.get(
        `${process.env.REACT_APP_API_URL}/allPesananWisata`
      );
      const pelangganResponse = await axios.get(
        `${process.env.REACT_APP_API_URL}/allPelanggan`
      );
      const petugasResponse = await axios.get(
        `${process.env.REACT_APP_API_URL}/allPetugas`
      );
      const pembayaranResponse = await axios.get(
        `${process.env.REACT_APP_API_URL}/allPembayaran`
      );

      const pembayaranData = pembayaranResponse.data?.data ?? [];
      
      // Debug: Lihat struktur data pembayaran
      console.log("Pembayaran Data Sample:", pembayaranData[0]);
      if (pembayaranData[0]) {
        console.log("Detail Pembayaran Sample:", pembayaranData[0].detailPembayaran);
      }

      const pembayaranMap = {};
      pembayaranData.forEach((pembayaran, index) => {
        if (pembayaran.idPesananWisata) {
          // Debug untuk melihat struktur setiap pembayaran
          if (index < 3) { // Log 3 data pertama saja
            console.log(`Pembayaran ${index}:`, {
              idPesananWisata: pembayaran.idPesananWisata,
              detailPembayaran: pembayaran.detailPembayaran,
              statusPembayaran: pembayaran.statusPembayaran
            });
          }
          
          // Coba berbagai kemungkinan struktur data
          let metodePembayaran = "Tidak Diketahui";
          
          // Kemungkinan 1: detailPembayaran adalah object langsung
          if (pembayaran.detailPembayaran?.metodePembayaran) {
            metodePembayaran = pembayaran.detailPembayaran.metodePembayaran;
          }
          // Kemungkinan 2: detailPembayaran adalah array
          else if (Array.isArray(pembayaran.detailPembayaran) && pembayaran.detailPembayaran.length > 0) {
            metodePembayaran = pembayaran.detailPembayaran[0].metodePembayaran || "Tidak Diketahui";
          }
          // Kemungkinan 3: methodePembayaran langsung di level pembayaran
          else if (pembayaran.metodePembayaran) {
            metodePembayaran = pembayaran.metodePembayaran;
          }
          // Kemungkinan 4: metode_pembayaran (snake_case)
          else if (pembayaran.detailPembayaran?.metode_pembayaran) {
            metodePembayaran = pembayaran.detailPembayaran.metode_pembayaran;
          }
          
          console.log(`Metode pembayaran untuk ${pembayaran.idPesananWisata}:`, metodePembayaran);
          
          pembayaranMap[pembayaran.idPesananWisata] = {
            statusPembayaran: pembayaran.statusPembayaran || "Tidak Diketahui",
            metodePembayaran: metodePembayaran
          };
        }
      });

      const pelangganMap = {};
      pelangganResponse.data.forEach((pelanggan) => {
        pelangganMap[pelanggan.idPelanggan] = pelanggan.namaPelanggan;
      });

      const petugasMap = {};
      petugasResponse.data.forEach((petugas) => {
        petugasMap[petugas.idPetugas] = petugas.namaPetugas;
      });

      const mergedData = pesananResponse.data.map((pesanan) => {
        const idPesanan = pesanan.idPesananWisata;
        const pembayaranInfo = pembayaranMap[idPesanan];

        return {
          ...pesanan,
          namaPelanggan: pelangganMap[pesanan.idPelanggan] || "Tidak Diketahui",
          namaPetugas:
            pesanan.jenisPesanan === "Reservasi"
              ? "Tidak Ada"
              : petugasMap[pesanan.idPetugas] || "Tidak Diketahui",
          statusPembayaran: pembayaranInfo?.statusPembayaran || "Tidak Diketahui",
          metodePembayaran: pembayaranInfo?.metodePembayaran || "Tidak Diketahui",
        };
      });

      // Debug: Lihat hasil akhir merged data
      console.log("Merged Data Sample:", mergedData.slice(0, 3));
      console.log("Pembayaran Map:", pembayaranMap);
      
      // Debug: Lihat unique metode pembayaran yang ada
      const uniqueMetodes = [...new Set(mergedData.map(item => item.metodePembayaran))];
      console.log("Unique Metode Pembayaran:", uniqueMetodes);

      setData(mergedData);
      setFilteredData(mergedData);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching data:", error);
      setError(error);
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const applyFilters = () => {
    let result = [...data];
    
    console.log("Applying filters:", filters);
    console.log("Original data length:", result.length);

    // Filter by Date Range
    if (filters.startDate && filters.endDate) {
      result = result.filter(
        (item) =>
          new Date(item.tanggalKunjungan) >= new Date(filters.startDate) &&
          new Date(item.tanggalKunjungan) <= new Date(filters.endDate)
      );
      console.log("After date filter:", result.length);
    }

    // Filter by Jenis Pesanan
    if (filters.jenisPesanan !== "Semua") {
      result = result.filter((item) => {
        return (
          item.jenisPesanan.toLowerCase() === filters.jenisPesanan.toLowerCase()
        );
      });
      console.log("After jenis pesanan filter:", result.length);
    }

    // Filter by Status Pembayaran
    if (filters.statusPembayaran !== "Semua") {
      result = result.filter(
        (item) => item.statusPembayaran === filters.statusPembayaran
      );
      console.log("After status pembayaran filter:", result.length);
    }

    // Filter by Jenis Wisata
    if (filters.jenisWisata !== "Semua") {
      result = result.filter(
        (item) => item.jenisWisata === filters.jenisWisata
      );
      console.log("After jenis wisata filter:", result.length);
    }

    // Filter by Metode Pembayaran
    if (filters.metodePembayaran !== "Semua") {
      console.log("Filtering by metode pembayaran:", filters.metodePembayaran);
      const beforeFilter = result.length;
      
      result = result.filter((item) => {
        // Buat pencocokan yang case-insensitive dan fleksibel
        const itemMetode = (item.metodePembayaran || "").toLowerCase().trim();
        const filterMetode = filters.metodePembayaran.toLowerCase().trim();
        
        // Debug log untuk melihat perbandingan
        if (beforeFilter <= 5) { // Log hanya jika data sedikit untuk menghindari spam
          console.log("Comparing:", itemMetode, "vs", filterMetode);
        }
        
        return itemMetode === filterMetode || 
               itemMetode.replace(/[_\s]/g, '') === filterMetode.replace(/[_\s]/g, '');
      });
      
      console.log("After metode pembayaran filter:", result.length);
    }

    console.log("Final filtered data length:", result.length);
    setFilteredData(result);
  };

  const resetFilters = () => {
    setFilters({
      startDate: "",
      endDate: "",
      wisata: "Semua",
      jenisWisata: "Semua",
      jenisPesanan: "Semua",
      statusPembayaran: "Semua",
      metodePembayaran: "Semua", // Reset metode pembayaran
    });
    setFilteredData(data);
  };

  // Export to Excel Function
  const exportToExcel = () => {
    if (filteredData.length === 0) {
      alert("Tidak ada data untuk di-export");
      return;
    }

    const exportData = filteredData.map((item) => ({
      "ID Pesanan": item.idPesananWisata,
      "Nama Pelanggan": item.namaPelanggan,
      "Jenis Pesanan": item.jenisPesanan,
      "Tanggal Pesan": item.tanggalPesan,
      "Tanggal Kunjungan": item.tanggalKunjungan,
      "Total Tiket": item.totalTiketKeseluruhan,
      "Total Pembayaran": item.totalBayar,
      "Status Pembayaran": item.statusPembayaran,
      "Metode Pembayaran": item.metodePembayaran, // Tambahkan ke export
      "Nama Petugas": item.namaPetugas || "Tidak Ada",
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Laporan Wisata");

    XLSX.writeFile(
      workbook,
      `Laporan_Wisata_${new Date().toISOString().split("T")[0]}.xlsx`
    );

    setShowExport(false);
  };

  // Format Rupiah
  const formatRupiah = (value) =>
    `Rp ${Number(value)
      .toFixed(0)
      .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

  // Export to PDF Function with concise formatting for management
  const exportToPDF = async () => {
    if (filteredData.length === 0) {
      alert("Tidak ada data untuk di-export");
      return;
    }

    // Show loading state
    setLoading(true);

    try {
      // Create PDF document in landscape mode for better table view
      const doc = new jsPDF("landscape");
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      // Add header with logo
      const logoHeight = 20;

      // Using the imported logo
      // Create a temporary image element to get logo dimensions
      const img = new Image();
      img.src = logoUgul;

      // When image is loaded, add it to the PDF
      img.onload = () => {
        // Calculate aspect ratio to maintain proportions
        const imgWidth = 30;
        const imgHeight = (img.height / img.width) * imgWidth;

        // Center the image more effectively
        const logoX = pageWidth / 2 - imgWidth / 2;
        doc.addImage(logoUgul, "PNG", logoX, 10, imgWidth, imgHeight);
      };

      // If logo doesn't load for any reason, add a placeholder (fallback)
      setTimeout(() => {
        if (!doc.getImageProperties(logoUgul)) {
          doc.setDrawColor(41, 128, 185);
          doc.setFillColor(41, 128, 185);
          doc.roundedRect(pageWidth / 2 - 15, 10, 30, logoHeight, 2, 2, "F");
          doc.setTextColor(255);
          doc.setFontSize(12);
          doc.text("LOGO", pageWidth / 2, 22, { align: "center" });
        }
      }, 500);

      // Header text - centered
      doc.setTextColor(0);
      doc.setFontSize(18);
      doc.setFont("helvetica", "bold");
      doc.text("THE UGUL-UGUL KEPURUN", pageWidth / 2, 38, { align: "center" });

      doc.setFontSize(12);
      doc.setFont("helvetica", "normal");
      doc.text(
        "Jl. Wisata Kepurun No. 123, Kepurun, Indonesia",
        pageWidth / 2,
        46,
        { align: "center" }
      );
      doc.text(
        "Email: info@ugulugul.com | Telp: (021) 1234-5678",
        pageWidth / 2,
        52,
        { align: "center" }
      );

      // Add line separator - centered with appropriate margins
      doc.setDrawColor(0);
      doc.setLineWidth(0.5);
      doc.line(40, 56, pageWidth - 40, 56);

      // Report title
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");

      // Dynamic title based on date filters
      let reportTitle = "LAPORAN WISATA";
      if (filters.startDate && filters.endDate) {
        const startDate = new Date(filters.startDate).toLocaleDateString(
          "id-ID",
          { day: "numeric", month: "long", year: "numeric" }
        );
        const endDate = new Date(filters.endDate).toLocaleDateString("id-ID", {
          day: "numeric",
          month: "long",
          year: "numeric",
        });
        reportTitle += ` PERIODE ${startDate} - ${endDate}`;
      } else {
        reportTitle += ` ${new Date().toLocaleDateString("id-ID", {
          month: "long",
          year: "numeric",
        })}`;
      }
      doc.text(reportTitle, pageWidth / 2, 66, { align: "center" });

      // Summary information (Key metrics for management)
      doc.setFontSize(11);
      doc.setFont("helvetica", "normal");

      // Calculate key management metrics
      const totalPendapatan = filteredData.reduce(
        (sum, item) => sum + Number(item.totalBayar || 0),
        0
      );
      const totalTiket = filteredData.reduce(
        (sum, item) => sum + Number(item.totalTiketKeseluruhan || 0),
        0
      );
      const jumlahTransaksi = filteredData.length;

      // FIXED: Normalize jenisPesanan to uppercase for consistent comparison
      const reservasiCount = filteredData.filter(
        (item) => item.jenisPesanan.toLowerCase() === "reservasi"
      ).length;
      const loketCount = filteredData.filter(
        (item) => item.jenisPesanan.toLowerCase() === "loket"
      ).length;

      // FIXED: Count by payment status properly
      const lunasCount = filteredData.filter(
        (item) =>
          item.statusPembayaran === "Lunas" ||
          item.statusPembayaran === "lunas" ||
          item.statusPembayaran === "selesai" ||
          item.statusPembayaran === "Selesai"
      ).length;

      const belumLunasCount = filteredData.filter(
        (item) =>
          item.statusPembayaran === "Belum Lunas" ||
          item.statusPembayaran === "belum lunas" ||
          item.statusPembayaran === "Tidak Diketahui" ||
          item.statusPembayaran === "tidak diketahui" ||
          item.statusPembayaran === "pending" ||
          item.statusPembayaran === "Pending"
      ).length;

      // Display summary metrics - centered better in the document
      const summaryYPos = 76;
      const colWidth = pageWidth / 3;

      // Column 1 - Financial metrics - shifted to be more centered
      doc.setFont("helvetica", "bold");
      doc.text("Ringkasan Keuangan:", 40, summaryYPos);
      doc.setFont("helvetica", "normal");
      doc.text(
        `Total Pendapatan: ${formatRupiah(totalPendapatan)}`,
        40,
        summaryYPos + 6
      );
      doc.text(
        `Rata-rata per Transaksi: ${formatRupiah(
          totalPendapatan / (jumlahTransaksi || 1)
        )}`,
        40,
        summaryYPos + 12
      );

      // Column 2 - Transaction metrics
      doc.setFont("helvetica", "bold");
      doc.text("Ringkasan Transaksi:", pageWidth / 2 - 25, summaryYPos);
      doc.setFont("helvetica", "normal");
      doc.text(
        `Jumlah Transaksi: ${jumlahTransaksi}`,
        pageWidth / 2 - 25,
        summaryYPos + 6
      );

      // FIXED: Calculate percentages correctly
      const reservasiPercentage =
        jumlahTransaksi > 0
          ? Math.round((reservasiCount / jumlahTransaksi) * 100)
          : 0;
      const loketPercentage =
        jumlahTransaksi > 0
          ? Math.round((loketCount / jumlahTransaksi) * 100)
          : 0;

      doc.text(
        `Reservasi: ${reservasiCount} (${reservasiPercentage}%)`,
        pageWidth / 2 - 25,
        summaryYPos + 12
      );
      doc.text(
        `Loket: ${loketCount} (${loketPercentage}%)`,
        pageWidth / 2 - 25,
        summaryYPos + 18
      );

      // Column 3 - Ticket & payment metrics
      doc.setFont("helvetica", "bold");
      doc.text("Ringkasan Tiket & Pembayaran:", pageWidth - 100, summaryYPos);
      doc.setFont("helvetica", "normal");
      doc.text(
        `Total Tiket Terjual: ${totalTiket}`,
        pageWidth - 100,
        summaryYPos + 6
      );

      // FIXED: Calculate percentages correctly and display accurate counts
      const lunasPercentage =
        jumlahTransaksi > 0
          ? Math.round((lunasCount / jumlahTransaksi) * 100)
          : 0;
      const belumLunasPercentage =
        jumlahTransaksi > 0
          ? Math.round((belumLunasCount / jumlahTransaksi) * 100)
          : 0;

      doc.text(
        `Lunas: ${lunasCount} (${lunasPercentage}%)`,
        pageWidth - 100,
        summaryYPos + 12
      );
      doc.text(
        `Belum Lunas: ${belumLunasCount} (${belumLunasPercentage}%)`,
        pageWidth - 100,
        summaryYPos + 18
      );

      // Filter information - centered better
      let filterText = "Filter yang diterapkan: ";
      const appliedFilters = [];
      if (filters.startDate && filters.endDate) {
        const startDate = new Date(filters.startDate).toLocaleDateString(
          "id-ID",
          { day: "numeric", month: "long", year: "numeric" }
        );
        const endDate = new Date(filters.endDate).toLocaleDateString("id-ID", {
          day: "numeric",
          month: "long",
          year: "numeric",
        });
        appliedFilters.push(`Periode: ${startDate} - ${endDate}`);
      }
      if (filters.jenisWisata !== "Semua")
        appliedFilters.push(`Jenis Wisata: ${filters.jenisWisata}`);
      if (filters.jenisPesanan !== "Semua")
        appliedFilters.push(`Jenis Pesanan: ${filters.jenisPesanan}`);
      if (filters.statusPembayaran !== "Semua")
        appliedFilters.push(`Status Pembayaran: ${filters.statusPembayaran}`);
      if (filters.metodePembayaran !== "Semua")
        appliedFilters.push(`Metode Pembayaran: ${filters.metodePembayaran}`);

      if (appliedFilters.length > 0) {
        filterText += appliedFilters.join(", ");
        // Center the filter text
        doc.text(filterText, pageWidth / 2, summaryYPos + 30, {
          align: "center",
        });
      }

      // Comprehensive management table with all important metrics
      // We'll create a more detailed table that's useful for management

      // Define table columns based on what's most important for management
      const columns = [
        "ID",
        "Tanggal Pesan",
        "Tanggal Kunjungan",
        "Pelanggan",
        "Jenis Pesanan",
        "Jenis Wisata",
        "Total Tiket",
        "Pendapatan",
        "Status",
        "Metode", // Tambahkan kolom metode pembayaran
      ];

      // Prepare data specifically formatted for management needs
      const tableData = filteredData.map((item) => [
        item.idPesananWisata,
        formatDate(item.tanggalPesan),
        formatDate(item.tanggalKunjungan),
        item.namaPelanggan,
        item.jenisPesanan,
        item.jenisWisata || "Reguler",
        item.totalTiketKeseluruhan.toString(),
        formatRupiah(item.totalBayar),
        item.statusPembayaran,
        item.metodePembayaran, // Tambahkan metode pembayaran
      ]);

      // Helper function to format dates consistently
      function formatDate(dateString) {
        if (!dateString) return "-";
        const date = new Date(dateString);
        return date.toLocaleDateString("id-ID", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        });
      }

      // FIXED: Center the table better and adjust margins
      autoTable(doc, {
        head: [columns],
        body: tableData,
        startY: summaryYPos + 40, // Start below the summary section
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: {
          fillColor: [41, 128, 185],
          textColor: 255,
          fontStyle: "bold",
          halign: "center",
        },
        alternateRowStyles: { fillColor: [240, 240, 240] },
        // Adjusted column widths for better balance
        columnStyles: {
          0: { cellWidth: 18 }, // ID
          1: { cellWidth: 22 }, // Tanggal Pesan
          2: { cellWidth: 22 }, // Tanggal Kunjungan
          3: { cellWidth: 28 }, // Pelanggan
          4: { cellWidth: 18 }, // Jenis Pesanan
          5: { cellWidth: 18 }, // Jenis Wisata
          6: { cellWidth: 18, halign: "center" }, // Total Tiket
          7: { cellWidth: 28, halign: "right" }, // Pendapatan
          8: { cellWidth: 18, halign: "center" }, // Status
          9: { cellWidth: 18, halign: "center" }, // Metode
        },
        // Improved table centering with better margins
        margin: { left: 40, right: 40 },
      });

      // Add charts and visual data for management (if space allows)
      // First, check if there's enough space on the first page
      let currentY = doc.lastAutoTable.finalY + 15;

      // If not enough space for charts, add a new page
      if (currentY > pageHeight - 80) {
        doc.addPage();
        currentY = 20;
      }

      // Add a title for the analytics section - centered
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("Analisis Performa", pageWidth / 2, currentY, {
        align: "center",
      });
      currentY += 10;

      // Create a simple visual table for performance analysis
      // Summarize data by day/date if we have date ranges
      if (filters.startDate && filters.endDate) {
        // Group data by dates
        const dateData = {};
        filteredData.forEach((item) => {
          const date = item.tanggalKunjungan
            ? formatDate(item.tanggalKunjungan)
            : "Tanggal tidak tersedia";
          if (!dateData[date]) {
            dateData[date] = {
              count: 0,
              revenue: 0,
              tickets: 0,
            };
          }
          dateData[date].count++;
          dateData[date].revenue += Number(item.totalBayar || 0);
          dateData[date].tickets += Number(item.totalTiketKeseluruhan || 0);
        });

        // Convert to table data
        const analyticHeaders = [
          [
            "Tanggal Kunjungan",
            "Jumlah Transaksi",
            "Tiket Terjual",
            "Pendapatan",
            "Rata-Rata per Transaksi",
          ],
        ];
        const analyticRows = Object.entries(dateData).map(([date, data]) => [
          date,
          data.count.toString(),
          data.tickets.toString(),
          formatRupiah(data.revenue),
          formatRupiah(data.revenue / data.count),
        ]);

        // Add the table - better centered
        autoTable(doc, {
          head: analyticHeaders,
          body: analyticRows,
          startY: currentY,
          styles: { fontSize: 8, cellPadding: 3 },
          headStyles: { fillColor: [70, 130, 180], fontStyle: "bold" },
          columnStyles: {
            0: { cellWidth: 30 },
            1: { cellWidth: 30, halign: "center" },
            2: { cellWidth: 30, halign: "center" },
            3: { cellWidth: 30, halign: "right" },
            4: { cellWidth: 35, halign: "right" },
          },
          // Better centered table
          margin: { left: 40, right: 40 },
        });

        currentY = doc.lastAutoTable.finalY + 15;
      }

      // FIXED: Normalize jenisPesanan keys to ensure consistent data collection
      // Now do analysis by type of reservation with proper capitalization
      const jenisPesananData = {};

      // Only process data that actually exists in the filtered data
      filteredData.forEach((item) => {
        const type = item.jenisPesanan || "Tidak Diketahui";
        // Normalize the type key to title case
        const typeKey =
          type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();

        if (!jenisPesananData[typeKey]) {
          jenisPesananData[typeKey] = { count: 0, revenue: 0, tickets: 0 };
        }
        jenisPesananData[typeKey].count++;
        jenisPesananData[typeKey].revenue += Number(item.totalBayar || 0);
        jenisPesananData[typeKey].tickets += Number(
          item.totalTiketKeseluruhan || 0
        );
      });

      // Convert to table data - only include rows that have data
      const typeHeaders = [
        [
          "Jenis Pesanan",
          "Jumlah Transaksi",
          "Tiket Terjual",
          "Pendapatan",
          "Rata-Rata per Transaksi",
        ],
      ];
      const typeRows = Object.entries(jenisPesananData)
        .filter(([_, data]) => data.count > 0) // Only include types with actual data
        .map(([type, data]) => [
          type,
          data.count.toString(),
          data.tickets.toString(),
          formatRupiah(data.revenue),
          formatRupiah(data.revenue / data.count),
        ]);

      // Add this table next to or below the date analysis
      if (currentY + 80 > pageHeight) {
        doc.addPage();
        currentY = 20;
      }

      // Title for this section - centered
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("Analisis berdasarkan Jenis Pesanan", pageWidth / 2, currentY, {
        align: "center",
      });
      currentY += 8;

      // FIXED: Only render the table if we have data
      if (typeRows.length > 0) {
        autoTable(doc, {
          head: typeHeaders,
          body: typeRows,
          startY: currentY,
          styles: { fontSize: 8, cellPadding: 3 },
          headStyles: { fillColor: [70, 130, 180], fontStyle: "bold" },
          columnStyles: {
            0: { cellWidth: 30 },
            1: { cellWidth: 30, halign: "center" },
            2: { cellWidth: 30, halign: "center" },
            3: { cellWidth: 30, halign: "right" },
            4: { cellWidth: 35, halign: "right" },
          },
          // Center the table
          margin: { left: 40, right: 40 },
        });
      } else {
        // If no data, show a message - centered
        doc.setFontSize(10);
        doc.setFont("helvetica", "italic");
        doc.text(
          "Tidak ada data untuk ditampilkan",
          pageWidth / 2,
          currentY + 10,
          { align: "center" }
        );
      }

      // Add footer on all pages
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(100);
        doc.text(
          `Dicetak pada: ${new Date().toLocaleString(
            "id-ID"
          )} | Halaman ${i} dari ${pageCount}`,
          pageWidth - 15,
          pageHeight - 10,
          { align: "right" }
        );
      }

      // Save the PDF
      doc.save(
        `Laporan_Wisata_Manajemen_${new Date().toISOString().split("T")[0]}.pdf`
      );
    } catch (error) {
      console.error("Error generating PDF:", error);
      alert("Terjadi kesalahan saat membuat PDF. Silakan coba lagi.");
    } finally {
      setLoading(false);
      setShowExport(false);
    }
  };

  // Render loading state
  if (loading) {
    return (
      <div className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            <p className="mt-4 text-gray-600">Sedang memuat data...</p>
          </div>
        </div>
      </div>
    );
  }

  // Render error state
  if (error) {
    return (
      <div className="flex h-screen">
        <Sidebar />
        <div className="flex-1 p-6">
          <div className="bg-red-50 p-4 rounded-md border border-red-300">
            <h3 className="text-red-800 font-medium">Error</h3>
            <p className="text-red-600">Error: {error.message}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-100">
      {/* Sidebar - fixed, not scrollable */}
      <div className="h-screen">
        <Sidebar />
      </div>

      {/* Main content - scrollable */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-6">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">
            Laporan Wisata
          </h1>

          <div className="flex justify-end gap-4 mb-4">
            <button
              onClick={() => setShowFilter(true)}
              className="flex items-center space-x-2 border border-gray-400 px-4 py-2 rounded-lg text-gray-700 hover:text-black hover:border-black"
            >
              <FiFilter className="text-lg" />
              <span className="font-medium">Filters</span>
            </button>
            <button
              onClick={() => setShowExport(true)}
              className="flex items-center space-x-2 border border-gray-400 px-4 py-2 rounded-lg text-gray-700 hover:text-black hover:border-black"
            >
              <HiOutlineCloudDownload className="text-lg" />
              <span className="font-medium">Export</span>
            </button>
          </div>

          <div className="bg-white shadow-md rounded-lg overflow-hidden">
            <table className="w-full border-collapse">
              <thead className="bg-white border-b text-gray-700">
                <tr>
                  <th className="p-2 font-normal text-sm">Pesanan</th>
                  <th className="p-2 font-normal text-sm">Nama Pelanggan</th>
                  <th className="p-2 font-normal text-sm">Jenis Pesanan</th>
                  <th className="p-2 font-normal text-sm">Tanggal Pesan</th>
                  <th className="p-2 font-normal text-sm">Tanggal Kunjungan</th>
                  <th className="p-2 font-normal text-sm">Total Tiket</th>
                  <th className="p-2 font-normal text-sm">Total Pembayaran</th>
                  <th className="p-2 font-normal text-sm">Status Pembayaran</th>
                  <th className="p-2 font-normal text-sm">Metode Pembayaran</th>
                  {filters.jenisPesanan === "Loket" && (
                    <th className="p-2 font-normal text-sm">Nama Petugas</th>
                  )}
                  <th className="p-2 font-normal text-sm">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.map((item) => (
                  <tr
                    key={item.idPesananWisata}
                    className="border-b hover:bg-gray-50"
                  >
                    <td className="p-2 text-center text-sm">
                      {item.idPesananWisata}
                    </td>
                    <td className="p-2 text-center text-sm">
                      {item.namaPelanggan}
                    </td>
                    <td className="p-2 text-center text-sm">
                      {item.jenisPesanan}
                    </td>
                    <td className="p-2 text-center text-sm">
                      {item.tanggalPesan}
                    </td>
                    <td className="p-2 text-center text-sm">
                      {item.tanggalKunjungan}
                    </td>
                    <td className="p-2 text-center text-sm">
                      {item.totalTiketKeseluruhan}
                    </td>
                    <td className="p-2 text-center text-sm">
                      {formatRupiah(item.totalBayar)}
                    </td>
                    <td className="p-2 text-center text-sm">
                      <span
                        className={`px-2 py-1 rounded-full text-xs border ${getStatusColor(
                          item.statusPembayaran
                        )}`}
                      >
                        {item.statusPembayaran}
                      </span>
                    </td>
                    <td className="p-2 text-center text-sm">
                      {item.metodePembayaran}
                    </td>
                    {filters.jenisPesanan === "Loket" && (
                      <td className="p-2 text-center text-sm">
                        {item.namaPetugas}
                      </td>
                    )}
                    <td className="p-2 text-center text-sm">
                      <div className="flex justify-center">
                        <Link
                          to={`/admin/laporanwisata/viewlaporan/${item.idPesananWisata}`}
                          className="bg-blue-500 text-white px-4 py-2 rounded text-sm hover:bg-blue-600 transition-colors"
                        >
                          View
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredData.length === 0 && (
                  <tr>
                    <td
                      colSpan={filters.jenisPesanan === "Loket" ? 11 : 10}
                      className="text-center py-4 text-gray-500"
                    >
                      Tidak ada data yang sesuai dengan filter yang dipilih
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* FILTER MODAL */}
          {showFilter && (
            <div className="fixed inset-0 flex justify-center items-center bg-black bg-opacity-50 z-50">
              <div className="bg-white p-6 rounded-lg shadow-lg w-[500px]">
                <h2 className="text-xl font-bold mb-4">
                  Pilih Filter yang sesuai
                </h2>

                {/* FILTER FORM */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Periode Mulai</label>
                    <div className="relative flex items-center border p-2 rounded">
                      <FaCalendarAlt className="text-gray-500 mr-2" />
                      <input
                        type="date"
                        name="startDate"
                        value={filters.startDate}
                        onChange={handleFilterChange}
                        className="w-full outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium">Periode Akhir</label>
                    <div className="relative flex items-center border p-2 rounded">
                      <FaCalendarAlt className="text-gray-500 mr-2" />
                      <input
                        type="date"
                        name="endDate"
                        value={filters.endDate}
                        onChange={handleFilterChange}
                        className="w-full outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium">Jenis Wisata</label>
                    <div className="relative flex items-center border p-2 rounded">
                      <select
                        name="jenisWisata"
                        value={filters.jenisWisata}
                        onChange={handleFilterChange}
                        className="w-full outline-none appearance-none bg-transparent"
                      >
                        <option>Semua</option>
                        <option>Reguler</option>
                        <option>Paket</option>
                      </select>
                      <IoMdArrowDropdown className="absolute right-2 text-gray-500" />
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium">Jenis Pesanan</label>
                    <div className="relative flex items-center border p-2 rounded">
                      <select
                        name="jenisPesanan"
                        value={filters.jenisPesanan}
                        onChange={handleFilterChange}
                        className="w-full outline-none appearance-none bg-transparent"
                      >
                        <option>Semua</option>
                        <option>Reservasi</option>
                        <option>Loket</option>
                      </select>
                      <IoMdArrowDropdown className="absolute right-2 text-gray-500" />
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium">
                      Metode Pembayaran
                    </label>
                    <div className="relative flex items-center border p-2 rounded">
                      <select
                        name="metodePembayaran"
                        value={filters.metodePembayaran}
                        onChange={handleFilterChange}
                        className="w-full outline-none appearance-none bg-transparent"
                      >
                        <option>Semua</option>
                        <option>Cash</option>
                        <option>QRIS</option>
                      
                      </select>
                      <IoMdArrowDropdown className="absolute right-2 text-gray-500" />
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium">
                      Status Pembayaran
                    </label>
                    <div className="relative flex items-center border p-2 rounded">
                      <select
                        name="statusPembayaran"
                        value={filters.statusPembayaran}
                        onChange={handleFilterChange}
                        className="w-full outline-none appearance-none bg-transparent"
                      >
                        <option>Semua</option>
                        <option>selesai</option>
                        <option>pending</option>
                         <option>dibatalkan</option>
                      </select>
                      <IoMdArrowDropdown className="absolute right-2 text-gray-500" />
                    </div>
                  </div>
                </div>

                {/* BUTTONS */}
                <div className="flex justify-between mt-6">
                  <button
                    className="bg-red-500 text-white text-sm font-semibold px-4 py-1 rounded-md"
                    onClick={() => {
                      resetFilters();
                      setShowFilter(false);
                    }}
                  >
                    BATAL
                  </button>
                  <button
                    className="bg-green-500 text-white text-sm font-semibold px-2 py-3 rounded-md"
                    onClick={() => {
                      applyFilters();
                      setShowFilter(false);
                    }}
                  >
                    TERAPKAN
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* MODAL EXPORT */}
          {showExport && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
              <div className="bg-white p-6 rounded-lg shadow-lg w-96 text-center">
                <h2 className="text-xl font-bold mb-6">Pilih Export Laporan</h2>
                <p className="text-gray-600 mb-6">
                  Export PDF akan menghasilkan laporan lengkap dengan detail
                  pesanan untuk Manager.
                </p>
                <div className="flex justify-around">
                  <button
                    className="bg-gray-300 hover:bg-gray-400 text-gray-800 px-6 py-2 rounded-lg transition-colors"
                    onClick={() => setShowExport(false)}
                  >
                    BATAL
                  </button>
                  <button
                    className="bg-red-500 hover:bg-red-600 text-white px-6 py-2 rounded-lg transition-colors flex items-center"
                    onClick={exportToPDF}
                  >
                    <span>PDF</span>
                  </button>
                  <button
                    className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg transition-colors flex items-center"
                    onClick={exportToExcel}
                  >
                    <span>EXCEL</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LaporanWisata;