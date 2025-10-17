import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import QRCode from "react-qr-code";
import dayjs from "dayjs";
import {
  ArrowLeft,
  Download,
  Info,
  Clock,
  Check,
  X,
  Bell,
  ShoppingCart,
  CreditCard,
  ShoppingBag,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  XCircle,
  Zap,
} from "lucide-react";
import SidebarPelanggan, {
  MobileMenuButton,
} from "../SidebarPelanggan/SidebarPelanggan";

const PembayaranPelanggan = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { state } = location;

  // Sidebar state
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [userName, setUserName] = useState("");
  const [cartCount, setCartCount] = useState(0);

  // Component state
  const [currentStep, setCurrentStep] = useState("loading");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pesananData, setPesananData] = useState({});
  const [timeLeft, setTimeLeft] = useState(600);
  const [qrData, setQrData] = useState("");
  const [directOrderInput, setDirectOrderInput] = useState("");
  const [manualIdEntry, setManualIdEntry] = useState(false);
  const [paymentSaved, setPaymentSaved] = useState(false);
  const [totalBayar, setTotalBayar] = useState(0);
  const [idPembayaran, setIdPembayaran] = useState("");
  const [existingPembayaran, setExistingPembayaran] = useState(null);
  const idPelanggan = sessionStorage.getItem("idPelanggan");
  const [unreadCount, setUnreadCount] = useState(0);

  // NEW: State for confirmation modal
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Add references for timers
  const timerRef = useRef(null);
  const expirationTimerRef = useRef(null);
  const expirationTimeRef = useRef(null);

  // Make the updateCartCount function available globally
  useEffect(() => {
    window.updateCartCount = (count) => {
      setCartCount(count);
    };

    return () => {
      delete window.updateCartCount;
    };
  }, []);

  // Load user data for sidebar and cart count
  useEffect(() => {
    try {
      // Get user data from sessionStorage
      const userData = JSON.parse(sessionStorage.getItem("userData") || "{}");
      setUserName(userData.namaPelanggan || "");

      // Get cart items count from ALL storage keys
      const tourismItems = JSON.parse(
        sessionStorage.getItem("rincianPesanan") || "[]"
      );
      const restoItems = JSON.parse(
        sessionStorage.getItem("rincianPesananResto") || "[]"
      );
      const hotelItems = JSON.parse(
        sessionStorage.getItem("rincianPesananHotel") || "[]"
      );

      // Total cart count - combined from tourism, restaurant and hotel items
      const totalCount =
        tourismItems.length + restoItems.length + hotelItems.length;
      console.log(
        "Total cart items:",
        totalCount,
        "(Tourism:",
        tourismItems.length,
        "Resto:",
        restoItems.length,
        "Hotel:",
        hotelItems.length,
        ")"
      );

      setCartCount(totalCount);
    } catch (error) {
      console.error("Error loading user data:", error);
    }
  }, []);

  // Toggle sidebar visibility
  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  // Improved cancelPayment function with useCallback
  // Improved cancelPayment function dengan pengecekan status
  const cancelPayment = useCallback(async () => {
    console.log("Payment request cancelled for ID:", idPembayaran);

    try {
      // Clear any timers
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }

      if (expirationTimerRef.current) {
        clearTimeout(expirationTimerRef.current);
        expirationTimerRef.current = null;
      }

      // Remove expiration time from sessionStorage
      sessionStorage.removeItem(`payment_expiration_${idPembayaran}`);

      if (!idPembayaran) {
        console.error("Cannot cancel payment: No payment ID available");
        setCurrentStep("failed");
        setError(
          "Pembayaran dibatalkan karena tidak ada ID pembayaran yang valid"
        );
        return;
      }

      // CEK STATUS PEMBAYARAN SAAT INI
      let currentStatus = "pending"; // Default asumsi

      try {
        // Cek status pembayaran saat ini dari database
        const statusResponse = await axios.get(
          `${process.env.REACT_APP_API_URL}/cekStatusPembayaran/${idPembayaran}`
        );

        if (statusResponse.data && statusResponse.data.data) {
          currentStatus = statusResponse.data.data.statusPembayaran;
        }
      } catch (statusError) {
        // Jika endpoint tidak ada, lanjutkan dengan asumsi "pending"
        console.log(
          `Could not check payment status, assuming pending: ${statusError.message}`
        );
      }

      // HANYA UBAH JIKA STATUS MASIH "pending"
      if (currentStatus === "selesai") {
        console.log(`Payment ${idPembayaran} already completed, cannot cancel`);

        // Pembersihan sessionStorage tetap dilakukan
        sessionStorage.removeItem(`payment_active_${idPembayaran}`);
        sessionStorage.removeItem(`payment_expiration_${idPembayaran}`);
        sessionStorage.removeItem(`payment_created_${idPembayaran}`);
        sessionStorage.removeItem(`payment_time_left_${idPembayaran}`);
        sessionStorage.removeItem(`payment_hidden_time_${idPembayaran}`);

        // Tampilkan ke user bahwa pembayaran sudah selesai
        setCurrentStep("success");
        return;
      }

      // Update the payment status to "dibatalkan"
      const updateData = {
        statusPembayaran: "dibatalkan",
        statusBayar: "belum lunas",
        sisaBayar: parseFloat(totalBayar),
      };

      console.log("Sending cancel request to DB for payment ID:", idPembayaran);
      console.log("Update data:", updateData);

      try {
        const response = await axios.put(
          `${process.env.REACT_APP_API_URL}/updatePembayaran/${idPembayaran}`,
          updateData,
          {
            headers: {
              "Content-Type": "application/json",
            },
          }
        );
        console.log(
          "Payment status updated to cancelled in database:",
          response.data
        );
      } catch (axiosError) {
        if (axiosError.response && axiosError.response.status === 404) {
          console.log(
            `Payment ID ${idPembayaran} not found in database, cleaning up local storage only`
          );
        } else {
          console.error(
            "Error updating payment status in database:",
            axiosError
          );
        }
      }

      // Clean up sessionStorage
      sessionStorage.removeItem(`payment_active_${idPembayaran}`);
      sessionStorage.removeItem(`payment_expiration_${idPembayaran}`);
      sessionStorage.removeItem(`payment_created_${idPembayaran}`);
      sessionStorage.removeItem(`payment_time_left_${idPembayaran}`);
      sessionStorage.removeItem(`payment_hidden_time_${idPembayaran}`);
    } catch (error) {
      console.error("Error in cancelPayment function:", error);
    }

    setCurrentStep("failed");
    setError("Pembayaran dibatalkan karena melebihi batas waktu");
  }, [idPembayaran, totalBayar]);
