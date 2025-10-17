// ✅ FIXED: Complete TagihanHotel component with proper return statement
import React, { useState, useEffect, useRef } from "react";
import Swal from "sweetalert2";
import { LogOut, Printer } from "lucide-react";
import axios from "axios";
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  CreditCard,
  X,
  Package,
  ChefHat,
  Calendar,
  Eye,
  RefreshCw,
  Clock,
  CheckCircle,
} from "lucide-react";

const TagihanHotel = ({
  tagihan,
  visible,
  onClose,
  onPayment,
  onCheckout,
  onPrintNota,
  activeFilter = "",
  searchTerm = "",
  fetchCheckoutData,
  isCheckoutMode = false,
  checkoutList = [],
}) => {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [restaurantData, setRestaurantData] = useState(null);
  const [isLoadingRestaurant, setIsLoadingRestaurant] = useState(false);
  const [selectedTagihan, setSelectedTagihan] = useState(null);
  const [tagihanVisible, setTagihanVisible] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const manualRefreshTriggered = useRef(false);
  const [selectedBookingId, setSelectedBookingId] = useState(null);

  // ✅ CRITICAL: State for fresh billing data
  const [billingData, setBillingData] = useState(null);
  const navigate = useNavigate();

  // ✅ ADD: Ref untuk mencegah multiple refresh calls
  const refreshInProgress = useRef(false);
  const lastRefreshTime = useRef(0);
  const REFRESH_COOLDOWN = 3000; // 3 seconds cooldown

  // Format currency helper function
  const formatCurrency = (amount) => {
    const numAmount = Math.round(Number(amount) || 0);
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(numAmount);
  };

  // ✅ FIXED: Proper API call dengan cooldown protection
  const fetchFreshBillingData = async () => {
  const paymentId = tagihan?.idPembayaran || selectedTagihan?.idPembayaran;
  
  if (!paymentId) {
    console.warn("No payment ID found for refresh");
    return null;
  }

  setIsRefreshing(true);
  
  try {
    const response = await fetch(
      `${process.env.REACT_APP_API_URL}/checkout/refresh-billing/${paymentId}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-cache",
        },
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();

    if (result.success && result.data) {
      const { tagihan: freshTagihan, pembayaran: freshPembayaran } = result.data;

      // Update billing data
      const updatedBillingData = {
        hotelBill: freshTagihan?.tagihanHotel || 0,
        restaurantBill: freshTagihan?.tagihanRestaurant || 0,
        latePenalty: freshTagihan?.biayaKeterlambatan || 0,
        totalBill: freshTagihan?.totalTagihan || 0,
        totalPaid: freshTagihan?.totalSudahDibayar || 0,
        remainingBill: freshTagihan?.sisaTagihan || 0,
        isFullyPaid: freshPembayaran?.isLunas || false,
        statusPembayaran: freshPembayaran?.statusPembayaran || "pending",
        isLateCheckout: freshTagihan?.isLateCheckout || false,
      };

      setBillingData(updatedBillingData);

      // Update selected tagihan
      const updatedTagihan = {
        ...(selectedTagihan || tagihan),
        statusPembayaran: freshPembayaran?.statusPembayaran || "pending",
        sisaBayar: freshTagihan?.sisaTagihan || 0,
        totalTagihan: freshTagihan?.totalTagihan || 0,
        totalSudahDibayar: freshTagihan?.totalSudahDibayar || 0,
        isFullyPaid: freshPembayaran?.isLunas || false,
        biayaKeterlambatan: freshTagihan?.biayaKeterlambatan || 0,
        isLateCheckout: freshTagihan?.isLateCheckout || false,
      };

      setSelectedTagihan(updatedTagihan);

      // Show success notification
      Swal.fire({
        title: freshPembayaran?.isLunas ? "Berhasil!" : "Info",
        text: freshPembayaran?.isLunas
          ? "Pembayaran LUNAS! Data tagihan telah diperbarui."
          : "Data tagihan telah diperbarui.",
        icon: freshPembayaran?.isLunas ? "success" : "info",
        timer: 2000,
        showConfirmButton: false,
      });

      return updatedBillingData;
    } else {
      throw new Error(result.message || "Failed to fetch billing data");
    }
  } catch (error) {
    console.error("Error fetching billing data:", error);
    Swal.fire({
      title: "Error",
      text: "Gagal memuat data tagihan terbaru. Silakan coba lagi.",
      icon: "error",
      confirmButtonText: "OK",
    });
    return null;
  } finally {
    setIsRefreshing(false);
  }
};

  // ✅ Auto-refresh saat modal dibuka (tanpa Swal)
  // useEffect(() => {
  //   if (visible && tagihan?.idPembayaran) {
  //     setBillingData(null);
  //     setSelectedTagihan(null);

  //     const timeoutId = setTimeout(() => {
  //       fetchFreshBillingData(false); // 🔒 Swal tidak akan muncul karena manualRefreshTriggered tetap false
  //     }, 500);

  //     return () => clearTimeout(timeoutId);
  //   }
  // }, [visible, tagihan?.idPembayaran]);

  // // ✅ LISTEN FOR PAYMENT SUCCESS EVENT dengan debounce
  // useEffect(() => {
  //   let timeoutId;

  //   const handlePaymentSuccess = (event) => {
  //     if (event.detail?.paymentId === tagihan?.idPembayaran) {
  //       console.log("Payment success event detected, scheduling refresh");

  //       // Clear any existing timeout
  //       if (timeoutId) {
  //         clearTimeout(timeoutId);
  //       }

  //       // Schedule refresh with delay
  //       timeoutId = setTimeout(() => {
  //         fetchFreshBillingData(false);
  //       }, 2000); // Wait 2 seconds then refresh
  //     }
  //   };

  //   window.addEventListener("paymentSuccess", handlePaymentSuccess);
  //   return () => {
  //     window.removeEventListener("paymentSuccess", handlePaymentSuccess);
  //     if (timeoutId) {
  //       clearTimeout(timeoutId);
  //     }
  //   };
  // }, [tagihan?.idPembayaran]);

  // ✅ IMPROVED: Status check dengan priority order
  const getStatusPembayaran = () => {
    // Priority 1: Fresh billing data
    if (billingData) {
      return billingData.isFullyPaid ? "selesai" : "pending";
    }

    // Priority 2: Selected tagihan (updated data)
    if (selectedTagihan?.statusPembayaran) {
      return selectedTagihan.statusPembayaran;
    }

    // Priority 3: Original tagihan from props
    if (tagihan?.statusPembayaran) {
      return tagihan.statusPembayaran;
    }

    // Priority 4: Calculate from billing
    const billing = calculateBilling();

    // Periksa apakah semua komponen sudah dibayar
    const allComponentsPaid =
      billing.hotelRemaining <= 0 &&
      billing.restaurantRemaining <= 0 &&
      billing.penaltyRemaining <= 0;

    return allComponentsPaid ? "selesai" : "pending";
  };

  // ✅ IMPROVED: Checkout and print validation
  const canDoCheckout = () => {
    const status = getStatusPembayaran();
    return status === "selesai" || status === "lunas";
  };

  const canPrintNota = () => {
    const status = getStatusPembayaran();
    return status === "selesai" || status === "lunas";
  };

  const processCheckout = async (idBooking) => {
    try {
      console.log(`Attempting to checkout booking: ${idBooking}`);

      if (
        !idBooking ||
        typeof idBooking !== "string" ||
        idBooking.trim() === ""
      ) {
        throw new Error("ID Booking tidak valid atau kosong");
      }

      const staffId = localStorage.getItem("staffId") || "PT02";

      const confirmation = await Swal.fire({
        title: "Konfirmasi Checkout",
        text: "Apakah Anda yakin ingin melakukan checkout untuk tamu ini?",
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Ya, Checkout",
        cancelButtonText: "Batal",
      });

      if (!confirmation.isConfirmed) {
        return false;
      }

      const checkoutEndpoint = `${
        process.env.REACT_APP_API_URL
      }/checkout/${encodeURIComponent(idBooking)}`;
      console.log("Checkout endpoint:", checkoutEndpoint);

      const requestBody = {
        idPetugas: staffId,
        override: true,
      };

      const response = await fetch(checkoutEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP Error: ${response.status}`);
      }

      const data = await response.json();

      if (data.status === "success") {
        await Swal.fire({
          title: "Checkout Berhasil",
          text: data.message || "Tamu telah berhasil checkout.",
          icon: "success",
          confirmButtonText: "OK",
        });

        if (typeof fetchCheckoutData === "function") {
          await fetchCheckoutData(activeFilter, searchTerm);
        }

        if (typeof onClose === "function") {
          onClose();
        }

        return true;
      } else {
        throw new Error(
          data.message || "Checkout gagal - response tidak success"
        );
      }
    } catch (error) {
      console.error("Gagal checkout:", error);
      await Swal.fire({
        title: "Error",
        text: `Gagal melakukan checkout: ${error.message}`,
        icon: "error",
        confirmButtonText: "OK",
      });
      return false;
    }
  };

  // ✅ FIXED: handleCheckoutFromModal function
  const handleCheckoutFromModal = async () => {
    console.log("=== HANDLE CHECKOUT FROM MODAL ===");
    console.log("Full tagihan object:", tagihan);

    const billing = calculateBilling();
    const statusPembayaran = getStatusPembayaran();

    console.log("Status Pembayaran:", statusPembayaran);
    console.log("Can Checkout:", canDoCheckout());

    if (!tagihan) {
      await Swal.fire({
        title: "Error",
        text: "Data tagihan tidak ditemukan",
        icon: "error",
      });
      return;
    }

    // ✅ AMBIL ID BOOKING DENGAN BENAR
    const bookingId = tagihan.idBooking || tagihan.idPesanan;
    if (
      !bookingId ||
      typeof bookingId !== "string" ||
      bookingId.trim() === ""
    ) {
      await Swal.fire({
        title: "Error",
        text: "ID Booking tidak ditemukan atau tidak valid",
        icon: "error",
      });
      return;
    }

    if (!canDoCheckout()) {
      await fetchFreshBillingData(true);
      const updatedStatus = getStatusPembayaran();
      if (!canDoCheckout()) {
        Swal.fire({
          title: "Tidak Dapat Checkout",
          html: `
            <div style="text-align: left;">
              <p><strong>Status Pembayaran:</strong> ${updatedStatus}</p>
              <p><strong>Sisa Tagihan:</strong> Rp ${billing.remainingBill.toLocaleString(
                "id-ID"
              )}</p>
              <br>
              <p>Checkout hanya dapat dilakukan setelah semua pembayaran selesai.</p>
            </div>
          `,
          icon: "warning",
          confirmButtonText: "OK",
        });
        return;
      }
    }

    // ✅ PERBAIKAN: Kirim ID booking, bukan objek tagihan
    const success = await processCheckout(bookingId);

    if (success) {
      if (typeof onClose === "function") {
        onClose();
      }
      if (typeof onCheckout === "function") {
        onCheckout(tagihan);
      }
      return;
    }
  };

  // ✅ IMPROVED: Print handler dengan validation
  const handlePrintNotaFromModal = async () => {
      console.log('=== HANDLE PRINT NOTA FROM MODAL ===');
      console.log('tagihan:', tagihan);
      
      Swal.fire({
        title: 'Menyiapkan Nota...',
        text: 'Mohon tunggu sebentar',
        allowOutsideClick: false,
        didOpen: () => {
          Swal.showLoading();
        }
      });
      
      try {
        if (!canPrintNota()) {
          await fetchFreshBillingData(true);
        }
        
        const statusPembayaran = getStatusPembayaran();
        console.log('Status Pembayaran untuk Print:', statusPembayaran);
        
        if (!canPrintNota()) {
          Swal.close();
          Swal.fire({
            title: 'Tidak Dapat Mencetak Nota',
            text: 'Nota hanya dapat dicetak setelah pembayaran selesai.',
            icon: 'warning',
            confirmButtonText: 'OK'
          });
          return;
        }
    
        const idPembayaran = tagihan.idPembayaran;
        const idBooking = tagihan.idBooking || tagihan.idPesanan;
        
        if (!idPembayaran && !idBooking) {
          throw new Error('ID Pembayaran atau ID Booking tidak ditemukan');
        }
    
        let notaData = null;
        let apiUrl = '';
        
        if (idPembayaran) {
        // Gunakan API endpoint dengan ID Pembayaran
        apiUrl = `${process.env.REACT_APP_API_URL}/nota/${idPembayaran}`;
      } else if (idBooking) {
        // Gunakan API endpoint dengan ID Booking
        apiUrl = `${process.env.REACT_APP_API_URL}/nota/booking/${idBooking}`;
      }
    
        console.log('Fetching nota from:', apiUrl);
    
        const response = await fetch(apiUrl, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          }
        });
    
        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
        }
    
        const result = await response.json();
        
        if (result.status !== 'success') {
          throw new Error(result.message || 'Gagal mengambil data nota');
        }
        
        notaData = result.data;
        console.log('✅ Nota data from backend:', notaData);
    
        if (!notaData) {
          throw new Error('Data nota tidak ditemukan');
        }
    
        const transformedNotaData = {
          ...notaData,
          tanggalPembayaran: notaData.tanggalPembayaran 
            ? new Date(notaData.tanggalPembayaran).toLocaleDateString('id-ID')
            : new Date().toLocaleDateString('id-ID'),
          metodePembayaran: notaData.metodePembayaran || 'Tidak Diketahui',
          detailTagihan: notaData.detailTagihan || [],
          biayaKeterlambatan: notaData.biayaKeterlambatan || 0,
          totalKeseluruhan: notaData.totalKeseluruhan || notaData.totalTagihan || 0,
          rincianPembayaran: notaData.rincianPembayaran || [],
          allPaymentMethods: notaData.allPaymentMethods || []
        };
    
        console.log('✅ Transformed nota data:', transformedNotaData);
    
        Swal.close();
        if (typeof onClose === 'function') {
          onClose();
        }
    
        const routePath = '/resepsionis/hotel/cetak-nota';
        
        console.log('Navigating to:', routePath);
    
        navigate(routePath, {
          state: {
            notaData: transformedNotaData,
            fromModal: true,
            autoPrint: true,
            idPembayaran: idPembayaran,
            idBooking: idBooking,
            debugInfo: {
              originalData: notaData,
              apiUrl: apiUrl,
              timestamp: new Date().toISOString()
            }
          },
          replace: false
        });
    
        if (typeof onPrintNota === 'function') {
          onPrintNota(transformedNotaData);
        }
    
        setTimeout(() => {
          Swal.fire({
            title: 'Berhasil!',
            text: 'Mengarahkan ke halaman cetak nota...',
            icon: 'success',
            timer: 2000,
            showConfirmButton: false
          });
        }, 500);
    
      } catch (error) {
        console.error('❌ Error preparing print nota:', error);
        Swal.close();
        Swal.fire({
          title: 'Error',
          text: `Gagal menyiapkan nota: ${error.message}`,
          icon: 'error',
          confirmButtonText: 'OK',
          footer: 'Silakan coba lagi atau hubungi administrator'
        });
      }
    };
    
  const handlePrintNotaNewTab = async () => {
    console.log("=== HANDLE PRINT NOTA NEW TAB ===");

    if (!canPrintNota()) {
      await fetchFreshBillingData(true);
    }

    const statusPembayaran = getStatusPembayaran();

    if (!canPrintNota()) {
      Swal.fire({
        title: "Tidak Dapat Mencetak Nota",
        text: "Nota hanya dapat dicetak setelah pembayaran selesai.",
        icon: "warning",
        confirmButtonText: "OK",
      });
      return;
    }

    try {
      const idPembayaran = tagihan.idPembayaran;
      const idBooking = tagihan.idBooking || tagihan.idPesanan;

      if (!idPembayaran && !idBooking) {
        throw new Error("ID Pembayaran atau ID Booking tidak ditemukan");
      }

      // ✅ Prepare URL untuk nota
      let notaUrl = "";
      const baseUrl = window.location.origin;

      if (idPembayaran) {
        notaUrl = `${baseUrl}/resepsionis/hotel/cetak-nota/${idPembayaran}`;
      } else if (idBooking) {
        notaUrl = `${baseUrl}/resepsionis/hotel/cetak-nota/booking/${idBooking}`;
      }

      // ✅ Tambahkan parameter untuk auto print
      const urlParams = new URLSearchParams({
        autoPrint: "true",
        fromModal: "true",
      });

      notaUrl += `?${urlParams.toString()}`;

      console.log("Opening nota URL:", notaUrl);

      // ✅ Buka tab baru ke halaman nota
      const notaWindow = window.open(
        notaUrl,
        "_blank",
        "width=800,height=600,scrollbars=yes"
      );

      if (!notaWindow) {
        throw new Error(
          "Pop-up blocked. Mohon izinkan pop-up untuk membuka halaman nota."
        );
      }

      // ✅ Close modal
      if (typeof onClose === "function") {
        onClose();
      }

      // ✅ Success message
      Swal.fire({
        title: "Berhasil!",
        text: "Halaman nota telah dibuka di tab baru",
        icon: "success",
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error("Error opening print nota:", error);
      Swal.fire({
        title: "Error",
        text: `Gagal membuka nota: ${error.message}`,
        icon: "error",
        confirmButtonText: "OK",
      });
    }
  };

  // ✅ HELPER: Fungsi untuk validasi data sebelum print
  const validateNotaData = () => {
    const errors = [];

    if (!tagihan.idPembayaran && !tagihan.idBooking && !tagihan.idPesanan) {
      errors.push("ID Pembayaran atau ID Booking tidak ditemukan");
    }

    if (!tagihan.name && !tagihan.nama && !tagihan.namaCustomer) {
      errors.push("Nama pelanggan tidak ditemukan");
    }

    if (
      !tagihan.totalTagihan &&
      !tagihan.totalBill &&
      !billingData?.totalBill
    ) {
      errors.push("Total tagihan tidak ditemukan");
    }

    return {
      isValid: errors.length === 0,
      errors: errors,
    };
  };

  // ✅ CALCULATION LOGIC - matching your backend
const calculateBilling = () => {
  console.log('=== CALCULATE BILLING DEBUG ===');
  console.log('billingData:', billingData);
  console.log('selectedTagihan:', selectedTagihan);
  console.log('tagihan (props):', tagihan);
  console.log('restaurantData:', restaurantData);

  // Priority 1: Gunakan billingData jika tersedia
  if (billingData && typeof billingData === 'object') {
    console.log('Using billingData (fresh from API)');

    let finalRestaurantBill = Number(billingData.restaurantBill) || 0;

    if (restaurantData && restaurantData.totalRestaurantBills > 0) {
      finalRestaurantBill = restaurantData.totalRestaurantBills;
      console.log('Updated restaurant bill from restaurantData:', finalRestaurantBill);
    }

    // ✅ FIXED: Extract hotel bill properly
    const hotelBill = Number(billingData.hotelBill) || Number(billingData.totalTagihan) || 0;

    // ✅ PRIORITAS BIAYA KETERLAMBATAN DARI BACKEND DULU
    let latePenalty = Number(billingData.biayaKeterlambatan) || 0;

    // ✅ FALLBACK: HITUNG OTOMATIS JIKA TIDAK ADA DARI BACKEND
    if (latePenalty === 0 && billingData.checkoutExpected && billingData.checkoutActual) {
      const checkoutExpected = new Date(billingData.checkoutExpected);
      const checkoutActual = new Date(billingData.checkoutActual);
      const diffMs = checkoutActual - checkoutExpected;

      if (diffMs > 0) {
        const diffHours = Math.ceil(diffMs / (1000 * 60 * 60));
        latePenalty = diffHours * 10000;
        console.log(`Frontend calculated: Terlambat ${diffHours} jam, denda: Rp${latePenalty}`);
      }
    }

    // ✅ FALLBACK DARI PROPERTI LAIN
    if (latePenalty === 0) {
      latePenalty = Number(
        billingData.latePenalty ||
        billingData.dendaKeterlambatan ||
        billingData.biayaTerlambat ||
        0
      );
    }

    const hasUnpaidRestaurantOrders = restaurantData?.unpaidOrders?.length > 0 || 
    (tagihan?.restaurantOrders || []).some(order => !order.statusPembayaran);

    const newTotalBill = hotelBill + finalRestaurantBill + latePenalty;
    
    // ✅ FIXED: HOTEL SELALU LUNAS - SET HOTEL PAID = HOTEL BILL
    let hotelPaid = hotelBill; // Hotel selalu lunas
    
    // ✅ FIXED: Ambil pembayaran restaurant dan penalty dari billing data
    const restaurantPaidFromBilling = Number(billingData.restaurantPaid) || 0;
    const penaltyPaidFromBilling = Number(billingData.penaltyPaid) || 0;
    
    // Total paid = hotel (selalu lunas) + restaurant yang sudah dibayar + penalty yang sudah dibayar
    let totalPaid = hotelPaid + restaurantPaidFromBilling + penaltyPaidFromBilling;
    
    // ✅ FIXED: DISTRIBUSI PEMBAYARAN YANG BENAR
    let restaurantPaid = restaurantPaidFromBilling;
    let penaltyPaid = penaltyPaidFromBilling;

    // ✅ FALLBACK: Jika ada total paid dari field lain, distribusikan ke restaurant dan penalty saja
    const totalPaidFromField = Number(billingData.totalPaid) || Number(billingData.totalNominalBayar) || 0;
    if (totalPaidFromField > hotelBill && (restaurantPaid === 0 && penaltyPaid === 0)) {
      let remainingPayment = totalPaidFromField - hotelBill; // Kurangi hotel yang sudah pasti lunas

      // Distribusi ke restaurant dulu, baru penalty
      restaurantPaid = Math.min(finalRestaurantBill, remainingPayment);
      remainingPayment -= restaurantPaid;

      if (remainingPayment > 0) {
        penaltyPaid = Math.min(latePenalty, remainingPayment);
      }
      
      totalPaid = hotelPaid + restaurantPaid + penaltyPaid;
    }

    // ✅ HITUNG SISA TAGIHAN PER KATEGORI
    const hotelRemaining = 0; // Hotel selalu lunas, jadi remaining = 0
    const restaurantRemaining = Math.max(0, finalRestaurantBill - restaurantPaid);
    const penaltyRemaining = Math.max(0, latePenalty - penaltyPaid);
    
    const newRemainingBill = restaurantRemaining + penaltyRemaining; // Hotel tidak dihitung karena selalu lunas
    const isFullyPaid = newRemainingBill <= 0 && newTotalBill > 0 && !hasUnpaidRestaurantOrders;

    const result = {
      hotelBill,
      restaurantBill: finalRestaurantBill,
      latePenalty,
      totalBill: newTotalBill,
      totalPaid,
      remainingBill: newRemainingBill,
      isFullyPaid,
      hasUnpaidRestaurantOrders,
      isLateCheckout: latePenalty > 0,
      hotelPaid,
      restaurantPaid,
      penaltyPaid,
      hotelRemaining,
      restaurantRemaining,
      penaltyRemaining,
      statusPembayaran: isFullyPaid ? 'selesai' : 'pending',
      hotelPaidStatus: true, // Hotel selalu lunas
      restaurantPaidStatus: restaurantPaid >= finalRestaurantBill && finalRestaurantBill > 0,
      penaltyPaidStatus: penaltyPaid >= latePenalty && latePenalty > 0
    };

    console.log('✅ BILLING RESULT FROM billingData:', result);
    return result;
  }

  // Priority 2: selectedTagihan atau tagihan (fallback)
  const source = selectedTagihan || tagihan;

  if (!source || typeof source !== 'object') {
    console.log('❌ No valid source data found, returning default values');
    return {
      hotelBill: 0,
      restaurantBill: 0,
      latePenalty: 0,
      totalBill: 0,
      totalPaid: 0,
      remainingBill: 0,
      isFullyPaid: false,
      isLateCheckout: false,
      hotelPaid: 0,
      restaurantPaid: 0,
      penaltyPaid: 0,
      hotelRemaining: 0,
      restaurantRemaining: 0,
      penaltyRemaining: 0,
      statusPembayaran: 'pending',
      hotelPaidStatus: false,
      restaurantPaidStatus: false,
      penaltyPaidStatus: false
    };
  }

  console.log('Using source data:', selectedTagihan ? 'selectedTagihan' : 'tagihan');

  // ✅ EXTRACT HOTEL BILL
  let hotelBill = Number(
    source.tagihanHotel || 
    source.totalHotel || 
    source.hotelBill || 
    source.biayaKamar ||
    source.totalTagihan || 
    0
  );

  // ✅ EXTRACT RESTAURANT BILL - Prioritas dari restaurantData terbaru
  let restaurantBill = 0;
  if (restaurantData && restaurantData.totalRestaurantBills > 0) {
    restaurantBill = restaurantData.totalRestaurantBills;
    console.log('Using fresh restaurant data:', restaurantBill);
  } else {
    restaurantBill = Number(
      source.tagihanRestaurant || 
      source.totalRestaurant || 
      source.restaurantBill ||
      source.biayaRestaurant ||
      0
    );
  }

  // ✅ EXTRACT LATE PENALTY
  let latePenalty = Number(
    source.biayaKeterlambatan ||
    source.biayaTerlambat ||
    source.dendaKeterlambatan ||
    source.latePenalty ||
    0
  );

  // ✅ FALLBACK: HITUNG OTOMATIS JIKA TIDAK ADA
  if (latePenalty === 0 && source.checkoutExpected && source.checkoutActual) {
    const checkoutExpected = new Date(source.checkoutExpected);
    const checkoutActual = new Date(source.checkoutActual);
    const diffMs = checkoutActual - checkoutExpected;
    if (diffMs > 0) {
      const diffHours = Math.ceil(diffMs / (1000 * 60 * 60));
      latePenalty = diffHours * 10000;
      console.log(`Fallback calculated: Terlambat ${diffHours} jam, denda: Rp${latePenalty}`);
    }
  }

  // ✅ CALCULATE TOTAL BILL
  let totalBill = hotelBill + restaurantBill + latePenalty;
  
  // ✅ FIXED: HOTEL SELALU LUNAS
  let hotelPaid = hotelBill; // Hotel selalu dibayar penuh
  
  // ✅ EXTRACT PEMBAYARAN RESTAURANT DAN PENALTY SAJA
  let restaurantPaid = Number(source.restaurantPaid || source.restaurantSudahDibayar || 0);
  let penaltyPaid = Number(source.penaltyPaid || source.penaltySudahDibayar || 0);
  
  // ✅ HITUNG TOTAL PAID = HOTEL (LUNAS) + RESTAURANT + PENALTY
  let totalPaid = hotelPaid + restaurantPaid + penaltyPaid;
  
  // ✅ FALLBACK: Jika ada total paid dari field lain, tapi hotel sudah pasti lunas
  const totalPaidFromField = Number(
    source.totalSudahDibayar || 
    source.totalPaid || 
    source.jumlahBayar ||
    source.totalDibayar ||
    source.totalNominalBayar ||
    0
  );
  
  // Jika ada total paid dari field dan restaurant/penalty belum dihitung
  if (totalPaidFromField > 0 && restaurantPaid === 0 && penaltyPaid === 0) {
    let remainingPayment = Math.max(0, totalPaidFromField - hotelBill); // Kurangi hotel yang sudah lunas
    
    // Distribusi sisa pembayaran ke restaurant dan penalty
    restaurantPaid = Math.min(restaurantBill, remainingPayment);
    remainingPayment -= restaurantPaid;
    
    if (remainingPayment > 0) {
      penaltyPaid = Math.min(latePenalty, remainingPayment);
    }
    
    totalPaid = hotelPaid + restaurantPaid + penaltyPaid;
  }

  // ✅ HITUNG SISA TAGIHAN PER KATEGORI
  const hotelRemaining = 0; // Hotel selalu lunas
  const restaurantRemaining = Math.max(0, restaurantBill - restaurantPaid);
  const penaltyRemaining = Math.max(0, latePenalty - penaltyPaid);
  
  let remainingBill = restaurantRemaining + penaltyRemaining; // Hotel tidak dihitung
  const isFullyPaid = remainingBill <= 0 && totalBill > 0;
  const statusPembayaran = isFullyPaid ? 'selesai' : 'pending';
  const isLateCheckout = latePenalty > 0;

  console.log('✅ Bill calculation details:', {
    hotelBill, hotelPaid, hotelRemaining,
    restaurantBill, restaurantPaid, restaurantRemaining,
    latePenalty, penaltyPaid, penaltyRemaining,
    totalBill, totalPaid, remainingBill,
    sourceStatus: source.statusPembayaran
  });

  const result = {
    hotelBill,
    restaurantBill,
    latePenalty,
    totalBill,
    totalPaid,
    remainingBill,
    isFullyPaid,
    isLateCheckout,
    hotelPaid,
    restaurantPaid,
    penaltyPaid,
    hotelRemaining,
    restaurantRemaining,
    penaltyRemaining,
    statusPembayaran,
    hotelPaidStatus: true, // Hotel selalu lunas
    restaurantPaidStatus: restaurantPaid >= restaurantBill && restaurantBill > 0,
    penaltyPaidStatus: penaltyPaid >= latePenalty && latePenalty > 0
  };

  console.log('✅ BILLING RESULT FROM source:', result);
  return result;
};

// Helper function to extract numbers from object with multiple possible keys
const extractNumber = (obj, keys, fallback = 0) => {
  for (const key of keys) {
    if (obj[key] !== undefined && obj[key] !== null) {
      const num = Number(obj[key]);
      if (!isNaN(num)) return num;
    }
  }
  return Number(fallback) || 0;
};

// Helper function to calculate payment allocation
const calculatePaymentAllocation = (
  hotelBill,
  restaurantBill,
  latePenalty,
  totalPaid,
  hotelStatus
) => {
  let hotelPaid = 0;
  let restaurantPaid = 0;
  let penaltyPaid = 0;
  let remainingPayment = totalPaid;

  // Special case if hotel is marked as paid
  if (hotelStatus === "LUNAS" && hotelBill > 0) {
    hotelPaid = hotelBill;
    remainingPayment = Math.max(0, totalPaid - hotelPaid);
  }

  // Normal payment allocation
  if (remainingPayment > 0 && hotelPaid === 0) {
    hotelPaid = Math.min(hotelBill, remainingPayment);
    remainingPayment -= hotelPaid;
  }

  if (remainingPayment > 0) {
    restaurantPaid = Math.min(restaurantBill, remainingPayment);
    remainingPayment -= restaurantPaid;
  }

  if (remainingPayment > 0) {
    penaltyPaid = Math.min(latePenalty, remainingPayment);
  }

  return {
    hotelPaid,
    restaurantPaid,
    penaltyPaid,
    hotelRemaining: Math.max(0, hotelBill - hotelPaid),
    restaurantRemaining: Math.max(0, restaurantBill - restaurantPaid),
    penaltyRemaining: Math.max(0, latePenalty - penaltyPaid),
    hotelPaidStatus: hotelPaid >= hotelBill && hotelBill > 0,
    restaurantPaidStatus: restaurantPaid >= restaurantBill && restaurantBill > 0,
    penaltyPaidStatus: penaltyPaid >= latePenalty && latePenalty > 0,
  };
};

  // ✅ MANUAL REFRESH dengan better UX dan cooldown protection
  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      // Refresh main billing data
      if (fetchCheckoutData) {
        await fetchCheckoutData();
      }

      // ✅ IMPORTANT: Also refresh restaurant data
      await loadRestaurantData(true);

      // Add small delay for better UX
      await new Promise((resolve) => setTimeout(resolve, 500));
    } catch (error) {
      console.error("Error refreshing data:", error);
    } finally {
      setIsRefreshing(false);
    }
  };

  // ✅ ADD: Method to trigger refresh from parent component
  const refreshFromParent = async () => {
    await fetchFreshBillingData(false);
  };

  // Load restaurant data when component mounts or tagihan changes
  useEffect(() => {
    if (visible && tagihan && (tagihan.idPesanan || tagihan.idBooking)) {
      loadRestaurantData();
    }
  }, [visible, tagihan?.idPesanan, tagihan?.idBooking]);

  // PERBAIKAN: Enhanced function to load restaurant orders data dengan penanganan akumulatif
  const loadRestaurantData = async (shouldUpdateBilling = true) => {
    const bookingId = tagihan?.idPesanan || tagihan?.idBooking;
    if (!bookingId) {
      console.log("No booking ID found for restaurant data");
      return;
    }

    try {
      setIsLoadingRestaurant(true);
      console.log(`=== LOADING RESTAURANT DATA FOR BOOKING: ${bookingId} ===`);

      // Multiple endpoints to try
      const endpoints = [
        `${process.env.REACT_APP_API_URL}/checkout/restaurant-bills/${bookingId}`,
        `${process.env.REACT_APP_API_URL}/restaurant/all-bills/${bookingId}`,
        `${process.env.REACT_APP_API_URL}/checkout/billing-resto/${bookingId}`,
        `${process.env.REACT_APP_API_URL}/checkout/all-restaurant-orders/${bookingId}`,
      ];

      let allOrders = [];
      let foundValidData = false;

      // Try all endpoints and collect ALL orders from successful responses
      for (const endpoint of endpoints) {
        try {
          console.log(`Trying endpoint: ${endpoint}`);
          const response = await fetch(endpoint);

          if (response.ok) {
            const result = await response.json();
            console.log(`Response from ${endpoint}:`, result);

            if (result.status === "success" && result.data) {
              let orders = [];

              // Handle different response structures
              if (
                result.data.restaurantOrders &&
                Array.isArray(result.data.restaurantOrders)
              ) {
                orders = result.data.restaurantOrders;
              } else if (
                result.data.relevantOrders &&
                Array.isArray(result.data.relevantOrders)
              ) {
                orders = result.data.relevantOrders;
              }

              if (orders.length > 0) {
                console.log(`Found ${orders.length} orders from ${endpoint}`);

                // Add orders to collection, avoiding duplicates based on order ID
                orders.forEach((order) => {
                  const orderId = order.id || order.idPesanan || order.orderId;
                  const existingOrder = allOrders.find((existing) => {
                    const existingId =
                      existing.id || existing.idPesanan || existing.orderId;
                    return existingId === orderId;
                  });

                  if (!existingOrder && orderId) {
                    allOrders.push({
                      ...order,
                      source: endpoint, // Track where this order came from
                    });
                  }
                });

                foundValidData = true;
              }
            }
          }
        } catch (error) {
          console.log(`Error with endpoint ${endpoint}:`, error);
        }
      }

      if (foundValidData && allOrders.length > 0) {
        // Calculate total from all collected orders
        const totalRestaurantBills = allOrders.reduce((sum, order) => {
          const orderTotal = parseFloat(
            order.totalAmount ||
              order.totalBayar ||
              order.total ||
              order.amount ||
              0
          );
          console.log(
            `Order ${order.id || order.idPesanan || "unknown"}: ${orderTotal}`
          );
          return sum + orderTotal;
        }, 0);

        console.log(`=== FINAL CALCULATION ===`);
        console.log(`Total Orders Found: ${allOrders.length}`);
        console.log(`Total Amount: ${totalRestaurantBills}`);
        console.log(
          `Orders:`,
          allOrders.map((o) => ({
            id: o.id || o.idPesanan,
            amount: o.totalAmount || o.totalBayar || o.total,
            source: o.source,
          }))
        );

        const newRestaurantData = {
          restaurantOrders: allOrders,
          totalRestaurantBills: totalRestaurantBills,
        };

        setRestaurantData(newRestaurantData);

        // ✅ IMPORTANT: Data restaurant sudah diupdate, calculateBilling akan otomatis menggunakan data terbaru
        if (shouldUpdateBilling) {
          console.log(
            "Restaurant data updated, billing will be recalculated automatically"
          );
          // No need for manual callback - calculateBilling will use the updated restaurantData
        }
      } else {
        // Final fallback to tagihan data
        console.log(
          "All endpoints failed or no orders found, using tagihan fallback..."
        );
        if (tagihan.restaurantOrders && tagihan.restaurantOrders.length > 0) {
          const fallbackTotal = tagihan.restaurantOrders.reduce(
            (sum, order) => {
              const orderTotal = parseFloat(
                order.totalAmount ||
                  order.totalBayar ||
                  order.total ||
                  order.amount ||
                  0
              );
              return sum + orderTotal;
            },
            0
          );

          console.log(`Fallback total calculated: ${fallbackTotal}`);

          setRestaurantData({
            restaurantOrders: tagihan.restaurantOrders,
            totalRestaurantBills: fallbackTotal,
          });
        } else {
          console.log("No restaurant data found anywhere");
          setRestaurantData({
            restaurantOrders: [],
            totalRestaurantBills: 0,
          });
        }
      }
    } catch (error) {
      console.error("Error loading restaurant data:", error);
    } finally {
      setIsLoadingRestaurant(false);
    }
  };

  // Enhanced function to refresh restaurant orders
  const refreshRestaurantOrders = async () => {
    try {
      setIsRefreshing(true);

      // Load fresh restaurant data
      await loadRestaurantData();

      // Also refresh the main checkout data
      if (fetchCheckoutData) {
        await fetchCheckoutData(activeFilter, searchTerm);
      }

      // Calculate new totals
      const billing = calculateBilling();

      // Enhanced success message
      alert(
        `✅ Data berhasil di-refresh!\n\n📊 Ringkasan Tagihan:\n• Total Pesanan Restaurant: ${formatCurrency(
          billing.restaurantBill
        )}\n• Total Keseluruhan: ${formatCurrency(
          billing.totalBill
        )}\n• Sisa Tagihan: ${formatCurrency(billing.remainingBill)}`
      );
    } catch (error) {
      console.error("Error refreshing restaurant orders:", error);
      alert("❌ Gagal refresh data restaurant. Silakan coba lagi.");
    } finally {
      setIsRefreshing(false);
    }
  };

  const billingTagihan = useMemo(() => calculateBilling(), [tagihan]);

  // View restaurant order details
  const viewRestaurantOrder = async (idPesananResto) => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/hotel-orders/${idPesananResto}`
      );
      if (!response.ok) throw new Error("Gagal mengambil detail pesanan");

      const result = await response.json();
      if (result.success) {
        const orderData = result.data;

        // Enhanced modal creation
        createEnhancedModal(orderData);
      }
    } catch (error) {
      console.error("Error viewing restaurant order:", error);
      alert(
        "❌ Gagal mengambil detail pesanan restaurant\n\nSilakan coba lagi atau hubungi administrator."
      );
    }
  };

  // Enhanced modal creation with proper data mapping
  const createEnhancedModal = (orderData) => {
    // Format functions
    const formatDate = (dateString) => {
      if (!dateString) return "Tidak diketahui";
      const date = new Date(dateString);
      return date.toLocaleDateString("id-ID", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    };

    const formatStatus = (status) => {
      const statusMap = {
        // 'pending': 'Menunggu Konfirmasi',
        confirmed: "Dikonfirmasi",
        preparing: "Sedang Dipersiapkan",
        ready: "Siap Diantar",
        delivered: "Sudah Diantar",
        diantar: "Sudah Diantar",
        completed: "Selesai",
        ditagihkan: "Sudah Ditagihkan",
        cancelled: "Dibatalkan",
        undefined: "Status Belum Diperbarui",
      };
      return statusMap[status] || status || "Status Tidak Diketahui";
    };

    const getStatusColor = (status) => {
      const colorMap = {
        pending: "#f59e0b",
        confirmed: "#3b82f6",
        preparing: "#f97316",
        ready: "#8b5cf6",
        delivered: "#10b981",
        diantar: "#10b981",
        completed: "#059669",
        ditagihkan: "#6366f1",
        cancelled: "#ef4444",
      };
      return colorMap[status] || "#6b7280";
    };

    // Proper data extraction with fallbacks
    const customerName =
      orderData.customer?.name ||
      orderData.customerName ||
      orderData.nama ||
      "Nama tidak tersedia";
    const orderStatus =
      orderData.status || orderData.statusPesanan || "undefined";
    const orderDate =
      orderData.orderDate ||
      orderData.tanggalPesan ||
      orderData.createdAt ||
      new Date().toISOString();
    const deliveryDate =
      orderData.deliveryDate || orderData.tanggalDelivery || null;

    // Create modal overlay
    const modalOverlay = document.createElement("div");
    modalOverlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: rgba(0, 0, 0, 0.6);
      backdrop-filter: blur(4px);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 10000;
      animation: fadeIn 0.3s ease-out;
    `;

    // Add CSS animations
    const style = document.createElement("style");
    style.textContent = `
      @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      @keyframes slideIn {
        from { transform: scale(0.9) translateY(20px); opacity: 0; }
        to { transform: scale(1) translateY(0); opacity: 1; }
      }
      .modal-scroll::-webkit-scrollbar {
        width: 8px;
      }
      .modal-scroll::-webkit-scrollbar-track {
        background: #f1f5f9;
        border-radius: 4px;
      }
      .modal-scroll::-webkit-scrollbar-thumb {
        background: #cbd5e1;
        border-radius: 4px;
      }
      .modal-scroll::-webkit-scrollbar-thumb:hover {
        background: #94a3b8;
      }
    `;
    document.head.appendChild(style);

    // Create modal content
    const modalContent = document.createElement("div");
    modalContent.style.cssText = `
      background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
      border-radius: 20px;
      max-width: 800px;
      width: 90%;
      max-height: 90vh;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
      animation: slideIn 0.3s ease-out;
      border: 1px solid rgba(255, 255, 255, 0.2);
      overflow: hidden;
    `;

    // Create items list HTML
    const itemsHTML =
      orderData.items
        ?.map(
          (item) => `
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin-bottom: 12px;">
        <div style="display: flex; justify-content: between; align-items: start; margin-bottom: 8px;">
          <h4 style="color: #1e293b; font-weight: 600; margin: 0; font-size: 16px;">${
            item.menuName || item.name || "Menu tidak tersedia"
          }</h4>
          <span style="background: #3b82f6; color: white; padding: 4px 8px; border-radius: 6px; font-size: 12px; font-weight: 500;">
            ${item.quantity || 1}x
          </span>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px; font-size: 14px; color: #64748b;">
          <div>📝 ${item.category || "Kategori tidak tersedia"}</div>
          <div>🏷️ ${item.type || "Tipe tidak tersedia"}</div>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div style="font-size: 14px; color: #64748b;">
            ${formatCurrency(item.price || 0)} × ${item.quantity || 1}
          </div>
          <div style="font-weight: 600; color: #059669; font-size: 16px;">
            ${formatCurrency(
              item.subtotal || (item.price || 0) * (item.quantity || 1)
            )}
          </div>
        </div>
        ${
          item.notes
            ? `<div style="margin-top: 8px; padding: 8px; background: #fef3c7; border-radius: 6px; font-size: 13px; color: #92400e;">
          💭 <strong>Catatan:</strong> ${item.notes}
        </div>`
            : ""
        }
      </div>
    `
        )
        .join("") ||
      '<div style="text-align: center; color: #64748b; padding: 20px;">Tidak ada item pesanan</div>';

    modalContent.innerHTML = `
      <!-- Header -->
      <div style="background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%); padding: 24px; color: white; position: relative; overflow: hidden;">
        <div style="position: absolute; top: -50%; right: -50%; width: 200%; height: 200%; background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%); pointer-events: none;"></div>
        <div style="display: flex; justify-content: space-between; align-items: center; position: relative; z-index: 1;">
          <div>
            <h2 style="margin: 0; font-size: 24px; font-weight: 700; margin-bottom: 4px;">🍽️ Detail Pesanan Restaurant</h2>
            <p style="margin: 0; opacity: 0.9; font-size: 14px;">ID Pesanan: ${
              orderData.id || "Tidak tersedia"
            }</p>
          </div>
          <button onclick="this.closest('[style*=fixed]').remove(); document.head.removeChild(document.head.lastElementChild);" 
                  style="background: rgba(255,255,255,0.2); border: none; color: white; width: 40px; height: 40px; border-radius: 50%; cursor: pointer; font-size: 20px; display: flex; align-items: center; justify-content: center; transition: all 0.2s;"
                  onmouseover="this.style.background='rgba(255,255,255,0.3)'; this.style.transform='scale(1.1)'"
                  onmouseout="this.style.background='rgba(255,255,255,0.2)'; this.style.transform='scale(1)'">
            ✕
          </button>
        </div>
      </div>
      
      <!-- Content -->
      <div class="modal-scroll" style="padding: 24px; max-height: calc(90vh - 120px); overflow-y: auto;">
        
        <!-- Status Badge -->
        <div style="text-align: center; margin-bottom: 24px;">
          ${
            orderData.paymentStatus
              ? '<span style="background: #059669; color: white; padding: 8px 16px; border-radius: 20px; font-weight: 500; font-size: 14px; margin-left: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">✅ Sudah Dibayar</span>'
              : ""
          }
        </div>
        
        <!-- Info Cards -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; margin-bottom: 24px;">
          
          <!-- Customer Info -->
          <div style="background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%); border: 1px solid #0ea5e9; border-radius: 16px; padding: 20px;">
            <h3 style="color: #0c4a6e; margin: 0 0 16px 0; font-size: 18px; font-weight: 600; display: flex; align-items: center; gap: 8px;">
              👤 Informasi Customer
            </h3>
            <div style="space-y: 12px;">
              <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
                <div style="background: #0ea5e9; color: white; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 600;">
                  ${customerName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div style="font-weight: 600; color: #0c4a6e; font-size: 16px;">${customerName}</div>
                </div>
              </div>
              <div style="color: #0369a1; font-size: 14px;">
                📋 Tipe Layanan: ${orderData.orderType || "Room Service"}
              </div>
            </div>
          </div>
          
          <!-- Order Info -->
          <div style="background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%); border: 1px solid #22c55e; border-radius: 16px; padding: 20px;">
            <h3 style="color: #14532d; margin: 0 0 16px 0; font-size: 18px; font-weight: 600; display: flex; align-items: center; gap: 8px;">
              📅 Informasi Pesanan
            </h3>
            <div style="space-y: 8px;">
              <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px; color: #166534;">
                <span style="font-size: 16px;">📝</span>
                <span style="font-size: 14px;"><strong>Tanggal Pesan:</strong></span>
              </div>
              <div style="color: #15803d; font-size: 14px; margin-left: 24px; margin-bottom: 12px;">
                ${formatDate(orderDate)}
              </div>
              
              ${
                deliveryDate
                  ? `
              <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px; color: #166534;">
                <span style="font-size: 16px;">🚚</span>
                <span style="font-size: 14px;"><strong>Waktu Pengiriman:</strong></span>
              </div>
              <div style="color: #15803d; font-size: 14px; margin-left: 24px;">
                ${formatDate(deliveryDate)}
              </div>
              `
                  : `
              <div style="color: #15803d; font-size: 14px; font-style: italic;">
                ⏰ Waktu pengiriman belum ditentukan
              </div>
              `
              }
            </div>
          </div>
        </div>
        
        <!-- Items Section -->
        <div style="background: white; border: 2px solid #e2e8f0; border-radius: 16px; padding: 24px; margin-bottom: 24px;">
          <h3 style="color: #1e293b; margin: 0 0 20px 0; font-size: 20px; font-weight: 600; display: flex; align-items: center; gap: 8px;">
            🍽️ Detail Pesanan
            <span style="background: #3b82f6; color: white; padding: 4px 12px; border-radius: 12px; font-size: 14px; font-weight: 500;">
              ${orderData.items?.length || 0} item
            </span>
          </h3>
          <div>
            ${itemsHTML}
          </div>
        </div>
        
        <!-- Payment Summary -->
        <div style="background: linear-gradient(135deg, #fefce8 0%, #fef3c7 100%); border: 2px solid #f59e0b; border-radius: 16px; padding: 24px;">
          <h3 style="color: #92400e; margin: 0 0 16px 0; font-size: 20px; font-weight: 600; display: flex; align-items: center; gap: 8px;">
            💰 Rincian Pembayaran
          </h3>
          
          <div style="display: flex; justify-content: space-between; align-items: center; padding: 16px; background: white; border-radius: 12px; margin-bottom: 16px;">
            <span style="font-size: 18px; font-weight: 600; color: #92400e;">Total Pembayaran:</span>
            <span style="font-size: 24px; font-weight: 700; color: #059669;">
              ${formatCurrency(orderData.totalAmount || 0)}
            </span>
          </div>
          
          <div style="background: ${
            orderData.paymentStatus ? "#dcfce7" : "#fef3c7"
          }; border: 1px solid ${
      orderData.paymentStatus ? "#22c55e" : "#f59e0b"
    }; border-radius: 10px; padding: 16px;">
            <p style="margin: 0; color: ${
              orderData.paymentStatus ? "#166534" : "#92400e"
            }; font-size: 14px; line-height: 1.5;">
              ${
                orderData.paymentStatus
                  ? "🎉 Pembayaran sudah diterima dan dikonfirmasi."
                  : "📋 Pesanan restaurant akan dibayar bersamaan dengan tagihan hotel saat checkout."
              }
            </p>
          </div>
        </div>
        
      </div>
      
      <!-- Footer -->
      <div style="background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 24px; display: flex; justify-content: center;">
        <button onclick="this.closest('[style*=fixed]').remove(); document.head.removeChild(document.head.lastElementChild);" 
                style="background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%); color: white; border: none; padding: 12px 32px; border-radius: 25px; cursor: pointer; font-weight: 600; font-size: 16px; box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3); transition: all 0.2s;"
                onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 16px rgba(59, 130, 246, 0.4)'"
                onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 12px rgba(59, 130, 246, 0.3)'">
          Tutup Detail
        </button>
      </div>
    `;

    modalOverlay.appendChild(modalContent);
    document.body.appendChild(modalOverlay);

    // Close on overlay click
    modalOverlay.addEventListener("click", (e) => {
      if (e.target === modalOverlay) {
        modalOverlay.remove();
        document.head.removeChild(style);
      }
    });

    // Close on escape key
    const handleEscape = (e) => {
      if (e.key === "Escape") {
        modalOverlay.remove();
        document.head.removeChild(style);
        document.removeEventListener("keydown", handleEscape);
      }
    };
    document.addEventListener("keydown", handleEscape);
  };

  const createCustomModal = (orderData, orderInfo) => {
    // Buat modal overlay
    const modalOverlay = document.createElement("div");
    modalOverlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0,0,0,0.5);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 9999;
    `;

    // Buat modal content
    const modalContent = document.createElement("div");
    modalContent.style.cssText = `
      background: white;
      padding: 20px;
      border-radius: 8px;
      max-width: 600px;
      max-height: 80vh;
      overflow-y: auto;
      box-shadow: 0 4px 20px rgba(0,0,0,0.15);
    `;

    modalContent.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
        <h3 style="margin: 0; color: #333;">Detail Pesanan Restaurant</h3>
        <button onclick="this.closest('[style*=fixed]').remove()" style="background: none; border: none; font-size: 20px; cursor: pointer; color: #666;">&times;</button>
      </div>
      <pre style="white-space: pre-wrap; font-family: monospace; font-size: 12px; line-height: 1.4; color: #333;">${orderInfo}</pre>
      <div style="text-align: center; margin-top: 15px;">
        <button onclick="this.closest('[style*=fixed]').remove()" style="background: #007bff; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer;">Tutup</button>
      </div>
    `;

    modalOverlay.appendChild(modalContent);
    document.body.appendChild(modalOverlay);

    // Close on overlay click
    modalOverlay.addEventListener("click", (e) => {
      if (e.target === modalOverlay) {
        modalOverlay.remove();
      }
    });
  };

  const refreshBillingData = async (idBooking) => {
  try {
    console.log(`🔄 Refreshing billing data for booking: ${idBooking}`);
    
    const response = await axios.get(
      `${process.env.REACT_APP_API_URL}/checkout/refresh-billing/${idBooking}`
    );

    if (response.data.success) {
      console.log(`✅ Billing data refreshed successfully`);
      return response.data.data;
    } else {
      console.error("❌ Gagal mengambil data tagihan terbaru:", response.data.message);
      return null;
    }
  } catch (error) {
    console.error("❌ Error saat refreshBillingData:", error);
    return null;
  }
};

