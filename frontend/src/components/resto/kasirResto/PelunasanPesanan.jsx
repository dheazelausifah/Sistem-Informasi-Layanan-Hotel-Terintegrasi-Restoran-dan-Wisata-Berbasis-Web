import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
// import { format } from "date-fns";
import SidebarKasirResto from "../sidebarResto/SidebarKasirResto";
import NavbarKasirResto from "../navbarResto/NavbarKasir";
import {
  Search,
  ArrowRight,
  Calendar,
  Phone,
  User,
  Clock,
  Coffee,
} from "lucide-react";
import {
  FaClipboardList,
  FaShoppingBasket,
  FaTimes,
  FaMoneyBillWave,
} from "react-icons/fa";
import ModalPelunasan from "./modalsKasir/ModalPelunasan";
import ModalPelunasanBerhasil from "./modalsKasir/ModalPelunasanBerhasil";
import ModalStrukPelunasan from "./modalsKasir/StrukPelunasanResto";
import { useNavigate } from "react-router-dom";

export default function PelunasanPesanan() {
  const [orders, setOrders] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderDetails, setOrderDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [openModal, setOpenModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [activeFilter, setActiveFilter] = useState("All");
  const [kembalianValue, setKembalianValue] = useState(0);
  const navigate = useNavigate(); // ✅ Deklarasikan navigate di dalam komponen
  // ✅ Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/login/resto");
    }
  }, [navigate]);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get(
        `${process.env.REACT_APP_API_URL}/resto/order/belum/lunas`
      );
      setOrders(res.data);
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    if (selectedOrder) {
      fetchOrderDetails(selectedOrder.idPembayaran);
    }
  }, [selectedOrder]);

  const fetchOrderDetails = async (idPembayaran) => {
    try {
      const res = await axios.get(
        `${process.env.REACT_APP_API_URL}/resto/order/belum/lunas/${idPembayaran}`
      );
      setOrderDetails(res.data);
    } catch (error) {
      console.error("Error fetching order details:", error);
    }
  };

  const handlePayNow = (order) => setSelectedOrder(order);

  const getTablePrefix = (jenis) => {
    switch (jenis) {
      case "Dine in":
        return "DI";
      case "Take away":
        return "TA";
      case "Prasmanan":
        return "PR";
      default:
        return "";
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  };

  const formatRupiah = (value) => {
    return `Rp ${Number(value)
      .toFixed(0)
      .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
  };

  const handleOpenModal = () => {
    if (!orderDetails) return;
    setOpenModal(true);
  };
  // Tambahkan fungsi ini di dalam komponen PelunasanPesanan, setelah state declarations
  const saveKembalianToStorage = (idPesanan, kembalian) => {
    localStorage.setItem(`kembalian_${idPesanan}`, kembalian.toString());
  };

  // const getKembalianFromStorage = (idPesanan) => {
  //   const kembalian = localStorage.getItem(`kembalian_${idPesanan}`);
  //   return kembalian ? parseFloat(kembalian) : 0;
  // };

  const removeKembalianFromStorage = (idPesanan) => {
    localStorage.removeItem(`kembalian_${idPesanan}`);
  };
  const handleSubmitPelunasan = async (pelunasanData, kembalian) => {
    try {
      const { idPembayaran, metodeBayar, nominalBayar } = pelunasanData;

      // Siapkan data untuk dikirim ke backend
      const paymentData = {
        idPembayaran,
        metodePembayaran: metodeBayar,
        nominalBayar: parseFloat(nominalBayar),
      };

      // Kirim data ke API
      const response = await axios.post(
        `${process.env.REACT_APP_API_URL}/resto/pembayaran/lunaskan`,
        paymentData
      );
      console.log("Pelunasan berhasil:", response.data);

      // Update UI
      setOpenModal(false);

      if (kembalian > 0) {
        saveKembalianToStorage(orderDetails.idPesanan, kembalian);
      }
      // Putar suara sukses
      const successSound = new Audio("/suksesOrder.mp3");
      successSound.play().catch((err) => {
        console.warn("Gagal memutar suara sukses:", err);
      });

      // Tampilkan modal sukses
      setKembalianValue(kembalian);
      setShowSuccessModal(true);
      fetchOrders();
    } catch (error) {
      console.error("Error processing payment:", error);
      alert("Gagal memproses pelunasan. Silakan coba lagi.");
    }
  };

  const orderTypes = ["All", ...new Set(orders.map((o) => o.jenisPesanan))];

  const filteredOrders = orders.filter((order) => {
    const match =
      order.namaPelanggan.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.idPesanan.toLowerCase().includes(searchQuery.toLowerCase());
    return activeFilter === "All"
      ? match
      : match && order.jenisPesanan === activeFilter;
  });

  const renderOrderTypeSpecificInfo = () => {
    if (!orderDetails) return null;

    switch (orderDetails.jenisPesanan) {
      case "Prasmanan":
        return (
          <div className="grid grid-cols-2 gap-6">
            <div className="border-b border-gray-200 pb-3">
              <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                <User size={14} className="text-blue-500" /> Customer
              </p>
              <p className="text-gray-700">{orderDetails.namaPelanggan}</p>
            </div>

            <div className="border-b border-gray-200 pb-3">
              <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                <Coffee size={14} className="text-blue-500" /> Jenis
              </p>
              <p className="text-gray-700">{orderDetails.jenisPesanan}</p>
            </div>

            <div className="border-b border-gray-200 pb-3">
              <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                <Calendar size={14} className="text-blue-500" /> Order Date
              </p>
              <p className="text-gray-700">
                {formatDate(orderDetails.tanggal)}
              </p>
            </div>

            <div className="border-b border-gray-200 pb-3">
              <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                <Phone size={14} className="text-blue-500" /> Telepon
              </p>
              <p className="text-gray-700">{orderDetails.nomorTelepon}</p>
            </div>

            <div className="border-b border-gray-200 pb-3">
              <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                <Calendar size={14} className="text-blue-500" /> Kehadiran
              </p>
              <p className="text-gray-700">
                {formatDate(orderDetails.tanggalKehadiran)}
              </p>
            </div>

            <div className="border-b border-gray-200 pb-3">
              <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                <Clock size={14} className="text-blue-500" /> Jam
              </p>
              <p className="text-gray-700">
                {formatTime(orderDetails.tanggalKehadiran)}
              </p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-100">
      <SidebarKasirResto />
      <div className="flex flex-col flex-1 overflow-hidden ">
        <NavbarKasirResto />
        <div className="flex h-full">
          <div className="flex flex-1 overflow-hidden p-4 gap-4">
            {/* Order list section */}
            <div className="w-2/3 flex flex-col h-full gap-6">
              <div className="bg-white p-6 rounded-xl shadow-sm">
                <div className="flex items-center gap-4 mb-6">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      placeholder="Cari pesanan..."
                      className="w-full p-3 pl-10 rounded-lg bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <div className="absolute left-3 top-3 text-gray-400">
                      <Search size={20} />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {orderTypes.map((type) => (
                      <button
                        key={type}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                          activeFilter === type
                            ? "bg-green-400 text-white shadow-sm"
                            : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                        }`}
                        onClick={() => setActiveFilter(type)}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-y-auto max-h-[calc(100vh-250px)] pr-2 -mr-2">
                  {loading ? (
                    <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                      <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                      </div>
                      <p className="text-lg font-medium text-gray-700">
                        Memuat pesanan...
                      </p>
                    </div>
                  ) : filteredOrders.length > 0 ? (
                    <div className="space-y-4">
                      {filteredOrders.map((order, index) => {
                        const tablePrefix = getTablePrefix(order.jenisPesanan);
                        const displayId = `${tablePrefix}${index + 1}`;
                        return (
                          <div
                            key={order.idPembayaran}
                            className={`bg-white border rounded-xl transition-all hover:shadow-md cursor-pointer ${
                              selectedOrder?.idPembayaran === order.idPembayaran
                                ? "border-blue-300 ring-2 ring-blue-100"
                                : "border-gray-200"
                            }`}
                            onClick={() => handlePayNow(order)}
                          >
                            <div className="flex items-center justify-between p-5">
                              <div className="flex items-center gap-4">
                                <div className="w-14 h-14 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center text-white font-semibold text-lg shadow-sm">
                                  {displayId}
                                </div>
                                <div>
                                  <div className="text-lg font-medium text-gray-800">
                                    {order.namaPelanggan}
                                  </div>
                                  <div className="flex items-center text-gray-500 mt-1 text-sm">
                                    <span className="font-medium">
                                      {order.idPesanan}
                                    </span>
                                    <span className="mx-2 text-gray-300">
                                      •
                                    </span>
                                    <span>{order.jenisPesanan}</span>
                                    {order.noMeja !== "-" && (
                                      <>
                                        <span className="mx-2 text-gray-300">
                                          •
                                        </span>
                                        <span>Meja {order.noMeja}</span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-4">
                                <div className="flex items-center flex-col gap-1 text-right">
                                  <span className="text-sm text-gray-500">
                                    DP: {formatRupiah(order.nominalBayar)}
                                  </span>
                                  <span className="text-sm font-semibold text-green-600">
                                    Sisa: {formatRupiah(order.sisaPembayaran)}
                                  </span>
                                </div>
                                <button
                                  className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg flex items-center gap-1 transition-colors font-medium text-sm shadow-sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handlePayNow(order);
                                  }}
                                >
                                  Lunasi <ArrowRight size={16} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                      <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                        <Search size={24} className="text-gray-400" />
                      </div>
                      <p className="text-lg font-medium text-gray-700">
                        Tidak ada pesanan yang ditemukan
                      </p>
                      <p className="text-center mt-1 text-gray-500">
                        Cobalah untuk menyesuaikan pencarian atau kriteria
                        filter Anda
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
            {/* Bagian kanan - Detail pelunasan */}
            <div className="w-1/3 h-[calc(100vh-64px)] bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100">
              {orderDetails ? (
                <div className="h-full flex flex-col">
                  {/* Scrollable Main Content */}
                  <div className="p-5 space-y-6 bg-gray-50 rounded-xl overflow-y-auto flex-1">
                    {/* Header */}
                    <div className="space-y-2 text-center border-b border-gray-200 pb-3">
                      <h2 className="text-xl font-semibold text-gray-800">
                        Pelunasan Pesanan
                      </h2>
                      <div className="inline-flex items-center gap-2 bg-amber-100 px-3 py-1 rounded-full text-sm text-amber-800">
                        <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse"></div>
                        Belum Lunas
                      </div>
                      <p className="text-sm text-gray-500">
                        ID Pesanan: {orderDetails.idPesanan}
                      </p>
                    </div>

                    {/* Order Info */}
                    <div className="bg-white p-4 rounded-xl border border-gray-200">
                      {renderOrderTypeSpecificInfo()}
                    </div>

                    {/* Order Items */}
                    <div className="bg-white p-4 rounded-xl border border-gray-200 mb-6">
                      <h3 className="text-gray-700 text-base mb-4 font-medium flex items-center gap-2">
                        <FaClipboardList size={16} className="text-blue-500" />
                        Detail Menu
                      </h3>

                      <div className="space-y-3 max-h-64 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                        {orderDetails.detailMenu.map((item, index) => (
                          <div
                            key={index}
                            className="rounded-lg p-4 bg-gray-50 border border-gray-200 shadow-sm"
                          >
                            {/* Nama Menu */}
                            <div className="mb-1 text-gray-800 font-medium">
                              {item.namaMenu}
                            </div>

                            {/* Qty dan Harga */}
                            <div className="flex justify-between items-center text-sm text-gray-500">
                              <div className="flex items-center gap-1">
                                <FaShoppingBasket
                                  size={14}
                                  className="text-gray-400"
                                />
                                Qty: {item.jumlahItemPesan}
                              </div>
                              <div className="text-blue-600 font-semibold">
                                {formatRupiah(item.hargaPermenu)}
                              </div>
                            </div>

                            {/* Catatan */}
                            <div className="text-gray-600 text-xs mt-2 italic bg-gray-50 rounded-md p-2 border-l-4 border-blue-200">
                              <span className="text-gray-500">Catatan:</span>{" "}
                              {item.catatanPesanan?.trim()
                                ? item.catatanPesanan
                                : "Tidak ada catatan"}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Payment Summary */}
                    <div className="bg-white rounded-xl p-5 border border-gray-200 space-y-3">
                      <div className="flex justify-between text-gray-600 text-sm">
                        <span>Total Pesanan</span>
                        <span>{formatRupiah(orderDetails.totalHarga)}</span>
                      </div>
                      <div className="flex justify-between text-gray-600 text-sm">
                        <span>DP yang sudah dibayar</span>
                        <span className="text-green-600">
                          {formatRupiah(orderDetails.nominalDP)}
                        </span>
                      </div>
                      <div className="h-px bg-gray-200"></div>
                      <div className="flex justify-between text-amber-600 text-base font-semibold">
                        <span>Sisa yang harus dilunasi</span>
                        <span>{formatRupiah(orderDetails.sisaPembayaran)}</span>
                      </div>
                    </div>
                  </div>
                  {/* Action Buttons */}
                  <div className="p-5 border-t border-gray-200 bg-white">
                    <div className="grid grid-cols-2 gap-4">
                      <button
                        className="w-full py-3 px-4 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
                        onClick={() => {
                          setSelectedOrder(null);
                          setOrderDetails(null);
                        }}
                      >
                        <FaTimes size={16} />
                        Batal
                      </button>

                      <button
                        onClick={handleOpenModal}
                        className="w-full py-3 px-4 bg-green-500 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2 hover:bg-green-600 transition-colors"
                      >
                        <FaMoneyBillWave size={16} />
                        Lunasi Sekarang
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-gray-500 p-6">
                  <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-5 shadow-inner">
                    <FaMoneyBillWave size={40} className="text-green-400" />
                  </div>
                  <p className="text-xl font-bold text-gray-700 mb-2 text-center">
                    Belum ada pesanan dipilih
                  </p>
                  <p className="text-center text-gray-500">
                    Pilih salah satu pesanan dari daftar untuk melakukan
                    pelunasan
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Pelunasan */}
      {openModal && orderDetails && (
        <ModalPelunasan
          isOpen={openModal}
          onClose={() => setOpenModal(false)}
          orderDetails={orderDetails}
          onSubmit={handleSubmitPelunasan}
        />
      )}

      {/* Modal Pelunasan Berhasil */}
      {showSuccessModal && orderDetails && (
        <>
          {console.log("DETAILS DI MODAL BERHASIL:", orderDetails)}
          <ModalPelunasanBerhasil
            isOpen={showSuccessModal}
            onClose={() => setShowSuccessModal(false)}
            onLihatStruk={() => setShowReceiptModal(true)}
            orderDetails={orderDetails}
            kembalian={{ kembalian: kembalianValue }}
          />
        </>
      )}

      {showReceiptModal && orderDetails && (
        <ModalStrukPelunasan
          isOpen={showReceiptModal}
          onClose={() => {
            setShowReceiptModal(false);
            setSelectedOrder(null);
            setOrderDetails(null);
          }}
          idPesanan={orderDetails.idPesanan}
          kembalian={kembalianValue}
          onPrintComplete={() => {
            // Hapus kembalian dari localStorage setelah print
            removeKembalianFromStorage(orderDetails.idPesanan);
          }}
        />
      )}
    </div>
  );
}
