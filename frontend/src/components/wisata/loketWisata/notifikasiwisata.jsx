import React, { useState, useEffect, useRef } from "react";
import Sidebar from "../sidebar/sidebarLoket";
import {
  Bell,
  User2,
  X,
  Calendar,
  Clock,
  Tag,
  Users,
  CreditCard,
  CheckCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const NotifikasiWisata = () => {
  const [notifications, setNotifications] = useState([]);
  const [showDetail, setShowDetail] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [validatedItems, setValidatedItems] = useState([]);
  const [previousCount, setPreviousCount] = useState(0);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const notificationRef = useRef([]);
  const navigate = useNavigate();
  const notificationSound = useRef(null);
  const audioContext = useRef(null);

  // Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  // Initialize audio context and setup
  useEffect(() => {
    const initAudio = () => {
      // Create audio context for better browser compatibility
      if (!audioContext.current) {
        audioContext.current = new (window.AudioContext || window.webkitAudioContext)();
      }

      // Setup notification sound
      if (notificationSound.current) {
        notificationSound.current.volume = 0.8;
        notificationSound.current.preload = "auto";
        
        // Load the audio file
        notificationSound.current.load();
        
        // Add event listeners for better audio handling
        notificationSound.current.addEventListener('canplaythrough', () => {
          console.log('Audio loaded successfully');
        });
        
        notificationSound.current.addEventListener('error', (e) => {
          console.error('Audio loading error:', e);
        });
      }
    };

    // Initialize audio on user interaction (required by most browsers)
    const handleUserInteraction = () => {
      initAudio();
      if (audioContext.current && audioContext.current.state === 'suspended') {
        audioContext.current.resume();
      }
      document.removeEventListener('click', handleUserInteraction);
      document.removeEventListener('keydown', handleUserInteraction);
    };

    document.addEventListener('click', handleUserInteraction);
    document.addEventListener('keydown', handleUserInteraction);

    return () => {
      document.removeEventListener('click', handleUserInteraction);
      document.removeEventListener('keydown', handleUserInteraction);
    };
  }, []);

  // SOLUSI: Konsistensi menggunakan localStorage untuk persistence
  useEffect(() => {
    // Load validated items from localStorage (tetap persisten)
    const savedValidatedItems = JSON.parse(
      localStorage.getItem("validatedWisataItems") || "[]"
    );
    setValidatedItems(savedValidatedItems);

    // Initial fetch of notifications
    fetchNotifications(true);

    // Set up polling for new notifications
    const interval = setInterval(() => {
      fetchNotifications(false);
    }, 5000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  // Watch for changes in notification count to play sound
  useEffect(() => {
    // Only play sound if it's not the initial load and there are new notifications
    if (!isInitialLoad && notifications.length > previousCount && previousCount >= 0) {
      console.log('New notification detected, playing sound...');
      playNotificationSound();
    }
    setPreviousCount(notifications.length);
  }, [notifications.length, isInitialLoad, previousCount]);

  // OPTIONAL: Fungsi untuk reset validated items (hanya jika diperlukan)
  const resetValidatedItems = () => {
    localStorage.removeItem("validatedWisataItems");
    setValidatedItems([]);
    fetchNotifications(true); // Refresh notifications
  };

  const fetchNotifications = async (isInitial = false) => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/notifikasiwisata`
      );
      const savedValidatedItems = JSON.parse(
        localStorage.getItem("validatedWisataItems") || "[]"
      );

      // Filter out already validated items
      const filteredNotifications = response.data.filter(
        (item) => !savedValidatedItems.includes(item.idPesananWisata)
      );

      // If this is initial load, just set the count without playing sound
      if (isInitial) {
        setIsInitialLoad(false);
        setPreviousCount(filteredNotifications.length);
      }

      setNotifications(filteredNotifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  };

  const playNotificationSound = async () => {
    try {
      // Ensure audio context is running
      if (audioContext.current && audioContext.current.state === 'suspended') {
        await audioContext.current.resume();
      }

      if (notificationSound.current) {
        // Reset audio to beginning
        notificationSound.current.currentTime = 0;
        
        // Set volume
        notificationSound.current.volume = 0.8;
        
        // Play the sound
        const playPromise = notificationSound.current.play();
        
        if (playPromise !== undefined) {
          await playPromise;
          console.log('Notification sound played successfully');
        }
      } else {
        console.warn('Notification sound element not found');
      }
    } catch (error) {
      console.error("Error playing notification sound:", error);
      
      // Fallback: try to create a simple beep sound using Web Audio API
      try {
        if (audioContext.current) {
          const oscillator = audioContext.current.createOscillator();
          const gainNode = audioContext.current.createGain();
          
          oscillator.connect(gainNode);
          gainNode.connect(audioContext.current.destination);
          
          oscillator.frequency.value = 800; // 800 Hz tone
          gainNode.gain.setValueAtTime(0.3, audioContext.current.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.current.currentTime + 0.5);
          
          oscillator.start(audioContext.current.currentTime);
          oscillator.stop(audioContext.current.currentTime + 0.5);
          
          console.log('Fallback beep sound played');
        }
      } catch (fallbackError) {
        console.error("Fallback sound also failed:", fallbackError);
      }
    }
  };

  const handleShowDetail = (notification) => {
    setSelectedNotification(notification);
    setShowDetail(true);
  };

  const handleCloseDetail = () => {
    setShowDetail(false);
    setSelectedNotification(null);
  };

  const handleValidate = (notification) => {
    // Add ID to validated list
    const newValidatedItems = [...validatedItems, notification.idPesananWisata];
    setValidatedItems(newValidatedItems);

    // Save to localStorage for persistence
    localStorage.setItem(
      "validatedWisataItems",
      JSON.stringify(newValidatedItems)
    );

    // Remove from notifications
    setNotifications(
      notifications.filter(
        (item) => item.idPesananWisata !== notification.idPesananWisata
      )
    );

    // If modal is open and clicked item is being viewed, close modal
    if (
      showDetail &&
      selectedNotification?.idPesananWisata === notification.idPesananWisata
    ) {
      handleCloseDetail();
    }
  };

  const calculateCountdown = (targetDate) => {
    const visitDate = new Date(targetDate);
    const today = new Date();

    visitDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    const diffTime = visitDate.getTime() - today.getTime();
    const daysLeft = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (daysLeft < 0) return "Kunjungan telah lewat";
    if (daysLeft === 0) return "Kunjungan hari ini!";
    return `H-${daysLeft} hari`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const options = { day: "2-digit", month: "long", year: "numeric" };
    return new Date(dateString).toLocaleDateString("id-ID", options);
  };

  const formatTime = (timeString) => {
    if (!timeString) return "";
    return timeString.substring(0, 5);
  };

  const formatCurrentDate = () => {
    const options = {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    };
    return new Date().toLocaleDateString("id-ID", options);
  };

  const getNotificationAnimationClass = (index) => {
    return `transform transition-all duration-500 hover:scale-102 ${
      index % 2 === 0 ? "hover:rotate-1" : "hover:-rotate-1"
    }`;
  };

  // Manual sound test function
  const testSound = () => {
    console.log('Testing notification sound...');
    playNotificationSound();
  };

  return (
    <div className="flex h-screen bg-gradient-to-br from-blue-50 to-sky-100 overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        {/* Multiple audio sources for better compatibility */}
        <audio
          ref={notificationSound}
          preload="auto"
          crossOrigin="anonymous"
        >
          <source src="/notification-sound.mp3" type="audio/mpeg" />
          <source src="/notification-sound.wav" type="audio/wav" />
          <source src="/notification-sound.ogg" type="audio/ogg" />
          Your browser does not support the audio element.
        </audio>

        <div className="bg-gradient-to-r from-sky-400 to-blue-500 shadow-lg sticky top-0 z-10">
          <div className="flex justify-between items-center p-4 border-b border-blue-300">
            <div className="text-xl font-bold text-white flex items-center">
              <Bell className="h-6 w-6 mr-2 animate-bounce" />
              NOTIFIKASI
            </div>
            <div className="flex items-center space-x-4">
              {/* Bell Icon with Notification Count */}
              <div
                className="relative cursor-pointer group"
                onClick={testSound}
                title="Test notification sound"
              >
                <div className="p-2 bg-white bg-opacity-30 rounded-full transition-all duration-300 group-hover:bg-opacity-50">
                  <Bell className="h-6 w-6 text-white transition-transform duration-300 group-hover:rotate-12" />
                </div>
                <div
                  className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 rounded-full flex items-center justify-center 
                            shadow-md transform transition-transform duration-300 group-hover:scale-125"
                >
                  <span className="text-xs text-white font-bold">
                    {notifications.length}
                  </span>
                </div>
              </div>

              {/* OPTIONAL: Reset Button for Admin (uncomment if needed) */}
              {/* 
              <button
                onClick={resetValidatedItems}
                className="px-3 py-1 bg-red-500 text-white text-xs rounded-md hover:bg-red-600 transition-colors"
                title="Reset Validated Items (Admin)"
              >
                Reset
              </button>
              */}

              <div className="flex items-center bg-white bg-opacity-20 p-2 rounded-lg">
                <div className="h-10 w-10 rounded-full bg-white flex items-center justify-center shadow-md">
                  <User2 className="h-6 w-6 text-blue-600" />
                </div>
                <div className="ml-2">
                  <div className="text-sm font-semibold text-white">
                    Loket Wisata
                  </div>
                  <div className="text-xs text-blue-100">
                    {formatCurrentDate()}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-blue-600 p-4 shadow-inner">
            <h2 className="font-semibold text-white flex items-center justify-center">
              <span className="inline-block animate-pulse mr-2">🔔</span>
              NOTIFIKASI PESANAN WISATA
              <span className="inline-block animate-pulse ml-2">🔔</span>
            </h2>
          </div>
        </div>

        <div className="flex-1 p-6 overflow-y-auto">
          <div className="max-w-4xl mx-auto">
            <div className="p-4 bg-gradient-to-r from-blue-500 to-blue-600 rounded-t-lg border-b border-blue-400 shadow-lg">
              <h3 className="text-lg font-semibold text-white flex items-center">
                <Bell className="h-5 w-5 mr-2" />
                DAFTAR NOTIFIKASI
              </h3>
            </div>

            <div className="bg-white shadow-xl rounded-b-lg overflow-hidden divide-y divide-gray-100">
              {notifications.length > 0 ? (
                notifications.map((notification, index) => (
                  <div
                    key={notification.idPesananWisata}
                    className={`p-5 ${getNotificationAnimationClass(index)}`}
                    ref={(el) => (notificationRef.current[index] = el)}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex items-start space-x-3">
                        <div
                          className={`p-3 rounded-full ${
                            notification.jenisPesanan === "reservasi"
                              ? "bg-blue-100 text-blue-600"
                              : "bg-purple-100 text-purple-600"
                          }`}
                        >
                          {notification.jenisPesanan === "reservasi" ? (
                            <Calendar className="w-5 h-5" />
                          ) : (
                            <CreditCard className="w-5 h-5" />
                          )}
                        </div>

                        <div>
                          <div className="mb-1 text-sm text-gray-500 flex items-center">
                            <Clock className="w-4 h-4 mr-1 text-blue-500" />
                            {formatDate(notification.tanggalPemesanan)}
                          </div>
                          <div className="font-bold text-lg text-blue-700">
                            {notification.jenisPesanan === "reservasi"
                              ? "🎫 Pesanan Wisata Baru!"
                              : "🏨 Pesanan Hotel Baru!"}
                          </div>
                        </div>
                      </div>

                      <div className="text-xs font-semibold px-3 py-1 rounded-full bg-gradient-to-r from-orange-400 to-red-400 text-white shadow-md">
                        {calculateCountdown(notification.tanggalKunjungan)}
                      </div>
                    </div>

                    <div className="mt-4 border border-gray-200 rounded-lg p-4 shadow-md bg-gradient-to-r from-blue-50 to-sky-50">
                      {notification.detailPesanan &&
                        notification.detailPesanan.map((item, index) => (
                          <div key={index} className="flex items-center mb-2">
                            <div className="p-1 bg-blue-100 rounded-md text-blue-600 mr-2">
                              <Tag className="w-4 h-4" />
                            </div>
                            <div className="font-semibold text-gray-800">
                              {item.namaWisata}
                              {notification.jenisPesanan === "reservasi" && (
                                <span className="ml-2 bg-blue-100 text-blue-700 px-2 py-0.5 rounded-md text-xs">
                                  {item.jumlahTiket} Tiket
                                </span>
                              )}
                            </div>
                          </div>
                        ))}

                      <div className="flex items-center text-sm mt-2">
                        <div className="p-1 bg-green-100 rounded-md text-green-600 mr-2">
                          <Users className="w-4 h-4" />
                        </div>
                        <span className="text-gray-700">Pelanggan: </span>
                        <span className="font-semibold ml-1">
                          {notification.namaPelanggan}
                        </span>
                      </div>

                      <div className="flex items-center text-sm mt-1">
                        <div className="p-1 bg-purple-100 rounded-md text-purple-600 mr-2">
                          <Calendar className="w-4 h-4" />
                        </div>
                        <span className="text-gray-700">Kunjungan: </span>
                        <span className="font-semibold ml-1">
                          {formatDate(notification.tanggalKunjungan)}
                        </span>
                      </div>

                      <div className="flex justify-between items-center mt-4">
                        <label className="flex items-center text-sm group cursor-pointer">
                          <div className="relative">
                            <input
                              type="checkbox"
                              className="sr-only peer"
                              checked={validatedItems.includes(
                                notification.idPesananWisata
                              )}
                              disabled={validatedItems.includes(
                                notification.idPesananWisata
                              )}
                              onChange={() => handleValidate(notification)}
                            />
                            <div
                              className="w-10 h-5 bg-gray-200 rounded-full peer peer-focus:ring-4 
                                           peer-focus:ring-blue-300 peer-checked:after:translate-x-full 
                                           peer-checked:after:border-white after:content-[''] after:absolute 
                                           after:top-0.5 after:left-0.5 after:bg-white after:border-gray-300 
                                           after:border after:rounded-full after:h-4 after:w-4 after:transition-all 
                                           peer-checked:bg-green-600"
                            ></div>
                          </div>
                          <span className="ml-3 text-sm font-medium text-gray-700 group-hover:text-gray-900">
                            {validatedItems.includes(
                              notification.idPesananWisata
                            ) ? (
                              <span className="flex items-center text-green-600">
                                <CheckCircle className="w-4 h-4 mr-1" />{" "}
                                Tervalidasi
                              </span>
                            ) : (
                              "Validasi Pesanan"
                            )}
                          </span>
                        </label>

                        <button
                          onClick={() => handleShowDetail(notification)}
                          className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-4 py-2 rounded-md 
                                   text-sm font-medium hover:from-blue-600 hover:to-blue-700 transform 
                                   transition-transform duration-300 hover:scale-105 shadow-md"
                        >
                          Lihat Detail
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-16 text-center">
                  <div className="flex flex-col items-center">
                    <Bell className="w-16 h-16 text-gray-300 mb-4" />
                    <p className="text-gray-500 text-lg mb-2">
                      Tidak ada notifikasi
                    </p>
                    <p className="text-gray-400">
                      Notifikasi hotel atau reservasi akan muncul di sini
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showDetail && selectedNotification && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 
                      animate-fadeIn"
        >
          <div
            className="bg-white rounded-lg shadow-2xl max-w-md w-full p-6 
                        animate-scaleIn"
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-blue-700 flex items-center">
                <div className="p-2 mr-2 rounded-full bg-blue-100 text-blue-600">
                  <Bell className="h-5 w-5" />
                </div>
                Detail Pesanan Wisata
              </h3>
              <button
                onClick={handleCloseDetail}
                className="p-2 rounded-full hover:bg-gray-100 transition-colors duration-300"
              >
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center border-b pb-2">
                <div className="w-5 h-5 mr-3 text-blue-500">
                  <CreditCard className="w-5 h-5" />
                </div>
                <span className="text-gray-600 flex-1">ID Pesanan</span>
                <span className="font-medium text-right">
                  {selectedNotification.idPesananWisata}
                </span>
              </div>
              <div className="flex items-center border-b pb-2">
                <div className="w-5 h-5 mr-3 text-green-500">
                  <Calendar className="w-5 h-5" />
                </div>
                <span className="text-gray-600 flex-1">Tanggal Pesan</span>
                <span className="font-medium text-right">
                  {formatDate(selectedNotification.tanggalPemesanan)}
                </span>
              </div>
              <div className="flex items-center border-b pb-2">
                <div className="w-5 h-5 mr-3 text-purple-500">
                  <Calendar className="w-5 h-5" />
                </div>
                <span className="text-gray-600 flex-1">Tanggal Kunjungan</span>
                <span className="font-medium text-right">
                  {formatDate(selectedNotification.tanggalKunjungan)}
                </span>
              </div>
              <div className="flex items-center border-b pb-2">
                <div className="w-5 h-5 mr-3 text-amber-500">
                  <Clock className="w-5 h-5" />
                </div>
                <span className="text-gray-600 flex-1">Jam Kunjungan</span>
                <span className="font-medium text-right">
                  {formatTime(selectedNotification.waktuKunjungan?.mulai)} -{" "}
                  {formatTime(selectedNotification.waktuKunjungan?.selesai)}
                </span>
              </div>
              <div className="flex items-center border-b pb-2">
                <div className="w-5 h-5 mr-3 text-blue-500">
                  <Tag className="w-5 h-5" />
                </div>
                <span className="text-gray-600 flex-1">Jenis Pesanan</span>
                <span className="capitalize font-medium text-right">
                  {selectedNotification.jenisPesanan}
                </span>
              </div>
              <div className="flex items-center border-b pb-2">
                <div className="w-5 h-5 mr-3 text-red-500">
                  <Users className="w-5 h-5" />
                </div>
                <span className="text-gray-600 flex-1">Total Tiket</span>
                <span className="font-medium text-right">
                  {selectedNotification.totalTiket}
                </span>
              </div>

              <div className="mt-4">
                <h4 className="font-medium mb-3 text-blue-700 flex items-center">
                  <Tag className="w-4 h-4 mr-2" />
                  Detail Wisata:
                </h4>
                {selectedNotification.detailPesanan &&
                  selectedNotification.detailPesanan.map((item, idx) => (
                    <div
                      key={idx}
                      className="bg-gradient-to-r from-blue-50 to-indigo-50 p-3 rounded-lg mb-2 
                              border border-blue-100 shadow-sm transform transition-all hover:scale-102"
                    >
                      <div className="font-medium text-blue-700 mb-1">
                        {item.namaWisata}
                      </div>
                      <div className="flex justify-between text-sm py-1 border-b border-blue-100">
                        <span className="text-gray-600">Jumlah Tiket:</span>
                        <span className="font-medium">{item.jumlahTiket}</span>
                      </div>
                      <div className="flex justify-between text-sm py-1 border-b border-blue-100">
                        <span className="text-gray-600">Harga per Tiket:</span>
                        <span className="font-medium">
                          Rp{" "}
                          {parseFloat(item.hargaPertiket).toLocaleString(
                            "id-ID"
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm py-1 mt-1">
                        <span className="text-gray-600">Subtotal:</span>
                        <span className="font-bold text-blue-700">
                          Rp{" "}
                          {parseFloat(item.subtotalBayar).toLocaleString(
                            "id-ID"
                          )}
                        </span>
                      </div>
                    </div>
                  ))}
              </div>

              <div className="mt-6">
                <button
                  onClick={() => handleValidate(selectedNotification)}
                  className={`w-full py-3 rounded-lg font-medium shadow-md transform transition-all duration-300 hover:scale-102 flex items-center justify-center ${
                    validatedItems.includes(
                      selectedNotification.idPesananWisata
                    )
                      ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                      : "bg-gradient-to-r from-green-500 to-green-600 text-white hover:from-green-600 hover:to-green-700"
                  }`}
                  disabled={validatedItems.includes(
                    selectedNotification.idPesananWisata
                  )}
                >
                  {validatedItems.includes(
                    selectedNotification.idPesananWisata
                  ) ? (
                    <>
                      <CheckCircle className="w-5 h-5 mr-2" /> Sudah Divalidasi
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5 mr-2" /> Validasi Pesanan
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes scaleIn {
          from {
            transform: scale(0.95);
            opacity: 0;
          }
          to {
            transform: scale(1);
            opacity: 1;
          }
        }

        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }

        .animate-scaleIn {
          animation: scaleIn 0.3s ease-out;
        }

        .animate-bounce {
          animation: bounce 1s infinite;
        }

        @keyframes bounce {
          0%,
          100% {
            transform: translateY(-10%);
            animation-timing-function: cubic-bezier(0.8, 0, 1, 1);
          }
          50% {
            transform: translateY(0);
            animation-timing-function: cubic-bezier(0, 0, 0.2, 1);
          }
        }

        .hover:scale-102:hover {
          transform: scale(1.02);
        }
      `}</style>
    </div>
  );
};

export default NotifikasiWisata;