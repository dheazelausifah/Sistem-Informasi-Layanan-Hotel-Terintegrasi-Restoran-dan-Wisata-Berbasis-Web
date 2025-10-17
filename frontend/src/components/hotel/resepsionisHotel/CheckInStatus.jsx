import React, { useState, useEffect } from "react";
import {
  FaSearch,
  FaUserCheck,
  FaEdit,
  FaMoneyCheckAlt,
  FaCalendarAlt,
  FaFilter,
  FaChevronLeft,
  FaEye,
  FaTimes,
  FaSave,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import SidebarResepsionis from "./SidebarResepsionis";
import Header from "./HeaderResepsionis";
import EditCheckInModal from "./EditCheckInModal"; // Import modal yang sudah ada

const CheckInStatus = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterSource, setFilterSource] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [checkInData, setCheckInData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // Fetch check-in data from API
  useEffect(() => {
    fetchCheckInData();
  }, []);

  const fetchCheckInData = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/status/checkin`
      );
      console.log("Check-in data retrieved:", response.data);
      setCheckInData(response.data);
      setError(null);
    } catch (err) {
      console.error("Error fetching check-in data:", err);
      setError("Gagal memuat data check-in. Silakan coba lagi nanti.");

      // For development: use dummy data when API fails
      if (process.env.NODE_ENV === "development") {
        console.log("Using dummy data for development");
        setCheckInData([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const filteredData = checkInData.filter((booking) => {
    const matchesSearch =
      booking.Nama?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.No_Kmr?.toString().includes(searchTerm) ||
      booking.IDPesanan?.toString().includes(searchTerm.toLowerCase());

    const matchesSource =
      filterSource === "all" || booking.SumberBooking === filterSource;

    return matchesSearch && matchesSource;
  });

  const renderSourceBadge = (source) => {
    return <span className="text-black text-xs">{source}</span>;
  };

  const renderPaymentStatus = (status) => {
    const config = {
      Lunas: {
        textColor: "text-green-500",
      },
      "Belum Lunas": {
        textColor: "text-red-500",
      },
    }[status];

    return (
      <span className={`${config?.textColor || ""} text-xs font-medium`}>
        {status}
      </span>
    );
  };

  const openDetailModal = (booking) => {
    setSelectedBooking(booking);
    setShowModal(true);
  };

  const closeDetailModal = () => {
    setShowModal(false);
    setSelectedBooking(null);
  };

  const openEditModal = (booking) => {
    setSelectedBooking(booking);
    setShowEditModal(true);
  };

  const closeEditModal = () => {
    setShowEditModal(false);
    setSelectedBooking(null);
  };

  const handleUpdateSuccess = () => {
    // Refresh data setelah update berhasil
    fetchCheckInData();
  };

  const handlePaymentRequired = (idPesanan) => {
    // Navigate ke halaman pembayaran
    navigate("/bayar-pesanan", {
      state: {
        idPesanan: idPesanan,
      },
    });
  };

  // Data for status cards
  const statusCards = [
    {
      label: "Total Check-in",
      value: filteredData.length,
      color: "bg-[#2F6EA4]",
    },
    {
      label: "Lunas",
      value: filteredData.filter((b) => b.StatusBayar === "Lunas").length,
      color: "bg-[#019450]",
    },
    {
      label: "Belum Lunas",
      value: filteredData.filter((b) => b.StatusBayar === "Belum Lunas").length,
      color: "bg-[#C93636]",
    },
  ];

  // Handle payment button click
  const handlePayment = async (bookingId) => {
    try {
      navigate("/bayar-pesanan", {
        state: {
          idPesanan: bookingId,
        },
      });
    } catch (error) {
      console.error("Error processing payment:", error);
      alert("Gagal memproses pembayaran. Silakan coba lagi.");
    }
  };

  return (
    <div className="flex h-screen bg-gray-100 text-sm">
      <SidebarResepsionis />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto mt-0 px-4 pb-10 space-y-6">
          {/* Page header with stats */}
          <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-6 mt-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">
                Status Check-in Tamu
              </h1>
              <p className="text-gray-500">Data Pemesanan check-in</p>
            </div>
            <div className="flex gap-3">
              {statusCards.map((card, idx) => (
                <div
                  key={idx}
                  className="bg-white p-3 rounded-lg shadow-sm flex flex-col items-center justify-center min-w-[90px]"
                >
                  <div
                    className={`${card.color} w-8 h-8 rounded-full flex items-center justify-center text-white mb-1`}
                  >
                    {card.value}
                  </div>
                  <span className="text-xs text-gray-500 font-medium">
                    {card.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Main content */}
          <div className="bg-white shadow-md rounded-xl overflow-hidden border border-gray-100">
            <div className="p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-100">
              <div className="flex items-center gap-2 text-blue-600 font-medium">
                <div className="bg-blue-100 p-2 rounded-lg">
                  <FaUserCheck className="text-blue-600" />
                </div>
                <span>Daftar Tamu Check-in</span>
              </div>
              <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
                <div className="relative flex-grow">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FaSearch className="text-gray-400" />
                  </div>
                  <input
                    type="text"
                    placeholder="Cari"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="border border-gray-200 rounded-lg pl-10 pr-4 py-2 text-xs w-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FaFilter className="text-gray-400" />
                  </div>
                  <select
                    value={filterSource}
                    onChange={(e) => setFilterSource(e.target.value)}
                    className="border border-gray-200 rounded-lg pl-10 pr-4 py-2 text-xs appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                  >
                    <option value="all">Filter</option>
                    <option value="Resepsionis">Resepsionis</option>
                    <option value="Website">Website</option>
                    <option value="Agoda">Agoda</option>
                    <option value="Traveloka">Traveloka</option>
                    <option value="OYO">OYO</option>
                    <option value="Loket Wisata">Loket Wisata</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              {loading ? (
                <div className="p-4 text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
                  <p>Loading data...</p>
                </div>
              ) : error ? (
                <div className="p-4 text-center text-red-500">
                  <p>{error}</p>
                  <button
                    onClick={fetchCheckInData}
                    className="mt-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm"
                  >
                    Coba Lagi
                  </button>
                </div>
              ) : (
                <table className="w-full text-xs border-collapse">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="py-3 px-4 text-left font-bold text-xs">
                        IDPesanan
                      </th>
                      <th className="py-3 px-4 text-left font-bold text-xs">
                        Nama
                      </th>
                      <th className="py-3 px-4 text-left font-bold text-xs">
                        TypeKamar
                      </th>
                      <th className="py-3 px-4 text-left font-bold text-xs">
                        No.Kmr
                      </th>
                      <th className="py-3 px-4 text-left font-bold text-xs">
                        TglCheck-in
                      </th>
                      <th className="py-3 px-4 text-left font-bold text-xs">
                        TglCheck-out
                      </th>
                      <th className="py-3 px-4 text-left font-bold text-xs">
                        Subtotal
                      </th>
                      <th className="py-3 px-4 text-left font-bold text-xs">
                        SumberBooking
                      </th>
                      <th className="py-3 px-4 text-left font-bold text-xs">
                        StatusBayar
                      </th>
                      <th className="py-3 px-4 text-left font-bold text-xs">
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs">
                    {filteredData.length === 0 ? (
                      <tr>
                        <td
                          colSpan="10"
                          className="py-8 text-center text-gray-500"
                        >
                          <div className="flex flex-col items-center">
                            <FaUserCheck className="text-4xl text-gray-300 mb-2" />
                            <p>Tidak ada data check-in yang tersedia</p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filteredData.map((booking, index) => (
                        <tr
                          key={booking.IDPesanan || index}
                          className="hover:bg-blue-50 border-b border-gray-100"
                        >
                          <td className="py-3 px-4">
                            <span className="text-blue-600 font-medium">
                              {booking.IDPesanan}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-medium">
                            {booking.Nama}
                          </td>
                          <td className="py-3 px-4">
                            <span className="text-blue-600 hover:underline cursor-pointer">
                              {booking.TypeKamar}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-medium">
                            {booking.No_Kmr}
                          </td>
                          <td className="py-3 px-4 text-gray-600">
                            {booking.TglCheck_in}
                          </td>
                          <td className="py-3 px-4 text-gray-600">
                            {booking.TglCheck_out}
                          </td>
                          <td className="py-3 px-4 font-medium">
                            {booking.Subtotal}
                          </td>
                          <td className="py-3 px-4">
                            {renderSourceBadge(booking.SumberBooking)}
                          </td>
                          <td className="py-3 px-4">
                            {renderPaymentStatus(booking.StatusBayar)}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex space-x-1">
                              <button
                                onClick={() => openDetailModal(booking)}
                                className="bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded text-xs flex items-center gap-1 transition-colors"
                                title="Lihat Detail"
                              >
                                <FaEye className="h-3 w-3" />
                                Detail
                              </button>
                              <button
                                onClick={() => openEditModal(booking)}
                                className="bg-amber-500 hover:bg-amber-600 text-white px-2 py-1 rounded text-xs flex items-center gap-1 transition-colors"
                                title="Edit Check-in"
                              >
                                <FaEdit className="h-3 w-3" />
                                Edit
                              </button>
                              <button
                                onClick={() =>
                                  booking.StatusBayar !== "Lunas" &&
                                  handlePayment(booking.IDPesanan)
                                }
                                className={`px-2 py-1 rounded text-xs flex items-center gap-1 transition-colors ${
                                  booking.StatusBayar === "Lunas"
                                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                                    : "bg-green-600 hover:bg-green-700 text-white cursor-pointer"
                                }`}
                                disabled={booking.StatusBayar === "Lunas"}
                                title={
                                  booking.StatusBayar === "Lunas"
                                    ? "Pembayaran Sudah Lunas"
                                    : "Proses Pembayaran"
                                }
                              >
                                <FaMoneyCheckAlt className="h-3 w-3" />
                                Bayar
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}
            </div>

            <div className="p-4 flex justify-between items-center border-t border-gray-100 bg-gray-50">
              <span className="text-xs text-gray-600">
                Menampilkan {filteredData.length} dari {checkInData.length} data
                check-in
              </span>
            </div>
          </div>
        </main>

        {/* Detail Modal */}
        {showModal && selectedBooking && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="p-4 border-b border-gray-200 flex justify-between items-center sticky top-0 bg-white">
                <div>
                  <h2 className="text-lg font-semibold">Detail Pesanan</h2>
                  <p className="text-sm text-gray-500">
                    ID: {selectedBooking.IDPesanan}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right text-xs text-gray-500">
                    {new Date().toLocaleDateString("id-ID")}
                  </div>
                  <button
                    onClick={closeDetailModal}
                    className="text-gray-500 hover:text-gray-700 text-xl"
                  >
                    <FaTimes />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div>
                  <h3 className="font-semibold mb-3 text-blue-600">
                    Informasi Pelanggan
                  </h3>
                  <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                    <p>
                      <span className="font-medium">Nama:</span>{" "}
                      {selectedBooking.Nama}
                    </p>
                    <p>
                      <span className="font-medium">Email:</span>{" "}
                      {selectedBooking.email || "guest@example.com"}
                    </p>
                    <p>
                      <span className="font-medium">Telepon:</span>{" "}
                      {selectedBooking.phone || "081234567890"}
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold mb-3 text-blue-600">
                    Rincian Pesanan
                  </h3>
                  <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                    <p>
                      <span className="font-medium">ID Pesanan:</span>{" "}
                      {selectedBooking.IDPesanan}
                    </p>
                    <p>
                      <span className="font-medium">Jenis ID:</span>{" "}
                      {selectedBooking.jenisId || "KTP"}
                    </p>
                    <p>
                      <span className="font-medium">Tipe Kamar:</span>{" "}
                      {selectedBooking.TypeKamar}
                    </p>
                    <p>
                      <span className="font-medium">Nomor Kamar:</span>{" "}
                      {selectedBooking.No_Kmr}
                    </p>
                    <p>
                      <span className="font-medium">Check-in:</span>{" "}
                      {selectedBooking.TglCheck_in}
                    </p>
                    <p>
                      <span className="font-medium">Check-out:</span>{" "}
                      {selectedBooking.TglCheck_out}
                    </p>
                    <p>
                      <span className="font-medium">Jumlah Tamu:</span>{" "}
                      {selectedBooking.guests || 1}
                    </p>
                    <p>
                      <span className="font-medium">Jumlah Kamar:</span>{" "}
                      {selectedBooking.roomCount || 1}
                    </p>
                    <p>
                      <span className="font-medium">Asal Booking:</span>{" "}
                      {selectedBooking.SumberBooking}
                    </p>
                    <p>
                      <span className="font-medium">Status Pembayaran:</span>
                      <span
                        className={
                          selectedBooking.StatusBayar === "Lunas"
                            ? "text-green-600"
                            : "text-red-600"
                        }
                      >
                        {" "}
                        {selectedBooking.StatusBayar}
                      </span>
                    </p>
                    <p>
                      <span className="font-medium">Total Bayar:</span>{" "}
                      {selectedBooking.Subtotal}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-gray-50 rounded-b-lg flex justify-end gap-3">
                <button
                  onClick={closeDetailModal}
                  className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm transition-colors"
                >
                  Tutup
                </button>
                <button
                  onClick={() => {
                    closeDetailModal();
                    openEditModal(selectedBooking);
                  }}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm transition-colors"
                >
                  Edit Data
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit Modal menggunakan komponen EditCheckInModal */}
        <EditCheckInModal
          showModal={showEditModal}
          closeModal={closeEditModal}
          booking={selectedBooking}
          onUpdateSuccess={handleUpdateSuccess}
          onPaymentRequired={handlePaymentRequired}
        />
      </div>
    </div>
  );
};

export default CheckInStatus;
