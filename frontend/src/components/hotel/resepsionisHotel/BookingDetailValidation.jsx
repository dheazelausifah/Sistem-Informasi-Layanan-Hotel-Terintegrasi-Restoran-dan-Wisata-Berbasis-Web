import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import logoUgul from "../../../assets/img/logo_ugul.png";

// Import components directly
import AssignRooms from "./AssignRooms";
import PaymentForm from "./PaymentForm";
import ReceiptModal from "./ReceiptModal";

// Define a base API URL - hardcoded for local development
const API_BASE_URL = `${process.env.REACT_APP_API_URL}`;

const BookingDetailValidation = () => {
  const { idBooking } = useParams();
  const navigate = useNavigate();

  // State variables
  const [bookingDetails, setBookingDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("details");
  const [showAssignRooms, setShowAssignRooms] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [roomTypeIds, setRoomTypeIds] = useState([]);
  const [receiptData, setReceiptData] = useState(null);

  // Fetch booking details
  useEffect(() => {
    const fetchBookingDetails = async () => {
      try {
        setLoading(true);
        console.log(`Fetching booking details for ID: ${idBooking}`);

        const fullUrl = `${API_BASE_URL}/booking/details/${idBooking}`;
        console.log("Full API URL:", fullUrl);

        const response = await axios.get(fullUrl, {
          headers: {
            "Content-Type": "application/json",
          },
          withCredentials: false,
        });

        console.log("Received response:", response.data);

        if (response.data) {
          setBookingDetails(response.data);

          // Extract unique room type IDs for room allocation
          if (response.data && response.data.detailKamar) {
            const typeIds = response.data.detailKamar.map(
              (room) => room.idTypeKamar
            );
            setRoomTypeIds([...new Set(typeIds)]);
          } else {
            console.warn("detailKamar not found in response data");
          }
        } else {
          throw new Error("No data received from server");
        }

        setLoading(false);
      } catch (err) {
        console.error("Error fetching booking details:", err);

        if (err.response) {
          console.error("Error response:", {
            status: err.response.status,
            statusText: err.response.statusText,
            data: err.response.data,
          });
        } else if (err.request) {
          console.error("Error request (no response received):", err.request);
        }

        const errorMsg = err.response
          ? `${err.response.status}: ${
              err.response.data?.msg || "Server error"
            }`
          : err.message || "Failed to fetch booking details";
        setError(errorMsg);
        setLoading(false);
      }
    };

    if (idBooking) {
      fetchBookingDetails();
    } else {
      setError("No booking ID provided");
      setLoading(false);
    }
  }, [idBooking]);

  // Handle payment form submission - navigate to payment page
  const handlePaymentClick = () => {
    // Navigate directly to the payment page with the booking ID
    navigate(`/bayar-pesanan/${idBooking}`);
  };

  // Handle print receipt - show modal with receipt data
  const handlePrintReceipt = () => {
    const {
      informasiPemesanan,
      informasiMenginap,
      detailKamar,
      informasiPembayaran,
    } = bookingDetails;

    // Calculate total duration in days
    const checkInDate = new Date(informasiMenginap.tanggalCheckin);
    const checkOutDate = new Date(informasiMenginap.tanggalCheckout);
    const durationInDays = Math.ceil(
      (checkOutDate - checkInDate) / (1000 * 60 * 60 * 24)
    );
  };

  // Handle check-in process
  const handleCheckIn = async (roomAllocations) => {
    try {
      // Check if roomAllocations is properly formatted
      if (
        !roomAllocations ||
        !Array.isArray(roomAllocations) ||
        roomAllocations.length === 0
      ) {
        throw new Error("No room allocations provided");
      }

      // Log the request data for debugging
      console.log("Sending check-in request with data:", {
        idBooking,
        roomAllocations,
      });

      // Ensure each room allocation has the required fields
      const validatedAllocations = roomAllocations.map((allocation) => {
        if (!allocation.idDetailBooking || !allocation.idKamar) {
          throw new Error(
            "Detail booking ID and room ID are required for each allocation"
          );
        }
        return {
          idDetailBooking: allocation.idDetailBooking,
          idKamar: allocation.idKamar,
        };
      });

      // Send properly formatted data to the backend
      const response = await axios.post(
        `${API_BASE_URL}/proses/checkin`,
        {
          idBooking,
          roomAllocations: validatedAllocations,
        },
        {
          withCredentials: false,
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      // Check response and handle accordingly
      if (response.data && response.status === 200) {
        // Success! Show success message with OK button that navigates
        const result = window.confirm(
          "Check-in processed successfully! Click OK to continue."
        );

        if (result) {
          // Navigate to check-in status page
          navigate("/resepsionis/hotel/checkin-status");
          return; // Exit early to avoid further processing
        }

        // If user clicks Cancel, continue with current flow
        // Update booking details to reflect check-in status
        try {
          const updatedDetails = await axios.get(
            `${API_BASE_URL}/booking/details/${idBooking}`,
            {
              withCredentials: false,
            }
          );
          setBookingDetails(updatedDetails.data);
          setShowAssignRooms(false);
        } catch (updateErr) {
          console.warn("Could not update booking details:", updateErr);
        }

        // Try to fetch receipt, but don't make it mandatory for success
        try {
          const receiptResponse = await axios.get(
            `${API_BASE_URL}/receipt/${idBooking}`,
            {
              withCredentials: false,
            }
          );

          if (receiptResponse.data) {
            setReceiptData(receiptResponse.data);
            setShowReceipt(true);
          }
        } catch (receiptErr) {
          console.warn(
            "Receipt could not be fetched, but check-in was successful:",
            receiptErr
          );
          // Don't throw error here - receipt is optional
        }
      } else {
        throw new Error("Unexpected response from server");
      }
    } catch (err) {
      console.error("Check-in error:", err);

      // Handle different types of errors
      if (err.response?.status === 404) {
        alert(
          "Check-in endpoint not found. Please check the API URL or contact system administrator."
        );
      } else if (err.response?.status === 400) {
        alert(
          `Check-in failed: Invalid request data - ${
            err.response.data?.msg || "Bad request"
          }`
        );
      } else if (err.response?.status === 500) {
        alert("Server error occurred during check-in. Please try again later.");
      } else if (err.response?.data?.msg) {
        alert(`Check-in failed: ${err.response.data.msg}`);
      } else if (err.message.includes("Network Error")) {
        alert(
          "Network connection error. Please check your internet connection and try again."
        );
      } else {
        alert(
          "Failed to process check-in: " +
            (err.message || "Unknown error occurred")
        );
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading booking details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="p-6 rounded-md bg-white shadow-md max-w-lg">
          <h2 className="text-xl font-bold text-red-600 mb-2">Error</h2>
          <p className="text-gray-700 mb-4">{error}</p>
          <button
            onClick={() => navigate("/resepsionis/hotel/booking-validasi")}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition"
          >
            Back to Booking List
          </button>
        </div>
      </div>
    );
  }

  if (!bookingDetails) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="p-6 rounded-md bg-white shadow-md max-w-lg">
          <h2 className="text-xl font-bold text-yellow-600 mb-2">No Data</h2>
          <p className="text-gray-700 mb-4">No booking details found.</p>
          <button
            onClick={() => navigate("/resepsionis/hotel/booking-validasi")}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition"
          >
            Back to Booking List
          </button>
        </div>
      </div>
    );
  }

  // Destructure booking details for easier access
  const {
    informasiPemesanan,
    informasiMenginap,
    detailKamar,
    informasiPembayaran,
    informasiPesananResto,
  } = bookingDetails;

  // Extra validation before rendering the UI with the data
  if (
    !informasiPemesanan ||
    !informasiMenginap ||
    !detailKamar ||
    !informasiPembayaran
  ) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="p-6 rounded-md bg-white shadow-md max-w-lg">
          <h2 className="text-xl font-bold text-yellow-600 mb-2">
            Invalid Data Structure
          </h2>
          <p className="text-gray-700 mb-4">
            The booking data structure is incorrect. Please contact support.
          </p>
          <div className="text-sm bg-gray-100 p-3 rounded mb-4 overflow-auto max-h-40">
            <pre>{JSON.stringify(bookingDetails, null, 2)}</pre>
          </div>
          <button
            onClick={() => navigate("/resepsionis/hotel/booking-validasi")}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition"
          >
            Back to Booking List
          </button>
        </div>
      </div>
    );
  }

  // Check if all rooms are allocated
  const allRoomsAllocated = detailKamar.every(
    (room) => room.status !== "Belum Dialokasikan"
  );

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-t-lg shadow-md p-6 mb-1">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">
                Booking Detail
              </h1>
              <p className="text-gray-600">
                ID: {informasiPemesanan.idBooking}
              </p>
            </div>
            <div className="flex space-x-3">
              <button
                onClick={() => navigate("/resepsionis/hotel/booking-validasi")}
                className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition"
              >
                Back to List
              </button>

              {/* Single Payment Button in Header - only show if not paid in full */}
              {informasiPembayaran.statusPembayaran !== "Lunas" && (
                <button
                  onClick={handlePaymentClick}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
                >
                  Process Payment
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white shadow-md mb-6">
          <div className="flex border-b">
            <button
              onClick={() => setActiveTab("details")}
              className={`px-6 py-3 font-medium ${
                activeTab === "details"
                  ? "border-b-2 border-blue-500 text-blue-600"
                  : "text-gray-600 hover:text-gray-800"
              }`}
            >
              Booking Details
            </button>
            <button
              onClick={() => setActiveTab("rooms")}
              className={`px-6 py-3 font-medium ${
                activeTab === "rooms"
                  ? "border-b-2 border-blue-500 text-blue-600"
                  : "text-gray-600 hover:text-gray-800"
              }`}
            >
              Room Details
            </button>
            <button
              onClick={() => setActiveTab("restaurant")}
              className={`px-6 py-3 font-medium ${
                activeTab === "restaurant"
                  ? "border-b-2 border-blue-500 text-blue-600"
                  : "text-gray-600 hover:text-gray-800"
              }`}
            >
              Restaurant Orders
              {informasiPesananResto?.adaPesananResto && (
                <span className="ml-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                  {informasiPesananResto.totalPesananResto}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("payment")}
              className={`px-6 py-3 font-medium ${
                activeTab === "payment"
                  ? "border-b-2 border-blue-500 text-blue-600"
                  : "text-gray-600 hover:text-gray-800"
              }`}
            >
              Payment Information
            </button>
          </div>
        </div>

        {/* Content based on active tab */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          {activeTab === "details" && (
            <div className="grid md:grid-cols-2 gap-8">
              {/* Booking Information */}
              <div>
                <h2 className="text-lg font-bold text-gray-800 mb-4">
                  Booking Information
                </h2>
                <div className="space-y-3">
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-gray-600">Booking ID:</span>
                    <span className="font-medium">
                      {informasiPemesanan.idBooking}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-gray-600">Booking Date:</span>
                    <span className="font-medium">
                      {informasiPemesanan.tanggalBooking}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-gray-600">Booking Source:</span>
                    <span className="font-medium">
                      {informasiPemesanan.asalBooking}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-gray-600">Guest Name:</span>
                    <span className="font-medium">
                      {informasiPemesanan.namaPelanggan}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-gray-600">Phone Number:</span>
                    <span className="font-medium">
                      {informasiPemesanan.nomorTelepon}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-gray-600">Email:</span>
                    <span className="font-medium">
                      {informasiPemesanan.email}
                    </span>
                  </div>
                </div>
              </div>

              {/* Stay Information */}
              <div>
                <h2 className="text-lg font-bold text-gray-800 mb-4">
                  Stay Information
                </h2>
                <div className="space-y-3">
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-gray-600">Check-in Date:</span>
                    <span className="font-medium">
                      {informasiMenginap.tanggalCheckin}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-gray-600">Check-out Date:</span>
                    <span className="font-medium">
                      {informasiMenginap.tanggalCheckout}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-gray-600">Number of Guests:</span>
                    <span className="font-medium">
                      {informasiMenginap.jumlahTamu}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-gray-600">Number of Rooms:</span>
                    <span className="font-medium">
                      {informasiMenginap.jumlahKamar}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-gray-600">Payment Status:</span>
                    <span
                      className={`font-bold ${
                        informasiPembayaran.statusPembayaran === "Lunas"
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {informasiPembayaran.statusPembayaran}
                    </span>
                  </div>
                  {/* Restaurant Order Summary */}
                  {informasiPesananResto && (
                    <div className="flex justify-between border-b pb-2">
                      <span className="text-gray-600">Restaurant Orders:</span>
                      <span
                        className={`font-medium ${
                          informasiPesananResto.adaPesananResto
                            ? "text-green-600"
                            : "text-gray-500"
                        }`}
                      >
                        {informasiPesananResto.adaPesananResto
                          ? `${informasiPesananResto.totalPesananResto} order(s) - ${informasiPesananResto.totalNilaiPesananResto}`
                          : "No orders"}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === "rooms" && (
            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-bold text-gray-800">
                  Room Details
                </h2>
                {!allRoomsAllocated && (
                  <button
                    onClick={() => setShowAssignRooms(true)}
                    className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition"
                  >
                    Assign Rooms
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full table-auto border-collapse">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="border px-4 py-2 text-left">Room Type</th>
                      <th className="border px-4 py-2 text-left">Quantity</th>
                      <th className="border px-4 py-2 text-left">
                        Price per Room
                      </th>
                      <th className="border px-4 py-2 text-left">Subtotal</th>
                      <th className="border px-4 py-2 text-left">Status</th>
                      <th className="border px-4 py-2 text-left">
                        Room Numbers
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {detailKamar.map((room, index) => (
                      <tr key={index} className="hover:bg-gray-50">
                        <td className="border px-4 py-2">
                          {room.namaTypeKamar}
                        </td>
                        <td className="border px-4 py-2">{room.jumlahKamar}</td>
                        <td className="border px-4 py-2">{room.hargaKamar}</td>
                        <td className="border px-4 py-2 font-medium">
                          {room.subtotal}
                        </td>
                        <td className="border px-4 py-2">
                          <span
                            className={`px-2 py-1 rounded text-sm ${
                              room.status === "Belum Dialokasikan"
                                ? "bg-yellow-100 text-yellow-800"
                                : "bg-green-100 text-green-800"
                            }`}
                          >
                            {room.status}
                          </span>
                        </td>
                        <td className="border px-4 py-2">
                          {room.noKamar && room.noKamar.length > 0
                            ? room.noKamar.join(", ")
                            : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "restaurant" && (
            <div>
              <h2 className="text-lg font-bold text-gray-800 mb-6">
                Restaurant Orders
              </h2>

              {/* Debug Information - Remove this in production */}
              {process.env.NODE_ENV === "development" &&
                informasiPesananResto?.debugInfo && (
                  <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg mb-6">
                    <h3 className="font-semibold text-yellow-800 mb-2">
                      Debug Information
                    </h3>
                    <div className="text-sm text-yellow-700 space-y-1">
                      <p>
                        <strong>Customer ID Found:</strong>{" "}
                        {informasiPesananResto.debugInfo.customerIdFound
                          ? "Yes"
                          : "No"}
                      </p>
                      <p>
                        <strong>Customer ID:</strong>{" "}
                        {informasiPesananResto.debugInfo.customerId ||
                          "Not found"}
                      </p>
                      <p>
                        <strong>Raw Orders Count:</strong>{" "}
                        {informasiPesananResto.debugInfo.rawOrdersCount}
                      </p>
                      <p>
                        <strong>Query Executed:</strong>{" "}
                        {informasiPesananResto.debugInfo.queryExecuted
                          ? "Yes"
                          : "No"}
                      </p>
                    </div>
                  </div>
                )}

              {informasiPesananResto?.adaPesananResto ? (
                <div>
                  {/* Order Summary */}
                  <div className="bg-blue-50 p-4 rounded-lg mb-6">
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="font-semibold text-blue-800">
                          Order Summary
                        </h3>
                        <p className="text-blue-600">
                          Total Orders:{" "}
                          {informasiPesananResto.totalPesananResto}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-blue-800">
                          {informasiPesananResto.totalNilaiPesananResto}
                        </p>
                        <p className="text-blue-600 text-sm">Total Value</p>
                      </div>
                    </div>
                  </div>

                  {/* Individual Orders */}
                  <div className="space-y-6">
                    {informasiPesananResto.daftarPesananResto.map(
                      (pesanan, index) => (
                        <div
                          key={pesanan.idPesananResto || index}
                          className="border rounded-lg p-4"
                        >
                          <div className="flex justify-between items-start mb-4">
                            <div>
                              <h4 className="font-semibold text-gray-800">
                                Order #{pesanan.idPesananResto}
                              </h4>
                              {/* PERBAIKAN: Gunakan tanggalKehadiran untuk date, fallback ke tanggalPesanResto */}
                              <p className="text-gray-600 text-sm">
                                Date:{" "}
                                {pesanan.tanggalKehadiran ||
                                  pesanan.tanggalPesanResto}
                              </p>
                              {/* PERBAIKAN: Tampilkan jenis pesanan jika ada */}
                              {pesanan.jenisPesanan && (
                                <p className="text-gray-600 text-sm">
                                  Category: {pesanan.jenisPesanan}
                                </p>
                              )}
                              {/* PERBAIKAN: Tampilkan catatan resto jika ada */}
                              {pesanan.catatanResto && (
                                <p className="text-gray-600 text-sm">
                                  Note: {pesanan.catatanResto}
                                </p>
                              )}
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-lg">
                                {pesanan.totalBayar}
                              </p>
                              <span
                                className={`px-2 py-1 rounded text-xs ${
                                  pesanan.statusPesananResto === "Komplit" ||
                                  pesanan.statusPesananResto ===
                                    "Sudah Disajikan"
                                    ? "bg-green-100 text-green-800"
                                    : pesanan.statusPesananResto ===
                                      "Siap Disajikan"
                                    ? "bg-blue-100 text-blue-800"
                                    : pesanan.statusPesananResto ===
                                        "Sedang Dibuat" ||
                                      pesanan.statusPesananResto ===
                                        "Sedang Disiapkan"
                                    ? "bg-yellow-100 text-yellow-800"
                                    : pesanan.statusPesananResto ===
                                      "Dibatalkan"
                                    ? "bg-red-100 text-red-800"
                                    : pesanan.statusPesananResto ===
                                      "Menunggu Konfirmasi"
                                    ? "bg-orange-100 text-orange-800"
                                    : "bg-gray-100 text-gray-800"
                                }`}
                              >
                                {pesanan.statusPesananResto}
                              </span>
                            </div>
                          </div>

                          {/* Order Items */}
                          <div className="overflow-x-auto">
                            <table className="min-w-full table-auto border-collapse">
                              <thead>
                                <tr className="bg-gray-50">
                                  <th className="border px-3 py-2 text-left text-sm">
                                    Menu Item
                                  </th>
                                  <th className="border px-3 py-2 text-left text-sm">
                                    Category
                                  </th>
                                  <th className="border px-3 py-2 text-center text-sm">
                                    Quantity
                                  </th>
                                  <th className="border px-3 py-2 text-right text-sm">
                                    Unit Price
                                  </th>
                                  <th className="border px-3 py-2 text-right text-sm">
                                    Subtotal
                                  </th>
                                  <th className="border px-3 py-2 text-left text-sm">
                                    Jam Kehadiran
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {pesanan.detailPesanan.map(
                                  (detail, detailIndex) => (
                                    <tr
                                      key={
                                        detail.idDetailPesanan || detailIndex
                                      }
                                      className="hover:bg-gray-50"
                                    >
                                      <td className="border px-3 py-2 text-sm">
                                        {detail.namaMenu}
                                      </td>
                                      <td className="border px-3 py-2 text-sm">
                                        {detail.kategoriMenu}
                                      </td>
                                      {/* PERBAIKAN: Gunakan field yang benar untuk quantity */}
                                      <td className="border px-3 py-2 text-center text-sm">
                                        {detail.jumlahItemPesan ||
                                          detail.jumlah ||
                                          0}
                                      </td>
                                      {/* PERBAIKAN: Gunakan field yang benar untuk unit price */}
                                      <td className="border px-3 py-2 text-right text-sm">
                                        {detail.hargaPermenu ||
                                          detail.hargaSatuan ||
                                          "Rp 0"}
                                      </td>
                                      {/* PERBAIKAN: Gunakan field yang benar untuk subtotal */}
                                      <td className="border px-3 py-2 text-right text-sm font-medium">
                                        {detail.subtotalBayar ||
                                          detail.subtotal ||
                                          "Rp 0"}
                                      </td>
                                      {/* PERBAIKAN: Tampilkan catatan pesanan */}
                                      <td className="border px-3 py-2 text-sm text-gray-600">
                                        {detail.catatanPesanan || "-"}
                                      </td>
                                    </tr>
                                  )
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="text-gray-400 mb-4">
                    <svg
                      className="mx-auto h-12 w-12"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012 2v2M7 7h10"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No Restaurant Orders
                  </h3>
                  <p className="text-gray-500 mb-4">
                    This guest has not placed any restaurant orders yet.
                  </p>

                  {/* Debug information for no orders case */}
                  {process.env.NODE_ENV === "development" &&
                    informasiPesananResto?.debugInfo && (
                      <div className="bg-gray-100 p-3 rounded text-sm text-left max-w-md mx-auto">
                        <p className="font-medium mb-2">Troubleshooting:</p>
                        <ul className="text-gray-600 space-y-1">
                          {!informasiPesananResto.debugInfo.customerIdFound && (
                            <li>• Customer ID not found in booking data</li>
                          )}
                          {informasiPesananResto.debugInfo.customerIdFound &&
                            informasiPesananResto.debugInfo.rawOrdersCount ===
                              0 && (
                              <li>
                                • No restaurant orders found for customer ID:{" "}
                                {informasiPesananResto.debugInfo.customerId}
                              </li>
                            )}
                          <li>• Check server console for detailed logs</li>
                        </ul>
                      </div>
                    )}
                </div>
              )}
            </div>
          )}

          {activeTab === "payment" && (
            <div>
              <h2 className="text-lg font-bold text-gray-800 mb-6">
                Payment Information
              </h2>

              {/* Payment Summary */}
              <div className="grid md:grid-cols-3 gap-6 mb-6">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-blue-800 mb-2">
                    Total Amount
                  </h3>
                  <p className="text-2xl font-bold text-blue-900">
                    {informasiPembayaran.totalBayar}
                  </p>
                </div>
                <div className="bg-green-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-green-800 mb-2">
                    Amount Paid
                  </h3>
                  <p className="text-2xl font-bold text-green-900">
                    {informasiPembayaran.sudahDibayar}
                  </p>
                </div>
                <div className="bg-red-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-red-800 mb-2">
                    Outstanding
                  </h3>
                  <p className="text-2xl font-bold text-red-900">
                    {informasiPembayaran.kekuranganPembayaran}
                  </p>
                </div>
              </div>

              {/* Payment Status */}
              <div className="mb-6">
                <div className="flex items-center space-x-3">
                  <span className="text-gray-600">Payment Status:</span>
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-medium ${
                      informasiPembayaran.statusPembayaran === "Lunas"
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {informasiPembayaran.statusPembayaran}
                  </span>
                </div>
              </div>

              {/* Payment History */}
              <div>
                <h3 className="font-semibold text-gray-800 mb-4">
                  Payment History
                </h3>
                {informasiPembayaran.riwayatPembayaran &&
                informasiPembayaran.riwayatPembayaran.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full table-auto border-collapse">
                      <thead>
                        <tr className="bg-gray-50">
                          <th className="border px-4 py-2 text-left">
                            Payment ID
                          </th>
                          <th className="border px-4 py-2 text-left">Date</th>
                          <th className="border px-4 py-2 text-left">Method</th>
                          <th className="border px-4 py-2 text-right">
                            Amount
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {informasiPembayaran.riwayatPembayaran.map(
                          (payment, index) => (
                            <tr
                              key={payment.idPembayaran || index}
                              className="hover:bg-gray-50"
                            >
                              <td className="border px-4 py-2">
                                {payment.idPembayaran}
                              </td>
                              <td className="border px-4 py-2">
                                {payment.tanggalPembayaran}
                              </td>
                              <td className="border px-4 py-2">
                                {payment.metodePembayaran}
                              </td>
                              <td className="border px-4 py-2 text-right font-medium">
                                {payment.jumlahPembayaran}
                              </td>
                            </tr>
                          )
                        )}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-4">
                    No payment history available
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Assign Rooms Modal */}
      {showAssignRooms && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-4xl max-h-screen overflow-y-auto">
            <AssignRooms
              idBooking={idBooking}
              checkInDate={informasiMenginap.tanggalCheckin}
              checkOutDate={informasiMenginap.tanggalCheckout}
              roomDetails={detailKamar}
              roomTypeIds={roomTypeIds}
              onSubmit={handleCheckIn}
              onCancel={() => setShowAssignRooms(false)}
            />
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {showReceipt && receiptData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-2xl max-h-screen overflow-y-auto">
            <ReceiptModal
              receiptData={receiptData}
              onClose={() => {
                setShowReceipt(false);
                navigate("/booking");
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default BookingDetailValidation;
