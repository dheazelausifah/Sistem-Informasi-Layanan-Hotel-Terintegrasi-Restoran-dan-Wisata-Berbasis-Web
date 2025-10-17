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
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import SidebarResepsionis from "./SidebarResepsionis";
import Header from "./HeaderResepsionis";

const CheckOutStatus = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterSource, setFilterSource] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [checkOutData, setCheckOutData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportType, setReportType] = useState("harian");
  const [reportDate, setReportDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [reportMonth, setReportMonth] = useState(
    new Date().toISOString().slice(0, 7)
  );
  const [reportYear, setReportYear] = useState(
    new Date().getFullYear().toString()
  );

  // Fetch check-out data from API
  useEffect(() => {
    const fetchCheckOutData = async () => {
      try {
        setLoading(true);
        // Menggunakan URL lengkap dengan host dan port
        const response = await axios.get(
          `${process.env.REACT_APP_API_URL}/status/checkout`
        );
        console.log("Check-out data retrieved:", response.data);
        setCheckOutData(response.data);
        setError(null);
      } catch (err) {
        console.error("Error fetching check-out data:", err);
        setError("Gagal memuat data check-out. Silakan coba lagi nanti.");

        // For development: use dummy data when API fails
        if (process.env.NODE_ENV === "development") {
          console.log("Using dummy data for development");
          setCheckOutData([
            /* dummy data */
          ]);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchCheckOutData();
  }, []);

  const filteredData = checkOutData.filter((booking) => {
    const matchesSearch =
      booking.Nama?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.No_Kmr?.toString().includes(searchTerm) ||
      booking.IDPesanan?.toString().includes(searchTerm.toLowerCase());

    const matchesSource =
      filterSource === "all" || booking.SumberBooking === filterSource;

    return matchesSearch && matchesSource;
  });

  const renderSourceBadge = (source) => {
    // Changed to use black text only without background colors
    return <span className="text-black text-xs">{source}</span>;
  };

  const renderPaymentStatus = (status) => {
    // Changed to only apply color to the text, not the background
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

  // Data for status cards
  const statusCards = [
    {
      label: "Total Check-out",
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
      // Implement payment functionality here
      alert(`Redirecting to payment for booking ID: ${bookingId}`);
      // Navigate to payment page or open payment modal
      // navigate(`/payment/${bookingId}`);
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
                Status Check-out Tamu
              </h1>
              <p className="text-gray-500">Data Pemesanan check-out</p>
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
                <span>Daftar Tamu Check-out</span>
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
                  <p>Loading data...</p>
                </div>
              ) : error ? (
                <div className="p-4 text-center text-red-500">
                  <p>{error}</p>
                </div>
              ) : (
                <table className="w-full text-xs border-collapse">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="py-1 px-2 text-left font-bold text-xs">
                        IDPesanan
                      </th>
                      <th className="py-1 px-2 text-left font-bold text-xs">
                        Nama
                      </th>
                      <th className="py-1 px-2 text-left font-bold text-xs">
                        TypeKamar
                      </th>
                      <th className="py-1 px-2 text-left font-bold text-xs">
                        No.Kmr
                      </th>
                      <th className="py-1 px-2 text-left font-bold text-xs">
                        TglCheck-in
                      </th>
                      <th className="py-1 px-2 text-left font-bold text-xs">
                        TglCheck-out
                      </th>
                      <th className="py-1 px-2 text-left font-bold text-xs">
                        Subtotal
                      </th>
                      <th className="py-1 px-2 text-left font-bold text-xs">
                        SumberBooking
                      </th>
                      <th className="py-1 px-2 text-left font-bold text-xs">
                        StatusBayar
                      </th>
                      <th className="py-1 px-2 text-left font-bold text-xs">
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs">
                    {filteredData.length === 0 ? (
                      <tr>
                        <td
                          colSpan="10"
                          className="py-4 text-center text-gray-500"
                        >
                          Tidak ada data check-out yang tersedia
                        </td>
                      </tr>
                    ) : (
                      filteredData.map((booking, index) => (
                        <React.Fragment key={booking.IDPesanan || index}>
                          <tr className="hover:bg-blue-50 border-b border-gray-100">
                            <td className="py-1 px-2">
                              <span className="text-blue-600 font-medium">
                                {booking.IDPesanan}
                              </span>
                            </td>
                            <td className="py-1 px-2 font-medium">
                              {booking.Nama}
                            </td>
                            <td className="py-1 px-2">
                              <span className="text-blue-600 hover:underline cursor-pointer">
                                {booking.TypeKamar}
                              </span>
                            </td>
                            <td className="p-2 font-medium">
                              {booking.No_Kmr}
                            </td>
                            <td className="p-2 text-gray-600">
                              {booking.TglCheck_in}
                            </td>
                            <td className="p-2 text-gray-600">
                              {booking.TglCheck_out}
                            </td>
                            <td className="p-2 font-medium">
                              {booking.Subtotal}
                            </td>
                            <td className="p-2">
                              {renderSourceBadge(booking.SumberBooking)}
                            </td>
                            <td className="p-2">
                              {renderPaymentStatus(booking.StatusBayar)}
                            </td>
                            <td className="p-2">
                              <div className="flex space-x-1">
                                <button
                                  onClick={() => openDetailModal(booking)}
                                  className="bg-blue-600 text-white px-2 py-0.5 rounded text-xs flex items-center gap-1"
                                >
                                  <FaEye className="h-3 w-3" />
                                  Detail
                                </button>
                              </div>
                            </td>
                          </tr>
                        </React.Fragment>
                      ))
                    )}
                  </tbody>
                </table>
              )}
            </div>

            <div className="p-4 flex justify-between items-center border-t border-gray-100 bg-gray-50">
              <span className="text-xs text-gray-600">
                Menampilkan {filteredData.length} data check-out
              </span>
            </div>
          </div>
        </main>

        {/* Detail Modal */}
        {showModal && selectedBooking && (
          <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg w-full max-w-xl mx-4">
              <div className="p-4 border-b border-gray-200 flex justify-between items-center">
                <h2 className="text-lg font-semibold">Detail Pesanan</h2>
                <div className="text-right text-xs text-gray-500">
                  Date: {new Date().toISOString().split("T")[0]}
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div>
                  <h3 className="font-semibold mb-2">Informasi Pelanggan</h3>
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

                <div>
                  <h3 className="font-semibold mb-2">Rincian Pesanan</h3>
                  <p>
                    <span className="font-medium">ID Pesanan:</span>{" "}
                    {selectedBooking.IDPesanan}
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
                    <span className="font-medium">Harga per Kamar:</span>{" "}
                    {selectedBooking.Subtotal}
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
                    <span className="font-medium">Status Pembayaran:</span>{" "}
                    {selectedBooking.StatusBayar}
                  </p>
                  <p>
                    <span className="font-medium">Total Bayar:</span>{" "}
                    {selectedBooking.Subtotal}
                  </p>
                </div>
              </div>

              <div className="p-4 bg-gray-50 rounded-b-lg flex justify-end">
                <button
                  onClick={closeDetailModal}
                  className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CheckOutStatus;
