import React, { useState, useEffect, useRef } from "react";
import Sidebar from "../sidebar/sidebarLoket";
import { Bell, User2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const PesananWisata = () => {
  const [namaPelanggan, setNamaPelanggan] = useState("");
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

  const handleLanjutkan = () => {
    if (namaPelanggan.trim()) {
      sessionStorage.setItem("namaPelanggan", namaPelanggan);
      navigate("/loket/menuwisata");
    }
  };

  const handleBatal = () => {
    setNamaPelanggan("");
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

              {/* User Profile */}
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

          {/* Subtitle */}
          <div className="bg-sky-300 p-4 shadow-inner">
            <h2 className="font-semibold text-gray-800">DATA PELANGGAN</h2>
          </div>
        </div>

        {/* Main Content - SCROLLABLE */}
        <div className="flex-1 p-8 overflow-y-auto">
          <div className="bg-white shadow-lg rounded-lg p-8 max-w-xl mx-auto mt-10">
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-center text-gray-700 mb-6">
                Masukkan Nama Pelanggan
              </h3>

              <div className="relative">
                <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                  <User2 className="h-5 w-5 text-gray-500" />
                </div>
                <input
                  type="text"
                  value={namaPelanggan}
                  onChange={(e) => setNamaPelanggan(e.target.value)}
                  className="w-full pl-10 pr-3 py-3 border-b-2 border-gray-300 focus:border-blue-500 outline-none transition-all duration-300"
                  placeholder="Nama Pelanggan"
                />
              </div>
            </div>

            <div className="flex justify-between mt-8">
              <button
                onClick={handleBatal}
                className="bg-red-500 text-white px-6 py-2 rounded-lg shadow hover:bg-red-600 transition-all duration-300"
              >
                BATAL
              </button>
              <button
                onClick={handleLanjutkan}
                className="bg-green-500 text-white px-6 py-2 rounded-lg shadow hover:bg-green-600 transition-all duration-300"
                disabled={!namaPelanggan.trim()}
              >
                LANJUTKAN
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PesananWisata;