const tanggalbayar = dayjs().format("YYYY-MM-DD HH:mm:ss");
  // Payment data state
  const [pembayaranData, setPembayaranData] = useState({
    
    idPembayaran: "",
    idPesananWisata: "",
    idPesananResto: "",
    idBooking: "",
    jenisTransaksi: "wisata",
    tanggalPembayaran: tanggalbayar,
    jenisPembayaran: "penuh",
    metodePembayaran: "QRIS",
    nominalBayar: "",
    sisaBayar: 0,
    statusPembayaran: "pending",
    statusBayar: "belum lunas", // Always initialize as "belum lunas"
  });

  // Enhanced beforeunload and cleanup effect - FIXED to not cancel payment on navigation
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginpelanggan");
    }

    // Store payment info in sessionStorage when entering QRIS step
    if (currentStep === "qris" && idPembayaran) {
      sessionStorage.setItem(`payment_active_${idPembayaran}`, "true");
      sessionStorage.setItem(
        `payment_amount_${idPembayaran}`,
        totalBayar.toString()
      );

      // Create a server-side expiration time entry
      const expirationTime = new Date();
      expirationTime.setMinutes(expirationTime.getMinutes() + 10);
      sessionStorage.setItem(
        `payment_expiration_${idPembayaran}`,
        expirationTime.toISOString()
      );

      // Also store the current time for tracking
      sessionStorage.setItem(
        `payment_created_${idPembayaran}`,
        new Date().toISOString()
      );
    }

    // FIXED: Don't cancel payment when page is closed/refreshed, just log the event
    const handleBeforeUnload = () => {
      if (currentStep === "qris" && idPembayaran) {
        // Create a tracking pixel that will log the event, not cancel the payment
        const img = new Image();
        // Encode the payment data in the URL with a unique timestamp to avoid caching
        const timestamp = new Date().getTime();
        img.src = `${process.env.REACT_APP_API_URL}/logPaymentEvent?id=${idPembayaran}&event=page_closed&t=${timestamp}`;

        // Set a flag that this tab/session is no longer active
        sessionStorage.setItem(`payment_closed_${idPembayaran}`, "true");
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);

      // Clear timers
      if (timerRef.current) clearTimeout(timerRef.current);
      if (expirationTimerRef.current) clearTimeout(expirationTimerRef.current);

      // FIXED: For in-app navigation, don't cancel payment, just log the event
      if (currentStep === "qris" && idPembayaran) {
        console.log(
          "Component unmounting - logging event for payment ID:",
          idPembayaran
        );

        // Don't cancel payment here
        axios
          .get(
            `${
              process.env.REACT_APP_API_URL
            }/logPaymentEvent?id=${idPembayaran}&event=component_unmounted&t=${new Date().getTime()}`
          )
          .catch((err) => {
            console.error("Failed to log payment event:", err);
          });
      }
    };
  }, [navigate, currentStep, idPembayaran, totalBayar]);

  // Enhanced visibility change handler
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (
        document.visibilityState === "hidden" &&
        currentStep === "qris" &&
        idPembayaran
      ) {
        // If tab is hidden, save exact time when tab was hidden
        const hiddenTime = new Date().toISOString();
        sessionStorage.setItem(
          `payment_hidden_time_${idPembayaran}`,
          hiddenTime
        );

        // Also save current timeLeft to use later when tab becomes visible again
        sessionStorage.setItem(
          `payment_time_left_${idPembayaran}`,
          timeLeft.toString()
        );
      } else if (
        document.visibilityState === "visible" &&
        currentStep === "qris" &&
        idPembayaran
      ) {
        // When tab becomes visible again, check how long it was hidden
        const hiddenTimeStr = sessionStorage.getItem(
          `payment_hidden_time_${idPembayaran}`
        );
        const savedTimeLeftStr = sessionStorage.getItem(
          `payment_time_left_${idPembayaran}`
        );
        const storedExpirationTime = sessionStorage.getItem(
          `payment_expiration_${idPembayaran}`
        );

        if (hiddenTimeStr && savedTimeLeftStr && storedExpirationTime) {
          const hiddenTime = new Date(hiddenTimeStr);
          const now = new Date();
          const savedTimeLeft = parseInt(savedTimeLeftStr, 10);
          const expirationTime = new Date(storedExpirationTime);

          // Calculate seconds elapsed while tab was hidden
          const elapsedSeconds = Math.floor((now - hiddenTime) / 1000);
          console.log(`Tab was hidden for ${elapsedSeconds} seconds`);

          // Calculate actual time left
          const actualTimeLeft = Math.max(0, savedTimeLeft - elapsedSeconds);
          console.log(`Actual time left: ${actualTimeLeft} seconds`);

          if (now >= expirationTime || actualTimeLeft <= 0) {
            // Payment expired while tab was hidden
            console.log(
              "Payment expired while page was hidden (ID:",
              idPembayaran,
              ")"
            );

            // Update status in database to dibatalkan
            axios
              .put(
                `${process.env.REACT_APP_API_URL}/updatePembayaran/${idPembayaran}`,
                {
                  statusPembayaran: "dibatalkan",
                  statusBayar: "belum lunas",
                  sisaBayar: parseFloat(totalBayar),
                },
                {
                  headers: {
                    "Content-Type": "application/json",
                  },
                }
              )
              .then(() => {
                console.log("Payment status updated to cancelled in database");
                cancelPayment(); // This is just for UI, database status already updated
              })
              .catch((err) => {
                console.error("Error updating payment status:", err);
                cancelPayment(); // Call cancelPayment for UI
              });
          } else {
            // Payment still valid, update timeLeft
            setTimeLeft(actualTimeLeft);

            // Reset timer for payment expiration
            if (expirationTimerRef.current) {
              clearTimeout(expirationTimerRef.current);
            }

            // Set new timer based on calculated remaining time
            expirationTimerRef.current = setTimeout(() => {
              console.log(
                "Payment time expired (remaining seconds: " +
                  actualTimeLeft +
                  ")"
              );
              cancelPayment();
            }, actualTimeLeft * 1000);
          }
        }

        // Clean up temporary data
        sessionStorage.removeItem(`payment_hidden_time_${idPembayaran}`);
        sessionStorage.removeItem(`payment_time_left_${idPembayaran}`);
      }
    };

    // Add visibility change listener
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [currentStep, idPembayaran, timeLeft, cancelPayment, totalBayar]);

  // Format currency to Indonesian Rupiah
  const formatRupiah = (angka) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(angka);
  };

  // Format time to MM:SS
  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}:00`;
  };

  // Process router state data first
  useEffect(() => {
    if (
      state &&
      (state.idPesananWisata ||
        state.idPesananResto ||
        state.idBookingHotel ||
        state.totalHarga)
    ) {
      console.log("Found data in router state:", state);

      if (state.idPesananWisata) {
        sessionStorage.setItem("idPesananWisata", state.idPesananWisata);
        sessionStorage.setItem(
          "latestPesananPelangganId",
          state.idPesananWisata
        );
      }

      if (state.idPesananResto) {
        sessionStorage.setItem("idPesananResto", state.idPesananResto);
        sessionStorage.setItem(
          "latestPesananRestoPelangganId",
          state.idPesananResto
        );
      }

      if (state.idBookingHotel) {
        sessionStorage.setItem("idBookingHotel", state.idBookingHotel);
        sessionStorage.setItem(
          "latestBookingHotelPelangganId",
          state.idBookingHotel
        );
      }

      if (state.totalHarga) {
        sessionStorage.setItem("totalHarga", state.totalHarga.toString());
      }

      if (state.orderSaveStatus) {
        sessionStorage.setItem(
          "orderSaveStatus",
          JSON.stringify(state.orderSaveStatus)
        );
      }
    }
  }, [state]);

  // IMPROVED: Check for existing payment first before creating a new one
  // Now checking ALL payment statuses, not just pending ones
  useEffect(() => {
    const checkExistingPayment = async () => {
      try {
        // Get IDs from various sources with clear precedence
        const idWisataFromUrl = new URLSearchParams(location.search).get("id");
        const idRestoFromUrl = new URLSearchParams(location.search).get(
          "idResto"
        );
        const idHotelFromUrl = new URLSearchParams(location.search).get(
          "idBooking"
        );

        const idWisataFromSession = sessionStorage.getItem("idPesananWisata");
        const idRestoFromSession = sessionStorage.getItem("idPesananResto");
        const idHotelFromSession = sessionStorage.getItem("idBookingHotel");

        // Use URL params if available, then session data
        const idPesananWisata = idWisataFromUrl || idWisataFromSession || "";
        const idPesananResto = idRestoFromUrl || idRestoFromSession || "";
        const idBooking = idHotelFromUrl || idHotelFromSession || "";

        console.log("Checking for order IDs:", {
          idPesananWisata,
          idPesananResto,
          idBooking,
        });

        // If no IDs found, allow manual ID entry
        if (!idPesananWisata && !idPesananResto && !idBooking) {
          setManualIdEntry(true);
          setError("ID Pesanan tidak ditemukan. Masukkan ID secara manual.");
          setLoading(false);
          setCurrentStep("manual");
          return;
        }

        // Now check for ALL existing payments - not just pending ones
        console.log("Checking for ALL existing payments...");

        // Build query parameters for the API call
        const params = new URLSearchParams();
        if (idPesananWisata) params.append("idPesananWisata", idPesananWisata);
        if (idPesananResto) params.append("idPesananResto", idPesananResto);
        if (idBooking) params.append("idBooking", idBooking);

        const response = await axios.get(
          `${process.env.REACT_APP_API_URL}/getAllPayments?${params.toString()}`
        );

        console.log("Existing payment check response:", response.data);

        if (
          response.status === 200 &&
          response.data.payments &&
          response.data.payments.length > 0
        ) {
          // Sort payments by date (newest first)
          const payments = response.data.payments.sort(
            (a, b) =>
              new Date(b.tanggalPembayaran) - new Date(a.tanggalPembayaran)
          );

          // Get the most recent payment
          const latestPayment = payments[0];
          console.log("Latest payment:", latestPayment);

          if (latestPayment.statusPembayaran === "selesai") {
            // Payment is already completed - show appropriate message
            setError(
              "Pesanan ini sudah dibayar. Silakan periksa riwayat pembayaran Anda."
            );
            setLoading(false);
            setCurrentStep("already-paid");
            return;
          } else if (latestPayment.statusPembayaran === "pending") {
            // Found pending payment, check if it's still valid (not expired)
            const now = new Date();
            const createdAt = new Date(latestPayment.tanggalPembayaran);
            const tenMinutesLater = new Date(
              createdAt.getTime() + 10 * 60 * 1000
            );

            if (now < tenMinutesLater) {
              // Payment is still valid, go to QR code screen directly
              console.log(
                "Existing payment is still valid, going to QR code screen"
              );

              // Calculate remaining time
              const remainingMs = tenMinutesLater.getTime() - now.getTime();
              const remainingSeconds = Math.floor(remainingMs / 1000);

              setExistingPembayaran(latestPayment);
              setIdPembayaran(latestPayment.idPembayaran);
              setTimeLeft(remainingSeconds > 0 ? remainingSeconds : 600);
              setTotalBayar(parseFloat(latestPayment.nominalBayar || 0));
              setQrData(
                `QRIS_PAYMENT_${latestPayment.idPembayaran}_${latestPayment.nominalBayar}`
              );
              setPembayaranData({
                ...latestPayment,
                nominalBayar: latestPayment.nominalBayar.toString(),
                sisaBayar: parseFloat(latestPayment.sisaBayar || 0),
              });

              setLoading(false);
              setCurrentStep("qris");
              return;
            } else {
              // Payment expired but still marked as pending in DB, update it
              console.log(
                "Existing payment has expired, updating status to dibatalkan"
              );

              try {
                await axios.put(
                  `${process.env.REACT_APP_API_URL}/updatePembayaran/${latestPayment.idPembayaran}`,
                  {
                    statusPembayaran: "dibatalkan",
                    statusBayar: "belum lunas",
                    sisaBayar: parseFloat(latestPayment.nominalBayar || 0),
                  },
                  {
                    headers: {
                      "Content-Type": "application/json",
                    },
                  }
                );
                console.log(
                  "Expired payment updated to dibatalkan in database"
                );

                // Create a new payment
                setError(
                  "Pembayaran sebelumnya telah dibatalkan karena melebihi batas waktu."
                );
                generateNewPaymentId();
                loadOrderData(idPesananWisata, idPesananResto, idBooking);
              } catch (error) {
                console.error("Error updating expired payment:", error);
                setError(
                  "Terjadi kesalahan saat memperbarui status pembayaran yang kedaluwarsa"
                );
                setLoading(false);
                setCurrentStep("failed");
              }
            }
          } else if (latestPayment.statusPembayaran === "dibatalkan") {
            // Payment was cancelled - create a new one
            setError(
              "Pembayaran sebelumnya telah dibatalkan. Silakan lakukan pembayaran baru."
            );
            generateNewPaymentId();
            loadOrderData(idPesananWisata, idPesananResto, idBooking);
          }
        } else {
          // No existing payment, create a new one
          console.log("No existing payment found, creating a new one");
          generateNewPaymentId();
          loadOrderData(idPesananWisata, idPesananResto, idBooking);
        }
      } catch (error) {
        console.error("Error checking for existing payment:", error);

        // If the API endpoint doesn't exist, continue with normal flow
        if (error.response && error.response.status === 404) {
          console.log(
            "getAllPayments endpoint not found, trying checkPendingPayment instead"
          );

          try {
            // Get IDs from various sources with clear precedence
            const idWisataFromUrl = new URLSearchParams(location.search).get(
              "id"
            );
            const idRestoFromUrl = new URLSearchParams(location.search).get(
              "idResto"
            );
            const idHotelFromUrl = new URLSearchParams(location.search).get(
              "idBooking"
            );

            const idWisataFromSession =
              sessionStorage.getItem("idPesananWisata");
            const idRestoFromSession = sessionStorage.getItem("idPesananResto");
            const idHotelFromSession = sessionStorage.getItem("idBookingHotel");

            // Use URL params if available, then session data
            const idPesananWisata =
              idWisataFromUrl || idWisataFromSession || "";
            const idPesananResto = idRestoFromUrl || idRestoFromSession || "";
            const idBooking = idHotelFromUrl || idHotelFromSession || "";

            // Try with the existing checkPendingPayment endpoint as fallback
            const params = new URLSearchParams();
            if (idPesananWisata)
              params.append("idPesananWisata", idPesananWisata);
            if (idPesananResto) params.append("idPesananResto", idPesananResto);
            if (idBooking) params.append("idBooking", idBooking);

            const response = await axios.get(
              `${
                process.env.REACT_APP_API_URL
              }/checkPendingPayment?${params.toString()}`
            );

            if (
              response.status === 200 &&
              response.data.exists &&
              response.data.payment
            ) {
              // Found existing payment
              const existingPayment = response.data.payment;
              console.log("Found existing pending payment:", existingPayment);

              // Check if it's still valid
              const now = new Date();
              const createdAt = new Date(existingPayment.tanggalPembayaran);
              const tenMinutesLater = new Date(
                createdAt.getTime() + 10 * 60 * 1000
              );

              if (now < tenMinutesLater) {
                // Payment is still valid
                setExistingPembayaran(existingPayment);
                setIdPembayaran(existingPayment.idPembayaran);

                // Calculate remaining time
                const remainingMs = tenMinutesLater.getTime() - now.getTime();
                const remainingSeconds = Math.floor(remainingMs / 1000);

                setTimeLeft(remainingSeconds > 0 ? remainingSeconds : 600);
                setTotalBayar(parseFloat(existingPayment.nominalBayar || 0));
                setQrData(
                  `QRIS_PAYMENT_${existingPayment.idPembayaran}_${existingPayment.nominalBayar}`
                );
                setPembayaranData({
                  ...existingPayment,
                  nominalBayar: existingPayment.nominalBayar.toString(),
                  sisaBayar: parseFloat(existingPayment.sisaBayar || 0),
                });

                setLoading(false);
                setCurrentStep("qris");
                return;
              } else {
                // Payment expired, update it and create a new one
                try {
                  await axios.put(
                    `${process.env.REACT_APP_API_URL}/updatePembayaran/${existingPayment.idPembayaran}`,
                    {
                      statusPembayaran: "dibatalkan",
                      statusBayar: "belum lunas",
                      sisaBayar: parseFloat(existingPayment.nominalBayar || 0),
                    },
                    {
                      headers: {
                        "Content-Type": "application/json",
                      },
                    }
                  );

                  // Create a new payment
                  setError(
                    "Pembayaran sebelumnya telah dibatalkan karena melebihi batas waktu."
                  );
                  generateNewPaymentId();
                  loadOrderData(idPesananWisata, idPesananResto, idBooking);
                } catch (updateError) {
                  console.error("Error updating expired payment:", updateError);
                  setError(
                    "Terjadi kesalahan saat memperbarui status pembayaran yang kedaluwarsa"
                  );
                  setLoading(false);
                  setCurrentStep("failed");
                }
              }
            } else {
              // No pending payment, create a new one
              generateNewPaymentId();
              loadOrderData(idPesananWisata, idPesananResto, idBooking);
            }
          } catch (fallbackError) {
            console.error("Error with fallback check:", fallbackError);
            generateNewPaymentId();

            // Get IDs from various sources with clear precedence
            const idWisataFromUrl = new URLSearchParams(location.search).get(
              "id"
            );
            const idRestoFromUrl = new URLSearchParams(location.search).get(
              "idResto"
            );
            const idHotelFromUrl = new URLSearchParams(location.search).get(
              "idBooking"
            );

            const idWisataFromSession =
              sessionStorage.getItem("idPesananWisata");
            const idRestoFromSession = sessionStorage.getItem("idPesananResto");
            const idHotelFromSession = sessionStorage.getItem("idBookingHotel");

            // Use URL params if available, then session data
            const idPesananWisata =
              idWisataFromUrl || idWisataFromSession || "";
            const idPesananResto = idRestoFromUrl || idRestoFromSession || "";
            const idBooking = idHotelFromUrl || idHotelFromSession || "";

            loadOrderData(idPesananWisata, idPesananResto, idBooking);
          }
        } else {
          setError("Terjadi kesalahan saat memeriksa pembayaran yang ada");
          setLoading(false);
          setCurrentStep("failed");
        }
      }
    };

    // Run the check
    checkExistingPayment();
  }, [location]);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const userData = JSON.parse(sessionStorage.getItem("userData") || "{}");
        const idPelanggan = userData.idPelanggan;

        if (!idPelanggan) return;

        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/notifikasipelanggan/${idPelanggan}`
        );

        if (response.ok) {
          const result = await response.json();
          if (result && result.success) {
            const notifications = result.data;
            const readNotifIds = JSON.parse(
              sessionStorage.getItem(`readNotifications_${idPelanggan}`) || "[]"
            );

            const unreadNotifications = notifications.filter(
              (notif) =>
                !readNotifIds.includes(
                  notif.id || `${notif.type}_${notif.tanggal}`
                )
            );

            setUnreadCount(unreadNotifications.length);
          }
        }
      } catch (error) {
        console.error("Error fetching notifications:", error);
      }
    };

    fetchNotifications();
  }, []);

  useEffect(() => {
    window.updateNotificationCount = (count) => {
      setUnreadCount(count);
    };

    return () => {
      delete window.updateNotificationCount;
    };
  }, []);

  // Generate new payment ID
  const generateNewPaymentId = () => {
    // Clear any existing payment ID to ensure a fresh one
    sessionStorage.removeItem("currentPembayaranPelangganId");

    // Generate new ID with a shorter format
    const now = new Date();
    const year = now.getFullYear().toString().slice(2); // Use only 2 digits of year
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const randomNum = Math.floor(Math.random() * 10000)
      .toString()
      .padStart(4, "0"); // Random 4-digit number

    // Format: BYRP-YYMMDD-RAND
    const newId = `BYRP-${year}${month}${day}${randomNum}`;

    console.log("Generated new payment ID:", newId);

    setIdPembayaran(newId);

    // Update the payment data state with the new ID
    setPembayaranData((prev) => ({
      ...prev,
      idPembayaran: newId,
    }));
  };

  // Load order data without generating a new payment ID
  const loadOrderData = async (idPesananWisata, idPesananResto, idBooking) => {
    try {
      console.log("Loading order data for:", {
        idPesananWisata,
        idPesananResto,
        idBooking,
      });

      // If no IDs found, allow manual ID entry
      if (!idPesananWisata && !idPesananResto && !idBooking) {
        setManualIdEntry(true);
        setError("ID Pesanan tidak ditemukan. Masukkan ID secara manual.");
        setLoading(false);
        setCurrentStep("manual");
        return;
      }

      let jenisTransaksi = "";
      const adaWisata = !!idPesananWisata;
      const adaResto = !!idPesananResto;
      const adaHotel = !!idBooking;
      const jumlahJenis = [adaWisata, adaResto, adaHotel].filter(
        Boolean
      ).length;

      if (jumlahJenis > 1) {
        jenisTransaksi = "layanan tambahan";
      } else if (adaWisata) {
        jenisTransaksi = "wisata";
      } else if (adaResto) {
        jenisTransaksi = "resto";
      } else if (adaHotel) {
        jenisTransaksi = "hotel";
      }

      // Initialize total amount and data container
      let totalAmount = 0;
      const newPesananData = {};

      // Fetch wisata order data if available
      if (idPesananWisata) {
        try {
          const response = await axios.get(
            `${
              process.env.REACT_APP_API_URL
            }/pesananWisata/${encodeURIComponent(idPesananWisata)}`
          );
          if (response.status === 200) {
            const data = response.data.data;
            newPesananData.wisata = data;
            totalAmount += parseFloat(data.totalBayar || 0);
          }
        } catch (error) {
          console.error("Error fetching wisata order data:", error);
        }
      }

      // Fetch resto order data if available
      if (idPesananResto) {
        try {
          const response = await axios.get(
            `${process.env.REACT_APP_API_URL}/pesananResto/${encodeURIComponent(
              idPesananResto
            )}`
          );
          const data = response.data?.data || response.data;
          if (data && data.totalBayar) {
            newPesananData.resto = data;
            totalAmount += parseFloat(data.totalBayar || 0);
          }
        } catch (error) {
          console.error("Error fetching resto order data:", error);
        }
      }

      // Fetch hotel order data if available
      if (idBooking) {
        try {
          const response = await axios.get(
            `${process.env.REACT_APP_API_URL}/booking/${encodeURIComponent(
              idBooking
            )}`
          );
          if (response.status === 200) {
            const data = response.data.data || response.data;
            newPesananData.hotel = data;
            const hotelTotal = parseFloat(data.totalBayar || data.total || 0);
            totalAmount += hotelTotal;
          }
        } catch (error) {
          console.error("Error fetching hotel order data:", error);
        }
      }

      // Update component state with fetched data
      setPesananData(newPesananData);

      // Update payment data - always set statusBayar to "belum lunas" initially
      setPembayaranData((prev) => ({
        ...prev,
        idPesananWisata,
        idPesananResto,
        idBooking,
        jenisTransaksi,
        nominalBayar: totalAmount.toString(),
        sisaBayar: 0,
        statusBayar: "belum lunas", // Explicitly set to belum lunas
      }));

      // Set total amount for display
      setTotalBayar(totalAmount);

      // If we have totalHarga in sessionStorage, use that instead
      const storedTotalHarga = sessionStorage.getItem("totalHarga");
      if (storedTotalHarga && !isNaN(Number(storedTotalHarga))) {
        const parsedTotal = Number(storedTotalHarga);
        setTotalBayar(parsedTotal);
        setPembayaranData((prev) => ({
          ...prev,
          nominalBayar: parsedTotal.toString(),
          statusBayar: "belum lunas", // Make sure it's still belum lunas
        }));
        totalAmount = parsedTotal;
      }

      // Generate QR data with the payment ID
      setQrData(`QRIS_PAYMENT_${idPembayaran}_${totalAmount}`);

      // Set loading to false and move to details screen
      setLoading(false);
      setCurrentStep("details");
    } catch (error) {
      console.error("Error in loadOrderData:", error);
      setError("Terjadi kesalahan saat memuat data pesanan");
      setLoading(false);
      setCurrentStep("failed");
    }
  };

  // Update QR data when payment ID or total changes
  useEffect(() => {
    if (idPembayaran && totalBayar) {
      setQrData(`QRIS_PAYMENT_${idPembayaran}_${totalBayar}`);
    }
  }, [idPembayaran, totalBayar]);

  // Handle countdown timer for QRIS
  useEffect(() => {
    // Clear any existing timer when component unmounts or step changes
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    // Set up payment expiration background check for 10 minutes from now
    if (currentStep === "qris" && idPembayaran) {
      // Set up a timer to check if payment is completed in time
      if (expirationTimerRef.current) {
        clearTimeout(expirationTimerRef.current);
      }

      console.log(
        "Setting up QRIS expiration timer for payment ID:",
        idPembayaran
      );

      // Set expiration time to exactly 10 minutes from now
      const expirationTime = new Date();
      expirationTime.setMinutes(expirationTime.getMinutes() + 10);
      expirationTimeRef.current = expirationTime;

      // Store expiration time in sessionStorage
      sessionStorage.setItem(
        `payment_expiration_${idPembayaran}`,
        expirationTime.toISOString()
      );

      // Set up a timer to cancel payment after 10 minutes (600000 ms)
      expirationTimerRef.current = setTimeout(() => {
        console.log("Payment time expired (10 minutes) for ID:", idPembayaran);
        cancelPayment();
      }, 600000);

      // Only start the countdown timer if we're on the QR code step
      if (timeLeft > 0) {
        timerRef.current = setTimeout(() => {
          setTimeLeft((prevTimeLeft) => prevTimeLeft - 1);
        }, 1000);
      } else if (timeLeft === 0) {
        cancelPayment();
      }
    }

    // Cleanup function
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      if (expirationTimerRef.current) {
        clearTimeout(expirationTimerRef.current);
      }
    };
  }, [currentStep, timeLeft, idPembayaran, cancelPayment]);

  // Handle jenis pembayaran change (DP or Full)
  const handleJenisPembayaranChange = (e) => {
    const jenisPembayaran = e.target.value;

    let nominalBayar = totalBayar;
    let sisaBayar = 0;

    if (jenisPembayaran === "DP") {
      nominalBayar = Math.ceil(totalBayar / 2);
      sisaBayar = totalBayar - nominalBayar;
    }

    // Always set status as "belum lunas" during this initial selection
    // Regardless of sisaBayar value
    setPembayaranData({
      ...pembayaranData,
      jenisPembayaran,
      nominalBayar: nominalBayar.toString(),
      sisaBayar,
      statusBayar: "belum lunas",
    });
  };

  // NEW: Show confirmation modal before processing payment
  const handleShowConfirmModal = () => {
    setShowConfirmModal(true);
  };

  // NEW: Confirm and process payment
  const handleConfirmPayment = () => {
    setShowConfirmModal(false);
    handleProcessPayment();
  };

  // Improved handleProcessPayment function
  const handleProcessPayment = async () => {
    try {
      console.log(
        "Saving initial payment data with pending status for ID:",
        idPembayaran
      );

      // No need to modify sisaBayar anymore
      const paymentData = {
        idPembayaran: idPembayaran,
        idPesananWisata: pembayaranData.idPesananWisata || null,
        idPesananResto: pembayaranData.idPesananResto || null,
        idBooking: pembayaranData.idBooking || null,
        jenisTransaksi: pembayaranData.jenisTransaksi,
        tanggalPembayaran: pembayaranData.tanggalPembayaran,
        jenisPembayaran: pembayaranData.jenisPembayaran,
        metodePembayaran: pembayaranData.metodePembayaran,
        nominalBayar: parseFloat(pembayaranData.nominalBayar || 0),
        statusPembayaran: "pending",
        statusBayar: "belum lunas", // Always set to "belum lunas" explicitly
        totalTagihan: parseFloat(pembayaranData.nominalBayar || 0),
        sisaBayar: parseFloat(pembayaranData.sisaBayar || 0),
      };

      console.log(
        "EXACT payment data being sent to backend:",
        JSON.stringify(paymentData)
      );

      // Send payment data to the server
      const response = await axios.post(
        `${process.env.REACT_APP_API_URL}/pembayaranPesanan`,
        paymentData,
        {
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            Accept: "application/json",
          },
          timeout: 10000,
        }
      );

      // Check response status
      if (response.status === 201) {
        console.log("Initial payment data saved successfully:", response.data);

        // Clear previous order data from sessionStorage
        sessionStorage.removeItem("idPesananWisata");
        sessionStorage.removeItem("idPesananResto");
        sessionStorage.removeItem("idBookingHotel");

        setPaymentSaved(true);
        setCurrentStep("qris");

        // Start the 10-minute countdown for automatic cancellation
        setTimeLeft(600);

        // Store the payment ID and creation time in sessionStorage
        sessionStorage.setItem("currentPembayaranPelangganId", idPembayaran);
        sessionStorage.setItem(
          `payment_created_${idPembayaran}`,
          new Date().toISOString()
        );

        // Set up the expiration timer
        const expirationTime = new Date();
        expirationTime.setMinutes(expirationTime.getMinutes() + 10);
        sessionStorage.setItem(
          `payment_expiration_${idPembayaran}`,
          expirationTime.toISOString()
        );
      } else {
        console.error(
          "Unexpected response status:",
          response.status,
          response.data
        );
        setError(`Gagal menyimpan data pembayaran. Status: ${response.status}`);
        setCurrentStep("failed");
      }
    } catch (error) {
      console.error("Error saving initial payment data:", error);

      // Handle error responses
      if (error.response) {
        console.error("Error response from server:", {
          status: error.response.status,
          statusText: error.response.statusText,
          data: error.response.data,
        });

        setError(
          `Server error (${error.response.status}): ${
            error.response.data?.msg || error.message
          }`
        );
      } else if (error.request) {
        console.error("No response received:", error.request);
        setError(
          "Tidak ada respon dari server, periksa koneksi Anda atau server sedang down."
        );
      } else {
        console.error("Error during setup:", error.message);
        setError(`Error saat memproses permintaan: ${error.message}`);
      }

      setCurrentStep("failed");
    }
  };

  // Improved handleSubmitPayment function
  const handleSubmitPayment = async () => {
    try {
      console.log(
        "Updating payment status after successful payment for ID:",
        idPembayaran
      );

      // Cancel any expiration timers
      if (expirationTimerRef.current) {
        clearTimeout(expirationTimerRef.current);
        // Tambahkan ini untuk set null
        expirationTimerRef.current = null;
      }
      // Clear timerRef juga jika ada
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      // Remove expiration time from sessionStorage
      sessionStorage.removeItem(`payment_expiration_${idPembayaran}`);

      // Get current payment type
      const jenisPembayaran = pembayaranData.jenisPembayaran;
      console.log("Payment type (jenisPembayaran):", jenisPembayaran);

      // Determine correct statusBayar based on payment type
      const isFullPayment = jenisPembayaran === "penuh";
      const correctStatusBayar = isFullPayment ? "lunas" : "belum lunas";

      console.log("This is a " + (isFullPayment ? "FULL" : "DP") + " payment");
      console.log("Status bayar should be:", correctStatusBayar);

      // Calculate sisa bayar
      const sisaBayar = isFullPayment
        ? 0
        : parseFloat(pembayaranData.sisaBayar || 0);

      // Create update data with ALL relevant fields
      const updateData = {
        statusPembayaran: "selesai",
        statusBayar: correctStatusBayar,
        sisaBayar: sisaBayar,
        jenisPembayaran: jenisPembayaran,

        // Include these too for completeness
        idPembayaran: idPembayaran,
        idPesananWisata: pembayaranData.idPesananWisata || null,
        idPesananResto: pembayaranData.idPesananResto || null,
        idBooking: pembayaranData.idBooking || null,
      };

      // Show exact data being sent
      console.log("SENDING EXACT DATA:", JSON.stringify(updateData, null, 2));

      // Send update to server with explicit content type
      const response = await axios({
        method: "put",
        url: `${process.env.REACT_APP_API_URL}/updatePembayaran/${idPembayaran}`,
        data: updateData,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        timeout: 10000,
      });

      // Log response for debugging
      console.log("RESPONSE STATUS:", response.status);
      console.log("RESPONSE DATA:", JSON.stringify(response.data, null, 2));

      if (response.status === 200) {
        // Verify the response data to make sure statusBayar was updated
        if (response.data && response.data.data) {
          const updatedPayment = response.data.data;
          console.log("RESPONSE PAYMENT OBJECT:", updatedPayment);

          if (updatedPayment.statusBayar !== correctStatusBayar) {
            console.error(
              "WARNING: statusBayar not updated correctly in database!"
            );
            console.error(
              `Expected: ${correctStatusBayar}, Got: ${updatedPayment.statusBayar}`
            );
            // Continue anyway, as we want the user experience to be smooth
          }
        }

        // Clean up storage
        sessionStorage.removeItem("currentPembayaranPelangganId");
        sessionStorage.removeItem("latestPesananPelangganId");
        sessionStorage.removeItem("latestPesananRestoPelangganId");
        sessionStorage.removeItem("latestBookingHotelPelangganId");
        sessionStorage.removeItem(`payment_expiration_${idPembayaran}`);
        sessionStorage.removeItem(`payment_created_${idPembayaran}`);
        sessionStorage.removeItem(`payment_active_${idPembayaran}`);
        sessionStorage.removeItem(`payment_amount_${idPembayaran}`);

        sessionStorage.removeItem("idPesananWisata");
        sessionStorage.removeItem("idPesananResto");
        sessionStorage.removeItem("idBookingHotel");
        sessionStorage.removeItem("totalHarga");
        sessionStorage.removeItem("orderSaveStatus");

        // Move to success state and redirect
        setCurrentStep("success");
        setTimeout(() => {
          navigate("/menuwisataPelanggan");
        }, 3000);
      } else {
        throw new Error(`Unexpected response status: ${response.status}`);
      }
    } catch (error) {
      console.error("ERROR UPDATING PAYMENT STATUS:", error);

      // Log detailed error information
      if (error.response) {
        console.error("SERVER ERROR RESPONSE:", {
          status: error.response.status,
          headers: error.response.headers,
          data: error.response.data,
        });
      } else if (error.request) {
        console.error("NO RESPONSE RECEIVED:", error.request);
      } else {
        console.error("ERROR DURING SETUP:", error.message);
      }

      setError(`Gagal mengupdate status pembayaran: ${error.message}`);
      setCurrentStep("failed");
    }
  };

  // Enhanced checkExpiredPayment dengan optimasi pengecekan status terlebih dahulu
  useEffect(() => {
    const checkExpiredPayments = async () => {
      try {
        // Dapatkan semua kunci terkait pembayaran dari sessionStorage
        const allKeys = Object.keys(sessionStorage);
        const expirationKeys = allKeys.filter((key) =>
          key.startsWith("payment_expiration_")
        );

        for (const key of expirationKeys) {
          // Ekstrak ID pembayaran dari kunci
          const paymentId = key.replace("payment_expiration_", "");
          const expirationTimeStr = sessionStorage.getItem(key);

          if (expirationTimeStr) {
            // PERUBAHAN UTAMA: CEK STATUS PEMBAYARAN TERLEBIH DAHULU
            // sebelum melakukan apapun
            try {
              const statusResponse = await axios.get(
                `${process.env.REACT_APP_API_URL}/cekStatusPembayaran/${paymentId}`
              );

              // Jika sudah selesai, langsung bersihkan dari sessionStorage dan skip
              if (statusResponse.data?.data?.statusPembayaran === "selesai") {
                console.log(
                  `Payment ${paymentId} already completed, cleaning up sessionStorage`
                );

                // Bersihkan sessionStorage untuk pembayaran yang sudah selesai
                sessionStorage.removeItem(`payment_expiration_${paymentId}`);
                sessionStorage.removeItem(`payment_created_${paymentId}`);
                sessionStorage.removeItem(`payment_active_${paymentId}`);
                sessionStorage.removeItem(`payment_amount_${paymentId}`);
                sessionStorage.removeItem(`payment_time_left_${paymentId}`);
                sessionStorage.removeItem(`payment_hidden_time_${paymentId}`);

                // Skip ke iterasi berikutnya
                continue;
              }
            } catch (statusError) {
              // Jika tidak bisa cek status (error 404 atau koneksi),
              // kita asumsikan masih perlu dicek
              if (statusError.response && statusError.response.status === 404) {
                // Jika ID tidak ditemukan, bersihkan sessionStorage & lanjut
                sessionStorage.removeItem(`payment_expiration_${paymentId}`);
                sessionStorage.removeItem(`payment_created_${paymentId}`);
                sessionStorage.removeItem(`payment_active_${paymentId}`);
                sessionStorage.removeItem(`payment_amount_${paymentId}`);
                sessionStorage.removeItem(`payment_time_left_${paymentId}`);
                sessionStorage.removeItem(`payment_hidden_time_${paymentId}`);
                continue;
              }
            }

            // Jika pembayaran masih pending, lanjutkan proses normal
            const expirationTime = new Date(expirationTimeStr);
            const now = new Date();

            if (now >= expirationTime) {
              console.log(
                `Payment ${paymentId} has expired, checking current status...`
              );

              try {
                // CEK STATUS PEMBAYARAN SAAT INI SEBELUM MENGUBAHNYA
                let currentStatus = "pending"; // Default asumsi

                try {
                  // Cek status pembayaran saat ini dari database
                  const statusResponse = await axios.get(
                    `${process.env.REACT_APP_API_URL}/cekStatusPembayaran/${paymentId}`
                  );

                  if (statusResponse.data && statusResponse.data.data) {
                    currentStatus = statusResponse.data.data.statusPembayaran;
                  }
                } catch (statusError) {
                  // Jika endpoint tidak ada, lanjutkan dengan asumsi "pending"
                  console.log(
                    `Could not check payment status, assuming pending: ${statusError.message}`
                  );
                }

                // HANYA UBAH JIKA STATUS MASIH "pending"
                if (currentStatus === "selesai") {
                  console.log(
                    `Payment ${paymentId} already completed, not cancelling`
                  );
                } else {
                  // Hanya pembayaran "pending" yang boleh dibatalkan
                  const amountStr = sessionStorage.getItem(
                    `payment_amount_${paymentId}`
                  );
                  const amount = amountStr ? parseFloat(amountStr) : 0;

                  const response = await axios.put(
                    `${process.env.REACT_APP_API_URL}/updatePembayaran/${paymentId}`,
                    {
                      statusPembayaran: "dibatalkan",
                      statusBayar: "belum lunas",
                      sisaBayar: amount,
                    },
                    {
                      headers: {
                        "Content-Type": "application/json",
                      },
                    }
                  );

                  console.log(
                    `Payment ${paymentId} marked as cancelled in database:`,
                    response.data
                  );
                }
              } catch (error) {
                // Tangani error 404 dengan tenang
                if (error.response && error.response.status === 404) {
                  console.log(
                    `Payment ${paymentId} not found in database, cleaning up local storage only`
                  );
                } else {
                  console.error(
                    `Error updating expired payment ${paymentId}:`,
                    error
                  );
                }
              }

              // Selalu bersihkan sessionStorage terlepas dari status
              sessionStorage.removeItem(`payment_expiration_${paymentId}`);
              sessionStorage.removeItem(`payment_created_${paymentId}`);
              sessionStorage.removeItem(`payment_active_${paymentId}`);
              sessionStorage.removeItem(`payment_amount_${paymentId}`);

              // Perbarui UI hanya jika ini pembayaran yang aktif
              if (currentStep === "qris" && idPembayaran === paymentId) {
                setCurrentStep("failed");
                setError("Pembayaran dibatalkan karena melebihi batas waktu");
              }
            } else {
              // Tampilkan waktu tersisa HANYA untuk pembayaran yang masih pending
              const timeRemaining = Math.floor((expirationTime - now) / 1000);
              console.log(
                `Payment ${paymentId} expires in ${timeRemaining} seconds`
              );
            }
          }
        }
      } catch (error) {
        console.error("Error checking expired payments:", error);
      }
    };

    // Periksa pembayaran kedaluwarsa setiap 30 detik
    const intervalId = setInterval(checkExpiredPayments, 30000);

    // Juga periksa segera ketika effect ini berjalan
    checkExpiredPayments();

    return () => {
      clearInterval(intervalId);
    };
  }, [currentStep, idPembayaran]);

  const simulateSuccessfulPayment = () => {
    handleSubmitPayment();
  };

  // Handle download QR code
  const handleDownloadQR = () => {
    const svg = document.getElementById("qr-code");
    if (!svg) {
      console.error("QR code element not found");
      return;
    }

    const svgData = new XMLSerializer().serializeToString(svg);

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      const pngFile = canvas.toDataURL("image/png");

      const downloadLink = document.createElement("a");
      downloadLink.download = `qris-payment-${idPembayaran}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };

    img.src = `data:image/svg+xml;base64,${btoa(svgData)}`;
  };

  // Go back handler
  const handleGoBack = () => {
    // Clear any timers before navigating away
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    if (expirationTimerRef.current) {
      clearTimeout(expirationTimerRef.current);
    }

    navigate(-1);
  };

  // NEW: Confirmation Modal Component
  const ConfirmationModal = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden transform transition-all">
        {/* Header with gradient */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
          <div className="flex items-center justify-center mb-4">
            <div className="bg-white bg-opacity-20 rounded-full p-3">
              <AlertTriangle size={32} className="animate-pulse" />
            </div>
          </div>
          <h3 className="text-xl font-bold text-center">
            Konfirmasi Pembayaran
          </h3>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="text-center">
            <p className="text-gray-700 mb-4">
              Apakah Anda yakin ingin melanjutkan pembayaran dengan detail
              berikut?
            </p>

            <div className="bg-gray-50 rounded-lg p-4 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">ID Pembayaran:</span>
                <span className="font-medium text-blue-600">
                  {idPembayaran}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Jenis Pembayaran:</span>
                <span className="font-medium capitalize">
                  {pembayaranData.jenisPembayaran}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Total Bayar:</span>
                <span className="font-bold text-lg text-green-600">
                  {formatRupiah(pembayaranData.nominalBayar)}
                </span>
              </div>
              {pembayaranData.jenisPembayaran === "DP" && (
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Sisa Bayar:</span>
                  <span className="font-medium text-orange-600">
                    {formatRupiah(pembayaranData.sisaBayar)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex space-x-3 pt-4">
            <button
              onClick={() => setShowConfirmModal(false)}
              className="flex-1 bg-gray-200 text-gray-700 px-4 py-3 rounded-lg font-medium hover:bg-gray-300 transition-colors"
            >
              Batal
            </button>
            <button
              onClick={handleConfirmPayment}
              className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-3 rounded-lg font-medium hover:from-blue-700 hover:to-purple-700 transition-all transform hover:scale-105"
            >
              Ya, Lanjutkan
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // Render manual ID entry form
  if (manualIdEntry) {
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

        {/* Main Content */}
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          {/* Header */}
          <div className="bg-white shadow-md">
            <div className="flex justify-between items-center p-4">
              <div className="flex items-center space-x-3">
                {/* Mobile menu button */}
                <div className="md:hidden">
                  <MobileMenuButton onClick={toggleSidebar} />
                </div>
                <h1 className="text-xl font-bold">Hallo!!! {userName}</h1>
              </div>
              <div className="flex items-center space-x-4">
                <div
                  className="relative cursor-pointer"
                  onClick={() => navigate("/notifikasiPelanggan/$idPelanggan")}
                >
                  <Bell size={20} className="text-gray-700" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </div>
                <div
                  className="relative cursor-pointer"
                  onClick={() => navigate("/keranjangPelanggan")}
                >
                  <ShoppingCart size={20} className="text-gray-700" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                      {cartCount}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="container mx-auto px-4 py-8 flex items-center justify-center min-h-screen bg-gradient-to-b from-blue-50 to-white">
            <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full relative overflow-hidden">
              {/* Animasi ikon di sudut kanan atas */}

              {/* Ikon utama */}
              <div className="flex items-center justify-center mb-6">
                <div className="bg-blue-100 p-4 rounded-full animate-pulse">
                  <ShoppingBag size={32} className="text-blue-600" />
                </div>
              </div>

              {/* Pesan utama */}
              <div className="text-center mb-8">
                <p className="text-blue-600 font-medium text-lg">
                  Cek riwayat pembayaran di riwayat pesanan Anda
                </p>
              </div>

              {/* Animasi ilustrasi tengah */}
              <div className="flex justify-center mb-8">
                <div className="relative">
                  <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-2 mx-auto animate-pulse">
                    <div className="animate-spin">
                      <CreditCard size={24} className="text-blue-600" />
                    </div>
                  </div>
                  <div className="w-10 h-1 bg-blue-200 rounded-full mx-auto animate-pulse"></div>
                </div>
              </div>

              {/* Tombol aksi */}
              <div className="flex flex-col space-y-3">
                <button
                  onClick={() =>
                    navigate(`/riwayatPesananPelanggan/:idPelanggan`)
                  }
                  className="w-full bg-blue-600 text-white px-4 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center justify-center"
                >
                  <span>Lihat Riwayat Pesanan</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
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

        <div className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      </div>
    );
  }

  if (
    error &&
    currentStep !== "qris" &&
    currentStep !== "success" &&
    currentStep !== "failed" &&
    currentStep !== "already-paid"
  ) {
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

        {/* Main Content */}
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          {/* Header */}
          <div className="bg-white shadow-md">
            <div className="flex justify-between items-center p-4">
              <div className="flex items-center space-x-3">
                {/* Mobile menu button */}
                <div className="md:hidden">
                  <MobileMenuButton onClick={toggleSidebar} />
                </div>
                <h1 className="text-xl font-bold">Hallo!!! {userName}</h1>
              </div>
              <div className="flex items-center space-x-4">
                <div className="relative cursor-pointer">
                  <Bell size={20} className="text-gray-700" />
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                    2
                  </span>
                </div>
                <div
                  className="relative cursor-pointer"
                  onClick={() => navigate("/keranjangPelanggan")}
                >
                  <ShoppingCart size={20} className="text-gray-700" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                      {cartCount}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="container mx-auto px-4 py-8">
            <div className="bg-white rounded-lg shadow-md p-6 max-w-lg mx-auto">
              <h2 className="text-xl font-semibold mb-4">Error</h2>
              <p className="text-red-600 mb-4">{error}</p>
              <button
                onClick={handleGoBack}
                className="bg-gray-300 text-gray-700 px-4 py-2 rounded hover:bg-gray-400"
              >
                Kembali
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render payment details screen
  if (currentStep === "details") {
    return (
      <div className="flex h-screen bg-gray-100 overflow-hidden">
        {/* Desktop Sidebar */}
        <div className="hidden md:block h-screen sticky top-0">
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

        {/* Main Content */}
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          {/* Header */}
          <div className="bg-white shadow-md sticky top-0 z-10">
            <div className="flex justify-between items-center p-4">
              <div className="flex items-center space-x-3">
                {/* Mobile menu button */}
                <div className="md:hidden">
                  <MobileMenuButton onClick={toggleSidebar} />
                </div>
                <h1 className="text-xl font-bold">Hallo!!! {userName}</h1>
              </div>
              <div className="flex items-center space-x-4">
                <div className="relative cursor-pointer">
                  <Bell size={20} className="text-gray-700" />
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                    2
                  </span>
                </div>
                <div
                  className="relative cursor-pointer"
                  onClick={() => navigate("/keranjangPelanggan")}
                >
                  <ShoppingCart size={20} className="text-gray-700" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                      {cartCount}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="container mx-auto px-4 py-8 overflow-y-auto h-full bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
            {/* ENHANCED: Payment Details Card */}
            <div className="bg-white rounded-2xl shadow-xl p-8 mb-6 relative overflow-hidden max-w-lg mx-auto">
              {/* Decorative gradient overlay */}
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500"></div>

              {/* Header with icon */}
              <div className="flex items-center justify-center mb-6">
                <div className="bg-gradient-to-r from-blue-100 to-purple-100 p-4 rounded-full">
                  <CreditCard size={32} className="text-blue-600" />
                </div>
              </div>

              <h2 className="text-2xl font-bold text-center mb-8 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Detail Pembayaran
              </h2>

              <div className="space-y-6">
                {/* Payment ID Card */}
                <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-4 border border-blue-100">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                      <span className="text-gray-600 font-medium">
                        ID Pembayaran
                      </span>
                    </div>
                    <span className="font-bold text-blue-600 text-lg">
                      {idPembayaran}
                    </span>
                  </div>
                </div>

                {/* Order IDs */}
                {pembayaranData.idPesananWisata && (
                  <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-xl p-4 border border-green-100">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <ShoppingBag size={16} className="text-green-600" />
                        <span className="text-gray-600">Pesanan Wisata</span>
                      </div>
                      <span className="font-semibold text-green-600">
                        {pembayaranData.idPesananWisata}
                      </span>
                    </div>
                  </div>
                )}

                {pembayaranData.idPesananResto && (
                  <div className="bg-gradient-to-r from-orange-50 to-yellow-50 rounded-xl p-4 border border-orange-100">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <ShoppingBag size={16} className="text-orange-600" />
                        <span className="text-gray-600">Pesanan Resto</span>
                      </div>
                      <span className="font-semibold text-orange-600">
                        {pembayaranData.idPesananResto}
                      </span>
                    </div>
                  </div>
                )}

                {pembayaranData.idBooking && (
                  <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-4 border border-purple-100">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <ShoppingBag size={16} className="text-purple-600" />
                        <span className="text-gray-600">Booking Hotel</span>
                      </div>
                      <span className="font-semibold text-purple-600">
                        {pembayaranData.idBooking}
                      </span>
                    </div>
                  </div>
                )}

                {/* Transaction Type */}
                <div className="flex items-center justify-between py-3 border-b border-gray-100">
                  <span className="text-gray-600">Jenis Transaksi</span>
                  <span className="font-semibold capitalize bg-gray-100 px-3 py-1 rounded-full text-sm">
                    {pembayaranData.jenisTransaksi}
                  </span>
                </div>

                {/* Date */}
                <div className="flex items-center justify-between py-3 border-b border-gray-100">
                  <span className="text-gray-600">Tanggal Pembayaran</span>
                  <span className="font-medium">
                    {pembayaranData.tanggalPembayaran}
                  </span>
                </div>

                {/* Total Amount - Highlighted */}
                <div className="bg-gradient-to-r from-green-100 to-blue-100 rounded-xl p-4 border-2 border-green-200">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-700 font-medium">
                      Total Bayar
                    </span>
                    <span className="font-bold text-2xl text-green-600">
                      {formatRupiah(totalBayar)}
                    </span>
                  </div>
                </div>

                {/* Payment Type Selection */}
                <div className="bg-gray-50 rounded-xl p-4">
                  <span className="text-gray-700 font-medium block mb-4">
                    Pilih Jenis Pembayaran
                  </span>
                  <div className="space-y-3">
                    <label className="flex items-center p-3 bg-white rounded-lg border-2 border-transparent hover:border-blue-200 cursor-pointer transition-all">
                      <input
                        type="radio"
                        name="jenisPembayaran"
                        value="penuh"
                        checked={pembayaranData.jenisPembayaran === "penuh"}
                        onChange={handleJenisPembayaranChange}
                        className="mr-3 text-blue-600"
                      />
                      <div className="flex-1">
                        <span className="font-medium text-gray-800">
                          Bayar Penuh
                        </span>
                        <p className="text-sm text-gray-500">
                          Bayar seluruh tagihan sekaligus
                        </p>
                      </div>
                    </label>
                    <label className="flex items-center p-3 bg-gray-100 rounded-lg border-2 border-gray-200 opacity-50 cursor-not-allowed transition-all">
  <input
    type="radio"
    name="jenisPembayaran"
    value="DP"
    checked={false}
    disabled={true}
    className="mr-3 text-gray-400"
  />
  <div className="flex-1">
    <span className="font-medium text-gray-400">
      Bayar DP (50%) - Tidak Tersedia
    </span>
    <p className="text-sm text-gray-400">
      Bayar separuh, sisanya nanti
    </p>
  </div>
</label>
                  </div>
                </div>

                {/* DP Details */}
                {pembayaranData.jenisPembayaran === "DP" && (
                  <div className="space-y-4 bg-orange-50 rounded-xl p-4 border border-orange-200">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Nominal Bayar (DP)</span>
                      <span className="font-bold text-orange-600 text-lg">
                        {formatRupiah(pembayaranData.nominalBayar)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Sisa Bayar</span>
                      <span className="font-bold text-red-600 text-lg">
                        {formatRupiah(pembayaranData.sisaBayar)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Action Button - Enhanced */}
                <div className="pt-6">
                  <button
                    onClick={handleShowConfirmModal}
                    className="w-full bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 text-white py-4 rounded-xl font-bold text-lg hover:from-blue-700 hover:via-purple-700 hover:to-pink-700 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl flex items-center justify-center space-x-2"
                  >
                    <Sparkles size={20} className="animate-pulse" />
                    <span>Lanjutkan Pembayaran</span>
                    <Sparkles size={20} className="animate-pulse" />
                  </button>
                </div>
              </div>
            </div>

            {/* Confirmation Modal */}
            {showConfirmModal && <ConfirmationModal />}
          </div>
        </div>
      </div>
    );
  }

  if (currentStep === "qris") {
    return (
      <div className="flex h-screen bg-gray-100 overflow-hidden">
        {/* Desktop Sidebar */}
        <div className="hidden md:block h-screen sticky top-0">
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

        {/* Main Content */}
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          {/* Header */}
          <div className="bg-white shadow-md sticky top-0 z-10">
            <div className="flex justify-between items-center p-4">
              <div className="flex items-center space-x-3">
                {/* Mobile menu button */}
                <div className="md:hidden">
                  <MobileMenuButton onClick={toggleSidebar} />
                </div>
                <h1 className="text-xl font-bold">Hallo!!! {userName}</h1>
              </div>
              <div className="flex items-center space-x-4">
                <div className="relative cursor-pointer">
                  <Bell size={20} className="text-gray-700" />
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                    2
                  </span>
                </div>
                <div
                  className="relative cursor-pointer"
                  onClick={() => navigate("/keranjangPelanggan")}
                >
                  <ShoppingCart size={20} className="text-gray-700" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                      {cartCount}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="container mx-auto px-4 py-8 overflow-y-auto h-full bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
            <div className="bg-white rounded-2xl shadow-xl p-8 mb-6 relative overflow-hidden max-w-lg mx-auto">
              {/* Animated top border */}
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 animate-pulse"></div>

              {/* Header with animated icon */}
              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-blue-100 to-purple-100 rounded-full mb-4">
                  <div className="animate-bounce">
                    <CreditCard size={32} className="text-blue-600" />
                  </div>
                </div>
                <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  Scan QR Code
                </h2>
              </div>

              {/* QR Code with enhanced styling */}
              <div className="flex justify-center mb-6">
                <div className="p-6 bg-white rounded-2xl shadow-lg border-4 border-gray-100 relative">
                  <QRCode id="qr-code" value={qrData} size={200} level="H" />
                  {/* Corner decorations */}
                  <div className="absolute -top-2 -left-2 w-4 h-4 border-t-4 border-l-4 border-blue-500 rounded-tl-lg"></div>
                  <div className="absolute -top-2 -right-2 w-4 h-4 border-t-4 border-r-4 border-blue-500 rounded-tr-lg"></div>
                  <div className="absolute -bottom-2 -left-2 w-4 h-4 border-b-4 border-l-4 border-blue-500 rounded-bl-lg"></div>
                  <div className="absolute -bottom-2 -right-2 w-4 h-4 border-b-4 border-r-4 border-blue-500 rounded-br-lg"></div>
                </div>
              </div>

              {/* Download button */}
              <div className="flex justify-center mb-6">
                <button
                  onClick={handleDownloadQR}
                  className="flex items-center space-x-2 text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-4 py-2 rounded-lg transition-all"
                >
                  <Download size={18} />
                  <span>Unduh QR Code</span>
                </button>
              </div>

              {/* Enhanced timer */}
              <div className="flex items-center justify-center mb-6 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-xl p-4 border border-yellow-200">
                <div className="flex items-center space-x-3">
                  <div className="animate-pulse">
                    <Clock size={24} className="text-yellow-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Waktu tersisa</p>
                    <p className="font-bold text-xl text-yellow-600">
                      {formatTime(timeLeft)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Enhanced instructions */}
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-100 rounded-xl p-6 mb-6">
                <div className="flex items-start space-x-3">
                  <div className="bg-blue-100 p-2 rounded-full flex-shrink-0">
                    <Info size={20} className="text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-blue-800 mb-3">
                      Cara Pembayaran:
                    </h3>
                    <ol className="text-sm text-gray-700 space-y-2 list-decimal pl-4">
                      <li>Buka aplikasi e-wallet atau mobile banking Anda</li>
                      <li>Pilih menu Scan QR atau QRIS</li>
                      <li>Scan QR Code yang ditampilkan</li>
                      <li>
                        Periksa detail transaksi dan konfirmasi pembayaran
                      </li>
                      <li>
                        Setelah pembayaran berhasil, sistem akan memproses
                        secara otomatis
                      </li>
                    </ol>
                  </div>
                </div>
              </div>

              {/* Enhanced warning */}
              <div className="bg-gradient-to-r from-red-50 to-orange-50 border border-red-100 rounded-xl p-6 mb-6">
                <div className="flex items-start space-x-3">
                  <div className="bg-red-100 p-2 rounded-full flex-shrink-0">
                    <AlertTriangle
                      size={20}
                      className="text-red-600 animate-pulse"
                    />
                  </div>
                  <div>
                    <h3 className="font-bold text-red-800 mb-2">Penting:</h3>
                    <p className="text-sm text-gray-700">
                      Pembayaran akan otomatis dibatalkan jika tidak
                      diselesaikan dalam 10 menit. Jika Anda meninggalkan
                      halaman ini, timer tetap berjalan dan pembayaran akan
                      otomatis dibatalkan jika melewati batas waktu.
                    </p>
                  </div>
                </div>
              </div>

              {/* Enhanced action buttons */}
              <div className="flex flex-col space-y-3">
                <button
                  onClick={simulateSuccessfulPayment}
                  className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white py-3 px-6 rounded-xl font-bold hover:from-green-600 hover:to-emerald-700 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl flex items-center justify-center space-x-2"
                >
                  <CheckCircle2 size={20} />
                  <span>Simulasi Pembayaran Berhasil</span>
                </button>
                <button
                  onClick={cancelPayment}
                  className="w-full bg-gradient-to-r from-red-500 to-red-600 text-white py-3 px-6 rounded-xl font-medium hover:from-red-600 hover:to-red-700 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl flex items-center justify-center space-x-2"
                >
                  <XCircle size={20} />
                  <span>Batalkan</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (currentStep === "success") {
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

        {/* Main Content */}
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          {/* Header */}
          <div className="bg-white shadow-md">
            <div className="flex justify-between items-center p-4">
              <div className="flex items-center space-x-3">
                {/* Mobile menu button */}
                <div className="md:hidden">
                  <MobileMenuButton onClick={toggleSidebar} />
                </div>
                <h1 className="text-xl font-bold">Hallo!!! {userName}</h1>
              </div>
              <div className="flex items-center space-x-4">
                <div className="relative cursor-pointer">
                  <Bell size={20} className="text-gray-700" />
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                    2
                  </span>
                </div>
                <div
                  className="relative cursor-pointer"
                  onClick={() => navigate("/keranjangPelanggan")}
                >
                  <ShoppingCart size={20} className="text-gray-700" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                      {cartCount}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="container mx-auto px-4 py-8 bg-gradient-to-br from-green-50 via-blue-50 to-purple-50 min-h-screen flex items-center justify-center">
            {/* ENHANCED SUCCESS CARD */}
            <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full relative overflow-hidden">
              {/* Animated background elements */}
              <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-green-100/20 via-blue-100/20 to-purple-100/20 pointer-events-none"></div>

              {/* Floating particles effect */}
              <div className="absolute top-4 left-4 w-3 h-3 bg-green-400 rounded-full animate-bounce"></div>
              <div className="absolute top-8 right-6 w-2 h-2 bg-blue-400 rounded-full animate-bounce delay-300"></div>
              <div className="absolute bottom-6 left-6 w-2 h-2 bg-purple-400 rounded-full animate-bounce delay-700"></div>

              <div className="relative z-10 flex flex-col items-center text-center">
                {/* Enhanced success icon */}
                <div className="relative mb-6">
                  <div className="w-24 h-24 rounded-full bg-gradient-to-r from-green-400 to-emerald-500 flex items-center justify-center animate-pulse shadow-lg">
                    <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center">
                      <CheckCircle2
                        size={40}
                        className="text-green-500 animate-bounce"
                      />
                    </div>
                  </div>
                  {/* Glow effect */}
                  <div className="absolute inset-0 w-24 h-24 rounded-full bg-green-400 opacity-30 animate-ping"></div>
                </div>

                {/* Enhanced title */}
                <h2 className="text-3xl font-bold mb-4 bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                  Pembayaran Berhasil!
                </h2>

                {/* Enhanced description */}
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-4 mb-6 border border-green-200">
                  <p className="text-gray-700 mb-2">
                    🎉 Terima kasih! Pembayaran Anda telah berhasil diproses.
                  </p>
                  <p className="text-sm text-gray-600">
                    Rincian pesanan telah disimpan dan dapat dilihat di riwayat
                    pesanan.
                  </p>
                </div>

                {/* Payment ID with enhanced styling */}
                <div className="bg-white border-2 border-green-200 rounded-xl p-4 mb-6 w-full">
                  <p className="text-sm text-gray-600 mb-1">ID Pembayaran</p>
                  <p className="font-bold text-lg text-green-600 font-mono">
                    {idPembayaran}
                  </p>
                </div>

                {/* Enhanced redirect message */}
                <div className="flex items-center space-x-2 text-gray-500 mb-4">
                  <div className="animate-spin">
                    <Zap size={16} className="text-blue-500" />
                  </div>
                  <p className="text-sm">Mengalihkan ke menu utama...</p>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
                  <div
                    className="bg-gradient-to-r from-green-500 to-blue-500 h-2 rounded-full animate-pulse"
                    style={{ width: "100%" }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (currentStep === "failed") {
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

        {/* Main Content */}
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          {/* Header */}
          <div className="bg-white shadow-md">
            <div className="flex justify-between items-center p-4">
              <div className="flex items-center space-x-3">
                {/* Mobile menu button */}
                <div className="md:hidden">
                  <MobileMenuButton onClick={toggleSidebar} />
                </div>
                <h1 className="text-xl font-bold">Hallo!!! {userName}</h1>
              </div>
              <div className="flex items-center space-x-4">
                <div className="relative cursor-pointer">
                  <Bell size={20} className="text-gray-700" />
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                    2
                  </span>
                </div>
                <div
                  className="relative cursor-pointer"
                  onClick={() => navigate("/keranjangPelanggan")}
                >
                  <ShoppingCart size={20} className="text-gray-700" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                      {cartCount}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="container mx-auto px-4 py-8 bg-gradient-to-br from-red-50 via-orange-50 to-yellow-50 min-h-screen flex items-center justify-center">
            {/* ENHANCED FAILED CARD */}
            <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full relative overflow-hidden">
              {/* Animated background elements */}
              <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-red-100/20 via-orange-100/20 to-yellow-100/20 pointer-events-none"></div>

              {/* Warning particles */}
              <div className="absolute top-4 right-4 w-3 h-3 bg-red-400 rounded-full animate-pulse"></div>
              <div className="absolute top-12 left-8 w-2 h-2 bg-orange-400 rounded-full animate-pulse delay-500"></div>
              <div className="absolute bottom-8 right-8 w-2 h-2 bg-yellow-400 rounded-full animate-pulse delay-1000"></div>

              <div className="relative z-10 flex flex-col items-center text-center">
                {/* Enhanced error icon */}
                <div className="relative mb-6">
                  <div className="w-24 h-24 rounded-full bg-gradient-to-r from-red-400 to-red-500 flex items-center justify-center animate-pulse shadow-lg">
                    <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center">
                      <XCircle
                        size={40}
                        className="text-red-500 animate-bounce"
                      />
                    </div>
                  </div>
                  {/* Glow effect */}
                  <div className="absolute inset-0 w-24 h-24 rounded-full bg-red-400 opacity-30 animate-ping"></div>
                </div>

                {/* Enhanced title */}
                <h2 className="text-3xl font-bold mb-4 bg-gradient-to-r from-red-600 to-red-700 bg-clip-text text-transparent">
                  Pembayaran Gagal
                </h2>

                {/* Enhanced error message */}
                <div className="bg-gradient-to-r from-red-50 to-orange-50 rounded-xl p-4 mb-6 border border-red-200">
                  <div className="flex items-start space-x-2">
                    <AlertTriangle
                      size={20}
                      className="text-red-500 flex-shrink-0 mt-0.5"
                    />
                    <p className="text-red-700 font-medium">
                      {error ||
                        "Terjadi kesalahan saat memproses pembayaran Anda."}
                    </p>
                  </div>
                </div>

                {/* Enhanced action buttons */}
                <div className="space-y-3 w-full">
                  <button
                    onClick={() => {
                      // Clean up any timers
                      if (timerRef.current) {
                        clearTimeout(timerRef.current);
                      }
                      if (expirationTimerRef.current) {
                        clearTimeout(expirationTimerRef.current);
                      }

                      // Remove from sessionStorage
                      sessionStorage.removeItem(
                        `payment_expiration_${idPembayaran}`
                      );

                      // Generate new ID and reset flow
                      generateNewPaymentId();
                      setTimeLeft(600);
                      setCurrentStep("details");
                    }}
                    className="w-full bg-gradient-to-r from-blue-500 to-blue-600 text-white py-3 px-6 rounded-xl font-bold hover:from-blue-600 hover:to-blue-700 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl flex items-center justify-center space-x-2"
                  >
                    <div className="animate-spin">
                      <Zap size={20} />
                    </div>
                    <span>Coba Lagi</span>
                  </button>
                  <button
                    onClick={() => navigate("/menuwisataPelanggan")}
                    className="w-full bg-gradient-to-r from-gray-400 to-gray-500 text-white py-3 px-6 rounded-xl font-medium hover:from-gray-500 hover:to-gray-600 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl flex items-center justify-center space-x-2"
                  >
                    <ArrowLeft size={20} />
                    <span>Kembali ke Menu</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // NEW: Added "already-paid" screen for paid orders
  if (currentStep === "already-paid") {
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

        {/* Main Content */}
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          {/* Header */}
          <div className="bg-white shadow-md">
            <div className="flex justify-between items-center p-4">
              <div className="flex items-center space-x-3">
                {/* Mobile menu button */}
                <div className="md:hidden">
                  <MobileMenuButton onClick={toggleSidebar} />
                </div>
                <h1 className="text-xl font-bold">Hallo!!! {userName}</h1>
              </div>
              <div className="flex items-center space-x-4">
                <div className="relative cursor-pointer">
                  <Bell size={20} className="text-gray-700" />
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                    2
                  </span>
                </div>
                <div
                  className="relative cursor-pointer"
                  onClick={() => navigate("/keranjangPelanggan")}
                >
                  <ShoppingCart size={20} className="text-gray-700" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                      {cartCount}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="container mx-auto px-4 py-8">
            <div className="bg-white rounded-lg shadow-md p-6 max-w-lg mx-auto">
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-4">
                  <Check size={32} className="text-green-600" />
                </div>
                <h2 className="text-xl font-semibold mb-2">
                  Pesanan Sudah Dibayar
                </h2>
                <p className="text-gray-600 mb-6">
                  {error ||
                    "Pesanan ini sudah dibayar sebelumnya. Tidak perlu melakukan pembayaran lagi."}
                </p>
                <button
                  onClick={() => navigate("/menuwisataPelanggan")}
                  className="bg-blue-600 text-white py-2 px-6 rounded-lg font-medium hover:bg-blue-700 transition"
                >
                  Kembali ke Menu
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show existing payment notice screen
  if (currentStep === "existing-payment-notice") {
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

        {/* Main Content */}
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          {/* Header */}
          <div className="bg-white shadow-md">
            <div className="flex justify-between items-center p-4">
              <div className="flex items-center space-x-3">
                {/* Mobile menu button */}
                <div className="md:hidden">
                  <MobileMenuButton onClick={toggleSidebar} />
                </div>
                <h1 className="text-xl font-bold">Hallo!!! {userName}</h1>
              </div>
              <div className="flex items-center space-x-4">
                <div className="relative cursor-pointer">
                  <Bell size={20} className="text-gray-700" />
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                    2
                  </span>
                </div>
                <div
                  className="relative cursor-pointer"
                  onClick={() => navigate("/keranjangPelanggan")}
                >
                  <ShoppingCart size={20} className="text-gray-700" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                      {cartCount}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="container mx-auto px-4 py-8">
            <div className="bg-white rounded-lg shadow-md p-6 max-w-lg mx-auto">
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-full bg-yellow-100 flex items-center justify-center mb-4">
                  <Info size={32} className="text-yellow-600" />
                </div>
                <h2 className="text-xl font-semibold mb-2">
                  Pembayaran Belum Diselesaikan
                </h2>
                <p className="text-gray-600 mb-6">
                  Pembayaran Anda belum diselesaikan. Silahkan cek riwayat dan
                  salin ID pesanan Anda di pembayaran untuk menyelesaikannya.
                </p>
                <p className="font-medium mb-6">
                  Pembayaran: {existingPembayaran?.idPembayaran || idPembayaran}
                </p>
                <div className="space-x-4">
                  <button
                    onClick={() => setCurrentStep("qris")}
                    className="bg-blue-600 text-white py-2 px-6 rounded-lg font-medium hover:bg-blue-700 transition"
                  >
                    Lanjutkan Pembayaran
                  </button>
                  <button
                    onClick={() => navigate("/menuwisataPelanggan")}
                    className="bg-gray-300 text-gray-700 py-2 px-6 rounded-lg font-medium hover:bg-gray-400 transition"
                  >
                    Kembali ke Menu
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Default return for any other state
  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      <div className="hidden md:block">
        <SidebarPelanggan userName={userName} />
      </div>

      <div className="md:hidden">
        <SidebarPelanggan
          userName={userName}
          isVisible={sidebarVisible}
          onToggleSidebar={toggleSidebar}
        />
      </div>

      <div className="flex-1 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    </div>
  );
};

export default PembayaranPelanggan;