const fetchDetailBooking = async (idBooking) => {
  try {
    console.log(`📋 Fetching detail booking: ${idBooking}`);
    
    const response = await axios.get(
      `${process.env.REACT_APP_API_URL}/checkout/detail-booking/${idBooking}`
    );

    if (response.data.success) {
      console.log(`✅ Detail booking fetched successfully`);
      return response.data.data;
    } else {
      console.error("❌ Gagal mengambil detail booking:", response.data.message);
      return null;
    }
  } catch (error) {
    console.error("❌ Error saat fetchDetailBooking:", error);
    return null;
  }
};

  // Simple payment handler for demonstration - FIXED: Use window.confirm instead of confirm
 const handleBayarTagihan = async (id) => {
  try {
    // ✅ STEP 1: Cek status pembayaran terlebih dahulu
    console.log(`🔍 Checking payment status for booking ID: ${id}`);
    
    const paymentResponse = await fetch(
      `${process.env.REACT_APP_API_URL}/checkout/find-payment/${id}`
    );
    const paymentResult = await paymentResponse.json();
    
    // ✅ STEP 2: Validasi status pembayaran
    if (paymentResult.status === "success" && paymentResult.data) {
      const currentStatus = paymentResult.data.statusPembayaran;
      console.log(`📊 Current payment status: ${currentStatus}`);
      
      // Jika status sudah LUNAS, tidak perlu bayar lagi
      if (currentStatus === "LUNAS" || currentStatus === "lunas") {
        alert("Pembayaran sudah lunas. Tidak ada tagihan yang perlu dibayar.");
        return;
      }
    }

    // ✅ STEP 3: Hitung tagihan yang masih perlu dibayar
    const billing = calculateBilling();
    console.log(`💰 Billing calculation:`, billing);

    if (billing.remainingBill <= 0) {
      alert("Tidak ada sisa pembayaran yang perlu dilakukan.");
      return;
    }

    // ✅ STEP 4: Konfirmasi pembayaran
    const confirmed = window.confirm(
      `Anda akan membayar tagihan sebesar ${formatCurrency(
        billing.remainingBill
      )}. Lanjutkan?`
    );

    if (!confirmed) return;

    // ✅ STEP 5: Tentukan payment ID dan metode
    let paymentId;
    let metodePembayaran = "";

    if (paymentResult.status === "success" && paymentResult.data) {
      // Jika ada data pembayaran, ambil id dan metode pembayaran sebelumnya
      paymentId = paymentResult.data.idPembayaran;
      metodePembayaran = paymentResult.data.metodePembayaran || "";
      console.log("✅ Using existing payment ID:", paymentId);
    } else {
      // Jika tidak ada pembayaran, pakai booking ID (akan buat baru)
      paymentId = id;
      metodePembayaran = "Tunai"; // Default metode jika baru
      console.log("✅ Using booking ID (will create new payment):", paymentId);
    }

    // ✅ STEP 6: Proses pembayaran
    const response = await fetch(
      `${process.env.REACT_APP_API_URL}/checkout/${paymentId}/proses-pembayaran`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          metodePembayaran: "QRIS",
          amount: billing.remainingBill,
          idPetugas: "PTG02",
          usePaymentId: paymentResult.status === "success", // True jika pakai idPembayaran
        }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Pembayaran gagal");
    }

    // ✅ STEP 7: Tampilkan notifikasi sukses
    alert(
      `Pembayaran sebesar ${formatCurrency(
        billing.remainingBill
      )} berhasil diproses!`
    );

    // ✅ STEP 8: Refresh data setelah pembayaran
    console.log("🔄 Refreshing data after payment...");
    
    await refreshBillingData(id);
    await fetchDetailBooking(id);

    // ✅ STEP 9: Callback dan refresh list
    if (onPayment) onPayment(id);
    if (fetchCheckoutData) await fetchCheckoutData(activeFilter, searchTerm);
    
    console.log("✅ Payment completed successfully, data refreshed");

  } catch (error) {
    console.error("❌ Payment error:", error);
    alert(`Pembayaran gagal: ${error.message}`);
  }
};

  if (!visible || !tagihan) {
    return null;
  }

  const validatePaymentStatus = async (idBooking) => {
  try {
    const response = await fetch(
      `${process.env.REACT_APP_API_URL}/checkout/find-payment/${idBooking}`
    );
    const result = await response.json();
    
    if (result.status === "success" && result.data) {
      return {
        exists: true,
        status: result.data.statusPembayaran,
        paymentId: result.data.idPembayaran,
        data: result.data
      };
    }
    
    return {
      exists: false,
      status: "pending",
      paymentId: null,
      data: null
    };
  } catch (error) {
    console.error("Error validating payment status:", error);
    return {
      exists: false,
      status: "pending",
      paymentId: null,
      data: null
    };
  }
};

