import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import Sidebar from "../sidebar/sidebarLoket";
import { TbListDetails } from "react-icons/tb";
import { MdOutlinePayment } from "react-icons/md";
import { IoArrowBackOutline } from "react-icons/io5";
import { Bell, User2 } from "lucide-react";

// Fungsi format Rupiah
const formatRupiah = (value) =>
  `Rp ${Number(value)
    .toFixed(0)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

const ViewRiwayat = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [pesanan, setPesanan] = useState(null);
  const [pembayaran, setPembayaran] = useState(null);
  const [detailPembayaran, setDetailPembayaran] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tanggalPesan, setTanggalPesan] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [previousCount, setPreviousCount] = useState(0);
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

  useEffect(() => {
    if (id) {
      fetchData(id);
    }
  }, [id]);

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

  const fetchData = async (pesananId) => {
    setLoading(true);
    setError(null);

    try {
      console.log("Fetching data for Pesanan ID:", pesananId);

      // Fetch Pesanan Wisata
      const pesananRes = await axios.get(
        `${process.env.REACT_APP_API_URL}/pesananWisata/${pesananId}`
      );
      console.log("Pesanan Data:", pesananRes.data);
      setPesanan(pesananRes.data.data);

      // Set tanggalPesan for the header
      if (pesananRes.data.data) {
        setTanggalPesan(pesananRes.data.data.tanggalPesan);
      }

      // Fetch Pembayaran
      const pembayaranRes = await axios.get(
        `${process.env.REACT_APP_API_URL}/pembayaran/wisata/${pesananId}`
      );
      console.log("Pembayaran Data:", pembayaranRes.data);

      // Store pembayaran and detailPembayaran separately
      if (pembayaranRes.data.data) {
        setPembayaran(pembayaranRes.data.data);
        setDetailPembayaran(pembayaranRes.data.data.detailPembayaran || []);
      }
    } catch (err) {
      console.error("Error fetching data:", err);
      setError(
        "Gagal mengambil data. Pastikan server API berjalan dan data tersedia."
      );
    } finally {
      setLoading(false);
    }
  };

  const currentDate = new Date();

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Sidebar className="h-screen" />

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
              DETAIL RIWAYAT PESANAN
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
            <h2 className="font-semibold text-gray-800">
              DETAIL RIWAYAT {id && `(ID: ${id})`} - {tanggalPesan}
            </h2>
          </div>
        </div>

        {/* Main Content - SCROLLABLE */}
        <div className="flex-1 p-6 overflow-y-auto">
          {/* Tombol Kembali */}
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-md bg-sky-200 hover:bg-gray-300 transition-all duration-200 shadow-sm mb-4"
          >
            <IoArrowBackOutline className="text-xl text-gray-700" />
          </button>

          {error && <p className="text-red-500">{error}</p>}

          {loading ? (
            <div className="flex justify-center items-center h-64">
              <p className="text-gray-500">Memuat data...</p>
            </div>
          ) : (
            <div className="flex flex-col space-y-6">
              {/* Detail Pesanan Wisata */}
              <div className="bg-white shadow-md rounded-lg p-4">
                <h2 className="flex items-center text-blue-600 p-2 text-lg font-semibold mb-2 border-b pb-2">
                  <TbListDetails className="mr-2 text-xl" /> Detail Pesanan
                  Wisata
                </h2>
                {pesanan ? (
                  <div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="py-2">
                        <strong>ID Pesanan:</strong>{" "}
                        {pesanan.idPesananWisata || "Tidak tersedia"}
                      </div>
                      <div className="py-2">
                        <strong>Tanggal Pesan:</strong>{" "}
                        {pesanan.tanggalPesan || "Tidak tersedia"}
                      </div>
                      <div className="py-2">
                        <strong>Tanggal Kunjungan:</strong>{" "}
                        {pesanan.tanggalKunjungan || "Tidak tersedia"}
                      </div>
                      <div className="py-2">
                        <strong>Jenis Pesanan:</strong>{" "}
                        {pesanan.jenisPesanan || "Tidak tersedia"}
                      </div>

                      <div className="py-2">
                        <strong>Total Tiket:</strong>{" "}
                        {pesanan.totalTiketKeseluruhan || "0"}
                      </div>
                      <div className="py-2">
                        <strong>Total Bayar:</strong>{" "}
                        {formatRupiah(pesanan.totalBayar || 0)}
                      </div>
                    </div>

                    <h3 className="text-md font-semibold mt-4 mb-2 border-b pb-2">
                      Detail Wisata yang Dipesan
                    </h3>

                    {pesanan.detailPesanan &&
                    pesanan.detailPesanan.length > 0 ? (
                      pesanan.detailPesanan.map((detail, index) => (
                        <div
                          key={index}
                          className="border p-3 rounded-md mb-3 bg-gray-50"
                        >
                          <h4 className="font-medium text-blue-700">
                            {detail.wisata?.namaWisata ||
                              "Wisata Tidak Tersedia"}
                          </h4>
                          <ul className="text-gray-700">
                            <li className="py-1">
                              <strong>Harga Per Tiket:</strong>{" "}
                              {formatRupiah(detail.hargaPertiket || 0)}
                            </li>
                            <li className="py-1">
                              <strong>Jumlah Tiket:</strong>{" "}
                              {detail.jumlahTiket || "0"}
                            </li>
                            <li className="py-1">
                              <strong>Subtotal:</strong>{" "}
                              {formatRupiah(detail.subtotalBayar || 0)}
                            </li>
                          </ul>
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-500">
                        Tidak ada detail wisata yang ditemukan.
                      </p>
                    )}

                    {/* Jika pesanan adalah dari loket, tampilkan info petugas */}
                    {pesanan.jenisPesanan === "Loket" && pesanan.petugas && (
                      <div className="mt-4">
                        <h3 className="text-md font-semibold mt-4 mb-2 border-b pb-2">
                          Info Petugas
                        </h3>
                        <div className="py-2">
                          <strong>Nama Petugas:</strong>{" "}
                          {pesanan.petugas.namaPetugas || "Tidak tersedia"}
                        </div>
                        <div className="py-2">
                          <strong>ID Petugas:</strong>{" "}
                          {pesanan.idPetugas || "Tidak tersedia"}
                        </div>
                      </div>
                    )}

                    {/* Info Pelanggan */}
                    {pesanan.pelanggan && (
                      <div className="mt-4">
                        <h3 className="text-md font-semibold mt-4 mb-2 border-b pb-2">
                          Info Pelanggan
                        </h3>
                        <div className="py-2">
                          <strong>Nama Pelanggan:</strong>{" "}
                          {pesanan.pelanggan.namaPelanggan || "Tidak tersedia"}
                        </div>
                        <div className="py-2">
                          <strong>Email:</strong>{" "}
                          {pesanan.pelanggan.email || "Tidak tersedia"}
                        </div>
                        <div className="py-2">
                          <strong>Nomor HP:</strong>{" "}
                          {pesanan.pelanggan.nomorHP || "Tidak tersedia"}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-gray-500">Data pesanan tidak ditemukan.</p>
                )}
              </div>

              {/* Detail Pembayaran */}
              <div className="bg-white shadow-md rounded-lg p-4">
                <h2 className="flex items-center text-blue-600 p-2 text-lg font-semibold mb-2 border-b pb-2">
                  <MdOutlinePayment className="mr-2 text-xl" /> Detail
                  Pembayaran
                </h2>
                {pembayaran ? (
                  <div>
                    <ul className="text-gray-700 divide-y">
                      <li className="py-2">
                        <strong>ID Pembayaran:</strong>{" "}
                        {pembayaran.idPembayaran || "Tidak tersedia"}
                      </li>
                      <li className="py-2">
                        <strong>Jenis Transaksi:</strong>{" "}
                        {pembayaran.jenisTransaksi || "Tidak tersedia"}
                      </li>
                      <li className="py-2">
                        <strong>Tanggal Pembayaran:</strong>{" "}
                        {new Date(
                          pembayaran.tanggalPembayaran
                        ).toLocaleDateString("id-ID") || "Tidak tersedia"}
                      </li>
                      <li className="py-2">
                        <strong>Jenis Pembayaran:</strong>{" "}
                        {pembayaran.jenisPembayaran || "Tidak tersedia"}
                      </li>
                      <li className="py-2">
                        <strong>Total Bayar:</strong>{" "}
                        {formatRupiah(pembayaran.totalTagihan || 0)}
                      </li>
                      <li className="py-2">
                        <strong>Sisa Bayar:</strong>{" "}
                        {formatRupiah(pembayaran.sisaBayar || 0)}
                      </li>
                      <li className="py-2">
                        <strong>Status Pembayaran:</strong>{" "}
                        {pembayaran.statusPembayaran || "Tidak tersedia"}
                      </li>
                    </ul>

                    {/* Detail Pembayaran dari detailPembayaran array */}
                    {detailPembayaran && detailPembayaran.length > 0 ? (
                      <div className="mt-4">
                        <h3 className="text-md font-semibold mb-2 border-b pb-2">
                          Rincian Pembayaran
                        </h3>
                        {detailPembayaran.map((detail, index) => (
                          <div
                            key={index}
                            className="border p-3 rounded-md mb-3 bg-gray-50"
                          >
                            <ul className="text-gray-700">
                              <li className="py-1">
                                <strong>ID Detail:</strong>{" "}
                                {detail.idDetailPembayaran || "Tidak tersedia"}
                              </li>
                              <li className="py-1">
                                <strong>Metode Pembayaran:</strong>{" "}
                                {detail.metodePembayaran || "Tidak tersedia"}
                              </li>
                              <li className="py-1">
                                <strong>Jumlah Bayar:</strong>{" "}
                                {formatRupiah(detail.nominalBayar || 0)}
                              </li>
                              <li className="py-1">
                                <strong>Tanggal Bayar:</strong>{" "}
                                {new Date(
                                  pembayaran.tanggalPembayaran
                                ).toLocaleDateString("id-ID") ||
                                  "Tidak tersedia"}
                              </li>
                              <li className="py-1">
                                <strong>Status Bayar:</strong>{" "}
                                {detail.statusBayar || "Tidak tersedia"}
                              </li>
                            </ul>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-500 mt-4">
                        Tidak ada detail pembayaran yang ditemukan.
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-gray-500">
                    Belum ada pembayaran untuk pesanan ini.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ViewRiwayat;
