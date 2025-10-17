import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios"; // Import axios for API calls
import {
  ChevronLeft,
  Calendar,
  User,
  Clock,
  MapPin,
  Utensils,
  Coffee,
  Hotel,
  Clipboard,
  PhoneCall,
  CreditCard,
  Info,
  Users,
  DollarSign,
  Tag,
  BookOpen,
  X,
  CheckCircle,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import SidebarPelanggan, {
  MobileMenuButton,
} from "../SidebarPelanggan/SidebarPelanggan";

const RincianPelanggan = () => {
  const navigate = useNavigate();
  const [userName, setUserName] = useState("");
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [pesananWisata, setPesananWisata] = useState([]);
  const [pesananResto, setPesananResto] = useState([]);
  const [pesananHotel, setPesananHotel] = useState([]);
  const [idPesananWisata, setIdPesananWisata] = useState("");
  const [idPesananResto, setIdPesananResto] = useState("");
  const [idBookingHotel, setIdBookingHotel] = useState("");
  const [totalHarga, setTotalHarga] = useState(0);
  const [waktuPemesanan, setWaktuPemesanan] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [userInfo, setUserInfo] = useState({});

  // Modal states
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [modalAnimation, setModalAnimation] = useState("");

  useEffect(() => {
    // Check authentication
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginpelanggan");
      return;
    }

    console.log("Initializing RincianPelanggan page");

    // Get user data
    const userData = JSON.parse(sessionStorage.getItem("userData") || "{}");
    setUserName(userData.namaPelanggan || "Pelanggan");
    setUserInfo(userData);

    // Set IDs directly from sessionStorage
    const storedIdWisata = sessionStorage.getItem("idPesananWisata") || "";
    const storedIdResto = sessionStorage.getItem("idPesananResto") || "";
    const storedIdHotel = sessionStorage.getItem("idBookingHotel") || "";

    // Get only the items that were selected for payment
    const tourismItems = JSON.parse(
      sessionStorage.getItem("itemsForPayment") || "[]"
    );
    const restoItems = JSON.parse(
      sessionStorage.getItem("restoItemsForPayment") || "[]"
    );
    const hotelItems = JSON.parse(
      sessionStorage.getItem("hotelItemsForPayment") || "[]"
    );

    // PERBAIKAN: Cek apakah halaman dibuka setelah pembayaran
    // Jika tidak ada item tapi masih ada totalHarga, berarti itu data yang tertinggal
    if (
      tourismItems.length === 0 &&
      restoItems.length === 0 &&
      hotelItems.length === 0 &&
      sessionStorage.getItem("totalHarga")
    ) {
      console.log("No items but totalHarga exists - clearing leftover data");
      clearCartData();
      return; // Keluar dari useEffect untuk menghindari set state dengan data kosong
    }

    // Lanjutkan dengan kode yang ada jika data valid
    console.log("Data loaded for Rincian:", {
      tourismItems,
      restoItems,
      hotelItems,
    });

    setIdPesananWisata(storedIdWisata);
    setIdPesananResto(storedIdResto);
    setIdBookingHotel(storedIdHotel);

    setPesananWisata(tourismItems);
    setPesananResto(restoItems);
    setPesananHotel(hotelItems);

    // Hitung total hanya jika ada item
    if (
      tourismItems.length > 0 ||
      restoItems.length > 0 ||
      hotelItems.length > 0
    ) {
      // Get stored time if available, otherwise set current time
      const storedTime = sessionStorage.getItem("waktuPemesanan");
      if (storedTime) {
        setWaktuPemesanan(storedTime);
      } else {
        const now = new Date();
        setWaktuPemesanan(formatDate(now) + " " + formatTime(now));
      }

      // Get stored total if available, otherwise calculate
      const storedTotal = sessionStorage.getItem("totalHarga");
      if (storedTotal && !isNaN(Number(storedTotal))) {
        setTotalHarga(Number(storedTotal));
      } else {
        calculateTotal(tourismItems, restoItems, hotelItems);
      }

      // Verifikasi ID
      verifyDetailIds(tourismItems, restoItems, hotelItems);
    } else {
      // Jika tidak ada item, pastikan total harga juga 0
      setTotalHarga(0);
    }
  }, [navigate]);

  const verifyDetailIds = (wisataItems, restoItems, hotelItems) => {
    // Check tourism items
    const wisataMissingIds = wisataItems.filter(
      (item) => !item.idDetailPesanan
    );
    if (wisataMissingIds.length > 0) {
      console.warn(
        `Warning: ${wisataMissingIds.length} tourism items are missing detail IDs`
      );
    }

    // Check restaurant items
    const restoMissingIds = restoItems.filter((item) => !item.idDetailPesanan);
    if (restoMissingIds.length > 0) {
      console.warn(
        `Warning: ${restoMissingIds.length} restaurant items are missing detail IDs`
      );
    }

    // Check hotel items
    const hotelMissingIds = hotelItems.filter((item) => !item.idDetailBooking);
    if (hotelMissingIds.length > 0) {
      console.warn(
        `Warning: ${hotelMissingIds.length} hotel items are missing detail IDs`
      );
    }
  };

  const calculateTotal = (wisataItems, restoItems, hotelItems) => {
    const wisataTotal = wisataItems.reduce(
      (sum, item) => sum + (Number(item.totalBayar) || 0),
      0
    );
    const restoTotal = restoItems.reduce(
      (sum, item) => sum + (Number(item.totalBayar) || 0),
      0
    );
    const hotelTotal = hotelItems.reduce(
      (sum, item) => sum + (Number(item.totalBayar) || 0),
      0
    );

    const finalTotal = wisataTotal + restoTotal + hotelTotal;
    console.log("Calculated total:", {
      wisataTotal,
      restoTotal,
      hotelTotal,
      finalTotal,
    });

    setTotalHarga(finalTotal);
  };

  const pad = (num) => {
    return num.toString().padStart(2, "0");
  };

  const formatDate = (date) => {
    return `${pad(date.getDate())}/${pad(
      date.getMonth() + 1
    )}/${date.getFullYear()}`;
  };

  const formatTime = (date) => {
    return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };

  const formatPrice = (price) => {
    const numPrice = Number(price);
    return !isNaN(numPrice) ? numPrice.toLocaleString() : "0";
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  const handleBackClick = () => {
    navigate("/keranjangPelanggan");
  };

  // Function to show confirmation modal
  const showPaymentConfirmation = () => {
    setShowConfirmModal(true);
    setModalAnimation("animate-modalSlideIn");
  };

  // Function to close modal
  const closeModal = () => {
    setModalAnimation("animate-modalSlideOut");
    setTimeout(() => {
      setShowConfirmModal(false);
      setModalAnimation("");
    }, 300);
  };

  // Function to convert date from DD/MM/YYYY to YYYY-MM-DD format for database
  const convertDateFormatToDB = (dateString) => {
    if (!dateString) return "";
    const parts = dateString.split("/");
    if (parts.length !== 3) return dateString;
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  };

  // Validate wisata data
  const validateWisataData = (wisataData) => {
    console.log("Validating wisata data:", wisataData);
    if (
      !wisataData.idPesananWisata ||
      !wisataData.idPelanggan ||
      !wisataData.tanggalPesan
    ) {
      console.error("Data pesanan wisata tidak lengkap:", wisataData);
      return false;
    }

    if (!wisataData.detailPesanan || wisataData.detailPesanan.length === 0) {
      console.error("Detail pesanan wisata kosong");
      return false;
    }

    for (const item of wisataData.detailPesanan) {
      if (!item.idDetailPesanan) {
        console.error(
          "idDetailPesanan tidak ditemukan pada item wisata:",
          item
        );
        return false;
      }

      if (!item.idWisata) {
        console.error("idWisata tidak ditemukan pada item wisata:", item);
        return false;
      }

      if (isNaN(Number(item.jumlahTiket)) || Number(item.jumlahTiket) <= 0) {
        console.error("jumlahTiket tidak valid:", item.jumlahTiket);
        return false;
      }

      if (
        isNaN(Number(item.subtotalBayar)) ||
        Number(item.subtotalBayar) <= 0
      ) {
        console.error("subtotalBayar tidak valid:", item.subtotalBayar);
        return false;
      }
    }

    return true;
  };

  // Validate resto data - Updated to match new field names
  const validateRestoData = (restoData) => {
    console.log("Validating resto data:", restoData);

    // Check main fields
    if (!restoData.idPesananResto || !restoData.idPelanggan) {
      console.error("Data pesanan resto tidak lengkap:", restoData);
      return false;
    }

    // Check if detailPesanan exists and has items
    if (!restoData.detailPesanan || restoData.detailPesanan.length === 0) {
      console.error("Detail pesanan resto kosong");
      return false;
    }

    // Validate each detail item
    for (const item of restoData.detailPesanan) {
      console.log("Validating menu item:", item);

      if (!item.idDetailPesanan) {
        console.error("idDetailPesanan tidak ditemukan pada item menu:", item);
        return false;
      }

      if (!item.idMenu) {
        console.error("idMenu tidak ditemukan pada item menu:", item);
        return false;
      }

      // Validate jumlahItemPesan (updated field name)
      if (
        isNaN(Number(item.jumlahItemPesan)) ||
        Number(item.jumlahItemPesan) <= 0
      ) {
        console.error("jumlahItemPesan tidak valid:", item.jumlahItemPesan);
        return false;
      }

      // Validate hargaPermenu (updated field name)
      if (isNaN(Number(item.hargaPermenu)) || Number(item.hargaPermenu) <= 0) {
        console.error("hargaPermenu tidak valid:", item.hargaPermenu);
        return false;
      }

      if (
        isNaN(Number(item.subtotalBayar)) ||
        Number(item.subtotalBayar) <= 0
      ) {
        console.error("subtotalBayar tidak valid:", item.subtotalBayar);
        return false;
      }
    }

    return true;
  };

  // Validate hotel data
  const validateHotelData = (hotelData) => {
    console.log("Validating hotel data:", hotelData);
    if (
      !hotelData.idBooking ||
      !hotelData.idPelanggan ||
      !hotelData.tanggalBooking
    ) {
      console.error("Data booking hotel tidak lengkap:", hotelData);
      return false;
    }

    if (!hotelData.detailBookings || hotelData.detailBookings.length === 0) {
      console.error("Detail booking hotel kosong");
      return false;
    }

    for (const item of hotelData.detailBookings) {
      if (!item.idDetailBooking) {
        console.error("idDetailBooking tidak ditemukan pada item hotel:", item);
        return false;
      }

      if (!item.idTypeKamar) {
        console.error("idTypeKamar tidak ditemukan pada item hotel:", item);
        return false;
      }

      if (
        isNaN(Number(item.jumlahPesanKamar)) ||
        Number(item.jumlahPesanKamar) <= 0
      ) {
        console.error("jumlahPesanKamar tidak valid:", item.jumlahPesanKamar);
        return false;
      }

      if (
        isNaN(Number(item.hargaPerUnitKamar)) ||
        Number(item.hargaPerUnitKamar) <= 0
      ) {
        console.error("hargaPerUnitKamar tidak valid:", item.hargaPerUnitKamar);
        return false;
      }

      if (
        isNaN(Number(item.subtotalBayar)) ||
        Number(item.subtotalBayar) <= 0
      ) {
        console.error("subtotalBayar tidak valid:", item.subtotalBayar);
        return false;
      }
    }

    // Validasi tanggal checkout harus setelah tanggal checkin
    const checkinDate = new Date(hotelData.tanggalCheckin);
    const checkoutDate = new Date(hotelData.tanggalCheckout);

    if (checkoutDate <= checkinDate) {
      console.error("Tanggal checkout harus setelah tanggal checkin");
      return false;
    }

    return true;
  };

  const clearCartData = () => {
    console.log("Clearing ALL cart data from sessionStorage");

    // Clear all order-related data
    sessionStorage.removeItem("rincianPesanan");
    sessionStorage.removeItem("rincianPesananResto");
    sessionStorage.removeItem("rincianPesananHotel");
    sessionStorage.removeItem("itemsForPayment");
    sessionStorage.removeItem("restoItemsForPayment");
    sessionStorage.removeItem("hotelItemsForPayment");
    sessionStorage.removeItem("idPesananWisata");
    sessionStorage.removeItem("idPesananResto");
    sessionStorage.removeItem("idBookingHotel");
    sessionStorage.removeItem("waktuPemesanan");
    sessionStorage.removeItem("totalHarga");
    sessionStorage.removeItem("orderSaveStatus");

    // Juga hapus data lain yang mungkin terkait
    sessionStorage.removeItem("selectedItems");
    sessionStorage.removeItem("selectedRestoItems");
    sessionStorage.removeItem("selectedHotelItems");

    // Reset state komponen juga
    setPesananWisata([]);
    setPesananResto([]);
    setPesananHotel([]);
    setTotalHarga(0);

    // Also update cart count if that function exists
    if (window && window.updateCartCount) {
      window.updateCartCount(0);
    }
  };

  const handlePembayaran = async () => {
    try {
      setLoading(true);
      setError("");

      // Check if there are items to process
      if (
        pesananWisata.length === 0 &&
        pesananResto.length === 0 &&
        pesananHotel.length === 0
      ) {
        throw new Error(
          "Tidak ada pesanan yang dipilih. Silakan kembali ke keranjang dan pilih item."
        );
      }

      // Get user data
      const userData = JSON.parse(sessionStorage.getItem("userData") || "{}");
      const idPelanggan = userData.idPelanggan;

      if (!idPelanggan) {
        throw new Error("ID Pelanggan tidak ditemukan. Silakan login kembali.");
      }

      console.log("Starting payment process with user ID:", idPelanggan);

      // Prepare the date in YYYY-MM-DD format for database
      const today = new Date();
      const tanggalPesan = `${today.getFullYear()}-${pad(
        today.getMonth() + 1
      )}-${pad(today.getDate())}`;

      // Track success of each order type
      let wisataSuccess = false;
      let hotelSuccess = false;
      let restoSuccess = false;
      let skipResto = false;

      // Process wisata orders if available
      if (pesananWisata.length > 0) {
        console.log("Processing tourism orders:", pesananWisata);

        // Check if idWisata values are valid
        for (const item of pesananWisata) {
          if (!item.idWisata || item.idWisata === "undefined") {
            console.error("Invalid idWisata found:", item);
            throw new Error(
              `Item wisata tidak valid: ${
                item.namaWisata || "Unknown"
              }. ID wisata tidak ditemukan.`
            );
          }
        }

        // Verify that all tourism items have detail IDs
        const missingDetailIds = pesananWisata.filter(
          (item) => !item.idDetailPesanan
        );
        if (missingDetailIds.length > 0) {
          console.error(
            "Some tourism items are missing detail IDs:",
            missingDetailIds
          );
          // Add detail IDs if missing
          const timestamp = Date.now();
          pesananWisata.forEach((item, index) => {
            if (!item.idDetailPesanan) {
              item.idDetailPesanan = `PLGDWS-${timestamp}${index}`;
            }
          });
        }

        const selectedDate =
          convertDateFormatToDB(pesananWisata[0]?.tanggalKunjungan) ||
          tanggalPesan;
        const startTime = pesananWisata[0]?.jamMulai || "-";
        const endTime = pesananWisata[0]?.jamAkhir || "-";
        const jenisPesanan = pesananWisata[0]?.jenisPesanan || "loket";
        const totalTiket = pesananWisata.reduce(
          (sum, item) => sum + Number(item.jumlahTiket || 0),
          0
        );
        const totalBayarWisata = pesananWisata.reduce(
          (sum, item) => sum + Number(item.totalBayar || 0),
          0
        );

        const wisataData = {
          idPesananWisata,
          idPelanggan,
          idPetugas: "PTG02",
          tanggalPesan,
          tanggalKunjungan: selectedDate,
          jamMulaiKunjungan: startTime,
          jamSelesaiKunjungan: endTime,
          totalTiketKeseluruhan: totalTiket,
          totalBayar: totalBayarWisata,
          jenisPesanan,
          detailPesanan: pesananWisata.map((item) => ({
            idDetailPesanan: item.idDetailPesanan,
            idWisata: item.idWisata,
            hargaPertiket: Number(item.hargaWisata),
            jumlahTiket: Number(item.jumlahTiket),
            subtotalBayar: Number(item.totalBayar),
          })),
        };

        console.log(
          "Prepared tourism data for API:",
          JSON.stringify(wisataData, null, 2)
        );

        // Validate wisata data
        if (!validateWisataData(wisataData)) {
          throw new Error(
            "Data pesanan wisata tidak valid. Silakan periksa kembali."
          );
        }

        try {
          console.log(
            "Sending tourism data to backend:",
            JSON.stringify(wisataData, null, 2)
          );

          // Add timeout and additional headers
          const config = {
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            timeout: 15000, // 15 second timeout
          };

          // First, update ticket stock for each tourism item BEFORE saving the order
          console.log("Updating tourism ticket stock...");
          for (const item of pesananWisata) {
            try {
              await axios.put(
                `${process.env.REACT_APP_API_URL}/updateStokTiket`,
                {
                  idWisata: item.idWisata,
                  jumlahTiket: item.jumlahTiket,
                },
                config
              );
              console.log(
                `Stok tiket untuk ${item.namaWisata} berhasil diperbarui`
              );
            } catch (updateError) {
              console.error(
                `Error saat memperbarui stok tiket untuk ${item.namaWisata}:`,
                updateError
              );
              // Continue processing but log the error
            }
          }

          // Save wisata order to database
          const responseWisata = await axios.post(
            `${process.env.REACT_APP_API_URL}/addPesananWisata`,
            wisataData,
            config
          );
          console.log("Tourism order API response:", responseWisata);
          console.log("Pesanan wisata berhasil disimpan:", responseWisata.data);
          wisataSuccess = true;
        } catch (error) {
          // Detailed error logging
          if (error.response) {
            console.error("Error response from tourism API:", error.response);
            console.error("Error status:", error.response.status);
            console.error("Error data:", error.response.data);

            // Extract error message properly
            let errorMessage = "Kesalahan server";
            if (error.response.data) {
              if (typeof error.response.data === "string") {
                errorMessage = error.response.data;
              } else if (error.response.data.msg) {
                errorMessage = error.response.data.msg;
              } else if (error.response.data.message) {
                errorMessage = error.response.data.message;
              } else if (
                error.response.data.error &&
                typeof error.response.data.error === "string"
              ) {
                errorMessage = error.response.data.error;
              }
            }

            console.log("Extracted error message:", errorMessage);
            throw new Error(`Error menyimpan pesanan wisata: ${errorMessage}`);
          } else if (error.request) {
            console.error(
              "No response received from tourism API:",
              error.request
            );
            throw new Error(
              "Tidak ada respons dari server saat menyimpan pesanan wisata. Coba lagi nanti."
            );
          } else {
            throw new Error(
              `Error saat menyimpan pesanan wisata: ${error.message}`
            );
          }
        }
      }

      // Process hotel bookings if available
      if (pesananHotel.length > 0) {
        console.log("Processing hotel bookings:", pesananHotel);

        // Check if idTypeKamar values are valid
        for (const item of pesananHotel) {
          if (!item.idTypeKamar || item.idTypeKamar === "undefined") {
            console.error("Invalid idTypeKamar found:", item);
            throw new Error(
              `Item hotel tidak valid: ${
                item.namaTypeKamar || "Unknown"
              }. ID tipe kamar tidak ditemukan.`
            );
          }
        }

        // Verify that all hotel items have detail IDs
        const missingDetailIds = pesananHotel.filter(
          (item) => !item.idDetailBooking
        );
        if (missingDetailIds.length > 0) {
          console.error(
            "Some hotel items are missing detail IDs:",
            missingDetailIds
          );
          // Add detail IDs if missing
          const timestamp = Date.now();
          pesananHotel.forEach((item, index) => {
            if (!item.idDetailBooking) {
              item.idDetailBooking = `PLGDHL-${timestamp}${index}`;
            }
          });
        }

        const jumlahTamu = pesananHotel.reduce(
          (sum, item) => sum + Number(item.jumlahTamu || 0),
          0
        );
        const jumlahPesanKamar = pesananHotel.reduce(
          (sum, item) => sum + Number(item.jumlahPesanKamar || 0),
          0
        );
        const totalBayarHotel = pesananHotel.reduce(
          (sum, item) => sum + Number(item.totalBayar || 0),
          0
        );

        const checkinDate =
          convertDateFormatToDB(pesananHotel[0]?.tanggalCheckin) ||
          tanggalPesan;
        const checkoutDate =
          convertDateFormatToDB(pesananHotel[0]?.tanggalCheckout) ||
          tanggalPesan;

        const hotelData = {
          idBooking: idBookingHotel,
          idPelanggan,
          idPetugas: "PTG02",
          tanggalBooking: tanggalPesan,
          tanggalCheckin: checkinDate,
          tanggalCheckout: checkoutDate,
          jumlahTamu,
          jumlahPesanKamar,
          asalBooking: "Web",
          totalBayar: totalBayarHotel,
          detailBookings: pesananHotel.map((item) => ({
            idDetailBooking: item.idDetailBooking,
            idTypeKamar: item.idTypeKamar,
            jumlahPesanKamar: Number(item.jumlahPesanKamar),
            hargaPerUnitKamar: Number(item.hargaKamar),
            jumlahTamu: Number(item.jumlahTamu || 1),
            subtotalBayar: Number(item.totalBayar),
          })),
        };

        console.log(
          "Prepared hotel data for API:",
          JSON.stringify(hotelData, null, 2)
        );

        // Validate hotel data
        if (!validateHotelData(hotelData)) {
          throw new Error(
            "Data booking hotel tidak valid. Silakan periksa kembali."
          );
        }

        try {
          console.log(
            "Sending hotel data to backend:",
            JSON.stringify(hotelData, null, 2)
          );

          // Add timeout and additional headers
          const config = {
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            timeout: 15000, // 15 second timeout
          };

          // First, update hotel room stock for each hotel item BEFORE saving the booking
          console.log("Updating hotel room stock...");
          for (const item of pesananHotel) {
            try {
              if (!item.idTypeKamar) {
                console.error("Missing idTypeKamar in hotel item:", item);
                continue;
              }
              const jumlahKamar = parseInt(
                item.jumlahPesanKamar || item.jumlahKamar || 1
              );
              await axios.put(
                `${process.env.REACT_APP_API_URL}/updatekamarwisata`,
                {
                  idTypeKamar: item.idTypeKamar,
                  jumlahKamar: jumlahKamar,
                },
                config
              );
              console.log(
                `Stok kamar untuk ${
                  item.namaTypeKamar || "kamar"
                } berhasil diperbarui`
              );
            } catch (updateError) {
              console.error(
                `Error saat memperbarui stok kamar:`,
                updateError.response?.data?.msg || updateError.message
              );
              if (updateError.response) {
                console.error("Response data:", updateError.response.data);
              }
              // Continue processing but log the error
            }
          }

          // Save hotel booking to database
          const responseHotel = await axios.post(
            `${process.env.REACT_APP_API_URL}/addbooking`,
            hotelData,
            config
          );
          console.log("Hotel booking API response:", responseHotel);
          console.log("Pesanan hotel berhasil disimpan:", responseHotel.data);
          hotelSuccess = true;
        } catch (error) {
          // Detailed error logging
          if (error.response) {
            // Log full response for debugging
            console.error("Error response from hotel API:", error.response);
            console.error("Error status:", error.response.status);
            console.error("Error data:", error.response.data);

            // Extract error message properly
            let errorMessage = "Kesalahan server";
            if (error.response.data) {
              if (typeof error.response.data === "string") {
                errorMessage = error.response.data;
              } else if (error.response.data.msg) {
                errorMessage = error.response.data.msg;
              } else if (error.response.data.message) {
                errorMessage = error.response.data.message;
              } else if (
                error.response.data.error &&
                typeof error.response.data.error === "string"
              ) {
                errorMessage = error.response.data.error;
              }
            }

            console.log("Extracted hotel error message:", errorMessage);
            throw new Error(`Error menyimpan booking hotel: ${errorMessage}`);
          } else if (error.request) {
            console.error(
              "No response received from hotel API:",
              error.request
            );
            throw new Error(
              "Tidak ada respons dari server saat menyimpan booking hotel. Coba lagi nanti."
            );
          } else {
            throw new Error(
              `Error saat menyimpan booking hotel: ${error.message}`
            );
          }
        }
      }

      // Process restaurant orders if available
      if (pesananResto.length > 0) {
        console.log("Processing restaurant orders:", pesananResto);

        // Check if idMenu values are valid
        for (const item of pesananResto) {
          if (!item.idMenu || item.idMenu === "undefined") {
            console.error("Invalid idMenu found:", item);
            throw new Error(
              `Item resto tidak valid: ${
                item.namaMenu || "Unknown"
              }. ID menu tidak ditemukan.`
            );
          }
        }

        // Set up variables like in reference
        const idPetugas = "PTG02";
        const now = new Date();
        const pad = (n) => n.toString().padStart(2, "0");
        const TanggalPesan = `${now.getFullYear()}-${pad(
          now.getMonth() + 1
        )}-${pad(now.getDate())}`;

        // Find first dine-in order to get table info (like in reference)
        const dineInOrder = pesananResto.find(
          (item) =>
            item.jenisPesanan &&
            item.jenisPesanan.toLowerCase().includes("dine in")
        );

        // Use the table ID (nomorMeja is actually the ID)
        const tableId = dineInOrder?.nomorMeja || null;

        // Log for debugging
        console.log("Jenis Pesanan:", pesananResto[0]?.jenisPesanan);
        console.log("Nomor Meja from order:", dineInOrder?.nomorMeja);
        console.log("Table ID being sent to server:", tableId);

        // Calculate totals
        const totalMenuResto = pesananResto.reduce(
          (sum, item) => sum + Number(item.jumlahPesan || item.jumlah || 1),
          0
        );
        const totalBayarResto = pesananResto.reduce(
          (sum, item) => sum + Number(item.totalBayar || 0),
          0
        );

        // Create detail orders with unique IDs (like in reference)
        const detailPesanan = pesananResto.map((item, index) => {
          const nowItem = new Date();
          const uniqueId = `PLGDRS-${nowItem.getFullYear()}${pad(
            nowItem.getMonth() + 1
          )}${pad(nowItem.getDate())}${pad(nowItem.getHours())}${pad(
            nowItem.getMinutes()
          )}${pad(nowItem.getSeconds())}${index}`;

          return {
            idDetailPesanan: uniqueId,
            idMenu: item.idMenu,
            hargaPermenu: Number(item.hargaMenu), // Changed from hargaPerPesanan
            jumlahItemPesan: Number(item.jumlahPesan || item.jumlah || 1), // Changed from jumlahPesan
            subtotalBayar: Number(item.totalBayar),
            statusMakanan: "menunggu",
            catatanPesanan: item.catatanPesanan || item.catatan || "",
          };
        });

        // Build resto data object (matching reference structure)
        const restoData = {
          idPesananResto,
          idPelanggan, // Use same idPelanggan for consistency
          idPetugas,
          idMeja: tableId,
          jenisPesanan: pesananResto[0]?.jenisPesanan,
          tanggalKehadiran: pesananResto[0]?.tanggalKehadiran || TanggalPesan, // Added tanggalKehadiran
          jumlahPesan: totalMenuResto, // Added this field
          totalBayar: totalBayarResto,
          detailPesanan: detailPesanan,
        };

        console.log(
          "Prepared restaurant data for API:",
          JSON.stringify(restoData, null, 2)
        );

        // Validate resto data (keep the existing validation)
        if (!validateRestoData(restoData)) {
          throw new Error(
            "Data pesanan resto tidak valid. Silakan periksa kembali."
          );
        }

        try {
          // Add timeout and additional headers
          const config = {
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            timeout: 15000, // 15 second timeout
          };

          // First check if this is a dine-in order and update table status BEFORE saving the order
          const jenisPesanan = restoData.jenisPesanan;
          const nomorMeja = restoData.idMeja;

          if (
            jenisPesanan &&
            jenisPesanan.toLowerCase().includes("dine in") &&
            nomorMeja
          ) {
            console.log("Updating table status for dine-in order...");
            try {
              const updateTableResponse = await axios.put(
                `${process.env.REACT_APP_API_URL}/updateMeja/${nomorMeja}`,
                {
                  statusMeja: "terpakai",
                },
                {
                  headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                  },
                  timeout: 5000, // 5 second timeout
                }
              );

              if (updateTableResponse.status === 200) {
                console.log("Status meja berhasil diupdate menjadi terpakai");
              } else {
                console.error(
                  "Gagal mengupdate status meja:",
                  updateTableResponse.data
                );
              }
            } catch (tableError) {
              console.error("Error saat mengupdate status meja:", tableError);
              // Log error but continue with order creation
            }
          }

          console.log(
            "Sending restaurant data to backend:",
            JSON.stringify(restoData, null, 2)
          );
          // Save restaurant order to database
          const responseResto = await axios.post(
            `${process.env.REACT_APP_API_URL}/addPesananResto`,
            restoData,
            config
          );
          console.log("Restaurant order API response:", responseResto);
          console.log("Pesanan resto berhasil disimpan:", responseResto.data);
          restoSuccess = true;
        } catch (error) {
          console.error("Error saving restaurant order:", error);
          console.error("Full error object:", JSON.stringify(error, null, 2));
          // Detailed error logging
          if (error.response) {
            // Log full response for debugging
            console.error(
              "Error response from restaurant API:",
              error.response
            );
            console.error("Error status:", error.response.status);
            console.error("Error data:", error.response.data);

            // Try to extract the most useful error message
            let errorMsg = "Unknown server error";
            if (error.response.data) {
              if (typeof error.response.data === "string") {
                errorMsg = error.response.data;
              } else if (error.response.data.msg) {
                errorMsg = error.response.data.msg;
              } else if (error.response.data.message) {
                errorMsg = error.response.data.message;
              } else if (
                error.response.data.error &&
                typeof error.response.data.error === "string"
              ) {
                errorMsg = error.response.data.error;
              }
            }

            console.log("Extracted restaurant error message:", errorMsg);

            // Ask user if they want to continue without restaurant orders
            if (
              window.confirm(
                `Error menyimpan pesanan resto: ${errorMsg}. Lanjutkan pembayaran tanpa pesanan resto?`
              )
            ) {
              // If user agrees, just log error and continue without throwing
              console.log(
                "Skipping restaurant orders and continuing with payment"
              );
              sessionStorage.removeItem("restoItemsForPayment");
              sessionStorage.removeItem("idPesananResto");
              skipResto = true;
            } else {
              // If user wants to fix issues
              throw new Error(`Error menyimpan pesanan resto: ${errorMsg}`);
            }
          } else if (error.request) {
            console.error(
              "No response received from restaurant API:",
              error.request
            );
            if (
              window.confirm(
                "Tidak ada respons dari server saat menyimpan pesanan resto. Lanjutkan pembayaran tanpa pesanan resto?"
              )
            ) {
              console.log(
                "Skipping restaurant orders and continuing with payment"
              );
              sessionStorage.removeItem("restoItemsForPayment");
              sessionStorage.removeItem("idPesananResto");
              skipResto = true;
            } else {
              throw new Error(
                "Tidak ada respons dari server saat menyimpan pesanan resto"
              );
            }
          } else {
            if (
              window.confirm(
                `Error saat menyimpan pesanan resto: ${error.message}. Lanjutkan pembayaran tanpa pesanan resto?`
              )
            ) {
              console.log(
                "Skipping restaurant orders and continuing with payment"
              );
              sessionStorage.removeItem("restoItemsForPayment");
              sessionStorage.removeItem("idPesananResto");
              skipResto = true;
            } else {
              throw new Error(
                `Error saat menyimpan pesanan resto: ${error.message}`
              );
            }
          }
        }
      }
      // After all successful save operations, store IDs in sessionStorage
      if (
        (wisataSuccess || pesananWisata.length === 0) &&
        (hotelSuccess || pesananHotel.length === 0) &&
        (restoSuccess || skipResto || pesananResto.length === 0)
      ) {
        // Store order IDs in sessionStorage
        if (wisataSuccess && idPesananWisata) {
          sessionStorage.setItem("idPesananWisata", idPesananWisata);
        }
        if (restoSuccess && idPesananResto) {
          sessionStorage.setItem("idPesananResto", idPesananResto);
        }
        if (hotelSuccess && idBookingHotel) {
          sessionStorage.setItem("idBookingHotel", idBookingHotel);
        }

        // Save order status info
        sessionStorage.setItem(
          "orderSaveStatus",
          JSON.stringify({
            wisataId: idPesananWisata,
            restoId: idPesananResto,
            hotelId: idBookingHotel,
            saveTime: new Date().toISOString(),
          })
        );

        // Existing code
        console.log("All orders saved successfully, clearing cart data");
        clearCartData();
      }

      // Simpan data yang perlu dikirim ke halaman pembayaran dalam variabel
      const dataToPass = {
        idPesananWisata,
        idPesananResto,
        idBookingHotel,
        totalHarga,
      };

      // Bersihkan data keranjang SEBELUM navigasi
      clearCartData();

      // Lakukan navigasi dengan data yang sudah disimpan
      navigate("/pembayaranPelanggan", { state: dataToPass });
    } catch (error) {
      console.error("Error saving orders:", error);
      setError(
        error.message || "Terjadi kesalahan saat menyimpan data pesanan."
      );
      alert(error.message || "Terjadi kesalahan saat menyimpan data pesanan.");
    } finally {
      setLoading(false);
      closeModal(); // Close modal when done
    }
  };

  // Function to get status badge for each type of order
  const getStatusBadge = (type) => {
    return (
      <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800 font-medium">
        Menunggu Pembayaran
      </span>
    );
  };

  // Helper function to format date ranges
  const formatDateRange = (startDate, endDate) => {
    if (!startDate || !endDate) return "-";
    return `${startDate} → ${endDate}`;
  };

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden md:block">
        <SidebarPelanggan userName={userName} />
      </div>

      {/* Mobile Sidebar */}
      <div className="md:hidden">
        <SidebarPelanggan
          userName={userName}
          isVisible={sidebarVisible}
          onToggleSidebar={toggleSidebar}
        />
      </div>

      {/* Payment Confirmation Modal */}
      {showConfirmModal && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 bg-black bg-opacity-50 z-[60] flex items-center justify-center p-4">
            {/* Modal */}
            <div
              className={`bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 overflow-hidden transform transition-all duration-300 ${modalAnimation}`}
            >
              {/* Modal Header */}
              <div className="relative bg-gradient-to-r from-blue-500 to-purple-600 px-6 py-8 text-white">
                <button
                  onClick={closeModal}
                  className="absolute top-4 right-4 text-white hover:text-gray-200 transition-colors"
                >
                  <X size={24} />
                </button>

                {/* Animated Icon */}
                <div className="flex justify-center mb-4">
                  <div className="relative">
                    <div className="w-16 h-16 bg-white bg-opacity-20 rounded-full flex items-center justify-center animate-pulse">
                      <CreditCard size={32} className="text-white" />
                    </div>
                    {/* Floating sparkles */}
                    <div className="absolute -top-2 -right-2 text-yellow-300 animate-bounce">
                      <Sparkles size={16} />
                    </div>
                    <div
                      className="absolute -bottom-1 -left-2 text-yellow-300 animate-bounce"
                      style={{ animationDelay: "0.5s" }}
                    >
                      <Sparkles size={12} />
                    </div>
                  </div>
                </div>

                <h2 className="text-2xl font-bold text-center mb-2">
                  Konfirmasi Pembayaran
                </h2>
                <p className="text-center text-blue-100 text-sm">
                  Yuk, selesaikan pesanan kamu! 🎉
                </p>
              </div>

              {/* Modal Body */}
              <div className="px-6 py-6">
                {/* Order Summary */}
                <div className="bg-gray-50 rounded-xl p-4 mb-6">
                  <h3 className="font-semibold text-gray-800 mb-3 flex items-center">
                    <Clipboard size={18} className="mr-2 text-blue-500" />
                    Ringkasan Pesanan
                  </h3>

                  <div className="space-y-2 text-sm">
                    {pesananWisata.length > 0 && (
                      <div className="flex items-center justify-between py-1">
                        <span className="flex items-center text-gray-600">
                          <MapPin size={14} className="mr-2 text-red-500" />
                          Wisata ({pesananWisata.length} item)
                        </span>
                        <span className="font-medium text-gray-800">
                          Rp{" "}
                          {formatPrice(
                            pesananWisata.reduce(
                              (sum, item) => sum + Number(item.totalBayar || 0),
                              0
                            )
                          )}
                        </span>
                      </div>
                    )}

                    {pesananResto.length > 0 && (
                      <div className="flex items-center justify-between py-1">
                        <span className="flex items-center text-gray-600">
                          <Utensils size={14} className="mr-2 text-green-500" />
                          Resto ({pesananResto.length} item)
                        </span>
                        <span className="font-medium text-gray-800">
                          Rp{" "}
                          {formatPrice(
                            pesananResto.reduce(
                              (sum, item) => sum + Number(item.totalBayar || 0),
                              0
                            )
                          )}
                        </span>
                      </div>
                    )}

                    {pesananHotel.length > 0 && (
                      <div className="flex items-center justify-between py-1">
                        <span className="flex items-center text-gray-600">
                          <Hotel size={14} className="mr-2 text-purple-500" />
                          Hotel ({pesananHotel.length} item)
                        </span>
                        <span className="font-medium text-gray-800">
                          Rp{" "}
                          {formatPrice(
                            pesananHotel.reduce(
                              (sum, item) => sum + Number(item.totalBayar || 0),
                              0
                            )
                          )}
                        </span>
                      </div>
                    )}

                    <div className="border-t border-gray-200 pt-2 mt-3">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-gray-800">
                          Total Pembayaran
                        </span>
                        <span className="font-bold text-xl text-blue-600">
                          Rp {formatPrice(totalHarga)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Warning/Info */}
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-6">
                  <div className="flex items-start">
                    <AlertCircle
                      size={16}
                      className="text-yellow-600 mr-2 mt-0.5 flex-shrink-0"
                    />
                    <div className="text-sm text-yellow-800">
                      <p className="font-medium mb-1">Perhatian!</p>
                      <p>
                        Setelah klik "Ya, Bayar Sekarang" pesanan akan diproses
                        dan tidak dapat dibatalkan.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-3">
                  <button
                    onClick={closeModal}
                    className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-gray-300"
                  >
                    Batal
                  </button>
                  <button
                    onClick={handlePembayaran}
                    disabled={loading}
                    className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl font-medium hover:from-blue-600 hover:to-purple-700 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-300 transform hover:scale-105 disabled:opacity-50 disabled:transform-none"
                  >
                    {loading ? (
                      <span className="flex items-center justify-center">
                        <svg
                          className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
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
                        Memproses...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center">
                        <CheckCircle size={18} className="mr-2" />
                        Ya, Bayar Sekarang!
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header - Fixed */}
        <header className="bg-white shadow-sm flex-shrink-0">
          <div className="p-4 flex items-center">
            <button onClick={handleBackClick} className="mr-4">
              <ChevronLeft size={24} />
            </button>
            <h1 className="text-xl font-bold">Rincian Pesanan</h1>
          </div>
        </header>

        {/* Order Details - Scrollable */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-4 pb-20">
            {/* Customer Information Card */}
            <div className="bg-white rounded-lg shadow-md p-6 mb-4">
              <h2 className="text-lg font-semibold mb-4 flex items-center">
                <Info className="mr-2 text-blue-500" size={20} />
                Informasi Pelanggan
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center mb-3">
                  <User className="text-gray-500 mr-3" />
                  <div>
                    <div className="text-sm text-gray-500">Nama</div>
                    <div className="font-medium">{userName}</div>
                  </div>
                </div>

                <div className="flex items-center mb-3">
                  <Calendar className="text-gray-500 mr-3" />
                  <div>
                    <div className="text-sm text-gray-500">Waktu Pemesanan</div>
                    <div className="font-medium">{waktuPemesanan}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Order Information Card */}
            <div className="bg-white rounded-lg shadow-md p-6 mb-4">
              <h2 className="text-lg font-semibold mb-4 flex items-center">
                <Clipboard className="mr-2 text-blue-500" size={20} />
                Informasi Pesanan
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {idPesananWisata && (
                  <div className="flex items-start mb-3 p-3 bg-blue-50 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center">
                        <MapPin className="text-red-600 mr-2" size={16} />
                        <div className="text-sm font-semibold text-gray-700">
                          Pesanan Wisata
                        </div>
                      </div>
                      <div className="text-gray-800 font-mono mt-1 text-sm">
                        {idPesananWisata}
                      </div>
                      <div className="mt-2">{getStatusBadge("wisata")}</div>
                    </div>
                  </div>
                )}

                {idPesananResto && (
                  <div className="flex items-start mb-3 p-3 bg-green-50 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center">
                        <Utensils className="text-green-600 mr-2" size={16} />
                        <div className="text-sm font-semibold text-gray-700">
                          Pesanan Resto
                        </div>
                      </div>
                      <div className="text-gray-800 font-mono mt-1 text-sm">
                        {idPesananResto}
                      </div>
                      <div className="mt-2">{getStatusBadge("resto")}</div>
                    </div>
                  </div>
                )}

                {idBookingHotel && (
                  <div className="flex items-start mb-3 p-3 bg-purple-50 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center">
                        <Hotel className="text-purple-600 mr-2" size={16} />
                        <div className="text-sm font-semibold text-gray-700">
                          Booking Hotel
                        </div>
                      </div>
                      <div className="text-gray-800 font-mono mt-1 text-sm">
                        {idBookingHotel}
                      </div>
                      <div className="mt-2">{getStatusBadge("hotel")}</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Payment Summary */}
              <div className="mt-4 p-3 bg-yellow-50 rounded-lg">
                <div className="flex items-center mb-2">
                  <CreditCard className="text-yellow-600 mr-2" size={16} />
                  <div className="text-sm font-semibold text-gray-700">
                    Ringkasan Pembayaran
                  </div>
                </div>
                <div className="flex justify-between font-medium text-gray-800 mt-2">
                  <span>Total Harga:</span>
                  <span className="text-blue-600">
                    Rp {formatPrice(totalHarga)}
                  </span>
                </div>
              </div>
            </div>

            {/* Item Lists */}
            <div className="space-y-4">
              {/* Hotel Items */}
              {pesananHotel.length > 0 && (
                <div className="bg-white rounded-lg shadow-md overflow-hidden">
                  <div className="p-4 border-b border-purple-100 bg-purple-50 flex items-center">
                    <Hotel className="text-purple-600 mr-2" />
                    <h2 className="font-medium">Pesanan Hotel</h2>
                  </div>

                  {pesananHotel.map((item, index) => (
                    <div key={`hotel-${index}`} className="p-6 border-b">
                      <div className="flex flex-col md:flex-row md:items-start">
                        <img
                          src={`${process.env.REACT_APP_API_URL}${item.fotoHotel}`}
                          alt={item.namaTypeKamar}
                          className="w-full md:w-32 h-32 object-cover rounded-lg md:mr-6 mb-4 md:mb-0"
                          onError={(e) => {
                            e.target.src = "/placeholder.jpg";
                          }}
                        />
                        <div className="flex-1">
                          <div className="flex flex-col md:flex-row md:justify-between md:items-start">
                            <div>
                              <h3 className="text-lg font-bold">
                                {item.namaTypeKamar}
                              </h3>
                              <p className="text-gray-600 text-sm mt-1">
                                {item.namaHotel || "Hotel The Ugul-ugul"}
                              </p>
                            </div>
                            <div className="mt-2 md:mt-0 md:text-right">
                              <div className="font-bold text-blue-600 text-lg">
                                Rp {formatPrice(item.totalBayar)}
                              </div>
                              <div className="text-gray-500 text-sm">
                                Rp {formatPrice(item.hargaKamar)} x{" "}
                                {item.jumlahPesanKamar} kamar x{" "}
                                {item.durasi || 1} malam
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                            <div className="bg-gray-50 p-3 rounded-lg">
                              <h4 className="text-sm font-semibold mb-2 flex items-center">
                                <Calendar
                                  size={14}
                                  className="mr-1 text-gray-500"
                                />
                                Tanggal Menginap
                              </h4>
                              <p className="text-gray-800">
                                {formatDateRange(
                                  item.tanggalCheckin,
                                  item.tanggalCheckout
                                )}
                              </p>
                              <p className="text-xs text-gray-500 mt-1">
                                Check-in setelah 14:00, Check-out sebelum 12:00
                              </p>
                            </div>

                            <div className="bg-gray-50 p-3 rounded-lg">
                              <h4 className="text-sm font-semibold mb-2 flex items-center">
                                <Users
                                  size={14}
                                  className="mr-1 text-gray-500"
                                />
                                Detail Tamu & Kamar
                              </h4>
                              <div className="flex justify-between text-gray-800">
                                <span>Jumlah Kamar:</span>
                                <span className="font-medium">
                                  {item.jumlahPesanKamar}
                                </span>
                              </div>
                              <div className="flex justify-between text-gray-800">
                                <span>Jumlah Tamu:</span>
                                <span className="font-medium">
                                  {item.jumlahTamu || item.jumlahPesanKamar * 2}
                                </span>
                              </div>
                            </div>
                          </div>

                          {item.catatanBooking && (
                            <div className="mt-4 border-t pt-3">
                              <h4 className="text-sm font-semibold mb-1">
                                Catatan Booking:
                              </h4>
                              <p className="text-gray-600 text-sm">
                                {item.catatanBooking}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Restaurant Items */}
              {pesananResto.length > 0 && (
                <div className="bg-white rounded-lg shadow-md overflow-hidden">
                  <div className="p-4 border-b border-green-100 bg-green-50 flex items-center">
                    <Utensils className="text-green-600 mr-2" />
                    <h2 className="font-medium">Pesanan Resto</h2>
                  </div>

                  <div className="p-4 border-b bg-gray-50">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex items-center">
                        <div className="mr-2 w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                          <Coffee size={16} className="text-green-600" />
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">
                            Jenis Pesanan
                          </div>
                          <div className="font-medium">
                            {pesananResto[0]?.jenisPesanan || "Dine in"}
                          </div>
                        </div>
                      </div>

                      {pesananResto[0]?.jenisPesanan === "Dine in" &&
                        pesananResto[0]?.nomorMeja && (
                          <div className="flex items-center">
                            <div className="mr-2 w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                              <Tag size={16} className="text-green-600" />
                            </div>
                            <div>
                              <div className="text-xs text-gray-500">
                                Nomor Meja
                              </div>
                              <div className="font-medium">
                                {pesananResto[0]?.nomorMeja}
                              </div>
                            </div>
                          </div>
                        )}

                      {pesananResto[0]?.tanggalReservasi && (
                        <div className="flex items-center">
                          <div className="mr-2 w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                            <Calendar size={16} className="text-green-600" />
                          </div>
                          <div>
                            <div className="text-xs text-gray-500">
                              Tanggal Reservasi
                            </div>
                            <div className="font-medium">
                              {pesananResto[0]?.tanggalReservasi}
                            </div>
                          </div>
                        </div>
                      )}

                      {pesananResto[0]?.jamReservasi && (
                        <div className="flex items-center">
                          <div className="mr-2 w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                            <Clock size={16} className="text-green-600" />
                          </div>
                          <div>
                            <div className="text-xs text-gray-500">
                              Jam Reservasi
                            </div>
                            <div className="font-medium">
                              {pesananResto[0]?.jamReservasi}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {pesananResto.map((item, index) => (
                    <div key={`resto-${index}`} className="p-6 border-b">
                      <div className="flex flex-col md:flex-row md:items-start">
                        <img
                          src={
                            item.fotoMenu
                              ? item.fotoMenu.startsWith("/uploads")
                                ? `${process.env.REACT_APP_API_URL}${item.fotoMenu}`
                                : item.fotoMenu
                              : "/placeholder.jpg"
                          }
                          alt={item.namaMenu}
                          className="w-full md:w-32 h-32 object-cover rounded-lg md:mr-6 mb-4 md:mb-0"
                          onError={(e) => {
                            e.target.src = "/placeholder.jpg";
                          }}
                        />
                        <div className="flex-1">
                          <div className="flex flex-col md:flex-row md:justify-between md:items-start">
                            <div>
                              <h3 className="text-lg font-bold">
                                {item.namaMenu}
                              </h3>
                              <p className="text-gray-600 text-sm mt-1">
                                {item.deskripsiMenu ||
                                  item.kategoriMenu ||
                                  "Makanan Premium"}
                              </p>
                            </div>
                            <div className="mt-2 md:mt-0 md:text-right">
                              <div className="font-bold text-blue-600 text-lg">
                                Rp {formatPrice(item.totalBayar)}
                              </div>
                              <div className="text-gray-500 text-sm">
                                Rp {formatPrice(item.hargaMenu)} x{" "}
                                {item.jumlahPesan || item.jumlah || 1} pcs
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                            <div className="bg-gray-50 p-3 rounded-lg">
                              <h4 className="text-sm font-semibold mb-2 flex items-center">
                                <DollarSign
                                  size={14}
                                  className="mr-1 text-gray-500"
                                />
                                Detail Harga
                              </h4>
                              <div className="flex justify-between text-gray-800">
                                <span>Harga Menu:</span>
                                <span>Rp {formatPrice(item.hargaMenu)}</span>
                              </div>
                              <div className="flex justify-between text-gray-800">
                                <span>Jumlah:</span>
                                <span>
                                  {item.jumlahPesan || item.jumlah || 1}
                                </span>
                              </div>
                              {item.diskon && (
                                <div className="flex justify-between text-green-600">
                                  <span>Diskon:</span>
                                  <span>-Rp {formatPrice(item.diskon)}</span>
                                </div>
                              )}
                              <div className="flex justify-between text-gray-800 font-bold border-t mt-2 pt-2">
                                <span>Subtotal:</span>
                                <span>Rp {formatPrice(item.totalBayar)}</span>
                              </div>
                            </div>

                            <div className="bg-gray-50 p-3 rounded-lg">
                              <h4 className="text-sm font-semibold mb-2 flex items-center">
                                <Info
                                  size={14}
                                  className="mr-1 text-gray-500"
                                />
                                Info Tambahan
                              </h4>
                              {(item.catatanPesanan || item.catatan) && (
                                <div className="mb-2">
                                  <div className="text-xs text-gray-500">
                                    Catatan Pesanan:
                                  </div>
                                  <div className="text-sm text-gray-800">
                                    {item.catatanPesanan || item.catatan}
                                  </div>
                                </div>
                              )}
                              {item.levelKepedasan && (
                                <div>
                                  <div className="text-xs text-gray-500">
                                    Level Kepedasan:
                                  </div>
                                  <div className="text-sm text-gray-800">
                                    {item.levelKepedasan}
                                  </div>
                                </div>
                              )}
                              {!item.catatanPesanan &&
                                !item.catatan &&
                                !item.levelKepedasan && (
                                  <div className="text-sm text-gray-500 italic">
                                    Tidak ada catatan tambahan
                                  </div>
                                )}
                            </div>
                          </div>

                          {item.statusPesanan && (
                            <div className="mt-4 border-t pt-3">
                              <h4 className="text-sm font-semibold mb-1 flex items-center">
                                <Info
                                  size={14}
                                  className="mr-1 text-gray-500"
                                />
                                Status:
                              </h4>
                              <div className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded inline-block text-xs">
                                {item.statusPesanan}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Resto Note */}
                </div>
              )}

              {/* Tourism Items */}
              {pesananWisata.length > 0 && (
                <div className="bg-white rounded-lg shadow-md overflow-hidden">
                  <div className="p-4 border-b border-red-100 bg-red-50 flex items-center">
                    <MapPin className="text-red-600 mr-2" />
                    <h2 className="font-medium">Pesanan Wisata</h2>
                  </div>

                  <div className="p-4 border-b bg-gray-50">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex items-center">
                        <div className="mr-2 w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                          <Calendar size={16} className="text-red-600" />
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">
                            Tanggal Kunjungan
                          </div>
                          <div className="font-medium">
                            {pesananWisata[0]?.tanggalKunjungan || "-"}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center">
                        <div className="mr-2 w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                          <Clock size={16} className="text-red-600" />
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">
                            Jam Operasional
                          </div>
                          <div className="font-medium">
                            {pesananWisata[0]?.jamMulai || "-"} -{" "}
                            {pesananWisata[0]?.jamAkhir || "-"}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center">
                        <div className="mr-2 w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                          <BookOpen size={16} className="text-red-600" />
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">Pesanan</div>
                          <div className="font-medium">
                            {pesananWisata[0]?.jenisPesanan || "Loket"}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center">
                        <div className="mr-2 w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                          <Users size={16} className="text-red-600" />
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">
                            Total Pengunjung
                          </div>
                          <div className="font-medium">
                            {pesananWisata.reduce(
                              (sum, item) =>
                                sum + Number(item.jumlahTiket || 0),
                              0
                            )}{" "}
                            orang
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {pesananWisata.map((item, index) => (
                    <div key={`wisata-${index}`} className="p-6 border-b">
                      <div className="flex flex-col md:flex-row md:items-start">
                        <img
                          src={`${process.env.REACT_APP_API_URL}${item.fotoWisata}`}
                          alt={item.namaWisata}
                          className="w-full md:w-32 h-32 object-cover rounded-lg md:mr-6 mb-4 md:mb-0"
                          onError={(e) => {
                            e.target.src = "/placeholder.jpg";
                          }}
                        />
                        <div className="flex-1">
                          <div className="flex flex-col md:flex-row md:justify-between md:items-start">
                            <div>
                              <h3 className="text-lg font-bold">
                                {item.namaWisata}
                              </h3>
                            </div>
                            <div className="mt-2 md:mt-0 md:text-right">
                              <div className="font-bold text-blue-600 text-lg">
                                Rp {formatPrice(item.totalBayar)}
                              </div>
                              <div className="text-gray-500 text-sm">
                                Rp {formatPrice(item.hargaWisata)} x{" "}
                                {item.jumlahTiket} tiket
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                            <div className="bg-gray-50 p-3 rounded-lg">
                              <h4 className="text-sm font-semibold mb-2 flex items-center">
                                <DollarSign
                                  size={14}
                                  className="mr-1 text-gray-500"
                                />
                                Detail Tiket
                              </h4>
                              <div className="flex justify-between text-gray-800">
                                <span>Harga Tiket:</span>
                                <span>Rp {formatPrice(item.hargaWisata)}</span>
                              </div>
                              <div className="flex justify-between text-gray-800">
                                <span>Jumlah Tiket:</span>
                                <span>{item.jumlahTiket}</span>
                              </div>
                              {item.biayaTambahan && (
                                <div className="flex justify-between text-gray-800">
                                  <span>Biaya Tambahan:</span>
                                  <span>
                                    Rp {formatPrice(item.biayaTambahan)}
                                  </span>
                                </div>
                              )}
                              <div className="flex justify-between text-gray-800 font-bold border-t mt-2 pt-2">
                                <span>Subtotal:</span>
                                <span>Rp {formatPrice(item.totalBayar)}</span>
                              </div>
                            </div>

                            <div className="bg-gray-50 p-3 rounded-lg">
                              <h4 className="text-sm font-semibold mb-2 flex items-center">
                                <Info
                                  size={14}
                                  className="mr-1 text-gray-500"
                                />
                                Informasi Wisata
                              </h4>
                              <div className="text-sm text-gray-600">
                                <div className="mb-1">
                                  {item.deskripsiWisata ||
                                    "Tempat wisata populer dengan pemandangan yang indah dan fasilitas lengkap untuk seluruh keluarga."}
                                </div>
                                {item.jamBuka && item.jamTutup && (
                                  <div className="text-xs text-gray-500 mt-2">
                                    <Clock size={12} className="inline mr-1" />
                                    Jam operasional: {item.jamBuka} -{" "}
                                    {item.jamTutup}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          {item.catatanKunjungan && (
                            <div className="mt-4 border-t pt-3">
                              <h4 className="text-sm font-semibold mb-1">
                                Catatan Kunjungan:
                              </h4>
                              <p className="text-gray-600 text-sm">
                                {item.catatanKunjungan}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Wisata Note */}
                  <div className="p-4 bg-gray-50 border-t text-sm text-gray-600">
                    <div className="flex items-start">
                      <Info size={16} className="text-gray-400 mr-2 mt-0.5" />
                      <div>
                        <p>
                          E-tiket akan dikirimkan setelah pembayaran berhasil
                          dilakukan.
                        </p>
                        <p className="mt-1">
                          Mohon tunjukkan e-tiket saat memasuki area wisata.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Error message */}
            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mt-4">
                <p>{error}</p>
              </div>
            )}
          </div>
        </div>

        {/* Bottom payment bar - Fixed */}
        <div className="fixed bottom-0 left-0 right-0 bg-white shadow-t-md border-t border-gray-200 flex-shrink-0">
          <div className="flex justify-between items-center p-4">
            <div>
              <div className="text-sm">Total Pembayaran</div>
              <div className="font-bold text-blue-600 text-xl">
                Rp {formatPrice(totalHarga)}
              </div>
            </div>
            <button
              onClick={showPaymentConfirmation}
              className="bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white px-8 py-3 rounded-xl font-medium transition-all duration-200 transform hover:scale-105 shadow-lg hover:shadow-xl"
              disabled={totalHarga === 0}
            >
              <span className="flex items-center">
                <Sparkles size={18} className="mr-2" />
                Bayar Sekarang
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* CSS for animations */}
      <style jsx>{`
        @keyframes modalSlideIn {
          from {
            opacity: 0;
            transform: scale(0.7) translateY(-50px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }

        @keyframes modalSlideOut {
          from {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
          to {
            opacity: 0;
            transform: scale(0.7) translateY(-50px);
          }
        }

        .animate-modalSlideIn {
          animation: modalSlideIn 0.3s ease-out forwards;
        }

        .animate-modalSlideOut {
          animation: modalSlideOut 0.3s ease-in forwards;
        }
      `}</style>
    </div>
  );
};

export default RincianPelanggan;