// ✅ PERBAIKAN UNTUK handleTagihanSuccess 
// Tambahkan/update function ini di component Anda:
const handleTagihanSuccess = async (tagihanData, idPembayaran) => {
  console.log(`✅ Tagihan data received:`, {
    idPembayaran: tagihanData.idPembayaran || idPembayaran,
    idBooking: tagihanData.idBooking,
    statusPembayaran: tagihanData.statusPembayaran,
  });

  // ✅ VALIDASI STATUS PAYMENT REAL-TIME
  const paymentValidation = await validatePaymentStatus(idPembayaran);
  console.log(`📊 Real-time payment validation:`, paymentValidation);

  // Proses data tagihan dengan status yang benar
  const processedData = {
    ...tagihanData,
    idPembayaran: tagihanData.idPembayaran || idPembayaran,
    idPesanan: tagihanData.idPesanan || tagihanData.idBooking,
    idBooking: tagihanData.idBooking,
    // ✅ GUNAKAN STATUS DARI VALIDASI, BUKAN DARI DATA LAMA
    statusPembayaran: paymentValidation.status || tagihanData.statusPembayaran || "pending",
  };

  console.log(`✅ Processed tagihan data:`, processedData);

  // Set data tagihan dan tampilkan komponen
  setSelectedTagihan(processedData);
  setSelectedBookingId(tagihanData.idBooking);
  setTagihanVisible(true);

  console.log(`✅ Tagihan component displayed with correct status: ${processedData.statusPembayaran}`);
};

