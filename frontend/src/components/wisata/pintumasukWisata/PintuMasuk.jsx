// pages/PintuMasuk.jsx
import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { toast } from "react-toastify";
// Add this to your existing imports at the top
import { useNavigate } from "react-router-dom";
import { FaSignOutAlt } from "react-icons/fa";
import {
  FaSearch,
  FaUserCheck,
  FaTicketAlt,
  FaSpinner,
  FaCalendarAlt,
  FaHistory,
  FaUsers,
  FaCheckCircle,
  FaClock,
  FaExclamationTriangle,
  FaTimes,
  FaBell,
  FaPlay,
  FaPause,
} from "react-icons/fa";

// Base API URL - better to centralize this
const API_BASE_URL = `${process.env.REACT_APP_API_URL}`;

// Time limit for "Reguler" tickets in minutes
const REGULAR_TIME_LIMIT_MINUTES = 6;
// Tambahkan konstanta untuk peringatan (dalam menit)
const WARNING_THRESHOLD_MINUTES = 5;
// Konstanta untuk durasi tampil alert otomatis (dalam milidetik)
const ALERT_AUTO_DISMISS_MS = 5000;

// =========================================================
// LOCAL STORAGE TIMER MANAGEMENT
// =========================================================

// Konstanta untuk local storage
const TIMER_STORAGE_KEY = 'ugul_ticket_timers';
const TIMER_EXPIRY_HOURS = 24; // Data timer disimpan 24 jam

// Fungsi untuk load timer data dari localStorage
const loadTimersFromStorage = () => {
  try {
    const stored = localStorage.getItem(TIMER_STORAGE_KEY);
    if (!stored) return {};
    
    const data = JSON.parse(stored);
    const now = new Date();
    
    // Filter timer yang belum expired (dalam 24 jam terakhir)
    const validTimers = {};
    Object.keys(data).forEach(ticketId => {
      if (Array.isArray(data[ticketId])) {
        const ticketTimers = data[ticketId].filter(timer => {
          const timerTime = new Date(timer.verificationTime);
          const hoursDiff = (now - timerTime) / (1000 * 60 * 60);
          return hoursDiff < TIMER_EXPIRY_HOURS;
        });
        
        if (ticketTimers.length > 0) {
          validTimers[ticketId] = ticketTimers;
        }
      }
    });
    
    return validTimers;
  } catch (error) {
    console.error('Error loading timers from storage:', error);
    return {};
  }
};

// Fungsi untuk save timer data ke localStorage
const saveTimersToStorage = (ticketId, timers) => {
  try {
    const allTimers = loadTimersFromStorage();
    allTimers[ticketId] = timers;
    localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(allTimers));
    console.log(`✅ Saved ${timers.length} timers for ticket ${ticketId}`);
  } catch (error) {
    console.error('Error saving timers to storage:', error);
  }
};

// Fungsi untuk get timer spesifik tiket
const getTicketTimers = (ticketId) => {
  const allTimers = loadTimersFromStorage();
  return allTimers[ticketId] || [];
};

// Fungsi untuk add timer baru
const addTicketTimer = (ticketId, verificationTime, personIndex, ticketInfo = null) => {
  const existingTimers = getTicketTimers(ticketId);
  const newTimer = {
    id: `timer-${ticketId}-${Date.now()}-${personIndex}`,
    verificationTime: verificationTime,
    personIndex: personIndex,
    createdAt: new Date().toISOString(),
    ticketId: ticketId,
    // Simpan info tiket untuk notifikasi global
    ticketInfo: ticketInfo ? {
      namaWisata: ticketInfo.namaWisata,
      namaPelanggan: ticketInfo.namaPelanggan,
      jenisWisata: ticketInfo.jenisWisata
    } : null
  };
  
  const updatedTimers = [...existingTimers, newTimer];
  saveTimersToStorage(ticketId, updatedTimers);
  return updatedTimers;
};

// Fungsi untuk cleanup timer expired
const cleanupExpiredTimers = () => {
  try {
    const allTimers = loadTimersFromStorage();
    const now = new Date();
    let hasChanges = false;

    Object.keys(allTimers).forEach(ticketId => {
      if (Array.isArray(allTimers[ticketId])) {
        const validTimers = allTimers[ticketId].filter(timer => {
          const timerTime = new Date(timer.verificationTime);
          const hoursDiff = (now - timerTime) / (1000 * 60 * 60);
          return hoursDiff < TIMER_EXPIRY_HOURS;
        });

        if (validTimers.length !== allTimers[ticketId].length) {
          if (validTimers.length > 0) {
            allTimers[ticketId] = validTimers;
          } else {
            delete allTimers[ticketId];
          }
          hasChanges = true;
        }
      }
    });

    if (hasChanges) {
      localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(allTimers));
      console.log('🧹 Cleaned up expired timers from storage');
    }
  } catch (error) {
    console.error('Error cleaning up timers:', error);
  }
};

// Tambahkan axios interceptor untuk menangani error secara global
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("Error API:", error);
    if (error.code === "ERR_NETWORK") {
      toast.error(
        "Tidak dapat terhubung ke server. Periksa koneksi internet Anda."
      );
    }
    return Promise.reject(error);
  }
);

