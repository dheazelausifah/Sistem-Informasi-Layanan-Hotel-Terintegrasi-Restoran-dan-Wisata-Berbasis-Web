import React, { useState, useEffect, useRef } from "react";
import Sidebar from "../sidebar/sidebarLoket";
import { Bell, User2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

const MenuWisata = () => {
  const [reguler, setReguler] = useState([]);
  const [paket, setPaket] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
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

  // Fetch wisata data on mount
  useEffect(() => {
    const fetchWisata = async () => {
      try {
        setLoading(true);
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/menuwisata`
        );

        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const data = await response.json();

        // Filter: Hanya tampilkan jika status !== NONAKTIF
        const aktifData = data.filter(
          (item) => item.statusKetersediaan.toUpperCase() !== "NONAKTIF"
        );

        const wisataReguler = aktifData.filter(
          (item) => item.jenisWisata.toLowerCase() === "reguler"
        );

        const wisataPaket = aktifData.filter(
          (item) => item.jenisWisata.toLowerCase() === "paket"
        );

        setReguler(wisataReguler);
        setPaket(wisataPaket);
        setLoading(false);
      } catch (error) {
        console.error("Gagal mengambil data wisata:", error);
        setError("Gagal memuat data wisata. Silakan coba lagi nanti.");
        setLoading(false);
      }
    };

    fetchWisata();
  }, []);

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
    return new Date().toLocaleDateString("id-ID", options);
  };

  const currentDate = new Date();

  const renderCards = (list) =>
    list.map((item) => {
      const status = item.statusKetersediaan.toUpperCase();
      const isAktif = status === "TERSEDIA";
      const isDisabled = !isAktif || item.jumlahKetersediaan < 1;

      return (
        <div
          key={item.id}
          className="bg-white px-2 pt-4 pb-2 rounded-lg shadow-md"
        >
          <div className="aspect-[4/3] w-full rounded-lg overflow-hidden shadow-sm">
            <img
              src={`${process.env.REACT_APP_API_URL}${item.fotoWisata}`}
              alt={item.namaWisata}
              className="w-full h-full object-cover object-center"
              onError={(e) => {
                e.target.src = "/placeholder.jpg";
              }}
            />
          </div>
          <div className="p-4">
            <hr className="border-t border-black mb-3" />
            <h2 className="text-lg font-bold text-gray-800">
              {item.namaWisata}
            </h2>
            <p className="text-sm text-gray-500 mb-1">{item.deskripsiWisata}</p>
            <p className="text-sm text-green-600 font-semibold mb-1">
              Rp {parseInt(item.hargaWisata).toLocaleString()}
            </p>
            <div className="flex justify-between items-center">
              <p className="text-xs text-gray-500">
                Tersedia: {item.jumlahKetersediaan}
              </p>
              <span
                className={`px-2 py-1 rounded text-xs ${
                  isAktif
                    ? "bg-green-100 text-green-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                {isAktif ? "Aktif" : "Tidak Aktif"}
              </span>
            </div>
            <Link to={`/loket/datapesananwisata/${item.idWisata}`}>
              <button
                className={`mt-2 w-full text-white text-sm px-3 py-2 rounded-md transition ${
                  isDisabled
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-green-500 hover:bg-green-600"
                }`}
                disabled={isDisabled}
              >
                Tambah Wisata
              </button>
            </Link>
          </div>
        </div>
      );
    });

  if (loading || error) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          {loading ? (
            <p className="text-gray-600">Memuat data wisata...</p>
          ) : (
            <p className="text-red-500">{error}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <Sidebar />

      {/* Konten utama (tanpa gap) */}
      <div className="flex-1 flex flex-col h-full">
        {/* Audio element for notification sound */}
        <audio
          ref={notificationSound}
          src="/notification-sound.mp3"
          preload="auto"
        />

        {/* Header */}
        <div className="bg-sky-100 shadow-md">
          <div className="flex justify-between items-center p-4 border-b">
            <div className="text-xl font-bold text-gray-800">
              PEMESANAN WISATA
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
              <div className="flex items-center">
                <div className="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center">
                  <User2 className="h-5 w-5 text-gray-700" />
                </div>
                <div className="ml-2">
                  <div className="text-sm font-semibold">Loket Wisata</div>
                  <div className="text-xs text-gray-500">
                    {formatDate(currentDate)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Subjudul */}
          <div className="bg-sky-300 p-4 shadow-inner">
            <h2 className="font-semibold text-gray-800">PILIHAN WISATA</h2>
          </div>
        </div>

        {/* Konten scrollable */}
        <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
          {/* Wisata Reguler */}
          <div className="mb-6">
            <h2 className="text-xl font-semibold mb-4 text-blue-700 border-b pb-2">
              Wisata Reguler
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {reguler.length > 0 ? (
                renderCards(reguler)
              ) : (
                <p className="col-span-full text-gray-500">
                  Tidak ada wisata reguler tersedia
                </p>
              )}
            </div>
          </div>

          {/* Wisata Paket */}
          <div>
            <h2 className="text-xl font-semibold mb-4 text-blue-700 border-b pb-2">
              Wisata Paket
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {paket.length > 0 ? (
                renderCards(paket)
              ) : (
                <p className="col-span-full text-gray-500">
                  Tidak ada wisata paket tersedia
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MenuWisata;
