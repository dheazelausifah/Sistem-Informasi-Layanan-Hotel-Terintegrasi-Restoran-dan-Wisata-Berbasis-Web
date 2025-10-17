import React, { useState, useEffect, useRef } from "react";
import Sidebar from "../sidebar/sidebarLoket";
import {
  Bell,
  User2,
  Globe,
  Users,
  ShoppingCart,
  CreditCard,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const DashboardWisata = () => {
  const [dashboardData, setDashboardData] = useState([]);
  const [wisataList, setWisataList] = useState([]);
  const [recentOrders, setRecentOrders] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [previousCount, setPreviousCount] = useState(0);
  const navigate = useNavigate();
  const notificationSound = useRef(null);

  const [loading, setLoading] = useState(true);

  // Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  // Fetch dashboard data
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Jumlah Wisata (dari tabel wisata)
        const wisataResponse = await axios.get(
          `${process.env.REACT_APP_API_URL}/allwisata`
        );

        // Jumlah Pengunjung (dari tabel pelanggan dengan statusPembayaran=selesai dan jenisPesanan=loket)
        const pengunjungResponse = await axios.get(
          `${process.env.REACT_APP_API_URL}/pengunjung-loket`
        );

        // Jumlah Pesanan Wisata (dari tabel pesananwisata dengan statusPembayaran=selesai)
        const pesananResponse = await axios.get(
          `${process.env.REACT_APP_API_URL}/pesanan-wisata-selesai`
        );

        // Pendapatan Harian (total dari totalBayar di tabel pesananwisata untuk hari ini)
        const pendapatanResponse = await axios.get(
          `${process.env.REACT_APP_API_URL}/pendapatan-harian-wisata`
        );

        setDashboardData([
          {
            title: "Jumlah Wisata",
            value: wisataResponse.data.length || 0,
            unit: "Wisata",
            resetDaily: false,
            icon: <Globe className="h-6 w-6" />,
            color: "bg-cyan-100",
            textColor: "text-cyan-600",
          },
          {
            title: "Jumlah Pengunjung",
            value: pengunjungResponse.data.jumlahPengunjung || 0,
            unit: "Orang",
            resetDaily: true,
            icon: <Users className="h-6 w-6" />,
            color: "bg-green-100",
            textColor: "text-green-600",
          },
          {
            title: "Jumlah Pesanan Wisata",
            value: pesananResponse.data.jumlahPesananWisata || 0,
            unit: "Pesanan",
            resetDaily: true,
            icon: <ShoppingCart className="h-6 w-6" />,
            color: "bg-amber-100",
            textColor: "text-amber-600",
          },
          {
            title: "Penmasukan Hari Ini",
            value: `Rp.${pendapatanResponse.data.pendapatanHariIni || 0}`,
            unit: "",
            resetDaily: true,
            icon: <CreditCard className="h-6 w-6" />,
            color: "bg-lime-100",
            textColor: "text-lime-600",
          },
        ]);
      } catch (error) {
        console.error("Error fetching data:", error);
        setDashboardData([
          {
            title: "Jumlah Wisata",
            value: 0,
            unit: "Wisata",
            resetDaily: false,
            icon: <Globe className="h-6 w-6" />,
            color: "bg-cyan-100",
            textColor: "text-cyan-600",
          },
          {
            title: "Jumlah Pengunjung",
            value: 0,
            unit: "Orang",
            resetDaily: true,
            icon: <Users className="h-6 w-6" />,
            color: "bg-green-100",
            textColor: "text-green-600",
          },
          {
            title: "Jumlah Pesanan Wisata",
            value: 0,
            unit: "Pesanan",
            resetDaily: true,
            icon: <ShoppingCart className="h-6 w-6" />,
            color: "bg-amber-100",
            textColor: "text-amber-600",
          },
          {
            title: "Pendapatan Hari Ini",
            value: "Rp.0",
            unit: "",
            resetDaily: true,
            icon: <CreditCard className="h-6 w-6" />,
            color: "bg-lime-100",
            textColor: "text-lime-600",
          },
        ]);
      }
    };
    fetchData();

    // Refresh data every 5 minutes
    const interval = setInterval(fetchData, 300000);
    return () => clearInterval(interval);
  }, []);

  // Fetch daftar wisata
  useEffect(() => {
    const fetchWisataList = async () => {
      try {
        const response = await axios.get(
          `${process.env.REACT_APP_API_URL}/allwisata`
        );
        setWisataList(response.data);
      } catch (error) {
        console.error("Error fetching wisata list:", error);
        setWisataList([]);
      }
    };
    fetchWisataList();
  }, []);

  // Fetch pesanan baru masuk
  useEffect(() => {
    const fetchRecentOrders = async () => {
      setLoading(true);
      try {
        // Panggil endpoint tanpa query string, karena controller hitung tanggal hari ini langsung
        const response = await axios.get(
          `${process.env.REACT_APP_API_URL}/pesanan-baru-wisata`
        );
        setRecentOrders(response.data);
      } catch (error) {
        console.error("Error fetching recent orders:", error);
        setRecentOrders([]);
      } finally {
        setLoading(false);
      }
    };

    fetchRecentOrders();

    // Refresh orders every minute
    const interval = setInterval(fetchRecentOrders, 60000);
    return () => clearInterval(interval);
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
        localStorage.getItem("validatedWisataItems") || "[]"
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

  // Get the status color based on status
  const getStatusColor = (status) => {
    switch (status) {
      case "Tersedia":
        return "bg-green-100 text-green-700";
      case "Habis":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  // Get the jenis color based on type
  const getJenisColor = (jenis) => {
    switch (jenis) {
      case "Regular":
        return "bg-blue-100 text-blue-700";
      case "Paket":
        return "bg-purple-100 text-purple-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  // Format payment status
  const getPaymentStatusColor = (status) => {
    switch (status) {
      case "Lunas":
        return "bg-green-100 text-green-700";
      case "Belum Lunas":
        return "bg-yellow-100 text-yellow-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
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
              DASHBOARD WISATA
            </div>
            <div className="flex items-center space-x-4">
              {/* Bell Icon with Notification Count */}
              <div
                className="relative cursor-pointer"
                onClick={toggleNotifications}
              >
                <Bell className="h-6 w-6 text-gray-700" />
                {notificationCount > 0 && (
                  <div className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 rounded-full flex items-center justify-center">
                    <span className="text-xs text-white">
                      {notificationCount}
                    </span>
                  </div>
                )}
              </div>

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
            <h2 className="font-semibold text-gray-800">DATA WISATA HARIAN</h2>
          </div>
        </div>

        {/* Main Content - SCROLLABLE */}
        <div className="flex-1 p-5 overflow-y-auto bg-sky-50">
          {/* Dashboard Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {dashboardData.map((item, index) => (
              <div
                key={index}
                className="bg-white shadow-sm rounded-lg overflow-hidden border border-gray-100"
              >
                <div className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm text-gray-500 font-medium">
                        {item.title}
                      </h3>
                      <div className="flex items-center mt-1">
                        <p className="text-lg font-bold text-gray-800">
                          {item.value}
                        </p>
                        {item.unit && (
                          <span className="ml-1 text-xs text-gray-500 font-medium">
                            {item.unit}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className={`p-2 rounded-full ${item.color}`}>
                      <div className={item.textColor}>{item.icon}</div>
                    </div>
                  </div>
                </div>
                {item.resetDaily ? (
                  <div className="px-4 py-1.5 bg-blue-50 text-xs text-blue-600 border-t border-blue-100">
                    Reset setiap hari
                  </div>
                ) : (
                  <div className="px-4 py-1.5 bg-gray-50 text-xs text-gray-500 border-t border-gray-100">
                    Data permanen
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Daftar Wisata Table */}
          <div className="mt-5 bg-white rounded-lg shadow-sm overflow-hidden border border-gray-100">
            <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
              <h3 className="text-base font-semibold text-gray-700">
                DAFTAR WISATA
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th
                      scope="col"
                      className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      Nama Wisata <span className="ml-1">↓</span>
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      Harga Wisata <span className="ml-1">↓</span>
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      Jenis Wisata <span className="ml-1">↓</span>
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      Jumlah Ketersediaan <span className="ml-1">↓</span>
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      Status Ketersediaan <span className="ml-1">↓</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {wisataList.length > 0 ? (
                    wisataList.map((wisata, index) => (
                      <tr
                        key={index}
                        className={
                          index % 2 === 0
                            ? "bg-white hover:bg-gray-50"
                            : "bg-gray-50 hover:bg-gray-100"
                        }
                      >
                        <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                          {wisata.namaWisata}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                          {wisata.hargaWisata}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-1 text-xs rounded-full font-medium ${getJenisColor(
                              wisata.jenisWisata
                            )}`}
                          >
                            {wisata.jenisWisata}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                          {wisata.jumlahKetersediaan} Tiket
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-1 text-xs rounded-full font-medium ${getStatusColor(
                              wisata.statusKetersediaan
                            )}`}
                          >
                            {wisata.statusKetersediaan}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan="5"
                        className="px-4 py-4 text-center text-sm text-gray-500"
                      >
                        Belum ada data wisata
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pesanan Baru Masuk */}
          <div className="lg:col-span-1 mt-5 bg-gradient-to-br from-white to-amber-50 rounded-xl shadow-lg overflow-hidden border border-amber-200 transform transition-all duration-300 hover:shadow-xl">
            <div className="px-5 py-4 bg-gradient-to-r from-amber-500 to-amber-400 border-b border-amber-300">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white tracking-wide">
                    PESANAN BARU MASUK
                  </h3>
                  <p className="text-xs text-amber-100 mt-1">
                    Pesanan wisata hari ini
                  </p>
                </div>
                <div className="animate-ping absolute">
                  <div className="relative">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-6 w-6 text-amber-100"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                      />
                    </svg>
                    <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 rounded-full flex items-center justify-center">
                      <span className="text-xs text-white">
                        {recentOrders.length}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 max-h-80 overflow-y-auto scrollbar-thin scrollbar-thumb-amber-300 scrollbar-track-amber-50">
              {loading ? (
                <div className="text-center py-8 text-gray-500">
                  <div className="flex items-center justify-center space-x-2">
                    <div
                      className="h-3 w-3 bg-amber-500 rounded-full animate-bounce"
                      style={{ animationDelay: "0s" }}
                    ></div>
                    <div
                      className="h-3 w-3 bg-amber-500 rounded-full animate-bounce"
                      style={{ animationDelay: "0.2s" }}
                    ></div>
                    <div
                      className="h-3 w-3 bg-amber-500 rounded-full animate-bounce"
                      style={{ animationDelay: "0.4s" }}
                    ></div>
                  </div>
                  <p className="mt-3 font-medium text-amber-700">
                    Memuat data...
                  </p>
                </div>
              ) : recentOrders.length > 0 ? (
                <div className="grid gap-3">
                  {recentOrders.map((order, index) => (
                    <div
                      key={index}
                      className="p-4 border border-amber-100 rounded-lg bg-white hover:bg-amber-50 transition-all duration-300 transform hover:-translate-y-1 hover:shadow-md relative overflow-hidden"
                    >
                      {/* Badge di sudut kanan atas */}
                      <div className="absolute -top-1 -right-1 transform rotate-12">
                        <div className="bg-gradient-to-r from-amber-400 to-amber-500 text-white text-xs px-4 py-1 rounded-bl-xl shadow-md animate-pulse">
                          {order.detailPesanan?.length > 1
                            ? `${order.detailPesanan.length} Wisata`
                            : "1 Wisata"}
                        </div>
                      </div>

                      <div className="flex justify-between items-start mt-3">
                        <div className="w-3/4">
                          <div className="flex flex-col">
                            {/* Nama Pelanggan dengan badge */}
                            <div className="flex items-center mb-2">
                              <div className="h-6 w-6 rounded-full bg-amber-100 flex items-center justify-center mr-2">
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  className="h-4 w-4 text-amber-500"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                                  />
                                </svg>
                              </div>
                              <h4 className="font-semibold text-gray-800">
                                {order.pelanggan?.namaPelanggan || "Anonim"}
                              </h4>
                              <span
                                className={`ml-2 px-2 py-0.5 text-xs rounded-full ${getPaymentStatusColor(
                                  (order.pembayarans &&
                                    order.pembayarans[0]?.detailPembayaran[0]
                                      ?.statusBayar) ||
                                    "Menunggu"
                                )}`}
                              >
                                {(order.pembayarans &&
                                  order.pembayarans[0]?.detailPembayaran[0]
                                    ?.statusBayar) ||
                                  "Menunggu"}
                              </span>
                            </div>

                            {/* List Detail Wisata */}
                            <div className="ml-8 border-l-2 border-amber-200 pl-3 mb-2">
                              {order.detailPesanan &&
                                order.detailPesanan.map((item, itemIdx) => (
                                  <div
                                    key={itemIdx}
                                    className="mb-1.5 relative"
                                  >
                                    <div className="absolute -left-4 top-1.5 h-2 w-2 rounded-full bg-amber-300"></div>
                                    <div className="flex items-center justify-between">
                                      <div className="font-medium text-gray-800">
                                        {item.wisata?.namaWisata ||
                                          "Wisata Tidak Tersedia"}
                                      </div>
                                      <div className="bg-blue-50 px-2 py-0.5 rounded text-xs text-blue-600 font-medium">
                                        {item.jumlahTiket} Tiket
                                      </div>
                                    </div>
                                  </div>
                                ))}
                            </div>

                            {/* ID Pesanan */}
                            <div className="flex mt-1 text-xs text-gray-500">
                              <div className="mr-3 bg-gray-100 px-2 py-1 rounded-md">
                                <span className="text-gray-500">ID: </span>
                                <span className="font-medium">
                                  {order.idPesananWisata}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Tanggal Kunjungan */}
                        <div className="flex flex-col items-end w-1/4">
                          <div className="px-3 py-1.5 bg-gradient-to-r from-amber-100 to-amber-200 text-amber-800 rounded-lg text-sm font-medium mb-2 shadow-sm w-full text-center transform transition-all hover:scale-105">
                            <div className="flex flex-col items-center justify-center">
                              <div className="w-full text-center border-b border-amber-300 pb-1 mb-1">
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  className="h-4 w-4 inline mr-1"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                                  />
                                </svg>
                                <span className="text-xs font-bold">
                                  Kunjungan
                                </span>
                              </div>
                              <div className="text-sm font-bold">
                                {new Date(
                                  order.tanggalKunjungan
                                ).toLocaleDateString("id-ID", {
                                  day: "numeric",
                                  month: "short",
                                })}
                              </div>
                              <div className="text-xs">
                                {new Date(
                                  order.tanggalKunjungan
                                ).toLocaleDateString("id-ID", {
                                  year: "numeric",
                                })}
                              </div>
                            </div>
                          </div>
                          <div className="text-xs bg-gray-100 px-2 py-1 rounded-md text-center w-full">
                            {(order.pembayarans &&
                              order.pembayarans[0]?.statusPembayaran) ||
                              "Menunggu pembayaran"}
                          </div>
                        </div>
                      </div>

                      {/* Progress Bar untuk countdown menuju tanggal kunjungan */}
                      <div className="mt-3 w-full bg-gray-200 rounded-full h-1.5">
                        <div
                          className="bg-gradient-to-r from-green-400 to-green-600 h-1.5 rounded-full transition-all duration-1000"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.max(
                                0,
                                ((new Date(order.tanggalKunjungan) -
                                  new Date()) /
                                  (1000 * 60 * 60 * 24 * 7)) *
                                  100
                              )
                            )}%`,
                          }}
                        ></div>
                      </div>
                      <div className="flex justify-end mt-1">
                        <span className="text-xs text-gray-500">
                          {new Date(order.tanggalKunjungan) > new Date()
                            ? `${Math.ceil(
                                (new Date(order.tanggalKunjungan) -
                                  new Date()) /
                                  (1000 * 60 * 60 * 24)
                              )} hari lagi`
                            : "Hari ini"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 px-4">
                  <div className="bg-amber-50 rounded-full h-20 w-20 flex items-center justify-center mx-auto mb-4">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-10 w-10 text-amber-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-medium text-gray-700 mb-1">
                    Belum ada pesanan baru
                  </h3>
                  <p className="text-gray-500 text-sm">
                    Pesanan baru akan muncul di sini
                  </p>
                </div>
              )}
            </div>

            {recentOrders.length > 0 && (
              <div className="px-4 py-3 bg-gradient-to-r from-amber-50 to-white border-t border-amber-100 flex justify-between items-center">
                <span className="text-xs text-amber-700">
                  {recentOrders.length} pesanan ditemukan
                </span>
                <button className="text-xs text-blue-600 hover:text-blue-800 font-medium transition-colors">
                  Lihat Semua
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Small gap at bottom for better scrolling */}
        <div className="h-4"></div>
      </div>
    </div>
  );
};

export default DashboardWisata;