// ✅ FUNCTION UNTUK REFRESH TAGIHAN SETELAH PEMBAYARAN
// Panggil function ini setelah pembayaran berhasil
const refreshTagihanModal = async (idBooking) => {
  try {
    console.log(`🔄 Refreshing tagihan modal for booking: ${idBooking}`);
    
    // Validasi status pembayaran terbaru
    const paymentValidation = await validatePaymentStatus(idBooking);
    
    // Update data tagihan yang sedang ditampilkan
    if (selectedTagihan) {
      const updatedTagihan = {
        ...selectedTagihan,
        statusPembayaran: paymentValidation.status,
        idPembayaran: paymentValidation.paymentId || selectedTagihan.idPembayaran
      };
      
      setSelectedTagihan(updatedTagihan);
      console.log(`✅ Tagihan modal refreshed with status: ${paymentValidation.status}`);
    }
  } catch (error) {
    console.error("❌ Error refreshing tagihan modal:", error);
  }
};

  // ✅ CRITICAL: Function to determine which layout to show
  const shouldShowLunasLayout = () => {
    const status = getStatusPembayaran();
    return status === "selesai" || status === "lunas";
  };

  // Get calculated billing information
  const billing = calculateBilling();
  const restaurantCount = restaurantData
    ? restaurantData.restaurantOrders?.length || 0
    : 0;

  // ✅ FIXED: Single return with conditional rendering
  return (
    <>
      {shouldShowLunasLayout() ? (
        // ========================================
        // LAYOUT 1: UNTUK STATUS LUNAS/SELESAI - ENHANCED
        // ========================================
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
            {/* Enhanced Header */}
            <div className="flex justify-between items-center p-4 border-b bg-green-600 text-white rounded-t-lg">
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-semibold">Detail Tagihan Hotel</h3>
                {/* Status indicator untuk LUNAS */}
                <span className="px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                  ✅ LUNAS
                </span>
              </div>

              <div className="flex gap-2">
                {/* Manual Refresh Button */}
                <button
                  onClick={handleManualRefresh}
                  disabled={isRefreshing}
                  className="bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded-lg flex items-center gap-2 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`}
                  />
                  {isRefreshing ? "Memuat..." : "Refresh Data"}
                </button>

                <button
                  onClick={onClose}
                  className="text-white hover:text-gray-200 text-xl font-bold"
                >
                  ×
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-4">
              {/* Loading Indicator */}
              {isRefreshing && (
                <div className="mb-4 flex items-center gap-2 px-3 py-2 bg-green-50 border border-green-200 rounded text-green-700">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span className="text-sm">Memperbarui data tagihan...</span>
                </div>
              )}

              {/* Guest Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <p className="mb-2">
                    <span className="font-semibold">ID Pesanan:</span>{" "}
                    {tagihan?.idPesanan || tagihan?.idBooking || "-"}
                  </p>
                  <p className="mb-2">
                    <span className="font-semibold">Nama:</span>{" "}
                    {tagihan?.nama || "-"}
                  </p>
                  <p className="mb-2">
                    <span className="font-semibold">No Kamar:</span>{" "}
                    {tagihan?.nomorKamar || "-"}
                  </p>
                </div>
                <div>
                  <p className="mb-2">
                    <span className="font-semibold">Check-in:</span>{" "}
                    {tagihan?.tanggalCheckin || "-"}
                  </p>
                  <p className="mb-2">
                    <span className="font-semibold">Check-out:</span>{" "}
                    {tagihan?.tanggalCheckout || "-"}
                  </p>
                  <p className="mb-2">
                    <span className="font-semibold">Status:</span>
                    <span className="ml-2 px-2 py-0.5 rounded text-sm bg-green-100 text-green-800">
                      ✅ LUNAS
                    </span>
                  </p>
                </div>
              </div>

              {/* Success Payment Notification */}
              <div className="mb-4 bg-green-50 border border-green-200 p-4 rounded-lg">
                <div className="flex items-center gap-2 text-green-800 mb-2">
                  <CheckCircle size={18} />
                  <span className="font-bold">Pembayaran Berhasil!</span>
                </div>
                <p className="text-green-700">
                  Semua tagihan telah diselesaikan. Tamu dapat melakukan
                  checkout dan mencetak nota pembayaran.
                </p>
              </div>

              {/* Enhanced Restaurant Orders Section for LUNAS */}
              {tagihan?.restaurantOrders &&
                tagihan.restaurantOrders.length > 0 && (
                  <div className="mb-4 bg-green-50 border border-green-200 p-4 rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2 text-green-800">
                        <ChefHat size={18} />
                        <span className="font-bold">Pesanan Restaurant</span>
                        {isRefreshing && (
                          <RefreshCw size={14} className="animate-spin" />
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-sm font-medium">
                          {tagihan.restaurantOrders.length} pesanan
                        </span>
                        <span className="bg-green-600 text-white px-3 py-1 rounded-full text-sm font-medium">
                          {formatCurrency(billing.restaurantBill)}
                        </span>
                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs font-medium">
                          ✅ DIBAYAR
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {tagihan.restaurantOrders.map((order, index) => (
                        <div
                          key={order.id || index}
                          className="bg-white p-3 rounded border border-green-200"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <Package size={14} className="text-green-600" />
                                <span className="font-medium text-gray-800">
                                  ID: {order.id}
                                </span>
                                <span className="px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700">
                                  {order.status || "completed"}
                                </span>
                                <span className="px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700 flex items-center gap-1">
                                  <CheckCircle size={10} />
                                  Dibayar
                                </span>
                              </div>
                              <div className="flex items-center gap-4 text-sm text-gray-600">
                                <div className="flex items-center gap-1">
                                  <Calendar size={12} />
                                  <span>
                                    {new Date(
                                      order.orderDate || order.deliveryDate
                                    ).toLocaleDateString("id-ID")}
                                  </span>
                                </div>
                                {order.deliveryTime && (
                                  <div className="flex items-center gap-1">
                                    <Clock size={12} />
                                    <span>
                                      {new Date(
                                        order.deliveryTime
                                      ).toLocaleTimeString("id-ID", {
                                        hour: "2-digit",
                                        minute: "2-digit",
                                      })}
                                    </span>
                                  </div>
                                )}
                                <span>{order.totalItems} item</span>
                                <span className="font-semibold text-green-600 line-through">
                                  {formatCurrency(order.totalAmount)}
                                </span>
                              </div>
                            </div>
                            <button
                              onClick={() => viewRestaurantOrder(order.id)}
                              className="ml-3 px-3 py-1 bg-green-100 hover:bg-green-200 text-green-700 rounded text-sm flex items-center gap-1 transition-colors"
                            >
                              <Eye size={12} />
                              Detail
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 p-3 bg-green-100 rounded text-green-800 text-sm">
                      <strong>✅ Selesai:</strong> Semua pesanan restaurant
                      telah dibayar lunas.
                      <strong className="ml-2">
                        Total Restaurant:{" "}
                        {formatCurrency(billing.restaurantBill)}
                      </strong>
                    </div>
                  </div>
                )}

              {/* Enhanced Billing Summary for LUNAS */}
              <div className="mb-4 p-4 bg-gray-100 rounded-lg">
                <h4 className="font-bold text-lg mb-3 text-gray-800">
                  Rincian Tagihan
                </h4>

                {/* Hotel Bill */}
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">Tagihan Kamar Hotel:</span>
                    <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs font-medium">
                      ✅ LUNAS
                    </span>
                  </div>
                  <span className="font-medium text-green-600 line-through">
                    {formatCurrency(billing.hotelBill)}
                  </span>
                </div>

                {/* Restaurant Bills Display */}
                {billing.restaurantBill > 0 && (
                  <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-green-600">
                        Tagihan Restaurant ({restaurantCount} pesanan):
                      </span>
                      <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs font-medium">
                        ✅ LUNAS
                      </span>
                    </div>
                    <span className="font-medium text-green-600 line-through">
                      {formatCurrency(billing.restaurantBill)}
                    </span>
                  </div>
                )}

                {/* Late Checkout Penalty */}
                {billing.latePenalty > 0 && (
                  <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-green-600">
                        Biaya Keterlambatan Checkout:
                      </span>
                      <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs font-medium">
                        ✅ LUNAS
                      </span>
                    </div>
                    <span className="font-medium text-green-600 line-through">
                      {formatCurrency(billing.latePenalty)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between items-center mb-2 border-t pt-2">
                  <span className="font-bold">Total Keseluruhan:</span>
                  <span className="font-bold line-through text-green-600">
                    {formatCurrency(billing.totalBill)}
                  </span>
                </div>

                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium">Total Sudah Dibayar:</span>
                  <span className="font-medium text-green-600">
                    {formatCurrency(billing.totalPaid)}
                  </span>
                </div>

                {/* Show zero remaining bill */}
                <div className="flex justify-between items-center pb-2 border-b bg-green-50 px-3 py-2 rounded">
                  <span className="font-bold text-lg">Sisa Tagihan:</span>
                  <span className="font-bold text-lg text-green-600">
                    {formatCurrency(0)}
                  </span>
                </div>

                {/* Payment completion summary */}
                <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded">
                  <p className="font-medium text-green-800 mb-2">
                    ✅ Ringkasan Pembayaran Selesai:
                  </p>
                  <div className="text-sm text-green-700 space-y-1">
                    <div>
                      • Tagihan Hotel: {formatCurrency(billing.hotelBill)} -
                      LUNAS
                    </div>
                    {billing.restaurantBill > 0 && (
                      <div>
                        • Tagihan Restaurant:{" "}
                        {formatCurrency(billing.restaurantBill)} - LUNAS
                      </div>
                    )}
                    {billing.latePenalty > 0 && (
                      <div>
                        • Biaya Keterlambatan:{" "}
                        {formatCurrency(billing.latePenalty)} - LUNAS
                      </div>
                    )}
                    <div className="font-semibold pt-1 border-t border-green-300">
                      Total Dibayar: {formatCurrency(billing.totalPaid)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Checkout Actions untuk LUNAS */}
              <div className="mb-4 p-4 bg-green-50 rounded-lg border border-green-200">
                <h4 className="text-sm font-semibold mb-3 text-green-700">
                  Aksi
                </h4>
                <div className="flex gap-3 flex-wrap">
                  <button
                    onClick={handleCheckoutFromModal}
                    className="px-6 py-2 rounded flex items-center gap-2 text-sm font-medium bg-yellow-500 hover:bg-yellow-600 text-white transition-colors"
                  >
                    <LogOut size={16} />
                    Checkout Sekarang
                  </button>

                  <button
                    onClick={handlePrintNotaFromModal}
                    className="px-6 py-2 rounded flex items-center gap-2 text-sm font-medium bg-purple-500 hover:bg-purple-600 text-white transition-colors"
                  >
                    <Printer size={16} />
                    Cetak Nota
                  </button>
                </div>

                <div className="mt-2 text-xs text-green-600 bg-green-100 p-2 rounded">
                  <strong>✅ Siap:</strong> Pembayaran telah{" "}
                  <strong>lunas</strong>. Tamu dapat checkout dan mencetak nota
                  kapan saja.
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-2 p-4 border-t bg-gray-50 rounded-b-lg">
              <button
                onClick={onClose}
                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded text-sm"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      ) : (
        // ========================================
        // LAYOUT 2: UNTUK STATUS PENDING/BELUM LUNAS
        // ========================================
        <div className="mt-6 bg-gray-50 p-6 rounded-lg border">
          {/* Modal Overlay */}
          <div
            className={`fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 ${
              visible ? "block" : "hidden"
            }`}
          >
            <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
              {/* Header */}
              <div className="flex justify-between items-center p-4 border-b bg-blue-600 text-white rounded-t-lg">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-semibold">
                    {isCheckoutMode
                      ? "Checkout & Tagihan Hotel"
                      : "Detail Tagihan Hotel"}
                  </h3>
                  {/* Status indicator untuk PENDING */}
                  <span className="px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
                    ⏳ PENDING
                  </span>
                </div>
                <button
                  onClick={onClose}
                  className="text-white hover:text-gray-200 text-xl font-bold"
                >
                  ×
                </button>
              </div>

              {/* Content */}
              <div className="p-4">
                {/* LOADING INDICATOR */}
                {isRefreshing && (
                  <div className="mb-4 flex items-center gap-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded text-blue-700">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span className="text-sm">Memperbarui data tagihan...</span>
                  </div>
                )}

                {/* Guest Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="mb-2">
                      <span className="font-semibold">ID Pesanan:</span>{" "}
                      {tagihan?.idPesanan || tagihan?.idBooking || "-"}
                    </p>
                    <p className="mb-2">
                      <span className="font-semibold">Nama:</span>{" "}
                      {tagihan?.nama || "-"}
                    </p>
                    <p className="mb-2">
                      <span className="font-semibold">No Kamar:</span>{" "}
                      {tagihan?.nomorKamar || "-"}
                    </p>
                  </div>
                  <div>
                    <p className="mb-2">
                      <span className="font-semibold">Check-in:</span>{" "}
                      {tagihan?.tanggalCheckin || "-"}
                    </p>
                    <p className="mb-2">
                      <span className="font-semibold">Check-out:</span>{" "}
                      {tagihan?.tanggalCheckout || "-"}
                    </p>
                    <p className="mb-2">
                      <span className="font-semibold">Status:</span>
                      <span className="ml-2 px-2 py-0.5 rounded text-sm bg-red-100 text-red-800">
                        Belum Lunas
                      </span>
                    </p>
                  </div>
                </div>

                {/* Enhanced Late Checkout Warning */}
                {billing.latePenalty > 0 && (
                  <div className="mt-4 bg-red-50 border border-red-200 p-4 rounded-lg">
                    <div className="flex items-center gap-2 text-red-800 mb-2">
                      <AlertTriangle size={18} />
                      <span className="font-bold">
                        Peringatan: Checkout Terlambat!
                      </span>
                    </div>
                    <p className="text-red-700">
                      Tamu terlambat checkout. Biaya keterlambatan sebesar{" "}
                      <span className="font-bold">
                        {formatCurrency(billing.latePenalty)}
                      </span>{" "}
                      telah ditambahkan ke tagihan.
                    </p>
                  </div>
                )}

                {/* Enhanced Restaurant Orders Section */}
                {tagihan?.restaurantOrders &&
                  tagihan.restaurantOrders.length > 0 && (
                    <div className="mt-4 bg-blue-50 border border-blue-200 p-4 rounded-lg">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2 text-blue-800">
                          <ChefHat size={18} />
                          <span className="font-bold">Pesanan Restaurant</span>
                          {isRefreshing && (
                            <RefreshCw size={14} className="animate-spin" />
                          )}
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-sm font-medium">
                            {tagihan.restaurantOrders.length} pesanan
                          </span>
                          <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-sm font-medium">
                            {formatCurrency(billing.restaurantBill)}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {tagihan.restaurantOrders.map((order, index) => (
                          <div
                            key={order.id || index}
                            className="bg-white p-3 rounded border border-blue-200"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <Package
                                    size={14}
                                    className="text-blue-600"
                                  />
                                  <span className="font-medium text-gray-800">
                                    ID: {order.id}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded text-xs font-medium ${
                                      order.status === "diantar"
                                        ? "bg-purple-100 text-purple-700"
                                        : order.status === "ditagihkan"
                                        ? "bg-indigo-100 text-indigo-700"
                                        : order.status === "completed"
                                        ? "bg-green-100 text-green-700"
                                        : order.status === "pending"
                                        ? "bg-yellow-100 text-yellow-700"
                                        : "bg-gray-100 text-gray-700"
                                    }`}
                                  >
                                    {order.status}
                                  </span>
                                  {order.paymentStatus && (
                                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700 flex items-center gap-1">
                                      <CheckCircle size={10} />
                                      Dibayar
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-4 text-sm text-gray-600">
                                  <div className="flex items-center gap-1">
                                    <Calendar size={12} />
                                    <span>
                                      {new Date(
                                        order.orderDate || order.deliveryDate
                                      ).toLocaleDateString("id-ID")}
                                    </span>
                                  </div>
                                  {order.deliveryTime && (
                                    <div className="flex items-center gap-1">
                                      <Clock size={12} />
                                      <span>
                                        {new Date(
                                          order.deliveryTime
                                        ).toLocaleTimeString("id-ID", {
                                          hour: "2-digit",
                                          minute: "2-digit",
                                        })}
                                      </span>
                                    </div>
                                  )}
                                  <span>{order.totalItems} item</span>
                                  <span className="font-semibold text-blue-600">
                                    {formatCurrency(order.totalAmount)}
                                  </span>
                                </div>
                              </div>
                              <button
                                onClick={() => viewRestaurantOrder(order.id)}
                                className="ml-3 px-3 py-1 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded text-sm flex items-center gap-1 transition-colors"
                              >
                                <Eye size={12} />
                                Detail
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="mt-3 p-3 bg-blue-100 rounded text-blue-800 text-sm">
                        <strong>💡 Info:</strong> Pesanan restaurant akan
                        dibayar bersamaan dengan tagihan hotel saat checkout.
                        <strong className="ml-2">
                          Total Restaurant:{" "}
                          {formatCurrency(billing.restaurantBill)}
                        </strong>
                      </div>
                    </div>
                  )}

                {/* Enhanced Billing Summary */}
                <div className="mt-4 p-4 bg-gray-100 rounded-lg">
                  <h4 className="font-bold text-lg mb-3 text-gray-800">
                    Rincian Tagihan
                  </h4>

                  {/* Hotel Bill */}
                  <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">Tagihan Kamar Hotel:</span>
                      {billing.hotelPaidStatus && (
                        <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs font-medium">
                          ✅ LUNAS
                        </span>
                      )}
                    </div>
                    <span
                      className={`font-medium ${
                        billing.hotelPaidStatus
                          ? "text-green-600 line-through"
                          : "text-gray-800"
                      }`}
                    >
                      {formatCurrency(billing.hotelBill)}
                    </span>
                  </div>

                  {/* Restaurant Bills Display */}
                  {billing.restaurantBill > 0 && (
                    <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-blue-600">
                          Tagihan Restaurant ({restaurantCount} pesanan):
                        </span>
                        {billing.restaurantPaidStatus && (
                          <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs font-medium">
                            ✅ LUNAS
                          </span>
                        )}
                      </div>
                      <span
                        className={`font-medium ${
                          billing.restaurantPaidStatus
                            ? "text-green-600 line-through"
                            : "text-blue-600"
                        }`}
                      >
                        {formatCurrency(billing.restaurantBill)}
                      </span>
                    </div>
                  )}

                  {/* Late Checkout Penalty */}
                  {billing.latePenalty > 0 && (
                    <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-red-600">
                          Biaya Keterlambatan Checkout:
                        </span>
                        {billing.latePenaltyPaidStatus && (
                          <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs font-medium">
                            ✅ LUNAS
                          </span>
                        )}
                      </div>
                      <span
                        className={`font-medium ${
                          billing.latePenaltyPaidStatus
                            ? "text-green-600 line-through"
                            : "text-red-600"
                        }`}
                      >
                        {formatCurrency(billing.latePenalty)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between items-center mb-2 border-t pt-2">
                    <span className="font-bold">Total Keseluruhan:</span>
                    <span className="font-bold">
                      {formatCurrency(billing.totalBill)}
                    </span>
                  </div>

                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium">Total Sudah Dibayar:</span>
                    <span className="font-medium text-green-600">
                      {formatCurrency(billing.totalPaid)}
                    </span>
                  </div>

                  {/* Show what actually needs to be paid */}
                  <div className="flex justify-between items-center pb-2 border-b bg-yellow-50 px-3 py-2 rounded">
                    <span className="font-bold text-lg">
                      Yang Perlu Dibayar Sekarang:
                    </span>
                    <span className="font-bold text-lg text-red-600">
                      {formatCurrency(billing.remainingBill)}
                    </span>
                  </div>

                  {/* Breakdown of what needs to be paid */}
                  {billing.remainingBill > 0 && (
                    <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded">
                      <p className="font-medium text-amber-800 mb-2">
                        Rincian yang perlu dibayar:
                      </p>
                      <div className="text-sm text-amber-700 space-y-1">
                        {!billing.hotelPaidStatus && (
                          <div>
                            • Tagihan Hotel: {formatCurrency(billing.hotelBill)}
                          </div>
                        )}
                        {billing.restaurantBill > 0 &&
                          !billing.restaurantPaidStatus && (
                            <div>
                              • Tagihan Restaurant:{" "}
                              {formatCurrency(billing.restaurantBill)}
                            </div>
                          )}
                        {billing.latePenalty > 0 &&
                          !billing.latePenaltyPaidStatus && (
                            <div>
                              • Biaya Keterlambatan Checkout:{" "}
                              {formatCurrency(billing.latePenalty)}
                            </div>
                          )}
                      </div>
                    </div>
                  )}

                  {/* Payment Button untuk PENDING status */}
                  {billing.remainingBill > 0 && (
                    <button
                      onClick={() =>
                        handleBayarTagihan(
                          tagihan?.idPesanan || tagihan?.idBooking
                        )
                      }
                      className={`mt-3 flex items-center gap-2 px-4 py-2 rounded font-medium transition-colors w-full justify-center ${
                        billing.latePenalty > 0
                          ? "bg-red-600 hover:bg-red-700 text-white"
                          : "bg-blue-600 hover:bg-blue-700 text-white"
                      }`}
                    >
                      <CreditCard size={18} />
                      {billing.latePenalty > 0
                        ? `Bayar Segera - ${formatCurrency(
                            billing.remainingBill
                          )}`
                        : `Bayar Tagihan - ${formatCurrency(
                            billing.remainingBill
                          )}`}
                    </button>
                  )}
                </div>

                {/* Checkout Actions untuk PENDING */}
                {isCheckoutMode && (
                  <div className="mt-6 p-4 bg-gray-50 rounded-lg border">
                    <h4 className="text-sm font-semibold mb-3 text-gray-700">
                      Aksi
                    </h4>
                    <div className="flex gap-2 flex-wrap">
                      <button
                        className="px-4 py-2 rounded flex items-center gap-2 text-sm font-medium bg-yellow-300 hover:bg-yellow-400 text-yellow-800 cursor-pointer"
                        onClick={handleCheckoutFromModal}
                        title="Klik untuk melihat status pembayaran"
                      >
                        <LogOut size={16} />
                        Checkout (Pending)
                      </button>

                      <button
                        className="px-4 py-2 rounded flex items-center gap-2 text-sm font-medium bg-purple-300 hover:bg-purple-400 text-purple-800 cursor-pointer"
                        onClick={handlePrintNotaFromModal}
                        title="Klik untuk melihat status pembayaran"
                      >
                        <Printer size={16} />
                        Cetak Nota
                      </button>
                    </div>

                    <div className="mt-2 text-xs text-orange-600 bg-orange-50 p-2 rounded">
                      <strong>Info:</strong> Status pembayaran masih{" "}
                      <strong>pending</strong>. Checkout dan cetak nota tersedia
                      setelah pembayaran selesai.
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="flex justify-end gap-2 p-4 border-t bg-gray-50 rounded-b-lg">
                <button
                  onClick={handleManualRefresh}
                  disabled={isRefreshing}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded text-sm disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`}
                  />
                  {isRefreshing ? "Memuat..." : "Refresh Data"}
                </button>
                <button
                  onClick={onClose}
                  className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded text-sm"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default TagihanHotel;