const PintuMasuk = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [detailPesanan, setDetailPesanan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [jumlahMasuk, setJumlahMasuk] = useState(1);
  const [recentlyVerified, setRecentlyVerified] = useState([]);
  const [unverifiedOrders, setUnverifiedOrders] = useState([]);
  const [filterDate, setFilterDate] = useState(null);
  const [filterPesanDate, setFilterPesanDate] = useState(null);
  const [filterWisata, setFilterWisata] = useState("");
  const [daftarWisata, setDaftarWisata] = useState([]);
  const [activeTab, setActiveTab] = useState("unverified"); // 'unverified' atau 'verified'
  const [verificationSuccess, setVerificationSuccess] = useState(false);
  
  // ========== GLOBAL TIMER MANAGEMENT ==========
  const [globalTimerActive, setGlobalTimerActive] = useState(true);
  const [globalNotifications, setGlobalNotifications] = useState([]);
  const [activeTicketTimers, setActiveTicketTimers] = useState({}); // Object dengan key ticketId
  const [showGlobalWarningModal, setShowGlobalWarningModal] = useState(false);
  const [currentGlobalWarning, setCurrentGlobalWarning] = useState(null);
  
  // Ref untuk timer dan audio
  const globalTimerRef = useRef(null);
  const audioRef = useRef(null);
  const navigate = useNavigate();
  
  // Ref untuk menandai penutupan manual dan auto dismiss
  const manuallyClosedWarningsRef = useRef(new Set());
  const autoDismissTimerRef = useRef(null);

  // =========================================================
  // GLOBAL TIMER FUNCTIONS
  // =========================================================

  // Fungsi untuk memuat semua timer aktif dari localStorage
  const loadAllActiveTimers = () => {
    const allTimers = loadTimersFromStorage();
    setActiveTicketTimers(allTimers);
    return allTimers;
  };

  // Fungsi untuk mengecek semua timer secara global
  const checkAllGlobalTimers = () => {
    if (!globalTimerActive) return;

    const allTimers = loadAllActiveTimers();
    const currentTime = new Date();
    const warningNotifications = [];
    const expiredNotifications = [];

    Object.keys(allTimers).forEach(ticketId => {
      const timers = allTimers[ticketId];
      if (!Array.isArray(timers) || timers.length === 0) return;

      timers.forEach(timer => {
        const timerTime = new Date(timer.verificationTime);
        const timeElapsedMinutes = (currentTime - timerTime) / (1000 * 60);
        const timeRemainingMinutes = REGULAR_TIME_LIMIT_MINUTES - timeElapsedMinutes;

        // Check untuk warning (dalam threshold warning tapi belum expired)
        if (timeRemainingMinutes <= WARNING_THRESHOLD_MINUTES && timeRemainingMinutes > 0) {
          const warningKey = `${timer.id}-warning`;
          
          if (!manuallyClosedWarningsRef.current.has(warningKey)) {
            warningNotifications.push({
              id: warningKey,
              type: 'warning',
              timer: timer,
              timeRemaining: {
                minutes: Math.floor(timeRemainingMinutes),
                seconds: Math.floor((timeRemainingMinutes - Math.floor(timeRemainingMinutes)) * 60),
                total: timeRemainingMinutes
              },
              ticketInfo: timer.ticketInfo
            });
          }
        }

        // Check untuk expired
        if (timeRemainingMinutes <= 0) {
          const expiredKey = `${timer.id}-expired`;
          
          expiredNotifications.push({
            id: expiredKey,
            type: 'expired',
            timer: timer,
            ticketInfo: timer.ticketInfo
          });
        }
      });
    });

    // Update global notifications
    setGlobalNotifications(prev => {
      const current = [...warningNotifications, ...expiredNotifications];
      
      // Jika ada warning baru dan modal belum tampil
      if (warningNotifications.length > 0 && !showGlobalWarningModal) {
        // Ambil warning dengan sisa waktu paling sedikit
        const mostCritical = warningNotifications.reduce((min, current) => 
          current.timeRemaining.total < min.timeRemaining.total ? current : min
        );
        
        setCurrentGlobalWarning(mostCritical);
        setShowGlobalWarningModal(true);

        // Mainkan suara notifikasi
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().catch((error) => {
            console.error("Gagal memainkan suara:", error);
          });
        }

        // Set auto dismiss
        if (autoDismissTimerRef.current) {
          clearTimeout(autoDismissTimerRef.current);
        }

        autoDismissTimerRef.current = setTimeout(() => {
          setShowGlobalWarningModal(false);
        }, ALERT_AUTO_DISMISS_MS);
      }

      return current;
    });

    console.log(`🔍 Global Timer Check: ${warningNotifications.length} warnings, ${expiredNotifications.length} expired`);
  };

  // Fungsi untuk start global timer monitoring
  const startGlobalTimerMonitoring = () => {
    console.log('🚀 Starting global timer monitoring...');
    setGlobalTimerActive(true);
    
    // Clear existing timer
    if (globalTimerRef.current) {
      clearInterval(globalTimerRef.current);
    }

    // Set new timer - check every 10 seconds
    globalTimerRef.current = setInterval(checkAllGlobalTimers, 10000);
    
    // Initial check
    checkAllGlobalTimers();
  };

  // Fungsi untuk stop global timer monitoring
  const stopGlobalTimerMonitoring = () => {
    console.log('⏹️ Stopping global timer monitoring...');
    setGlobalTimerActive(false);
    
    if (globalTimerRef.current) {
      clearInterval(globalTimerRef.current);
      globalTimerRef.current = null;
    }
  };

  // Fungsi untuk menambah timer baru dengan info lengkap
  const addNewGlobalTimer = (ticketId, verificationTime, personIndex, ticketInfo) => {
    const updatedTimers = addTicketTimer(ticketId, verificationTime, personIndex, ticketInfo);
    
    // Update local state
    setActiveTicketTimers(prev => ({
      ...prev,
      [ticketId]: updatedTimers
    }));

    console.log(`✅ Added global timer for ticket ${ticketId}, person ${personIndex}`);
    
    // Reset manual close untuk timer baru
    const newTimerId = updatedTimers[updatedTimers.length - 1].id;
    manuallyClosedWarningsRef.current.delete(`${newTimerId}-warning`);

    return updatedTimers;
  };

  // Fungsi untuk close warning modal
  const closeGlobalWarningModal = () => {
    if (currentGlobalWarning) {
      manuallyClosedWarningsRef.current.add(currentGlobalWarning.id);
    }

    if (autoDismissTimerRef.current) {
      clearTimeout(autoDismissTimerRef.current);
      autoDismissTimerRef.current = null;
    }

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }

    setShowGlobalWarningModal(false);
    setCurrentGlobalWarning(null);
  };

  // =========================================================
  // HELPER FUNCTIONS UNTUK TIMER
  // =========================================================

  // Fungsi untuk cek apakah tiket memiliki timer expired
  const hasExpiredTimers = (ticketId) => {
    const timers = activeTicketTimers[ticketId] || [];
    const currentTime = new Date();
    
    return timers.some(timer => {
      const timerTime = new Date(timer.verificationTime);
      const timeElapsedMinutes = (currentTime - timerTime) / (1000 * 60);
      return timeElapsedMinutes > REGULAR_TIME_LIMIT_MINUTES;
    });
  };

  // Fungsi untuk cek apakah tiket masih bisa menerima pengunjung baru
  const canAcceptNewVisitors = (pesanan) => {
    if (!pesanan) return false;
    
    const currentVerify = pesanan.verifyTiket || 0;
    const totalTiket = pesanan.jumlahTiket || 0;
    
    // Masih bisa menerima pengunjung baru selama belum semua tiket terverifikasi
    return currentVerify < totalTiket;
  };

  // Fungsi untuk get remaining time dari timer yang paling kritis
  const getMostCriticalTimer = (ticketId) => {
    const timers = activeTicketTimers[ticketId] || [];
    if (timers.length === 0) return null;

    const currentTime = new Date();
    let mostCritical = null;

    timers.forEach(timer => {
      const timerTime = new Date(timer.verificationTime);
      const timeElapsedMinutes = (currentTime - timerTime) / (1000 * 60);
      const timeRemainingMinutes = REGULAR_TIME_LIMIT_MINUTES - timeElapsedMinutes;

      if (timeRemainingMinutes > 0) {
        const remainingInfo = {
          timer: timer,
          timeRemaining: timeRemainingMinutes,
          minutes: Math.floor(timeRemainingMinutes),
          seconds: Math.floor((timeRemainingMinutes - Math.floor(timeRemainingMinutes)) * 60)
        };

        if (!mostCritical || timeRemainingMinutes < mostCritical.timeRemaining) {
          mostCritical = remainingInfo;
        }
      }
    });

    return mostCritical;
  };

  // =========================================================
  // USEEFFECTS
  // =========================================================

  // Cleanup expired timers dan start global monitoring saat component mount
  useEffect(() => {
    cleanupExpiredTimers();
    loadAllActiveTimers();
    
    // Start global timer monitoring
    startGlobalTimerMonitoring();
    
    // Setup interval cleanup setiap 30 menit
    const cleanupInterval = setInterval(cleanupExpiredTimers, 30 * 60 * 1000);
    
    return () => {
      stopGlobalTimerMonitoring();
      clearInterval(cleanupInterval);
      
      if (autoDismissTimerRef.current) {
        clearTimeout(autoDismissTimerRef.current);
      }
    };
  }, []);

  // Fetch data saat component mount atau filter tanggal berubah
  useEffect(() => {
    console.log("Filter changed - Wisata:", filterWisata, "Date:", filterDate);
    fetchUnverifiedOrders();
    if (activeTab === "verified") {
      fetchVerifiedOrders();
    }
  }, [filterDate, filterWisata, activeTab]);

  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  // Reset status sukses verifikasi setelah 3 detik
  useEffect(() => {
    if (verificationSuccess) {
      const timer = setTimeout(() => {
        setVerificationSuccess(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [verificationSuccess]);

  useEffect(() => {
    fetchDaftarWisata();
  }, []);

  // Debug function untuk development
  const debugGlobalTimers = () => {
    if (process.env.NODE_ENV === 'development') {
      console.log('🔍 Debug Global Timers:', {
        globalTimerActive: globalTimerActive,
        totalActiveTickets: Object.keys(activeTicketTimers).length,
        totalActiveTimers: Object.values(activeTicketTimers).reduce((sum, timers) => sum + timers.length, 0),
        globalNotifications: globalNotifications.length,
        activeTicketTimers: activeTicketTimers
      });
    }
  };

  // Debug setiap kali activeTicketTimers berubah
  useEffect(() => {
    debugGlobalTimers();
  }, [activeTicketTimers, globalNotifications]);

  // =========================================================
  // API FUNCTIONS
  // =========================================================

  const fetchDaftarWisata = async () => {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/allwisata?wrapped=true`
      );

      console.log("Response daftar wisata:", response.data);

      if (response.data.success) {
        if (Array.isArray(response.data.data)) {
          setDaftarWisata(response.data.data);
          console.log("Daftar wisata berhasil dimuat:", response.data.data);
        } else {
          console.warn("Data wisata bukan array:", response.data.data);
          setDaftarWisata([]);
          toast.warning("Format data wisata tidak sesuai yang diharapkan");
        }
      } else {
        console.warn("API tidak mengembalikan success:", response.data);
        toast.warning(
          "Gagal memuat daftar wisata: " +
            (response.data.message || "Unknown error")
        );
        setDaftarWisata([]);
      }
    } catch (error) {
      console.error("Error saat mengambil daftar wisata:", error);
      toast.error(
        "Gagal memuat daftar wisata: " +
          (error.response?.data?.message || error.message || "Unknown error")
      );
      setDaftarWisata([]);
    }
  };

  const handleLogout = async () => {
    try {
      // Stop global timer monitoring sebelum logout
      stopGlobalTimerMonitoring();
      
      await axios.delete(`${process.env.REACT_APP_API_URL}/logout/petugas`, {
        withCredentials: true,
      });
      
      sessionStorage.removeItem("accessToken");
      sessionStorage.removeItem("userId");
      sessionStorage.removeItem("userRole");
      sessionStorage.removeItem("userEmail");
      sessionStorage.removeItem("userName");

      navigate("/loginwisata");
    } catch (error) {
      console.error("Logout error:", error);
      toast.error(
        "Gagal logout: " + (error.response?.data?.message || error.message)
      );
    }
  };

  const fetchUnverifiedOrders = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filterDate) params.date = filterDate;
      if (filterWisata) params.wisata = filterWisata;

      const response = await axios.get(`${API_BASE_URL}/unverified`, {
        params,
      });

      if (response.data.success) {
        setUnverifiedOrders(response.data.data || []);
      } else {
        console.warn("Format respons tidak sesuai:", response.data);
        toast.warning("Format data tidak sesuai yang diharapkan");
      }
    } catch (error) {
      console.error(
        "Error saat mengambil pesanan yang belum diverifikasi:",
        error
      );
      toast.error(
        error?.response?.data?.message ||
          "Gagal memuat data pesanan yang belum diverifikasi"
      );
      setUnverifiedOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchVerifiedOrders = async () => {
    try {
      setLoading(true);
      const params = {};

      if (filterDate) params.date = filterDate;
      if (filterPesanDate) params.verifiedDate = filterPesanDate;
      if (filterWisata) params.wisata = filterWisata;

      console.log("Mengirim request verified orders dengan params:", params);
      const response = await axios.get(`${API_BASE_URL}/verified`, { params });

      if (response.data.success) {
        console.log("Data verified orders diterima:", response.data);
        setRecentlyVerified(response.data.data || []);
      } else {
        console.warn("Format respons tidak sesuai:", response.data);
        toast.warning("Format data tidak sesuai yang diharapkan");
      }
    } catch (error) {
      console.error(
        "Error saat mengambil pesanan yang sudah diverifikasi:",
        error
      );
      toast.error(
        error?.response?.data?.message ||
          "Gagal memuat data pesanan yang sudah diverifikasi"
      );
      setRecentlyVerified([]);
    } finally {
      setLoading(false);
    }
  };

  const applyVerificationDateFilter = () => {
    console.log("Menerapkan filter tanggal verifikasi:", filterPesanDate);
    fetchVerifiedOrders();
  };

  const searchDetailPesanan = async (e) => {
    if (e && e.preventDefault) e.preventDefault();

    if (!searchQuery.trim()) {
      toast.warning("Masukkan ID tiket untuk pencarian");
      return;
    }

    setSearching(true);
    setDetailPesanan(null);

    try {
      const response = await axios.get(`${API_BASE_URL}/detail/${searchQuery}`);
      if (response.data.success) {
        setDetailPesanan(response.data.data);
        setJumlahMasuk(1);
        toast.success("Tiket ditemukan!");
      } else {
        toast.error("Tiket tidak ditemukan");
      }
    } catch (error) {
      console.error("Error pencarian detail pesanan:", error);
      toast.error(error?.response?.data?.message || "Tiket tidak ditemukan");
      setDetailPesanan(null);
    } finally {
      setSearching(false);
    }
  };

  const handleUpdateVerifyTiket = async () => {
    if (!detailPesanan) return;

    const currentVerify = detailPesanan.verifyTiket || 0;
    const sisaTiket = detailPesanan.jumlahTiket - currentVerify;

    if (currentVerify >= detailPesanan.jumlahTiket) {
      toast.info("Semua tiket sudah terverifikasi");
      return;
    }

    if (jumlahMasuk <= 0) {
      toast.warning("Jumlah pengunjung harus lebih dari 0");
      return;
    }

    if (jumlahMasuk > sisaTiket) {
      toast.warning(`Jumlah melebihi sisa tiket (${sisaTiket})`);
      return;
    }

    setLoading(true);
    try {
      const idDetailPesanan = detailPesanan.idDetailPesanan;
      const verificationTime = new Date().toISOString();
      
      const response = await axios.put(
        `${API_BASE_URL}/verify/${idDetailPesanan}`,
        {
          jumlahMasuk,
          tanggalVerifikasi: verificationTime,
        }
      );

      if (response.data.success) {
        setVerificationSuccess(true);
        toast.success(`Berhasil verifikasi ${jumlahMasuk} pengunjung!`);

        // Update detail pesanan dengan data terbaru dari server
        setDetailPesanan(response.data.data);

        // ========== TAMBAHAN UNTUK GLOBAL TIMER MANAGEMENT ==========
        // Siapkan info tiket untuk timer global
        const ticketInfo = {
          namaWisata: getNestedData(detailPesanan, "wisata.namaWisata"),
          namaPelanggan: getNestedData(detailPesanan, "pesananWisata.pelanggan.namaPelanggan"),
          jenisWisata: getNestedData(detailPesanan, "wisata.jenisWisata")
        };

        // Tambah timer untuk setiap orang yang baru diverifikasi
        const existingTimersCount = getTicketTimers(idDetailPesanan).length;
        
        for (let i = 0; i < jumlahMasuk; i++) {
          // Setiap orang mendapat waktu verifikasi yang sedikit berbeda (detik)
          const individualVerificationTime = new Date(verificationTime);
          individualVerificationTime.setSeconds(individualVerificationTime.getSeconds() + i);
          
          const personIndex = existingTimersCount + i + 1;
          addNewGlobalTimer(idDetailPesanan, individualVerificationTime.toISOString(), personIndex, ticketInfo);
        }
        // ========== END TAMBAHAN ==========

        setJumlahMasuk(1);

        fetchUnverifiedOrders();
        if (activeTab === "verified") {
          fetchVerifiedOrders();
        }
        
        // Info untuk user
        toast.info(`⏰ Timer waktu bermain telah dimulai untuk ${jumlahMasuk} pengunjung`, {
          autoClose: 3000
        });
        
      } else {
        toast.error("Gagal memperbarui data pengunjung");
      }
    } catch (error) {
      console.error("Error saat update verifikasi tiket:", error);
      toast.error(
        error?.response?.data?.message || "Gagal memperbarui data pengunjung"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFilter = () => {
    console.log("Applying filters:", {
      wisata: filterWisata,
      date: filterDate,
    });

    fetchUnverifiedOrders();
    if (activeTab === "verified") {
      fetchVerifiedOrders();
    }
  };

  // =========================================================
  // HELPER FUNCTIONS
  // =========================================================

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    try {
      const options = {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      };
      return new Date(dateString).toLocaleDateString("id-ID", options);
    } catch (e) {
      console.error("Error format tanggal:", e);
      return dateString.toString();
    }
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return "-";
    try {
      const options = {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      };
      return new Date(dateString).toLocaleDateString("id-ID", options);
    } catch (e) {
      console.error("Error format tanggal:", e);
      return dateString.toString();
    }
  };

  const getNestedData = (obj, path, defaultValue = "-") => {
    if (!obj) return defaultValue;
    try {
      const value = path
        .split(".")
        .reduce((o, p) => (o && o[p] !== undefined ? o[p] : null), obj);
      return value !== null && value !== undefined ? value : defaultValue;
    } catch (error) {
      return defaultValue;
    }
  };

  const isTiketFullyVerified = (detailPesanan) => {
    if (!detailPesanan) return false;
    const verifyTiket = detailPesanan.verifyTiket || 0;
    return verifyTiket >= detailPesanan.jumlahTiket;
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Audio untuk notifikasi */}
      <audio ref={audioRef} src="/alert.mp3"></audio>

      {/* Global Warning Modal */}
      {showGlobalWarningModal && currentGlobalWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full border-l-4 border-red-500 relative">
            <button
              onClick={closeGlobalWarningModal}
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-800"
            >
              <FaTimes size={20} />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="bg-red-100 p-2 rounded-full">
                <FaBell className="text-red-600 text-2xl animate-pulse" />
              </div>
              <h3 className="text-xl font-bold text-red-700">
                ⚠️ Peringatan Global!
              </h3>
            </div>

            <div className="mb-4">
              <p className="text-gray-700 mb-2">
                <span className="font-semibold">Tiket ID:</span> {currentGlobalWarning.timer.ticketId}
              </p>
              
              {currentGlobalWarning.ticketInfo && (
                <>
                  <p className="text-gray-700 mb-2">
                    <span className="font-semibold">Wisata:</span> {currentGlobalWarning.ticketInfo.namaWisata}
                  </p>
                  <p className="text-gray-700 mb-2">
                    <span className="font-semibold">Pelanggan:</span> {currentGlobalWarning.ticketInfo.namaPelanggan}
                  </p>
                </>
              )}

              <div className="bg-red-50 p-3 rounded-md border border-red-200 mb-4">
                <p className="font-medium text-red-800">
                  Pengunjung #{currentGlobalWarning.timer.personIndex} - Sisa waktu:{" "}
                  <span className="font-bold">
                    {currentGlobalWarning.timeRemaining.minutes} menit{" "}
                    {currentGlobalWarning.timeRemaining.seconds} detik
                  </span>
                </p>
                <p className="text-sm text-red-700 mt-1">
                  Akan segera mencapai batas waktu bermain {REGULAR_TIME_LIMIT_MINUTES} menit!
                </p>
              </div>
            </div>

            <button
              onClick={closeGlobalWarningModal}
              className="w-full bg-red-500 hover:bg-red-600 text-white py-2 px-4 rounded-lg font-medium transition"
            >
              Saya Mengerti
            </button>
          </div>
        </div>
      )}

      {/* Header dengan Global Timer Status */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white p-6 rounded-lg shadow-lg mb-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold mb-2">
              Sistem Verifikasi Tiket Wisata Ugul-Ugul
            </h1>
            <p className="text-blue-100">
              Verifikasi kedatangan pengunjung wisata the Ugul-ugul
            </p>
            
            {/* Global Timer Status */}
            <div className="mt-3 flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${globalTimerActive ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`}></div>
                <span className="text-sm">
                  {globalTimerActive ? '🔄 Global Timer Active' : '⏸️ Global Timer Paused'}
                </span>
              </div>
              
              <div className="flex items-center gap-2">
                <FaTicketAlt className="text-blue-200" />
                <span className="text-sm">
                  {Object.keys(activeTicketTimers).length} Tiket Aktif
                </span>
              </div>
              
              <div className="flex items-center gap-2">
                <FaClock className="text-blue-200" />
                <span className="text-sm">
                  {Object.values(activeTicketTimers).reduce((sum, timers) => sum + timers.length, 0)} Timer Berjalan
                </span>
              </div>

              {globalNotifications.length > 0 && (
                <div className="flex items-center gap-2">
                  <FaBell className="text-yellow-300 animate-bounce" />
                  <span className="text-sm font-semibold">
                    {globalNotifications.length} Notifikasi
                  </span>
                </div>
              )}
            </div>

            {process.env.NODE_ENV === 'development' && (
              <p className="text-xs text-blue-200 mt-1">
                💾 Global Multi-Timer System with LocalStorage Persistence
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            {/* Timer Control Buttons */}
            <div className="flex gap-2">
              <button
                onClick={globalTimerActive ? stopGlobalTimerMonitoring : startGlobalTimerMonitoring}
                className={`flex items-center gap-2 px-3 py-1 rounded text-sm transition-colors duration-200 ${
                  globalTimerActive 
                    ? 'bg-yellow-500 hover:bg-yellow-600' 
                    : 'bg-green-500 hover:bg-green-600'
                }`}
              >
                {globalTimerActive ? <FaPause /> : <FaPlay />}
                {globalTimerActive ? 'Pause' : 'Start'} Timer
              </button>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white py-2 px-4 rounded-lg transition-colors duration-200"
            >
              <FaSignOutAlt />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter Section */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-8 border-l-4 border-blue-500">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="w-full md:w-auto">
            <label
              htmlFor="filterDate"
              className="text-gray-700 font-medium mb-2 flex items-center gap-2"
            >
              <FaCalendarAlt className="text-blue-600" />
              Filter Tanggal Pesanan
            </label>
            <input
              type="date"
              id="filterDate"
              className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full md:w-auto"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
            />
          </div>

          <div className="w-full md:w-auto">
            <label
              htmlFor="filterWisata"
              className="text-gray-700 font-medium mb-2 flex items-center gap-2"
            >
              <FaTicketAlt className="text-blue-600" />
              Filter Nama Wisata
            </label>
            <select
              id="filterWisata"
              className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full md:w-auto"
              value={filterWisata}
              onChange={(e) => setFilterWisata(e.target.value)}
            >
              <option value="">Semua Wisata</option>
              {daftarWisata && daftarWisata.length > 0 ? (
                daftarWisata.map((wisata, index) => (
                  <option
                    key={wisata.idWisata || `wisata-${index}`}
                    value={wisata.namaWisata}
                  >
                    {wisata.namaWisata}
                  </option>
                ))
              ) : (
                <option disabled>Loading wisata...</option>
              )}
            </select>
          </div>

          <div className="w-full md:w-auto">
            <button
              onClick={handleApplyFilter}
              className="w-full md:w-auto bg-blue-600 text-white rounded-lg px-6 py-2 hover:bg-blue-700 transition flex items-center justify-center gap-2"
              disabled={loading}
            >
              {loading ? <FaSpinner className="animate-spin" /> : <FaSearch />}
              {loading ? "Memproses..." : "Terapkan Filter"}
            </button>
          </div>
        </div>
        <p className="text-sm text-gray-500 mt-2">
          Pilih tanggal dan/atau nama wisata untuk menampilkan tiket
        </p>
      </div>

      {/* Search Form */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-8 border-l-4 border-blue-500">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <FaSearch className="text-blue-600" />
          Cari Tiket
        </h2>
        <form
          onSubmit={searchDetailPesanan}
          className="flex flex-col md:flex-row gap-4"
        >
          <div className="flex-grow">
            <label
              htmlFor="searchQuery"
              className="block text-gray-700 font-medium mb-2"
            >
              Masukkan ID Tiket
            </label>
            <input
              type="text"
              id="searchQuery"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Contoh: TK-12345"
            />
            <p className="text-sm text-gray-500 mt-1">
              Masukkan ID tiket untuk memverifikasi pengunjung
            </p>
          </div>
          <div className="self-end">
            <button
              type="submit"
              className="w-full md:w-auto bg-blue-600 text-white rounded-lg px-6 py-2 hover:bg-blue-700 transition flex items-center justify-center gap-2"
              disabled={searching}
            >
              {searching ? (
                <FaSpinner className="animate-spin" />
              ) : (
                <FaSearch />
              )}
              {searching ? "Mencari..." : "Cari Tiket"}
            </button>
          </div>
        </form>
      </div>

      {/* Detail Pesanan */}
      {detailPesanan && (
        <div
          className={`bg-white rounded-lg shadow-md p-6 mb-8 border-l-4 ${
            hasExpiredTimers(detailPesanan.idDetailPesanan)
              ? "border-red-500"
              : isTiketFullyVerified(detailPesanan)
              ? "border-green-500"
              : "border-blue-500"
          } relative overflow-hidden`}
        >
          {/* Animasi sukses verifikasi */}
          {verificationSuccess && (
            <div className="absolute inset-0 bg-green-500 bg-opacity-20 flex items-center justify-center z-10 animate-pulse">
              <div className="bg-white p-5 rounded-full">
                <FaCheckCircle className="text-green-500 text-5xl animate-bounce" />
              </div>
            </div>
          )}

          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-2xl font-bold">
                {getNestedData(detailPesanan, "wisata.namaWisata")}
              </h2>
              <div className="mt-1 flex items-center gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold 
                  ${
                    getNestedData(detailPesanan, "wisata.jenisWisata") ===
                    "Reguler"
                      ? "bg-blue-100 text-blue-700"
                      : "bg-purple-100 text-purple-700"
                  }`}
                >
                  {getNestedData(detailPesanan, "wisata.jenisWisata")}
                </span>
                {/* Tampilkan info timer aktif */}
                {getNestedData(detailPesanan, "wisata.jenisWisata") === "Reguler" && 
                 activeTicketTimers[detailPesanan.idDetailPesanan] && 
                 activeTicketTimers[detailPesanan.idDetailPesanan].length > 0 && (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700">
                    🌐 {activeTicketTimers[detailPesanan.idDetailPesanan].length} Timer Global
                  </span>
                )}
              </div>
            </div>
            <span
              className={`px-4 py-1 rounded-full text-sm font-bold ${
                hasExpiredTimers(detailPesanan.idDetailPesanan)
                  ? "bg-red-100 text-red-700"
                  : isTiketFullyVerified(detailPesanan)
                  ? "bg-green-100 text-green-700"
                  : "bg-yellow-100 text-yellow-700"
              }`}
            >
              {hasExpiredTimers(detailPesanan.idDetailPesanan)
                ? "Ada Yang Waktu Habis"
                : isTiketFullyVerified(detailPesanan)
                ? "Terverifikasi Penuh"
                : "Menunggu Verifikasi"}
            </span>
          </div>

          {/* Time warning untuk tiket "Reguler" */}
          {getNestedData(detailPesanan, "wisata.jenisWisata") === "Reguler" &&
            detailPesanan.tanggalVerifikasi &&
            !isTiketFullyVerified(detailPesanan) && (
              <div
                className={`mb-4 p-3 rounded-lg ${
                  hasExpiredTimers(detailPesanan.idDetailPesanan)
                    ? "bg-red-100 text-red-700"
                    : "bg-blue-50 text-blue-700"
                }`}
              >
                <div className="flex items-center gap-2">
                  {hasExpiredTimers(detailPesanan.idDetailPesanan) ? (
                    <FaExclamationTriangle className="text-red-600" />
                  ) : (
                    <FaClock className="text-blue-600" />
                  )}

                  <div>
                    {hasExpiredTimers(detailPesanan.idDetailPesanan) ? (
                      <span className="font-bold">
                        Ada pengunjung yang waktu bermainnya sudah habis!
                      </span>
                    ) : (
                      <>
                        <span className="font-bold">
                          Waktu Bermain:
                        </span>{" "}
                        {(() => {
                          const critical = getMostCriticalTimer(detailPesanan.idDetailPesanan);
                          return critical 
                            ? `${critical.minutes} menit ${critical.seconds} detik lagi (pengunjung #${critical.timer.personIndex})`
                            : `${REGULAR_TIME_LIMIT_MINUTES} menit dari verifikasi`;
                        })()}
                      </>
                    )}
                  </div>
                </div>
                
                {/* Info jumlah pengunjung dan timer global */}
                {activeTicketTimers[detailPesanan.idDetailPesanan] && 
                 activeTicketTimers[detailPesanan.idDetailPesanan].length > 0 && (
                  <div className="mt-2 text-sm">
                    <p>🌐 Global Monitor: {activeTicketTimers[detailPesanan.idDetailPesanan].length} pengunjung aktif</p>
                    <p>⏰ Notifikasi akan muncul otomatis di halaman manapun saat hampir habis waktu</p>
                  </div>
                )}
              </div>
            )}

          {/* Grid informasi pesanan dan verifikasi */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gray-50 p-5 rounded-lg shadow-sm">
              <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <FaUsers className="text-blue-600" />
                Informasi Pesanan
              </h3>
              <div className="space-y-3">
                <div className="flex items-start">
                  <span className="font-semibold  w-40 text-gray-600">
                    ID Tiket:
                  </span>
                  <span className="flex-grow font-mono text-blue-800">
                    {detailPesanan.idDetailPesanan}
                  </span>
                </div>
                <div className="flex items-start">
                  <span className="font-semibold  w-40 text-gray-600">
                    Tgl Pesan:
                  </span>
                  <span className="flex-grow">
                    {formatDate(
                      getNestedData(detailPesanan, "pesananWisata.tanggalPesan")
                    )}
                  </span>
                </div>
                <div className="flex items-start">
                  <span className="font-semibold  w-40 text-gray-600">
                    Pemesan:
                  </span>
                  <span className="flex-grow">
                    {getNestedData(
                      detailPesanan,
                      "pesananWisata.pelanggan.namaPelanggan"
                    )}
                  </span>
                </div>
                <div className="flex items-start">
                  <span className="font-semibold  w-40 text-gray-600">
                    Jml Tiket:
                  </span>
                  <span className="flex-grow font-medium text-blue-800">
                    {detailPesanan.jumlahTiket || 0} tiket
                  </span>
                </div>
                <div className="flex items-start">
                  <span className="font-semibold  w-40 text-gray-600">
                    Jenis:
                  </span>
                  <span className="flex-grow">
                    {getNestedData(detailPesanan, "wisata.jenisWisata")}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-blue-50 p-5 rounded-lg shadow-sm">
              <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <FaUserCheck className="text-blue-600" />
                Status Verifikasi
              </h3>
              <div className="space-y-3">
                <div className="flex items-start">
                  <span className="font-semibold  w-40 text-gray-600">
                    Status:
                  </span>
                  <span
                    className={`flex-grow font-medium ${
                      hasExpiredTimers(detailPesanan.idDetailPesanan)
                        ? "text-red-600"
                        : isTiketFullyVerified(detailPesanan)
                        ? "text-green-600"
                        : "text-yellow-600"
                    }`}
                  >
                    {hasExpiredTimers(detailPesanan.idDetailPesanan)
                      ? "Ada Yang Waktu Habis"
                      : detailPesanan.status ||
                        (detailPesanan.verifyTiket
                          ? "Sebagian"
                          : "Belum Diverifikasi")}
                  </span>
                </div>
                <div className="flex items-start">
                  <span className="font-semibold  w-40 text-gray-600">
                    Terverifikasi:
                  </span>
                  <span className="flex-grow font-medium">
                    {detailPesanan.verifyTiket || 0} dari{" "}
                    {detailPesanan.jumlahTiket} tiket
                  </span>
                </div>
                <div className="flex items-start">
                  <span className="font-semibold  w-40 text-gray-600">
                    Sisa:
                  </span>
                  <span className="flex-grow font-medium text-blue-800">
                    {detailPesanan.jumlahTiket -
                      (detailPesanan.verifyTiket || 0)}{" "}
                    tiket
                  </span>
                </div>
                <div className="flex items-start">
                  <span className="font-semibold  w-40 text-gray-600">
                    Tgl Verifikasi:
                  </span>
                  <span className="flex-grow">
                    {formatDateTime(detailPesanan.tanggalVerifikasi)}
                  </span>
                </div>
                {/* Tampilkan Batas Waktu untuk tiket Reguler yang sudah diverifikasi */}
                {getNestedData(detailPesanan, "wisata.jenisWisata") === "Reguler" &&
                  detailPesanan.tanggalVerifikasi && (
                    <div className="flex items-start">
                      <span className="font-semibold  w-40 text-gray-600">
                        Batas Waktu:
                      </span>
                      <span
                        className={`flex-grow ${
                          hasExpiredTimers(detailPesanan.idDetailPesanan)
                            ? "text-red-600 font-medium"
                            : isTiketFullyVerified(detailPesanan)
                            ? "text-green-600 font-medium"
                            : "text-blue-600"
                        }`}
                      >
                        {(() => {
                          // Gunakan timer global untuk menentukan batas waktu yang paling akurat
                          const timers = activeTicketTimers[detailPesanan.idDetailPesanan] || [];
                          
                          if (timers.length > 0) {
                            // Ambil timer dengan batas waktu terakhir (yang paling lama)
                            const latestTimer = timers.reduce((latest, current) => {
                              const latestTime = new Date(latest.verificationTime);
                              const currentTime = new Date(current.verificationTime);
                              return currentTime > latestTime ? current : latest;
                            });
                            
                            const verificationTime = new Date(latestTimer.verificationTime);
                            const expiryTime = new Date(verificationTime.getTime() + REGULAR_TIME_LIMIT_MINUTES * 60000);
                            
                            return formatDateTime(expiryTime) + 
                              ` (${REGULAR_TIME_LIMIT_MINUTES} menit dari verifikasi terakhir)`;
                          } else {
                            // Fallback ke tanggal verifikasi dari database
                            const verificationTime = new Date(detailPesanan.tanggalVerifikasi);
                            const expiryTime = new Date(verificationTime.getTime() + REGULAR_TIME_LIMIT_MINUTES * 60000);
                            
                            return formatDateTime(expiryTime) + 
                              ` (${REGULAR_TIME_LIMIT_MINUTES} menit dari verifikasi database)`;
                          }
                        })()}
                      </span>
                    </div>
                  )}

              </div>
            </div>
          </div>

          {/* Form Verifikasi - Tetap bisa verifikasi meski ada yang expired */}
          {canAcceptNewVisitors(detailPesanan) && (
            <div className="mt-6 bg-blue-50 p-5 rounded-lg shadow-sm">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <FaTicketAlt className="text-blue-600" />
                Verifikasi Pengunjung
                {hasExpiredTimers(detailPesanan.idDetailPesanan) && (
                  <span className="text-sm text-orange-600 font-normal">
                    (Masih bisa menambah pengunjung baru)
                  </span>
                )}
              </h3>

              <div className="flex flex-col md:flex-row items-end gap-4">
                <div className="w-full md:w-1/3">
                  <label className="block text-gray-700 font-medium mb-2">
                    Jumlah Pengunjung Masuk
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none"
                    value={jumlahMasuk}
                    onChange={(e) => {
                      const rawValue = e.target.value;

                      if (/^(0|[1-9][0-9]*)?$/.test(rawValue)) {
                        const value =
                          rawValue === "" ? 0 : parseInt(rawValue, 10);
                        const maxTiket =
                          detailPesanan.jumlahTiket -
                          (detailPesanan.verifyTiket || 0);

                        setJumlahMasuk(value > maxTiket ? maxTiket : value);
                      }
                    }}
                    onKeyDown={(e) => {
                      const allowedKeys = [
                        "Backspace",
                        "Delete",
                        "ArrowLeft",
                        "ArrowRight",
                      ];
                      if (
                        !/[0-9]/.test(e.key) &&
                        !allowedKeys.includes(e.key)
                      ) {
                        e.preventDefault();
                      }
                    }}
                  />
                </div>

                <button
                  onClick={handleUpdateVerifyTiket}
                  className="w-full md:w-auto bg-green-600 text-white rounded-lg px-6 py-2 hover:bg-green-700 transition flex items-center justify-center gap-2 mb-4 md:mb-0"
                  disabled={loading}
                >
                  {loading ? (
                    <FaSpinner className="animate-spin" />
                  ) : (
                    <FaUserCheck />
                  )}
                  {loading ? "Memproses..." : "Verifikasi Pengunjung"}
                </button>
              </div>

              <p className="text-sm text-gray-500 mt-2">
                🌐 Setiap pengunjung yang diverifikasi akan mendapat timer global {REGULAR_TIME_LIMIT_MINUTES} menit yang akan memberikan notifikasi di halaman manapun
              </p>
            </div>
          )}

          {/* Pesan waktu habis */}
          {hasExpiredTimers(detailPesanan.idDetailPesanan) && (
            <div className="mt-6 bg-red-50 p-5 rounded-lg shadow-sm border border-red-200">
              <div className="flex items-center gap-3">
                <FaExclamationTriangle className="text-red-600 text-xl" />
                <div>
                  <h3 className="text-lg font-semibold text-red-700">
                    Ada Pengunjung Yang Waktu Bermainnya Habis
                  </h3>
                  <p className="text-red-600">
                    Beberapa pengunjung telah melewati batas waktu{" "}
                    {REGULAR_TIME_LIMIT_MINUTES} menit untuk bermain. 
                    {canAcceptNewVisitors(detailPesanan) && (
                      <span className="font-semibold"> Namun Anda masih dapat memverifikasi pengunjung yang belum masuk.</span>
                    )}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab("unverified")}
            className={`flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === "unverified"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            <FaTicketAlt
              className={
                activeTab === "unverified" ? "text-blue-600" : "text-gray-400"
              }
            />
            Tiket Belum Terverifikasi
          </button>
          <button
            onClick={() => {
              setActiveTab("verified");
              if (recentlyVerified.length === 0) {
                fetchVerifiedOrders();
              }
            }}
            className={`flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === "verified"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            <FaHistory
              className={
                activeTab === "verified" ? "text-blue-600" : "text-gray-400"
              }
            />
            Riwayat Verifikasi
          </button>
        </nav>
      </div>

      {/* Unverified Orders List */}
      {activeTab === "unverified" && (
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">
            Tiket Belum Terverifikasi
          </h2>

          {loading ? (
            <div className="flex justify-center items-center py-10">
              <FaSpinner className="animate-spin text-blue-600 text-3xl" />
            </div>
          ) : unverifiedOrders.length === 0 ? (
            <div className="bg-gray-50 p-8 rounded-lg text-center">
              <p className="text-gray-500">
                Tidak ada tiket yang perlu diverifikasi untuk tanggal ini
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      ID Tiket
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Nama Wisata
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Jenis
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Pemesan
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {unverifiedOrders.map((order) => (
                    <tr
                      key={order.idDetailPesanan}
                      className="hover:bg-gray-50 transition"
                    >
                      <td className="px-6 py-4 whitespace-nowrap font-mono">
                        {order.idDetailPesanan}
                        {/* Indicator untuk tiket dengan timer aktif */}
                        {activeTicketTimers[order.idDetailPesanan] && 
                         activeTicketTimers[order.idDetailPesanan].length > 0 && (
                          <div className="flex items-center gap-1 mt-1">
                            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                            <span className="text-xs text-green-600">
                              {activeTicketTimers[order.idDetailPesanan].length} Timer
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getNestedData(order, "wisata.namaWisata")}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            getNestedData(order, "wisata.jenisWisata") ===
                            "Reguler"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-purple-100 text-purple-800"
                          }`}
                        >
                          {getNestedData(order, "wisata.jenisWisata")}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getNestedData(
                          order,
                          "pesananWisata.pelanggan.namaPelanggan"
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span 
                          className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            hasExpiredTimers(order.idDetailPesanan)
                              ? "bg-red-100 text-red-800"
                              : order.verifyTiket
                              ? "bg-yellow-100 text-yellow-800"
                              : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {hasExpiredTimers(order.idDetailPesanan)
                            ? "Ada yang expired"
                            : order.verifyTiket
                            ? `${order.verifyTiket}/${order.jumlahTiket} terverifikasi`
                            : "Belum diverifikasi"}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => {
                            setSearchQuery(order.idDetailPesanan);
                            searchDetailPesanan();
                          }}
                          className="text-blue-600 hover:text-blue-900 font-medium"
                        >
                          Verifikasi
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Verified Orders List (History) */}
      {activeTab === "verified" && (
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">
            Riwayat Verifikasi Tiket
          </h2>

          <div className="mb-6 bg-gray-50 p-4 rounded-lg">
            <div className="flex flex-col md:flex-row items-end gap-4">
              <div className="w-full md:w-auto">
                <label
                  htmlFor="filterPesanDate"
                  className="text-gray-700 font-medium mb-2 flex items-center gap-2"
                >
                  <FaCalendarAlt className="text-blue-600" />
                  Filter Tanggal Verifikasi
                </label>
                <input
                  type="date"
                  id="filterPesanDate"
                  className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full md:w-auto"
                  value={filterPesanDate}
                  onChange={(e) => setFilterPesanDate(e.target.value)}
                />
              </div>

              <button
                onClick={applyVerificationDateFilter}
                className="w-full md:w-auto bg-blue-600 text-white rounded-lg px-6 py-2 hover:bg-blue-700 transition flex items-center justify-center gap-2"
                disabled={loading}
              >
                {loading ? (
                  <FaSpinner className="animate-spin" />
                ) : (
                  <FaSearch />
                )}
                {loading ? "Memproses..." : "Terapkan Filter"}
              </button>
            </div>

            {(filterDate || filterWisata || filterPesanDate) && (
              <div className="mt-2 text-sm text-gray-600">
                <p>
                  Filter aktif:
                  {filterDate && (
                    <span className="ml-1 bg-blue-100 text-blue-800 px-2 py-1 rounded mr-1">
                      Tgl Pesanan: {filterDate}
                    </span>
                  )}
                  {filterWisata && (
                    <span className="ml-1 bg-purple-100 text-purple-800 px-2 py-1 rounded mr-1">
                      Wisata: {filterWisata}
                    </span>
                  )}
                  {filterPesanDate && (
                    <span className="ml-1 bg-green-100 text-green-800 px-2 py-1 rounded">
                      Tgl Verifikasi: {filterPesanDate}
                    </span>
                  )}
                </p>
              </div>
            )}
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-10">
              <FaSpinner className="animate-spin text-blue-600 text-3xl" />
            </div>
          ) : recentlyVerified.length === 0 ? (
            <div className="bg-gray-50 p-8 rounded-lg text-center">
              <p className="text-gray-500">
                Belum ada tiket yang terverifikasi untuk tanggal ini
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      ID Tiket
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Nama Wisata
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Jenis
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Pemesan
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Tgl Verifikasi
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Detail
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {recentlyVerified.map((order) => {
                    const isExpired = hasExpiredTimers(order.idDetailPesanan);

                    return (
                      <tr
                        key={order.idDetailPesanan}
                        className="hover:bg-gray-50 transition"
                      >
                        <td className="px-6 py-4 whitespace-nowrap font-mono">
                          {order.idDetailPesanan}
                          {/* Indicator untuk tiket dengan timer aktif */}
                          {activeTicketTimers[order.idDetailPesanan] && 
                           activeTicketTimers[order.idDetailPesanan].length > 0 && (
                            <div className="flex items-center gap-1 mt-1">
                              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                              <span className="text-xs text-green-600">
                                {activeTicketTimers[order.idDetailPesanan].length} Timer
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getNestedData(order, "wisata.namaWisata")}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                              getNestedData(order, "wisata.jenisWisata") ===
                              "Reguler"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-purple-100 text-purple-800"
                            }`}
                          >
                            {getNestedData(order, "wisata.jenisWisata")}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getNestedData(
                            order,
                            "pesananWisata.pelanggan.namaPelanggan"
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                              isExpired && order.verifyTiket < order.jumlahTiket
                                ? "bg-red-100 text-red-800"
                                : order.verifyTiket >= order.jumlahTiket
                                ? "bg-green-100 text-green-800"
                                : "bg-yellow-100 text-yellow-800"
                            }`}
                          >
                            {isExpired && order.verifyTiket < order.jumlahTiket
                              ? "Ada yang expired"
                              : order.verifyTiket >= order.jumlahTiket
                              ? "Terverifikasi Penuh"
                              : `${order.verifyTiket}/${order.jumlahTiket} terverifikasi`}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {formatDateTime(order.tanggalVerifikasi)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <button
                            onClick={() => {
                              setSearchQuery(order.idDetailPesanan);
                              searchDetailPesanan();
                            }}
                            className="text-blue-600 hover:text-blue-900 font-medium"
                          >
                            Lihat
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PintuMasuk;