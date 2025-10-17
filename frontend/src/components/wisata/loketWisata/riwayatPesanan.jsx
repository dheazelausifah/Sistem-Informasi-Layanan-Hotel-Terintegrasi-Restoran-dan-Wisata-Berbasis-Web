import React, { useState, useEffect, useRef } from "react";
import Sidebar from "../sidebar/sidebarLoket";
import { Bell, User2 } from "lucide-react";
import { FiFilter } from "react-icons/fi";
import { HiOutlineCloudDownload } from "react-icons/hi";
import { IoMdArrowDropdown } from "react-icons/io";
import { FaCalendarAlt } from "react-icons/fa";
import axios from "axios";
import logoUgul from "../../../assets/img/logo_ugul.png";
import { Link, useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// Fungsi format Rupiah
const formatRupiah = (value) =>
  `Rp ${Number(value)
    .toFixed(0)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

const RiwayatPesanan = () => {
  const [data, setData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [showFilter, setShowFilter] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [wisataList, setWisataList] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [previousCount, setPreviousCount] = useState(0);
  const navigate = useNavigate();
  const notificationSound = useRef(null);

  // Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  const [filters, setFilters] = useState({
    selectedDate: new Date().toISOString().split("T")[0], // Default to today
    namaWisata: "Semua",
    jenisPesanan: "Semua",
    statusPembayaran: "Semua",
  });

  // 3. Tambahkan useEffect untuk memperbarui tanggal secara otomatis
  useEffect(() => {
    // Fungsi untuk memperbarui tanggal ke hari ini
    const updateToToday = () => {
      const today = new Date().toISOString().split("T")[0];

      // Hanya update jika tanggal sudah berbeda
      if (filters.selectedDate !== today) {
        setFilters((prev) => ({
          ...prev,
          selectedDate: today,
        }));
      }
    };

    // Jalankan updateToToday saat komponen dimuat
    updateToToday();

    // Set interval untuk memeriksa perubahan tanggal setiap menit
    const intervalId = setInterval(() => {
      updateToToday();
    }, 60000); // Cek setiap menit

    // Cleanup interval saat komponen unmount
    return () => clearInterval(intervalId);
  }, []); // Empty dependency array agar effect hanya berjalan sekali saat mount

  // Fetch notification count on component mount and set up polling
  useEffect(() => {
    fetchNotificationCount();

    // Set up polling for notification updates
    const interval = setInterval(() => {
      fetchNotificationCount();
    }, 15000); // Check every 15 seconds

    return () => clearInterval(interval);
  }, []);

  // Watch for changes in notification count to play sound
  useEffect(() => {
    // Only play sound if this isn't the first load and count has increased
    if (previousCount > 0 && notificationCount > previousCount) {
      playNotificationSound();
    }

    // Update previous count for next comparison
    setPreviousCount(notificationCount);
  }, [notificationCount]);

  useEffect(() => {
    fetchData();
    fetchWisataList();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [data, filters]);

  const fetchNotificationCount = async () => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/notifikasiwisata`
      );
      const savedValidatedItems = JSON.parse(
        sessionStorage.getItem("validatedWisataItems") || "[]"
      );

      // Filter out already validated items
      const filteredNotifications = response.data.filter(
        (item) => !savedValidatedItems.includes(item.idPesananWisata)
      );

      setNotificationCount(filteredNotifications.length);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  };

  const playNotificationSound = () => {
    if (notificationSound.current) {
      // Reset the audio position to the beginning
      notificationSound.current.currentTime = 0;

      // Play the notification sound
      notificationSound.current.play().catch((e) => {
        console.error("Error playing notification sound:", e);
      });
    }
  };

  const fetchWisataList = async () => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/allWisata`
      );
      setWisataList(response.data);
    } catch (error) {
      console.error("Error fetching wisata list:", error);
    }
  };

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
      const wisataResponse = await axios.get(
        `${process.env.REACT_APP_API_URL}/allWisata`
      );

      const pembayaranData = pembayaranResponse.data?.data ?? [];
      const wisataData = wisataResponse.data || [];

      // Create mappings for easier lookups
      const pembayaranMap = {};
      pembayaranData.forEach((pembayaran) => {
        if (pembayaran.idPesananWisata) {
          pembayaranMap[pembayaran.idPesananWisata] =
            pembayaran.statusPembayaran || "Tidak Diketahui";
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

      // Create wisata name mapping for each detail
      const wisataMap = {};
      wisataData.forEach((wisata) => {
        wisataMap[wisata.idWisata] = wisata.namaWisata;
      });

      // Process data: CREATE SEPARATE ROW FOR EACH WISATA IN EACH TRANSACTION
      const expandedData = [];
      
      pesananResponse.data.forEach((pesanan) => {
        const idPesanan = pesanan.idPesananWisata;
        const baseData = {
          idPesananWisata: pesanan.idPesananWisata,
          tanggalPesan: pesanan.tanggalPesan,
          tanggalKunjungan: pesanan.tanggalKunjungan,
          jenisPesanan: pesanan.jenisPesanan,
          idPelanggan: pesanan.idPelanggan,
          idPetugas: pesanan.idPetugas,
          namaPelanggan: pelangganMap[pesanan.idPelanggan] || "Tidak Diketahui",
          namaPetugas:
            pesanan.jenisPesanan === "Reservasi"
              ? "Tidak Ada"
              : petugasMap[pesanan.idPetugas] || "Tidak Diketahui",
          statusPembayaran: pembayaranMap[idPesanan] || "Tidak Diketahui",
          originalPesanan: pesanan
        };

        // Check if detailPesanan exists and is not empty
        if (pesanan.detailPesanan && pesanan.detailPesanan.length > 0) {
          // Create separate row for each wisata in the transaction
          pesanan.detailPesanan.forEach((detail) => {
            const wisataName = wisataMap[detail.idWisata] || "Wisata Tidak Diketahui";
            
            expandedData.push({
              ...baseData,
              namaWisata: wisataName,
              idWisata: detail.idWisata,
              jumlahTiket: detail.jumlahTiket || 0,
              hargaPertiket: detail.hargaPertiket || 0,
              // Add unique identifier for each row (pesanan + wisata)
              uniqueId: `${pesanan.idPesananWisata}-${detail.idWisata}`
            });
          });
        } else {
          // If no detail pesanan, create one row with "Tidak Ada Wisata"
          expandedData.push({
            ...baseData,
            namaWisata: "Tidak Ada Wisata",
            idWisata: null,
            jumlahTiket: 0,
            hargaPertiket: 0,
            uniqueId: `${pesanan.idPesananWisata}-no-wisata`
          });
        }
      });

      setData(expandedData);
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

    // Apply date filter
    if (filters.selectedDate) {
      result = result.filter(
        (item) => item.tanggalPesan === filters.selectedDate
      );
    }

    // Filter by Nama Wisata
    if (filters.namaWisata !== "Semua") {
      result = result.filter((item) => item.namaWisata === filters.namaWisata);
    }

    // Filter by Jenis Pesanan
    if (filters.jenisPesanan !== "Semua") {
      result = result.filter((item) => {
        return (
          item.jenisPesanan.toLowerCase() === filters.jenisPesanan.toLowerCase()
        );
      });
    }

    // Filter by Status Pembayaran
    if (filters.statusPembayaran !== "Semua") {
      result = result.filter(
        (item) => item.statusPembayaran === filters.statusPembayaran
      );
    }

    setFilteredData(result);
  };

  const resetFilters = () => {
    setFilters({
      selectedDate: new Date().toISOString().split("T")[0], // Reset to today
      namaWisata: "Semua",
      jenisPesanan: "Semua",
      statusPembayaran: "Semua",
    });
  };

  const toggleNotifications = () => {
    setShowNotifications(!showNotifications);
    navigate("/loket/notifikasiwisata");
  };

  const formatDate = (date) => {
    const options = {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    };
    return new Date(date).toLocaleDateString("id-ID", options);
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
      "Nama Wisata": item.namaWisata,
      "Jenis Pesanan": item.jenisPesanan,
      "Tanggal Pesan": item.tanggalPesan,
      "Tanggal Kunjungan": item.tanggalKunjungan,
      "Total Tiket": item.jumlahTiket,
      "Total Pembayaran": formatRupiah(item.hargaPertiket),
      "Status Pembayaran": item.statusPembayaran,
      "Nama Petugas": item.namaPetugas || "Tidak Ada",
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Riwayat Pesanan");

    XLSX.writeFile(workbook, `Riwayat_Pesanan_${filters.selectedDate}.xlsx`);

    setShowExport(false);
  };

  // Enhanced PDF Export Function with Letterhead using imported logo
const exportToPDF = async () => {
  if (filteredData.length === 0) {
    alert("Tidak ada data untuk di-export");
    return;
  }

  // Show loading indicator
  setLoading(true);

  try {
    // Initialize payment method totals
    const paymentMethodTotals = {
      Cash: 0,
      QRIS: 0,
      TransferBank: 0,
      Lainnya: 0,
    };

    // Track wisata sales by name - PERBAIKAN: Pastikan semua wisata masuk
    const wisataSales = {};

    // DEBUG: Log filtered data untuk memastikan ada data
    console.log("Filtered Data:", filteredData);
    console.log("Total filtered items:", filteredData.length);

    // PERBAIKAN: Process filtered data dengan lebih detail dan teliti
    filteredData.forEach((item, index) => {
      const wisataName = item.namaWisata;
      const ticketCount = item.jumlahTiket || 0;

      // Calculate revenue for this wisata
      const revenue =
        typeof item.hargaPertiket === "string"
          ? parseFloat(item.hargaPertiket.replace(/[^\d.]/g, ""))
          : parseFloat(item.hargaPertiket) || 0;

      // DEBUG: Log setiap item
      console.log(`Item ${index + 1}:`, {
        wisataName,
        ticketCount,
        revenue,
        originalData: item
      });

      // PERBAIKAN: Pastikan wisata name tidak kosong, undefined, atau nilai default
      if (wisataName && 
          wisataName.trim() !== "" && 
          wisataName !== "Tidak Ada Wisata" && 
          wisataName !== null && 
          wisataName !== undefined) {
        
        // Normalize wisata name untuk menghindari duplikasi dengan spacing/case issues
        const normalizedName = wisataName.trim();
        
        // Initialize or update wisata sales data
        if (!wisataSales[normalizedName]) {
          wisataSales[normalizedName] = {
            name: normalizedName,
            tickets: 0,
            revenue: 0,
          };
        }

        wisataSales[normalizedName].tickets += ticketCount;
        wisataSales[normalizedName].revenue += revenue;
        
        console.log(`Updated wisata: ${normalizedName}`, wisataSales[normalizedName]);
      } else {
        console.warn(`Skipping invalid wisata name: "${wisataName}" for item:`, item);
      }
    });

    // DEBUG: Log wisata sales object
    console.log("Final Wisata Sales Object:", wisataSales);
    console.log("Number of unique wisata:", Object.keys(wisataSales).length);

    // Convert wisata sales to array for sorting - PERBAIKAN: Pastikan semua data masuk
    const wisataSalesArray = Object.values(wisataSales)
      .filter(item => item.tickets > 0) // Only include wisata with actual ticket sales
      .sort((a, b) => b.tickets - a.tickets);

    // DEBUG: Log final array
    console.log("Final Wisata Sales Array:", wisataSalesArray);
    console.log("Final array length:", wisataSalesArray.length);

    // VALIDASI: Pastikan ada wisata untuk ditampilkan
    if (wisataSalesArray.length === 0) {
      console.warn("No valid wisata data found!");
      alert("Tidak ada data wisata yang valid untuk ditampilkan dalam PDF");
      return;
    }

    // Get unique pesanan IDs for payment details
    const uniquePesananIds = [...new Set(filteredData.map(item => item.idPesananWisata))];
    
    // Fetch detailed payment data for each unique order
    const paymentDetailsPromises = uniquePesananIds.map((idPesanan) =>
      axios.get(
        `${process.env.REACT_APP_API_URL}/pembayaran/wisata/${idPesanan}`
      )
    );

    const paymentResponses = await Promise.all(paymentDetailsPromises);

    // Process payment data
    const paymentMap = {};
    paymentResponses.forEach((response, index) => {
      const idPesanan = uniquePesananIds[index];
      const pembayaranData = response.data?.data;
      
      if (pembayaranData && pembayaranData.detailPembayaran) {
        paymentMap[idPesanan] = pembayaranData.detailPembayaran.map(detail => 
          detail.metodePembayaran || "Lainnya"
        );
      } else {
        paymentMap[idPesanan] = ["Cash"];
      }
    });

    // Calculate payment totals based on filtered wisata data
    filteredData.forEach((item) => {
      const hargaPertiket = typeof item.hargaPertiket === "string"
        ? parseFloat(item.hargaPertiket.replace(/[^\d.]/g, ""))
        : parseFloat(item.hargaPertiket) || 0;

      const methods = paymentMap[item.idPesananWisata] || ["Cash"];
      const amountPerMethod = hargaPertiket / methods.length;

      methods.forEach(method => {
        if (method === "Cash") {
          paymentMethodTotals.Cash += amountPerMethod;
        } else if (method === "QRIS") {
          paymentMethodTotals.QRIS += amountPerMethod;
        } else if (method === "TransferBank") {
          paymentMethodTotals.TransferBank += amountPerMethod;
        } else {
          paymentMethodTotals.Lainnya += amountPerMethod;
        }
      });
    });

    // Calculate total revenue from filtered data
    const totalRevenue = filteredData.reduce((sum, item) => {
      const numericValue =
        typeof item.hargaPertiket === "string"
          ? parseFloat(item.hargaPertiket.replace(/[^\d.]/g, ""))
          : parseFloat(item.hargaPertiket);
      return sum + (isNaN(numericValue) ? 0 : numericValue);
    }, 0);

    // Calculate total tickets sold from filtered data
    const totalTickets = filteredData.reduce(
      (sum, item) => sum + (item.jumlahTiket || 0),
      0
    );

    // Now generate the PDF with the payment method data
    const doc = new jsPDF("landscape");
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const centerX = pageWidth / 2;

    // Count total orders (unique pesanan count)
    const totalOrders = uniquePesananIds.length;

    const addLogoAndContent = () => {
      // ===== MODERN HEADER SECTION =====
      // Clean gradient header background
      doc.setFillColor(41, 128, 185); // Primary blue
      doc.rect(0, 0, pageWidth, 40, "F");

      // Add subtle gradient effect with lighter top
      doc.setFillColor(52, 152, 219, 0.5); // Lighter blue with transparency
      doc.rect(0, 0, pageWidth / 2, 8, "F");

      try {
        // Logo with white circular background
        doc.setFillColor(255, 255, 255);
        doc.circle(30, 20, 15, "F");
        doc.addImage(logoUgul, "PNG", 17, 7, 26, 26);
      } catch (error) {
        console.error("Error adding logo to PDF:", error);
        // Fallback if logo fails
        doc.setFillColor(255, 255, 255);
        doc.circle(30, 20, 15, "F");
        doc.setTextColor(41, 128, 185);
        doc.setFontSize(15);
        doc.setFont("helvetica", "bold");
        doc.text("TUK", 30, 24, { align: "center" });
      }

      // Header text in white
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(22);
      doc.setFont("helvetica", "bold");
      doc.text("THE UGUL UGUL KEPURUN", centerX, 18, { align: "center" });

      doc.setFontSize(11);
      doc.setFont("helvetica", "normal");
      doc.text(
        "Jl. Pasar Butuh Baturan, Kepurun, Manisrenggo, Klaten, Jawa Tengah 55583",
        centerX,
        28,
        { align: "center" }
      );
      doc.text(
        "Telp: (0272) 123456 | Email: info@ugulugulkepurun.com",
        centerX,
        35,
        { align: "center" }
      );

      // ===== REPORT TITLE SECTION =====
      // Modern title banner
      doc.setFillColor(236, 240, 241); // Light gray background
      doc.rect(0, 45, pageWidth, 20, "F");

      // Add accent bar
      doc.setFillColor(41, 128, 185);
      doc.rect(0, 45, 8, 20, "F");

      doc.setTextColor(70, 70, 70);
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("LAPORAN RIWAYAT WISATA", 20, 57);

      doc.setFontSize(12);
      doc.setFont("helvetica", "italic");
      doc.text(
        `Tanggal: ${formatDisplayDate(filters.selectedDate)}`,
        pageWidth - 20,
        57,
        { align: "right" }
      );

      // Add filter info if specific wisata is filtered
      if (filters.namaWisata !== "Semua") {
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text(
          `Filter Wisata: ${filters.namaWisata}`,
          pageWidth - 20,
          50,
          { align: "right" }
        );
      }

      // ===== SUMMARY CARDS SECTION =====
      // Layout for three cards in a row
      const cardY = 75;
      const cardHeight = 45;
      const cardWidth = (pageWidth - 60) / 3; // 3 cards with spacing

      // Card 1: Order Summary
      doc.setFillColor(236, 240, 241); // Light gray background
      doc.roundedRect(20, cardY, cardWidth, cardHeight, 3, 3, "F");

      // Card 1 Header
      doc.setFillColor(41, 128, 185);
      doc.rect(20, cardY, cardWidth, 10, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.text("RINGKASAN PESANAN", 25, cardY + 7);

      // Card 1 Content
      doc.setTextColor(70, 70, 70);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text("Jumlah Pesanan:", 25, cardY + 20);
      doc.text("Total Pendapatan:", 25, cardY + 30);

      doc.setFont("helvetica", "bold");
      doc.text(`${totalOrders} pesanan`, cardWidth - 5, cardY + 20, {
        align: "right",
      });
      doc.text(`${formatRupiah(totalRevenue)}`, cardWidth - 5, cardY + 30, {
        align: "right",
      });

      // Card 2: Cash & QRIS Payments
      const card2X = 30 + cardWidth;
      doc.setFillColor(236, 240, 241); // Light gray background
      doc.roundedRect(card2X, cardY, cardWidth, cardHeight, 3, 3, "F");

      // Card 2 Header
      doc.setFillColor(41, 128, 185);
      doc.rect(card2X, cardY, cardWidth, 10, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.text("PEMBAYARAN TUNAI & QRIS", card2X + 5, cardY + 7);

      // Card 2 Content
      doc.setTextColor(70, 70, 70);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text("Total Cash:", card2X + 5, cardY + 20);
      doc.text("Total QRIS:", card2X + 5, cardY + 30);

      doc.setFont("helvetica", "bold");
      doc.text(
        `${formatRupiah(paymentMethodTotals.Cash)}`,
        card2X + cardWidth - 5,
        cardY + 20,
        { align: "right" }
      );
      doc.text(
        `${formatRupiah(paymentMethodTotals.QRIS)}`,
        card2X + cardWidth - 5,
        cardY + 30,
        { align: "right" }
      );

      // Card 3: Transfer & Other Payments
      const card3X = card2X + cardWidth + 10;
      doc.setFillColor(236, 240, 241); // Light gray background
      doc.roundedRect(card3X, cardY, cardWidth, cardHeight, 3, 3, "F");

      // Card 3 Header
      doc.setFillColor(41, 128, 185);
      doc.rect(card3X, cardY, cardWidth, 10, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.text("TRANSFER & LAINNYA", card3X + 5, cardY + 7);

      // Card 3 Content
      doc.setTextColor(70, 70, 70);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text("Transfer Bank:", card3X + 5, cardY + 20);
      doc.text("Pembayaran Lainnya:", card3X + 5, cardY + 30);

      doc.setFont("helvetica", "bold");
      doc.text(
        `${formatRupiah(paymentMethodTotals["TransferBank"])}`,
        card3X + cardWidth - 5,
        cardY + 20,
        { align: "right" }
      );
      doc.text(
        `${formatRupiah(paymentMethodTotals.Lainnya)}`,
        card3X + cardWidth - 5,
        cardY + 30,
        { align: "right" }
      );

      // ===== IMPROVED WISATA CARDS SECTION =====
      const ticketStatsY = cardY + cardHeight + 15;

      // Modern ticket sales header card
      doc.setFillColor(41, 128, 185);
      doc.roundedRect(20, ticketStatsY, pageWidth - 40, 15, 3, 3, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text(
        `TIKET TERJUAL HARI INI: ${totalTickets} TIKET (${wisataSalesArray.length} WISATA)`,
        centerX,
        ticketStatsY + 10,
        { align: "center" }
      );

      // PERBAIKAN UTAMA: IMPROVED SINGLE ROW LAYOUT dengan validasi ketat
      const startY = ticketStatsY + 25;
      const totalWidth = pageWidth - 40; // Available width (20px margin on each side)
      const totalWisata = wisataSalesArray.length;
      
      console.log(`=== IMPROVED COMPACT LAYOUT ===`);
      console.log(`Total wisata to display: ${totalWisata}`);
      console.log(`Available width: ${totalWidth}px`);
      
      // PERBAIKAN: Validasi untuk memastikan tidak ada NaN atau undefined
      let wisataCardWidth, wisataCardHeight, wisataFontSize, numberFontSize, spacing;
      
      // Minimal spacing between cards
      const minSpacing = 8;
      
      // PERBAIKAN: Validasi totalWisata
      if (!totalWisata || totalWisata <= 0) {
        console.error("Invalid totalWisata:", totalWisata);
        return;
      }
      
      const totalSpacingNeeded = Math.max(0, (totalWisata - 1) * minSpacing);
      const availableWidthForCards = totalWidth - totalSpacingNeeded;
      
      // Calculate maximum card width that fits all cards in one row
      const maxCardWidth = availableWidthForCards / totalWisata;
      
      // PERBAIKAN: Dimensi card yang lebih proporsional dengan validasi ketat
      if (totalWisata <= 3) {
        wisataCardWidth = Math.min(90, maxCardWidth);
        wisataCardHeight = 28;
        wisataFontSize = 9;
        numberFontSize = 14;
        spacing = totalWisata > 1 ? Math.max(minSpacing, (totalWidth - (wisataCardWidth * totalWisata)) / (totalWisata - 1)) : 0;
      } else if (totalWisata <= 6) {
        wisataCardWidth = Math.min(75, maxCardWidth);
        wisataCardHeight = 26;
        wisataFontSize = 5;
        numberFontSize = 12;
        spacing = totalWisata > 1 ? Math.max(minSpacing, (totalWidth - (wisataCardWidth * totalWisata)) / (totalWisata - 1)) : 0;
      } else if (totalWisata <= 9) {
        wisataCardWidth = Math.min(60, maxCardWidth);
        wisataCardHeight = 24;
        wisataFontSize = 5;
        numberFontSize = 11;
        spacing = totalWisata > 1 ? Math.max(minSpacing, (totalWidth - (wisataCardWidth * totalWisata)) / (totalWisata - 1)) : 0;
      } else if (totalWisata <= 12) {
        wisataCardWidth = Math.min(50, maxCardWidth);
        wisataCardHeight = 22;
        wisataFontSize = 6;
        numberFontSize = 10;
        spacing = totalWisata > 1 ? Math.max(minSpacing, (totalWidth - (wisataCardWidth * totalWisata)) / (totalWisata - 1)) : 0;
      } else {
        // For very many wisata (>12), make very compact
        wisataCardWidth = Math.min(40, maxCardWidth);
        wisataCardHeight = 20;
        wisataFontSize = 5;
        numberFontSize = 9;
        spacing = totalWisata > 1 ? Math.max(6, (totalWidth - (wisataCardWidth * totalWisata)) / (totalWisata - 1)) : 0;
      }
      
      // PERBAIKAN: Ensure minimum readable sizes dan pastikan tidak NaN
      wisataCardWidth = Math.max(30, wisataCardWidth || 30);
      wisataCardHeight = Math.max(18, wisataCardHeight || 18);
      wisataFontSize = Math.max(5, wisataFontSize || 5);
      numberFontSize = Math.max(7, numberFontSize || 7);
      spacing = Math.max(0, spacing || 0);
      
      // PERBAIKAN: Validasi akhir untuk memastikan semua nilai valid
      if (isNaN(wisataCardWidth) || isNaN(wisataCardHeight) || isNaN(wisataFontSize) || isNaN(numberFontSize) || isNaN(spacing)) {
        console.error("Invalid card dimensions detected:", {
          wisataCardWidth, wisataCardHeight, wisataFontSize, numberFontSize, spacing
        });
        // Set default safe values
        wisataCardWidth = 60;
        wisataCardHeight = 25;
        wisataFontSize = 7;
        numberFontSize = 10;
        spacing = 10;
      }
      
      console.log(`Final layout dimensions:`, {
        wisataCardWidth, wisataCardHeight, wisataFontSize, numberFontSize, spacing
      });
      
      // Calculate starting X position to center all cards
      const totalWidthNeeded = (wisataCardWidth * totalWisata) + (spacing * Math.max(0, totalWisata - 1));
      let currentX = 20 + Math.max(0, (totalWidth - totalWidthNeeded) / 2);
      const currentY = startY;

      console.log(`Starting position: X=${currentX}, Y=${currentY}`);
      console.log(`Total width needed: ${totalWidthNeeded}px`);

      // PERBAIKAN: Draw ALL wisata cards dengan validasi parameter sebelum roundedRect
      wisataSalesArray.forEach((item, index) => {
        console.log(`Drawing compact wisata card ${index + 1}/${totalWisata}: ${item.name} at (${currentX}, ${currentY})`);

        // PERBAIKAN: Validasi parameter sebelum memanggil roundedRect
        const cardX = Math.max(0, currentX || 0);
        const cardY = Math.max(0, currentY || 0);
        const cardW = Math.max(10, wisataCardWidth || 30);
        const cardH = Math.max(10, wisataCardHeight || 20);
        
        console.log(`Card parameters: X=${cardX}, Y=${cardY}, W=${cardW}, H=${cardH}`);
        
        // Create modern card dengan parameter yang sudah divalidasi
        doc.setFillColor(245, 245, 245);
        doc.roundedRect(cardX, cardY, cardW, cardH, 2, 2, "F");

        // Card border
        doc.setDrawColor(200, 200, 200);
        doc.setLineWidth(0.3);
        doc.roundedRect(cardX, cardY, cardW, cardH, 2, 2, "S");

        // PERBAIKAN: Card header dengan proporsi yang lebih baik
        const headerHeight = Math.max(8, cardH * 0.4);
        doc.setFillColor(52, 152, 219);
        doc.rect(cardX, cardY, cardW, headerHeight, "F");

        // PERBAIKAN: Header text dengan truncation yang lebih pintar
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(wisataFontSize);
        doc.setFont("helvetica", "bold");

        // PERBAIKAN: Smart text truncation berdasarkan lebar card yang lebih akurat
        let displayName = item.name || "Unknown";
        const maxChars = Math.max(5, Math.floor(cardW / (wisataFontSize * 0.5)));
        
        // PERBAIKAN: Truncation yang lebih pintar
        if (displayName.length > maxChars) {
          const truncated = displayName.substring(0, maxChars - 2);
          const lastSpace = truncated.lastIndexOf(' ');
          if (lastSpace > maxChars / 2) {
            displayName = truncated.substring(0, lastSpace) + "..";
          } else {
            displayName = truncated + "..";
          }
        }

        // PERBAIKAN: Positioning text yang lebih baik di tengah header
        doc.text(displayName, cardX + cardW / 2, cardY + headerHeight / 2 + 1, {
          align: "center",
        });

        // PERBAIKAN: Card content area - angka tiket dengan posisi yang lebih proporsional
        const contentY = cardY + headerHeight;
        const contentHeight = cardH - headerHeight;
        
        // PERBAIKAN: Angka tiket dengan posisi yang lebih tepat
        doc.setTextColor(70, 70, 70);
        doc.setFontSize(numberFontSize);
        doc.setFont("helvetica", "bold");
        doc.text(
          `${item.tickets || 0}`,
          cardX + cardW / 2,
          contentY + contentHeight * 0.55,
          { align: "center" }
        );

        // PERBAIKAN: Label "Tiket" dengan posisi yang lebih rapi
        const labelFontSize = Math.max(5, wisataFontSize - 1);
        doc.setFontSize(labelFontSize);
        doc.setFont("helvetica", "normal");
        doc.text(
          "Tiket",
          cardX + cardW / 2,
          contentY + contentHeight * 0.85,
          { align: "center" }
        );

        // Move to next position dengan validasi spacing
        currentX += cardW + (spacing || 0);
      });

      console.log(`Finished drawing all ${totalWisata} compact wisata cards in single row`);

      // ===== DATA TABLE SECTION =====
      // Table dimulai setelah wisata cards dengan spacing yang cukup
      const tableY = currentY + wisataCardHeight + 20; // Fixed Y position after single row

      const tableData = filteredData.map((item, index) => {
        // Get payment methods for this order
        const paymentMethods = paymentMap[item.idPesananWisata] || ["Unknown"];
        const methodsStr = paymentMethods.join(", ");

        return [
          (index + 1).toString(),
          item.idPesananWisata,
          item.namaPelanggan,
          item.namaWisata.length > 25
            ? item.namaWisata.substring(0, 22) + "..."
            : item.namaWisata,
          item.jenisPesanan,
          item.tanggalKunjungan,
          item.jumlahTiket.toString(),
          formatRupiah(item.hargaPertiket),
          methodsStr.length > 30
            ? methodsStr.substring(0, 27) + "..."
            : methodsStr,
          item.statusPembayaran,
        ];
      });

      // Add total row
      tableData.push([
        {
          content: "TOTAL",
          colSpan: 6,
          styles: {
            fontStyle: "bold",
            fillColor: [41, 128, 185],
            textColor: 255,
          },
        },
        {
          content: totalTickets.toString(),
          styles: {
            fontStyle: "bold",
            fillColor: [41, 128, 185],
            textColor: 255,
          },
        },
        {
          content: formatRupiah(totalRevenue),
          styles: {
            fontStyle: "bold",
            fillColor: [41, 128, 185],
            textColor: 255,
          },
        },
        {
          content: "",
          colSpan: 2,
          styles: {
            fontStyle: "bold",
            fillColor: [41, 128, 185],
            textColor: 255,
          },
        },
      ]);

      // Draw main orders table with modern styling
      autoTable(doc, {
        head: [
          [
            "No.",
            "ID Pesanan",
            "Nama Pelanggan",
            "Wisata",
            "Jenis Pesanan",
            "Tanggal",
            "Tiket",
            "Total Bayar",
            "Metode Pembayaran",
            "Status",
          ],
        ],
        body: tableData,
        startY: tableY,
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: {
          fillColor: [41, 128, 185],
          textColor: 255,
          fontStyle: "bold",
          halign: "center",
        },
        columnStyles: {
          0: { halign: "center", cellWidth: 10 },
          3: { cellWidth: 30 },
          6: { halign: "center" },
          7: { halign: "right" },
          8: { cellWidth: 60 },
          9: { halign: "center" },
        },
        alternateRowStyles: { fillColor: [240, 248, 255] },
        didDrawPage: function (data) {
          // Add header for continued pages
          if (data.pageNumber > 1) {
            // Header for continuation pages
            doc.setFillColor(41, 128, 185);
            doc.rect(0, 0, pageWidth, 20, "F");
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(14);
            doc.setFont("helvetica", "bold");
            doc.text(
              "THE UGUL UGUL KEPURUN - LAPORAN RIWAYAT WISATA",
              centerX,
              14,
              { align: "center" }
            );
          }
        },
      });

      // ===== CLOSING SECTION =====
      const finalY = doc.lastAutoTable.finalY + 15;

      // Format date for signature
      const today = new Date();
      const day = today.getDate();
      const month = today.toLocaleString("id-ID", { month: "long" });
      const year = today.getFullYear();
      const formattedDate = `${day} ${month} ${year}`;

      // Calculate boxes for certification and signature
      const boxWidth = (pageWidth - 60) / 2;

      // Modern certification box
      doc.setFillColor(236, 240, 241); // Light gray background
      doc.roundedRect(20, finalY, boxWidth, 50, 3, 3, "F");

      // Certification title
      doc.setTextColor(41, 128, 185);
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.text("CATATAN PENUTUPAN", 30, finalY + 10);

      // Certification content with proper line breaks
      doc.setTextColor(70, 70, 70);
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");

      // Use splitTextToSize to ensure text fits within box width
      const maxWidth = boxWidth - 20; // 10px padding on each side
      const text = `Laporan ini merupakan rekapitulasi transaksi The Ugul Ugul Kepurun pada tanggal ${formatDisplayDate(
        filters.selectedDate
      )}. Dokumen ini sah sebagai bukti resmi untuk keperluan audit keuangan dan pelaporan internal.`;
      const lines = doc.splitTextToSize(text, maxWidth);

      doc.text(lines, 30, finalY + 20);

      // Modern signature box
      const sigBoxX = pageWidth - 20 - boxWidth;
      doc.setFillColor(236, 240, 241); // Light gray background
      doc.roundedRect(sigBoxX, finalY, boxWidth, 50, 3, 3, "F");

      // Title for signature section
      doc.setTextColor(41, 128, 185);
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.text("PENGESAHAN", sigBoxX + 10, finalY + 10);

      // Signature content
      doc.setTextColor(70, 70, 70);
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.text(`Klaten, ${formattedDate}`, sigBoxX + 10, finalY + 20);
      doc.text("Loket Wisata", sigBoxX + 10, finalY + 45);

      // Signature line
      doc.setDrawColor(41, 128, 185);
      doc.setLineWidth(0.5);
      doc.line(
        sigBoxX + 10,
        finalY + 35,
        sigBoxX + boxWidth - 10,
        finalY + 35
      );

      // ===== FOOTER =====
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);

        // Modern footer
        doc.setFillColor(41, 128, 185);
        doc.rect(0, pageHeight - 12, pageWidth, 12, "F");

        doc.setFontSize(8);
        doc.setTextColor(255, 255, 255);
        doc.text(
          `The Ugul Ugul Kepurun • Laporan Resmi • Halaman ${i} dari ${pageCount} • Dicetak pada ${formattedDate}`,
          centerX,
          pageHeight - 4,
          { align: "center" }
        );
      }

      // Save the PDF with debug info
      console.log(`=== PDF GENERATION COMPLETE ===`);
      console.log(`PDF Generated successfully with ${wisataSalesArray.length} compact wisata cards in single row layout`);
      doc.save(`Laporan_Riwayat_Wisata_${filters.selectedDate}.pdf`);
      setShowExport(false);
    };

    // Load logo and generate PDF
    const img = new Image();
    img.onload = addLogoAndContent;
    img.onerror = addLogoAndContent;
    img.src = logoUgul;
  } catch (error) {
    console.error("Error generating PDF:", error);
    alert("Terjadi kesalahan saat membuat PDF. Silakan coba lagi.");
  } finally {
    setLoading(false);
  }
};
  
  // Format the header date in Indonesian locale
  const formatDisplayDate = (dateString) => {
    if (!dateString) return "";

    try {
      const date = new Date(dateString + "T00:00:00+07:00");
      return date.toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    } catch (error) {
      console.error("Error formatting date:", error);
      return dateString;
    }
  };

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        {/* Audio element for notification sound */}
        <audio
          ref={notificationSound}
          src="/notification-sound.mp3"
          preload="auto"
        />

        {/* Header with Bell Icon and User Profile - FIXED POSITION */}
        <div className="bg-sky-100 shadow-md sticky top-0 z-10">
          <div className="flex justify-between items-center p-4 border-b">
            <div className="text-xl font-bold text-gray-800">
              RIWAYAT PESANAN WISATA
            </div>
            <div className="flex items-center space-x-4">
              {/* Bell Icon with Notification Count */}
              {/* <div className="relative cursor-pointer" onClick={toggleNotifications}>
                <Bell className="h-6 w-6 text-gray-700" />
                {notificationCount > 0 && (
                  <div className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 rounded-full flex items-center justify-center">
                    <span className="text-xs text-white">{notificationCount}</span>
                  </div>
                )}
              </div> */}

              {/* User Profile */}
              <div className="flex items-center">
                <div className="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center">
                  <User2 className="h-5 w-5 text-gray-700" />
                </div>
                <div className="ml-2">
                  <div className="text-sm font-semibold">Loket Wisata</div>
                  <div className="text-xs text-gray-500">
                    {formatDate(new Date())}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Subtitle - Updated to show selected date properly */}
          <div className="bg-sky-300 p-4 shadow-inner">
            <h2 className="font-semibold text-gray-800">
              RIWAYAT PESANAN UNTUK TANGGAL -{" "}
              {formatDisplayDate(filters.selectedDate)}
              {filters.namaWisata !== "Semua" && (
                <span className="text-blue-600"> | Filter: {filters.namaWisata}</span>
              )}
            </h2>
          </div>
        </div>

        {/* Main Content Area - SCROLLABLE */}
        <div className="flex-1 p-6 overflow-y-auto">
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

          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="text-lg text-gray-500">Memuat data...</div>
            </div>
          ) : error ? (
            <div className="bg-white shadow-md rounded-lg p-6 text-center">
              <p className="text-red-500">Error: {error.message}</p>
            </div>
          ) : filteredData.length === 0 ? (
            <div className="bg-white shadow-md rounded-lg p-6 text-center">
              <p className="text-gray-500">
                Tidak ada data pesanan untuk tanggal{" "}
                {formatDisplayDate(filters.selectedDate)}
                {filters.namaWisata !== "Semua" && (
                  <span> dengan filter wisata "{filters.namaWisata}"</span>
                )}
              </p>
            </div>
          ) : (
            <div className="bg-white shadow-md rounded-lg overflow-hidden">
              <table className="w-full border-collapse">
                <thead className="bg-white border-b text-gray-700">
                  <tr>
                    <th className="p-2 font-normal text-sm">ID Pesanan</th>
                    <th className="p-2 font-normal text-sm">Nama Pelanggan</th>
                    <th className="p-2 font-normal text-sm">Nama Wisata</th>
                    <th className="p-2 font-normal text-sm">Jenis Pesanan</th>
                    <th className="p-2 font-normal text-sm">
                      Tanggal Kunjungan
                    </th>
                    <th className="p-2 font-normal text-sm">Total Tiket</th>
                    <th className="p-2 font-normal text-sm">
                      Total Pembayaran
                    </th>
                    <th className="p-2 font-normal text-sm">
                      Status Pembayaran
                    </th>
                    {filters.jenisPesanan === "Loket" && (
                      <th className="p-2 font-normal text-sm">Nama Petugas</th>
                    )}
                    <th className="p-2 font-normal text-sm">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredData.map((item) => (
                    <tr key={item.uniqueId} className="border-b">
                      <td className="p-2 text-center text-sm">
                        {item.idPesananWisata}
                      </td>
                      <td className="p-2 text-center text-sm">
                        {item.namaPelanggan}
                      </td>
                      <td className="p-2 text-center text-sm">
                        {item.namaWisata}
                      </td>
                      <td className="p-2 text-center text-sm">
                        {item.jenisPesanan}
                      </td>
                      <td className="p-2 text-center text-sm">
                        {item.tanggalKunjungan}
                      </td>
                      <td className="p-2 text-center text-sm">
                        {item.jumlahTiket}
                      </td>
                      <td className="p-2 text-center text-sm">
                        {formatRupiah(item.hargaPertiket)}
                      </td>
                      <td className="p-2 text-center text-sm">
                        {item.statusPembayaran}
                      </td>
                      {filters.jenisPesanan === "Loket" && (
                        <td className="p-2 text-center text-sm">
                          {item.namaPetugas}
                        </td>
                      )}
                      <td className="p-2 text-center text-sm">
                        <div className="flex justify-end items-center">
                          <Link
                            to={`/loket/viewriwayat/${item.idPesananWisata}`}
                            className="bg-blue-500 text-white px-4 py-2 rounded text-sm"
                          >
                            View
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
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
                  <label className="text-sm font-medium">Tanggal Pesanan</label>
                  <div className="relative flex items-center border p-2 rounded">
                    <FaCalendarAlt className="text-gray-500 mr-2" />
                    <input
                      type="date"
                      name="selectedDate"
                      value={filters.selectedDate}
                      onChange={handleFilterChange}
                      className="w-full outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium">Nama Wisata</label>
                  <div className="relative flex items-center border p-2 rounded">
                    <select
                      name="namaWisata"
                      value={filters.namaWisata}
                      onChange={handleFilterChange}
                      className="w-full outline-none appearance-none bg-transparent"
                    >
                      <option>Semua</option>
                      {wisataList.map((wisata, index) => (
                        <option key={index} value={wisata.namaWisata}>
                          {wisata.namaWisata}
                        </option>
                      ))}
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
                      <option>Lunas</option>
                      <option>Belum Lunas</option>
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
            <div className="bg-white p-6 rounded-lg shadow-lg w-80 text-center">
              <h2 className="text-xl font-bold mb-4">Pilih Export Riwayat</h2>
              <div className="flex justify-around">
                <button
                  className="bg-red-500 text-white px-4 py-2 rounded"
                  onClick={() => setShowExport(false)}
                >
                  BATAL
                </button>
                <button
                  className="bg-green-500 text-white px-4 py-2 rounded"
                  onClick={exportToPDF}
                >
                  PDF
                </button>
                <button
                  className="bg-yellow-500 text-white px-4 py-2 rounded"
                  onClick={exportToExcel}
                >
                  EXCEL
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RiwayatPesanan;