import React, { useState, useEffect } from "react";
import {
  FaSearch,
  FaBook,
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

const BookingStatus = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterSource, setFilterSource] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [editedBooking, setEditedBooking] = useState(null);
  const [bookingData, setBookingData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [roomTypes, setRoomTypes] = useState([]);
  const navigate = useNavigate();

  // Date filter states
  const [dateFilterType, setDateFilterType] = useState("all"); // 'all', 'today', 'tomorrow', 'range'
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [showDateFilter, setShowDateFilter] = useState(false);

  // Get today and tomorrow dates in YYYY-MM-DD format
  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  };

  const getTomorrowDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split("T")[0];
  };

  // Format dates to display in a more readable format
  const formatDateForDisplay = (dateString) => {
    if (!dateString) return "";
    // Convert YYYY-MM-DD to DD/MM/YYYY for display
    const parts = dateString.split("-");
    if (parts.length !== 3) return dateString;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  };

  // Format DD/MM/YYYY to YYYY-MM-DD for comparison
  const formatDateForComparison = (dateString) => {
    if (!dateString) return "";
    const parts = dateString.split("/");
    if (parts.length !== 3) return "";
    return `${parts[2]}-${parts[1]}-${parts[0]}`; // Convert DD/MM/YYYY to YYYY-MM-DD
  };

  // Initialize date filters
  useEffect(() => {
    setStartDate(getTodayDate());
    setEndDate(getTomorrowDate());
  }, []);

  // Fetch booking data from API
  useEffect(() => {
    const fetchBookingData = async () => {
      try {
        setLoading(true);
        const response = await axios.get(
          `${process.env.REACT_APP_API_URL}/status/booking`
        );
        console.log("Booking data retrieved:", response.data);
        setBookingData(response.data);
        setError(null);
      } catch (err) {
        console.error("Error fetching booking data:", err);
        setError("Gagal memuat data booking. Silakan coba lagi nanti.");

        // For development: use dummy data when API fails
        if (process.env.NODE_ENV === "development") {
          console.log("Using dummy data for development");
          setBookingData([
            /* dummy data */
          ]);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchBookingData();
  }, []);

  // Fetch room types from API
  useEffect(() => {
    const fetchRoomTypes = async () => {
      try {
        const response = await axios.get(
          `${process.env.REACT_APP_API_URL}/alltypekamar`
        );
        const types = response.data.map((type) => type.namaTypeKamar);
        setRoomTypes(types);
      } catch (err) {
        console.error("Error fetching room types:", err);
        // Fallback to default room types
        setRoomTypes(["TK001", "TK002", "TK003"]);
      }
    };

    fetchRoomTypes();
  }, []);

  const filteredData = bookingData.filter((booking) => {
    // Search term filter
    const matchesSearch =
      booking.Nama?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.idBooking?.toString().includes(searchTerm) ||
      booking.namaTypeKamar?.toLowerCase().includes(searchTerm.toLowerCase());

    // Source filter
    const matchesSource =
      filterSource === "all" || booking.AsalBooking === filterSource;

    // Date filter
    let matchesDate = true;
    if (dateFilterType !== "all" && booking.tanggalCheckin) {
      const checkinDate = formatDateForComparison(booking.tanggalCheckin);

      if (dateFilterType === "today") {
        matchesDate = checkinDate === getTodayDate();
      } else if (dateFilterType === "tomorrow") {
        matchesDate = checkinDate === getTomorrowDate();
      } else if (dateFilterType === "range" && startDate && endDate) {
        matchesDate = checkinDate >= startDate && checkinDate <= endDate;
      }
    }

    return matchesSearch && matchesSource && matchesDate;
  });

  const renderSourceBadge = (source) => {
    // Use black text only without background colors
    return <span className="text-black text-xs">{source}</span>;
  };

  const renderPaymentStatus = (status) => {
    // Apply color to the text only, not the background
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
    // Format date for the date input (YYYY-MM-DD)
    const formatDateForInput = (dateString) => {
      if (!dateString) return "";
      const parts = dateString.split("/");
      if (parts.length !== 3) return "";
      return `${parts[2]}-${parts[1]}-${parts[0]}`; // Convert DD/MM/YYYY to YYYY-MM-DD
    };

    setEditedBooking({
      ...booking,
      tanggalCheckin: formatDateForInput(booking.tanggalCheckin),
      tanggalCheckout: formatDateForInput(booking.tanggalCheckout),
      JumlahPesanKamar: booking.JumlahPesanKamar || 1,
      guests: booking.guests || 1,
      nomorTelepon: booking.nomorTelepon || booking.phone || "",
    });
    setShowEditModal(true);
  };

  const closeEditModal = () => {
    setShowEditModal(false);
    setEditedBooking(null);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditedBooking((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);

      const updateData = {
        namaTypeKamar: editedBooking.namaTypeKamar,
        tanggalCheckout: editedBooking.tanggalCheckout,
        JumlahPesanKamar: parseInt(editedBooking.JumlahPesanKamar) || 1,
        guests: parseInt(editedBooking.guests) || 1,
        nomorTelepon: editedBooking.nomorTelepon,
      };

      console.log("Sending update data to API:", updateData);

      const response = await axios.put(
        `https://server.sistemugul.my.id/Update/status/booking/${editedBooking.idBooking}`,
        updateData
      );

      console.log("API response:", response.data);

      // Refresh the booking data to get the latest updates
      const refreshResponse = await axios.get(
        "https://server.sistemugul.my.id/status/booking"
      );
      setBookingData(refreshResponse.data);

      closeEditModal();
      alert("Data booking berhasil diperbarui!");
    } catch (error) {
      console.error("Error updating booking data:", error);

      if (error.response) {
        console.error("Error response:", error.response);
        console.error("Error data:", error.response.data);
        console.error("Error status:", error.response.status);
      }

      alert(
        `Gagal memperbarui data booking: ${
          error.response?.data?.msg || error.message
        }`
      );
    } finally {
      setLoading(false);
    }
  };

  // Data for status cards
  const statusCards = [
    {
      label: "Total Booking",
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

  // Handle payment button click - FIXED
  const handlePayment = async (bookingId) => {
    try {
      console.log("Navigating to payment page with bookingId:", bookingId);
      // Navigate to payment page with the correct parameter name
      navigate("/bayar-pesanan", {
        state: {
          bookingId: bookingId, // Using the correct parameter name expected by BayarPesananHotel
        },
      });
    } catch (error) {
      console.error("Error processing payment:", error);
      alert("Gagal memproses pembayaran. Silakan coba lagi.");
    }
  };

  // Handle OTA booking input
  const handleOTABooking = () => {
    navigate("/input-pesanan-ota");
  };

  // Handle booking validation
  const handleBookingValidation = () => {
    navigate("/resepsionis/hotel/booking-validasi");
  };

  // Toggle date filter menu
  const toggleDateFilter = () => {
    setShowDateFilter(!showDateFilter);
  };

  // Apply date filter type
  const applyDateFilter = (type) => {
    setDateFilterType(type);
    if (type !== "range") {
      setShowDateFilter(false);
    }
  };

  // Apply custom date range filter
  const applyCustomDateRange = () => {
    if (startDate && endDate) {
      if (new Date(startDate) > new Date(endDate)) {
        alert("Tanggal awal tidak boleh lebih besar dari tanggal akhir");
        return;
      }
      setDateFilterType("range");
      setShowDateFilter(false);
    } else {
      alert("Silakan pilih rentang tanggal yang valid");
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
                Status Booking Tamu
              </h1>
              <p className="text-gray-500">Data Pemesanan booking</p>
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

          {/* Action buttons */}
          <div className="flex flex-wrap gap-3 mb-4">
            <button
              onClick={handleOTABooking}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-xs font-medium transition-colors"
            >
              Input Pesanan Dari OTA
            </button>
            <button
              onClick={handleBookingValidation}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-xs font-medium transition-colors"
            >
              Booking Validation
            </button>
          </div>

          {/* Main content */}
          <div className="bg-white shadow-md rounded-xl overflow-hidden border border-gray-100">
            <div className="p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-100">
              <div className="flex items-center gap-2 text-blue-600 font-medium">
                <div className="bg-blue-100 p-2 rounded-lg">
                  <FaBook className="text-blue-600" />
                </div>
                <span>Daftar Booking Tamu</span>
              </div>
              <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
                {/* Search input */}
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

                {/* Date Filter Button */}
                <div className="relative">
                  <button
                    onClick={toggleDateFilter}
                    className="border border-gray-200 rounded-lg px-4 py-2 text-xs flex items-center gap-2 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <FaCalendarAlt className="text-gray-400" />
                    {dateFilterType === "all" && "Semua Tanggal"}
                    {dateFilterType === "today" && "Check-in Hari Ini"}
                    {dateFilterType === "tomorrow" && "Check-in Besok"}
                    {dateFilterType === "range" &&
                      `${formatDateForDisplay(
                        startDate
                      )} - ${formatDateForDisplay(endDate)}`}
                  </button>

                  {/* Date Filter Dropdown */}
                  {showDateFilter && (
                    <div className="absolute mt-1 right-0 bg-white rounded-lg shadow-lg z-10 border border-gray-100 w-64">
                      <div className="p-2">
                        <div className="text-xs font-medium text-gray-700 mb-2 pb-2 border-b border-gray-100">
                          Filter Tanggal Check-in
                        </div>
                        <div className="space-y-2">
                          <button
                            onClick={() => applyDateFilter("all")}
                            className={`w-full text-left px-3 py-2 rounded-md text-xs ${
                              dateFilterType === "all"
                                ? "bg-blue-50 text-blue-600"
                                : "hover:bg-gray-50"
                            }`}
                          >
                            Semua Tanggal
                          </button>
                          <button
                            onClick={() => applyDateFilter("today")}
                            className={`w-full text-left px-3 py-2 rounded-md text-xs ${
                              dateFilterType === "today"
                                ? "bg-blue-50 text-blue-600"
                                : "hover:bg-gray-50"
                            }`}
                          >
                            Check-in Hari Ini
                          </button>
                          <button
                            onClick={() => applyDateFilter("tomorrow")}
                            className={`w-full text-left px-3 py-2 rounded-md text-xs ${
                              dateFilterType === "tomorrow"
                                ? "bg-blue-50 text-blue-600"
                                : "hover:bg-gray-50"
                            }`}
                          >
                            Check-in Besok
                          </button>
                          <button
                            onClick={() => applyDateFilter("range")}
                            className={`w-full text-left px-3 py-2 rounded-md text-xs ${
                              dateFilterType === "range"
                                ? "bg-blue-50 text-blue-600"
                                : "hover:bg-gray-50"
                            }`}
                          >
                            Rentang Tanggal Kustom
                          </button>

                          {/* Custom date range inputs - Always visible for better UX */}
                          <div className="pt-2 pb-1 px-3 space-y-2 border-t border-gray-100 mt-2">
                            <div>
                              <label className="block text-xs text-gray-600 mb-1">
                                Dari Tanggal
                              </label>
                              <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="w-full border border-gray-200 rounded-md px-2 py-1 text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-xs text-gray-600 mb-1">
                                Sampai Tanggal
                              </label>
                              <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="w-full border border-gray-200 rounded-md px-2 py-1 text-xs"
                              />
                            </div>
                            <button
                              onClick={applyCustomDateRange}
                              className="w-full mt-2 bg-blue-500 hover:bg-blue-600 text-white py-1 px-3 rounded-md text-xs"
                            >
                              Terapkan Rentang Tanggal
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Source Filter */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FaFilter className="text-gray-400" />
                  </div>
                  <select
                    value={filterSource}
                    onChange={(e) => setFilterSource(e.target.value)}
                    className="border border-gray-200 rounded-lg pl-10 pr-4 py-2 text-xs appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                  >
                    <option value="all">Filter Asal Booking</option>
                    <option value="Resepsionis">Resepsionis</option>
                    <option value="Website">Web</option>
                    <option value="Agoda">Agoda</option>
                    <option value="Traveloka">Traveloka</option>
                    <option value="OYO">OYO</option>
                    <option value="Loket Wisata">Loket Wisata</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Filter indicator chips */}
            {(dateFilterType !== "all" || filterSource !== "all") && (
              <div className="p-2 bg-gray-50 flex flex-wrap gap-2">
                {dateFilterType !== "all" && (
                  <div className="bg-blue-50 text-blue-600 text-xs px-2 py-1 rounded-md flex items-center gap-1">
                    <FaCalendarAlt className="w-3 h-3" />
                    {dateFilterType === "today" && "Check-in Hari Ini"}
                    {dateFilterType === "tomorrow" && "Check-in Besok"}
                    {dateFilterType === "range" &&
                      `${formatDateForDisplay(
                        startDate
                      )} - ${formatDateForDisplay(endDate)}`}
                    <button
                      onClick={() => setDateFilterType("all")}
                      className="ml-1 hover:text-blue-800"
                    >
                      <FaTimes className="w-3 h-3" />
                    </button>
                  </div>
                )}

                {filterSource !== "all" && (
                  <div className="bg-blue-50 text-blue-600 text-xs px-2 py-1 rounded-md flex items-center gap-1">
                    <FaFilter className="w-3 h-3" />
                    {filterSource}
                    <button
                      onClick={() => setFilterSource("all")}
                      className="ml-1 hover:text-blue-800"
                    >
                      <FaTimes className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            )}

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
                        idBooking
                      </th>
                      <th className="py-1 px-2 text-center font-bold text-xs">
                        Nama
                      </th>
                      <th className="py-1 px-2 text-center font-bold text-xs">
                        namaTypeKamar
                      </th>
                      <th className="py-1 px-2 text-center font-bold text-xs">
                        JumlahPesanKamar
                      </th>
                      <th className="py-1 px-2 text-center font-bold text-xs">
                        tanggalCheckin
                      </th>
                      <th className="py-1 px-2 text-center font-bold text-xs">
                        tanggalCheckout
                      </th>
                      <th className="py-1 px-2 text-center font-bold text-xs">
                        Subtotal
                      </th>
                      <th className="py-1 px-2 text-center font-bold text-xs">
                        AsalBooking
                      </th>
                      <th className="py-1 px-2 text-center font-bold text-xs">
                        StatusBayar
                      </th>
                      <th className="py-1 px-2 text-center font-bold text-xs">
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
                          Tidak ada data booking yang tersedia
                        </td>
                      </tr>
                    ) : (
                      filteredData.map((booking, index) => (
                        <React.Fragment key={booking.idBooking || index}>
                          <tr className="hover:bg-blue-50 border-b border-gray-100">
                            <td className="py-1 px-2">
                              <span className="text-blue-600 font-medium">
                                {booking.idBooking}
                              </span>
                            </td>
                            <td className="py-1 px-2 font-medium text-center">
                              {booking.Nama}
                            </td>
                            <td className="py-1 px-2 text-center">
                              <span className="text-blue-600 hover:underline cursor-pointer">
                                {booking.namaTypeKamar}
                              </span>
                            </td>
                            <td className="p-2 font-medium text-center">
                              {booking.JumlahPesanKamar}
                            </td>
                            <td className="p-2 text-gray-600 text-center">
                              {booking.tanggalCheckin}
                            </td>
                            <td className="p-2 text-gray-600 text-center">
                              {booking.tanggalCheckout}
                            </td>
                            <td className="p-2 font-medium text-center">
                              {booking.Subtotal}
                            </td>
                            <td className="p-2 text-center">
                              {renderSourceBadge(booking.AsalBooking)}
                            </td>
                            <td className="p-2 text-center">
                              {renderPaymentStatus(booking.StatusBayar)}
                            </td>
                            <td className="p-2 text-center">
                              <div className="flex space-x-1">
                                <button
                                  onClick={() => openDetailModal(booking)}
                                  className="bg-blue-600 text-white px-2 py-0.5 rounded text-xs flex items-center gap-1"
                                >
                                  <FaEye className="h-3 w-3" />
                                  Detail
                                </button>
                                <button
                                  onClick={() => openEditModal(booking)}
                                  className="bg-amber-500 text-white px-2 py-0.5 rounded text-xs flex items-center gap-1"
                                >
                                  <FaEdit className="h-3 w-3" />
                                  Edit
                                </button>
                                <button
                                  onClick={() =>
                                    booking.StatusBayar !== "Lunas" &&
                                    handlePayment(booking.idBooking)
                                  }
                                  className={`px-2 py-0.5 rounded text-xs flex items-center gap-1 ${
                                    booking.StatusBayar === "Lunas"
                                      ? "bg-gray-200 text-gray-500"
                                      : "bg-green-600 text-white"
                                  }`}
                                  disabled={booking.StatusBayar === "Lunas"}
                                >
                                  <FaMoneyCheckAlt className="h-3 w-3" />
                                  Bayar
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
                Menampilkan {filteredData.length} data booking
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
                    <span className="font-medium">ID Booking:</span>{" "}
                    {selectedBooking.idBooking}
                  </p>
                  <p>
                    <span className="font-medium">Tipe Kamar:</span>{" "}
                    {selectedBooking.namaTypeKamar}
                  </p>
                  <p>
                    <span className="font-medium">Check-in:</span>{" "}
                    {selectedBooking.tanggalCheckin}
                  </p>
                  <p>
                    <span className="font-medium">Check-out:</span>{" "}
                    {selectedBooking.tanggalCheckout}
                  </p>
                  <p>
                    <span className="font-medium">Jumlah Tamu:</span>{" "}
                    {selectedBooking.guests || 1}
                  </p>
                  <p>
                    <span className="font-medium">Jumlah Kamar:</span>{" "}
                    {selectedBooking.JumlahPesanKamar || 1}
                  </p>
                  <p>
                    <span className="font-medium">Asal Booking:</span>{" "}
                    {selectedBooking.AsalBooking}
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

        {/* Edit Modal */}
        {showEditModal && editedBooking && (
          <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg w-full max-w-xl mx-4">
              <div className="p-4 border-b border-gray-200 flex justify-between items-center">
                <h2 className="text-lg font-semibold">Edit Booking</h2>
                <button
                  onClick={closeEditModal}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <FaTimes />
                </button>
              </div>

              <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Room Type */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tipe Kamar
                    </label>
                    <select
                      name="namaTypeKamar"
                      value={editedBooking.namaTypeKamar}
                      onChange={handleEditChange}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      {roomTypes.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Number of Rooms */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Jumlah Kamar
                    </label>
                    <input
                      type="number"
                      name="JumlahPesanKamar"
                      value={editedBooking.JumlahPesanKamar}
                      onChange={handleEditChange}
                      min="1"
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>

                  {/* Number of Guests */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Jumlah Tamu
                    </label>
                    <input
                      type="number"
                      name="guests"
                      value={editedBooking.guests}
                      onChange={handleEditChange}
                      min="1"
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nomor Telepon
                    </label>
                    <input
                      type="text"
                      name="nomorTelepon"
                      value={editedBooking.nomorTelepon || ""}
                      onChange={handleEditChange}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                      placeholder="Masukkan nomor telepon"
                    />
                  </div>

                  {/* Check-in Date (readonly) */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tanggal Check-in
                    </label>
                    <input
                      type="date"
                      name="tanggalCheckin"
                      value={editedBooking.tanggalCheckin}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm bg-gray-100 cursor-not-allowed"
                      readOnly
                    />
                  </div>

                  {/* Check-out Date */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tanggal Check-out
                    </label>
                    <input
                      type="date"
                      name="tanggalCheckout"
                      value={editedBooking.tanggalCheckout}
                      onChange={handleEditChange}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                </div>

                <div className="pt-4 flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={closeEditModal}
                    className="bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded-lg text-sm"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2"
                    disabled={loading}
                  >
                    {loading ? (
                      "Menyimpan..."
                    ) : (
                      <>
                        <FaSave className="h-3 w-3" /> Simpan
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingStatus;
