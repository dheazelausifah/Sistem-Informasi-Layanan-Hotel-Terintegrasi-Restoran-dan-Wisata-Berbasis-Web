import React, { useState, useEffect, useCallback, useRef } from "react";
import { FaUserCircle } from "react-icons/fa";
import { FiBell } from "react-icons/fi";
import logo from "../../../assets/img/logo.png";
import logoUgul from "../../../assets/img/logo_ugul.png";
import {
  Bell,
  X,
  Clock,
  Globe,
  MapPin,
  Phone,
  User,
  Calendar,
  Bed,
  Users,
  DollarSign,
  Check,
  XCircle,
  ArrowRight,
  RefreshCw,
} from "lucide-react";

// Custom hook for interval
const useInterval = (callback, delay) => {
  const savedCallback = useRef();

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    const tick = () => savedCallback.current();
    if (delay !== null) {
      let id = setInterval(tick, delay);
      return () => clearInterval(id);
    }
  }, [delay]);
};

const HeaderResepsionis = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showNotifications, setShowNotifications] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [notificationCount, setNotificationCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(0);

  // Base URL untuk API - sesuaikan dengan backend
  const API_BASE_URL = `${process.env.REACT_APP_API_URL}`;

  // Format waktu
  const formatDate = (date) => {
    return new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).format(date);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const getSourceIcon = (type) => {
    const lowerType = type?.toLowerCase();
    return lowerType === "web" ? (
      <Globe className="w-4 h-4" />
    ) : (
      <MapPin className="w-4 h-4" />
    );
  };

  const getSourceColor = (type) => {
    const lowerType = type?.toLowerCase();
    return lowerType === "web"
      ? "text-blue-600 bg-blue-50"
      : "text-green-600 bg-green-50";
  };

  // Format tanggal dari backend
  const formatDateFromDB = (dateString) => {
    if (!dateString) return "-";

    try {
      // Handle both Date object and ISO string
      const date =
        dateString instanceof Date ? dateString : new Date(dateString);
      if (isNaN(date.getTime())) return "-";

      return date.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      });
    } catch {
      return "-";
    }
  };

  // Transform backend data ke format frontend yang konsisten
  const transformBookingToNotification = (booking) => {
    console.log("Transforming booking:", booking.idBooking, booking);

    // PERBAIKAN: Handle semua kemungkinan nama field untuk tanggal dengan prioritas
    const checkInDate = booking.tanggalCheckin || booking.tanggalCheckIn;
    const checkOutDate = booking.tanggalCheckout || booking.tanggalCheckOut;

    console.log("Date fields found:", {
      originalCheckin: booking.tanggalCheckin,
      originalCheckout: booking.tanggalCheckout,
      finalCheckIn: checkInDate,
      finalCheckOut: checkOutDate,
    });

    // Calculate nights using the raw dates
    const nights = calculateNights(checkInDate, checkOutDate);

    // Cari room dengan harga tertinggi untuk tampilan utama
    const highestPriceRoom = booking.detailBooking?.reduce(
      (max, room) => {
        const roomPrice = room.hargaKamar || 0;
        const maxPrice = max.hargaKamar || 0;
        return roomPrice > maxPrice ? room : max;
      },
      { hargaKamar: 0, namaTypeKamar: "Unknown" }
    ) || { hargaKamar: 0, namaTypeKamar: "Unknown" };

    const transformed = {
      id: booking.idBooking,
      refId: booking.idBooking,

      // Customer information
      customer: booking.namaPelanggan || "Unknown",
      email: booking.emailPelanggan || "-",
      phone: booking.teleponPelanggan || "-",

      // PERBAIKAN: Date information - pastikan menggunakan tanggal yang benar
      checkIn: formatDateFromDB(checkInDate),
      checkOut: formatDateFromDB(checkOutDate),
      tanggalCheckin: checkInDate,
      tanggalCheckout: checkOutDate,
      // Tambah variasi lain untuk kompatibilitas
      tanggalCheckIn: checkInDate,
      tanggalCheckOut: checkOutDate,
      rawCheckIn: checkInDate,
      rawCheckOut: checkOutDate,
      nights: nights,

      // Room information - gunakan room dengan harga tertinggi
      guests: booking.totalKamar || booking.jumlahPesanKamar || 1,
      roomType:
        highestPriceRoom.namaTypeKamar || booking.namaTypeKamar || "Unknown",
      totalAmount: booking.totalBayar || 0,
      hargaKamar: highestPriceRoom.hargaKamar || booking.hargaKamar || 0,

      // Source information
      source: booking.asalBooking?.toLowerCase() || "unknown",
      type: booking.asalBooking?.toLowerCase() || "unknown",

      // Calculated fields
      totalRooms: booking.totalKamar || booking.jumlahPesanKamar || 1,
      totalGuests: booking.totalTamu || booking.totalKamar || 1,

      // Additional fields
      specialRequests: booking.specialRequests || "",
      createdAt: formatDateFromDB(booking.tanggalBooking),
      status: booking.statusBooking || "pending",
      statusPembayaran: booking.statusPembayaran || "pending",

      // Raw data for detail view
      tanggalBooking: booking.tanggalBooking,
      pembayaran: booking.pembayaran || [],
      detailBooking: booking.detailBooking || [],
      lamaInap: nights,

      // Tambahkan nama type kamar untuk compatibility
      namaTypeKamar:
        highestPriceRoom.namaTypeKamar || booking.namaTypeKamar || "Unknown",
    };

    console.log("Transformed result for booking", booking.idBooking, ":", {
      id: transformed.id,
      customer: transformed.customer,
      roomType: transformed.roomType,
      source: transformed.source,
      checkIn: transformed.checkIn,
      checkOut: transformed.checkOut,
      tanggalCheckin: transformed.tanggalCheckin,
      tanggalCheckout: transformed.tanggalCheckout,
    });

    return transformed;
  };

  // ADDED: Helper function untuk mendapatkan room type yang tepat
  const getRoomTypeFromDetails = (detailBooking) => {
    if (
      !detailBooking ||
      !Array.isArray(detailBooking) ||
      detailBooking.length === 0
    ) {
      return null;
    }

    // If there's only one room type, return it
    if (detailBooking.length === 1) {
      return detailBooking[0].namaTypeKamar || detailBooking[0].typeKamar;
    }

    // If multiple room types, return the most expensive one
    const sortedByPrice = [...detailBooking].sort(
      (a, b) => (b.hargaKamar || 0) - (a.hargaKamar || 0)
    );
    return sortedByPrice[0].namaTypeKamar || sortedByPrice[0].typeKamar;
  };

  // ADDED: Helper function untuk mendapatkan harga kamar tertinggi
  const getHighestRoomPrice = (detailBooking) => {
    if (
      !detailBooking ||
      !Array.isArray(detailBooking) ||
      detailBooking.length === 0
    ) {
      return 0;
    }

    const prices = detailBooking.map((detail) => detail.hargaKamar || 0);
    return Math.max(...prices);
  };

  // Hitung jumlah malam
  const calculateNights = (checkIn, checkOut) => {
    if (!checkIn || !checkOut) return 1;

    try {
      const start = checkIn instanceof Date ? checkIn : new Date(checkIn);
      const end = checkOut instanceof Date ? checkOut : new Date(checkOut);

      if (isNaN(start.getTime()) || isNaN(end.getTime())) return 1;

      const diffTime = Math.abs(end - start);
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    } catch (error) {
      console.error("Error calculating nights:", error);
      return 1;
    }
  };

  const getAcceptedNotifications = () => {
    const accepted = localStorage.getItem("acceptedNotifications");
    return accepted ? JSON.parse(accepted) : [];
  };

  const addAcceptedNotification = (id) => {
    const accepted = getAcceptedNotifications();
    if (!accepted.includes(id)) {
      accepted.push(id);
      localStorage.setItem("acceptedNotifications", JSON.stringify(accepted));
    }
  };

  // Tambahkan di bagian atas komponen
  const playNotificationSound = (source) => {
    if ("speechSynthesis" in window) {
      const sourceName = source === "web" ? "Website" : "Loket Wisata";
      const text = `Pesanan baru dari ${sourceName}`;

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "id-ID";
      utterance.rate = 0.9; // Kecepatan bicara sedikit lebih lambat

      // Hentikan suara sebelumnya jika ada
      speechSynthesis.cancel();
      speechSynthesis.speak(utterance);
    }
  };

  // Fetch notifikasi dari backend
  const fetchNotifications = useCallback(async () => {
    if (loading) return;

    setLoading(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/notifikasi/resepsionis?since=${lastUpdate}`
      );
      if (response.ok) {
        const result = await response.json();
        if (result.success && Array.isArray(result.data)) {
          const acceptedIds = getAcceptedNotifications();
          const newNotifications = result.data
            .map((booking) => transformBookingToNotification(booking))
            .filter((notif) => !acceptedIds.includes(notif.id));

          // Check for new notifications
          if (notifications.length > 0) {
            const newItems = newNotifications.filter(
              (newNotif) =>
                !notifications.some((oldNotif) => oldNotif.id === newNotif.id)
            );

            if (newItems.length > 0) {
              playNotificationSound(newItems[0].source);
            }
          }

          setNotifications(newNotifications);
          setNotificationCount(newNotifications.length);
          setLastUpdate(Date.now());
        }
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }, [loading, lastUpdate, notifications]);

  // Set up 30-second interval for updates
  useInterval(() => {
    setCurrentTime(new Date());
    fetchNotifications();
  }, 30000);

  // Initial load
  useEffect(() => {
    fetchNotifications();
    setCurrentTime(new Date());

    if (Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  // Fetch detail booking
  const fetchBookingDetail = async (bookingId) => {
    try {
      console.log("Fetching booking detail for ID:", bookingId);

      const response = await fetch(
        `${API_BASE_URL}/notifikasi/resepsionis?id=${bookingId}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      console.log("Detail fetch response status:", response.status);

      if (response.ok) {
        const result = await response.json();
        console.log("Detail fetch result:", result);

        if (
          result.success &&
          Array.isArray(result.data) &&
          result.data.length > 0
        ) {
          const rawBookingData = result.data[0];

          // TAMBAH: Log semua field tanggal yang ada
          console.log("Raw booking data - Date fields:", {
            tanggalCheckIn: rawBookingData.tanggalCheckIn,
            tanggalCheckin: rawBookingData.tanggalCheckin,
            checkInDate: rawBookingData.checkInDate,
            rawCheckIn: rawBookingData.rawCheckIn,
            tanggalCheckOut: rawBookingData.tanggalCheckOut,
            tanggalCheckout: rawBookingData.tanggalCheckout,
            checkOutDate: rawBookingData.checkOutDate,
            rawCheckOut: rawBookingData.rawCheckOut,
            allKeys: Object.keys(rawBookingData).filter(
              (key) =>
                key.toLowerCase().includes("check") ||
                key.toLowerCase().includes("tanggal")
            ),
          });

          const detailData = transformBookingToNotification(rawBookingData);
          console.log("Transformed detail data:", detailData);
          return detailData;
        } else if (Array.isArray(result) && result.length > 0) {
          // Fallback untuk format response lama
          const rawBookingData = result[0];
          console.log("Fallback - Raw booking data:", rawBookingData);

          const detailData = transformBookingToNotification(rawBookingData);
          console.log("Transformed detail data (fallback):", detailData);
          return detailData;
        } else {
          console.warn("No booking data found for ID:", bookingId);
          return null;
        }
      } else {
        console.error("Failed to fetch booking detail:", response.status);
        return null;
      }
    } catch (error) {
      console.error("Error fetching booking detail:", error);
      return null;
    }
  };

  const speak = (text) => {
    if ("speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "id-ID"; // Bahasa Indonesia
      speechSynthesis.speak(utterance);
    }
  };

  // Confirm booking - endpoint perlu disesuaikan di backend
  const confirmBooking = (notificationId) => {
    addAcceptedNotification(notificationId);
    const updatedNotifications = notifications.filter(
      (n) => n.id !== notificationId
    );
    setNotifications(updatedNotifications);
    setNotificationCount(updatedNotifications.length);
    setSelectedOrder(null);

    const confirmedNotif = notifications.find((n) => n.id === notificationId);
    if (confirmedNotif) {
      speak(`Pesanan dari ${confirmedNotif.customer} telah diterima`);

      if (Notification.permission === "granted") {
        new Notification("Pesanan Diterima", {
          body: `Pesanan #${confirmedNotif.id} telah diproses`,
          icon: logo,
        });
      }
    }
  };

  // Handle notification click
  const handleNotificationClick = () => {
    setShowNotifications(true);
    if (notifications.length === 0) {
      fetchNotifications(); // Refresh jika kosong
    }
  };

  // Handle notification item click
  const handleNotificationItemClick = async (notification) => {
    console.log("Notification clicked:", notification.id, notification);

    // Fetch detail lengkap dari backend
    const detailData = await fetchBookingDetail(notification.id);

    if (detailData) {
      console.log("Setting selected order:", detailData);
      setSelectedOrder(detailData);
    } else {
      console.warn(
        "Failed to fetch detail, using notification data:",
        notification
      );
      setSelectedOrder(notification);
    }
  };

  // Handle refresh notifications
  const handleRefreshNotifications = () => {
    setLastUpdate(0); // Reset lastUpdate untuk full refresh
    fetchNotifications();
  };

  return (
    <>
      <header className="bg-[#EEF5FF] shadow-sm border-b border-gray-200 px-6 py-3 fixed top-0 left-0 right-0 z-40">
        <div className="flex items-center justify-between h-14">
          {/* Logo dan Hotel Name Section */}
          <div className="flex items-center space-x-4">
            <img src={logo} alt="Hotel Logo" className="h-10 w-10" />
            <h1
              className="text-2xl text-gray-800 font-bold"
              style={{ fontFamily: "'Abril Fatface', serif" }}
            >
              HOTEL UGUL-UGUL
            </h1>
          </div>

          {/* Right Section - Time, Notification, User */}
          <div className="flex items-center space-x-6">
            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={handleNotificationClick}
                className="relative p-2 rounded-full hover:bg-gray-100 transition-colors duration-200"
              >
                <Bell className="w-6 h-6 text-gray-600" />
                {notificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center animate-pulse">
                    {notificationCount > 99 ? "99+" : notificationCount}
                  </span>
                )}
              </button>
            </div>

            {/* User Profile */}
            <div className="flex items-center space-x-3">
              <div className="text-right">
                <div className="text-sm font-medium text-gray-900">
                  Resepsionis
                </div>
                <div className="text-xs text-gray-500">
                  {formatDate(currentTime)}
                </div>
              </div>
              <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center">
                <FaUserCircle className="w-8 h-8 text-gray-400" />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Spacer untuk fixed header */}
      <div className="h-20"></div>

      {/* Notification Panel */}
      {showNotifications && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div
            className="absolute inset-0 bg-black bg-opacity-50"
            onClick={() => {
              setShowNotifications(false);
              setSelectedOrder(null);
            }}
          ></div>

          <div className="absolute right-0 top-0 h-full w-full max-w-2xl bg-white shadow-xl">
            <div className="flex flex-col h-full">
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-gray-200">
                <div className="flex items-center space-x-3">
                  <Bell className="w-6 h-6 text-gray-600" />
                  <h2 className="text-lg font-semibold text-gray-900">
                    Pesanan Baru ({notificationCount})
                  </h2>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleRefreshNotifications}
                    disabled={loading}
                    className="p-2 rounded-full hover:bg-gray-100 transition-colors duration-200 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-5 h-5 text-gray-600 ${
                        loading ? "animate-spin" : ""
                      }`}
                    />
                  </button>
                  <button
                    onClick={() => {
                      setShowNotifications(false);
                      setSelectedOrder(null);
                    }}
                    className="p-2 rounded-full hover:bg-gray-100 transition-colors duration-200"
                  >
                    <X className="w-6 h-6 text-gray-600" />
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-hidden">
                {!selectedOrder ? (
                  // Notification List
                  <div className="h-full overflow-y-auto">
                    {error && (
                      <div className="p-4 bg-yellow-50 border-l-4 border-yellow-400">
                        <div className="flex">
                          <XCircle className="w-5 h-5 text-yellow-400 mr-2 mt-0.5" />
                          <p className="text-sm text-yellow-700">{error}</p>
                        </div>
                      </div>
                    )}

                    {loading && notifications.length === 0 ? (
                      <div className="flex items-center justify-center h-64">
                        <RefreshCw className="w-8 h-8 text-gray-400 animate-spin" />
                        <span className="ml-2 text-gray-600">
                          Memuat notifikasi...
                        </span>
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-64 text-gray-500">
                        <Bell className="w-12 h-12 mb-4 opacity-50" />
                        <p className="text-lg font-medium">
                          Tidak ada pesanan baru
                        </p>
                        <p className="text-sm">Semua pesanan sudah diproses</p>
                      </div>
                    ) : (
                      <div className="p-4 space-y-3">
                        {notifications.map((notif) => (
                          <div
                            key={notif.id}
                            onClick={() => handleNotificationItemClick(notif)}
                            className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors duration-200"
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center space-x-2 mb-2">
                                  <span
                                    className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getSourceColor(
                                      notif.source
                                    )}`}
                                  >
                                    {getSourceIcon(notif.source)}
                                    <span className="ml-1 capitalize">
                                      {notif.source}
                                    </span>
                                  </span>
                                  <span className="text-xs text-gray-500">
                                    #{notif.id}
                                  </span>
                                </div>

                                <h3 className="font-semibold text-gray-900 mb-1">
                                  {notif.customer}
                                </h3>

                                <div className="flex items-center space-x-4 text-sm text-gray-600">
                                  <div className="flex items-center space-x-1">
                                    <Calendar className="w-4 h-4" />
                                    <span>
                                      {notif.checkIn} - {notif.checkOut}
                                    </span>
                                  </div>
                                  <div className="flex items-center space-x-1">
                                    <Users className="w-4 h-4" />
                                    <span>{notif.guests} kamar</span>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between mt-2">
                                  <div className="flex items-center space-x-1 text-sm text-gray-600">
                                    <Clock className="w-4 h-4" />
                                    <span>{notif.createdAt}</span>
                                  </div>
                                  <div className="text-sm font-semibold text-green-600">
                                    {formatCurrency(notif.totalAmount)}
                                  </div>
                                </div>
                              </div>

                              <ArrowRight className="w-5 h-5 text-gray-400 ml-4" />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  // Booking Detail
                  <div className="h-full overflow-y-auto">
                    <div className="p-6">
                      {/* Back Button */}
                      <button
                        onClick={() => setSelectedOrder(null)}
                        className="flex items-center space-x-2 text-blue-600 hover:text-blue-800 mb-6"
                      >
                        <ArrowRight className="w-4 h-4 rotate-180" />
                        <span>Kembali ke daftar</span>
                      </button>

                      <div className="space-y-6">
                        {/* Order Header */}
                        <div className="bg-gray-50 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-gray-900">
                              Detail Pesanan #{selectedOrder.id}
                            </h3>
                            <span
                              className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getSourceColor(
                                selectedOrder.source
                              )}`}
                            >
                              {getSourceIcon(selectedOrder.source)}
                              <span className="ml-1 capitalize">
                                {selectedOrder.source}
                              </span>
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="text-gray-500">
                                Waktu Pesanan:
                              </span>
                              <p className="font-medium">
                                {selectedOrder.createdAt}
                              </p>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-lg font-semibold">
                                Total Pembayaran:
                              </span>
                              <span className="text-xl font-bold text-green-600">
                                {formatCurrency(selectedOrder.totalAmount)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Customer Info */}
                        <div className="bg-white border border-gray-200 rounded-lg p-4">
                          <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                            <User className="w-5 h-5 mr-2" />
                            Informasi Tamu
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="text-gray-500">Nama:</span>
                              <p className="font-medium">
                                {selectedOrder.customer}
                              </p>
                            </div>
                            <div>
                              <span className="text-gray-500">Email:</span>
                              <p className="font-medium">
                                {selectedOrder.email}
                              </p>
                            </div>
                            <div>
                              <span className="text-gray-500">Telepon:</span>
                              <p className="font-medium flex items-center">
                                <Phone className="w-4 h-4 mr-1" />
                                {selectedOrder.phone}
                              </p>
                            </div>
                            <div>
                              <span className="text-gray-500">
                                Jumlah Kamar:
                              </span>
                              <p className="font-medium flex items-center">
                                <Bed className="w-4 h-4 mr-1" />
                                {selectedOrder.guests} kamar
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Booking Details */}
                        <div className="bg-white border border-gray-200 rounded-lg p-4">
                          <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                            <Calendar className="w-5 h-5 mr-2" />
                            Detail Reservasi
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="text-gray-500">Check-in:</span>
                              <p className="font-medium">
                                {selectedOrder.tanggalCheckin
                                  ? formatDateFromDB(
                                      selectedOrder.tanggalCheckin
                                    )
                                  : "-"}
                              </p>
                            </div>
                            <div>
                              <span className="text-gray-500">Check-out:</span>
                              <p className="font-medium">
                                {selectedOrder.tanggalCheckout
                                  ? formatDateFromDB(
                                      selectedOrder.tanggalCheckout
                                    )
                                  : "-"}
                              </p>
                            </div>
                            <div>
                              <span className="text-gray-500">
                                Lama Menginap:
                              </span>
                              <p className="font-medium">
                                {calculateNights(
                                  selectedOrder.tanggalCheckin,
                                  selectedOrder.tanggalCheckout
                                )}{" "}
                                malam
                              </p>
                            </div>
                            <div>
                              <span className="text-gray-500">
                                Tipe Kamar Utama:
                              </span>
                              <p className="font-medium flex items-center">
                                <Bed className="w-4 h-4 mr-1" />
                                {selectedOrder.roomType ||
                                  selectedOrder.namaTypeKamar ||
                                  "Unknown"}
                              </p>
                            </div>
                            <div>
                              <span className="text-gray-500">
                                Total Kamar:
                              </span>
                              <p className="font-medium">
                                {selectedOrder.totalRooms ||
                                  selectedOrder.guests}{" "}
                                kamar
                              </p>
                            </div>
                            <div>
                              <span className="text-gray-500">Total Tamu:</span>
                              <p className="font-medium flex items-center">
                                <Users className="w-4 h-4 mr-1" />
                                {selectedOrder.totalGuests} orang
                              </p>
                            </div>
                          </div>
                        </div>
                        {/* Room Details */}
                        {selectedOrder.detailBooking &&
                          selectedOrder.detailBooking.length > 0 && (
                            <div className="bg-white border border-gray-200 rounded-lg p-4">
                              <h4 className="font-semibold text-gray-900 mb-3">
                                Detail Kamar
                              </h4>
                              {selectedOrder.detailBooking.map(
                                (detail, index) => (
                                  <div
                                    key={index}
                                    className="p-3 bg-gray-50 rounded mb-2 last:mb-0"
                                  >
                                    <div className="flex justify-between items-center">
                                      <div className="flex-1">
                                        <p className="font-medium text-lg">
                                          {detail.namaTypeKamar}
                                        </p>
                                        <div className="text-sm text-gray-600 mt-1">
                                          <p>
                                            Jumlah Kamar:{" "}
                                            {detail.jumlahPesanKamar} kamar
                                          </p>
                                          <p>
                                            Kapasitas: {detail.kapasitasKamar}{" "}
                                            orang/kamar
                                          </p>
                                          <p>
                                            Harga per Malam:{" "}
                                            {formatCurrency(detail.hargaKamar)}
                                          </p>
                                          <p>
                                            Durasi:{" "}
                                            {detail.durasi ||
                                              selectedOrder.nights ||
                                              1}{" "}
                                            malam
                                          </p>
                                        </div>
                                      </div>
                                      <div className="text-right ml-4">
                                        <p className="text-sm text-gray-500">
                                          Subtotal
                                        </p>
                                        <p className="font-medium text-lg text-green-600">
                                          {formatCurrency(
                                            detail.subtotal ||
                                              detail.jumlahPesanKamar *
                                                detail.hargaKamar *
                                                (detail.durasi || 1)
                                          )}
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                )
                              )}
                            </div>
                          )}

                        {/* Special Requests */}
                        {selectedOrder.specialRequests && (
                          <div className="bg-white border border-gray-200 rounded-lg p-4">
                            <h4 className="font-semibold text-gray-900 mb-3">
                              Permintaan Khusus
                            </h4>
                            <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded">
                              {selectedOrder.specialRequests}
                            </p>
                          </div>
                        )}

                        {/* Action Buttons */}
                        <div className="flex space-x-4 pt-6 border-t border-gray-200">
                          <button
                            onClick={() => confirmBooking(selectedOrder.id)}
                            className="flex-1 flex items-center justify-center px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors duration-200"
                          >
                            <Check className="w-5 h-5 mr-2" />
                            Terima Pesanan
                          </button>
                          <button
                            onClick={() => setSelectedOrder(null)}
                            className="flex-1 flex items-center justify-center px-4 py-3 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors duration-200"
                          >
                            Tutup
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default HeaderResepsionis;
