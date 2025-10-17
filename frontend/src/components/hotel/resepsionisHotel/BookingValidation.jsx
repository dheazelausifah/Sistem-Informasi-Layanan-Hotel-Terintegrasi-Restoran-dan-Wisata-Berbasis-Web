import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import Header from "./HeaderResepsionis";
import SidebarResepsionis from "./SidebarResepsionis";

// Create the booking search
const BookingValidation = () => {
  // State for controlling component behavior
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [searchBy, setSearchBy] = useState("idBooking");

  // Navigate for routing
  const navigate = useNavigate();

  // Function to search for bookings
  const handleSearch = async () => {
    if (!searchTerm.trim()) {
      setError("Please enter a search term");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Log the search parameters for debugging
      console.log(`Searching with term: ${searchTerm}, searchBy: ${searchBy}`);

      // Call the backend API to search for bookings with the given term
      const response = await axios.get(
        `${
          process.env.REACT_APP_API_URL
        }/resepsionis/hotel/search?search=${encodeURIComponent(
          searchTerm
        )}&searchBy=${encodeURIComponent(searchBy)}`
      );

      if (response.data && response.data.length > 0) {
        // Log raw data from backend
        console.log("Raw data from backend:", response.data);

        // Process the booking data to ensure correct payment status display
        const processedBookings = response.data.map((booking) => {
          return {
            ...booking,
            // Fix payment status mapping to handle all possible status values from backend
            StatusBayar: determinePaymentStatus(booking.StatusBayar),
          };
        });

        console.log("Processed bookings:", processedBookings);
        setBookings(processedBookings);
      } else {
        setError("No bookings found matching your search");
        setBookings([]);
      }

      setLoading(false);
    } catch (err) {
      console.error("Search error:", err);
      setLoading(false);
      setError(err.response?.data?.msg || "Failed to search for bookings");
      setBookings([]);
    }
  };

  // Helper function to determine payment status
  const determinePaymentStatus = (status) => {
    // Convert all possible "paid" status values to "Lunas"
    const paidStatusValues = [
      "selesai",
      "Sudah Dibayar",
      "Lunas",
      "lunas",
      "Sebagian Lunas",
    ];

    // Log the status that's coming from backend to help with debugging
    console.log("Status from backend:", status);

    if (paidStatusValues.includes(status)) {
      return "Lunas";
    }
    // Return original status or default to "Belum Lunas"
    return status || "Belum Lunas";
  };

  // Function to handle viewing booking details
  const handleViewDetails = (idBooking) => {
    navigate(`/booking-detail-validation/${idBooking}`);
  };

  // Clear search results
  const handleClearSearch = () => {
    setSearchTerm("");
    setBookings([]);
    setError(null);
  };

  return (
    <div className="flex h-screen text-xs md:text-sm">
      <SidebarResepsionis />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <div className="flex-1 p-4 pt-20 overflow-auto bg-gray-50">
          <div className="bg-white p-6 rounded-lg shadow-md mb-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">
              Booking Validation
            </h2>

            {/* Search Form */}
            <div className="mb-6">
              <div className="flex flex-col md:flex-row space-y-3 md:space-y-0 md:space-x-3 mb-4">
                <div className="flex-1">
                  <label
                    className="block text-sm font-medium text-gray-700 mb-2"
                    htmlFor="search-by"
                  >
                    Search By
                  </label>
                  <select
                    id="search-by"
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                    value={searchBy}
                    onChange={(e) => setSearchBy(e.target.value)}
                  >
                    <option value="idBooking">Booking ID</option>
                    <option value="namaPelanggan">Customer Name</option>
                    <option value="nomorTelepon">Phone Number</option>
                  </select>
                </div>

                <div className="flex-1">
                  <label
                    className="block text-sm font-medium text-gray-700 mb-2"
                    htmlFor="search-term"
                  >
                    Search Term
                  </label>
                  <input
                    type="text"
                    id="search-term"
                    placeholder="Enter search term"
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && handleSearch()}
                  />
                </div>
              </div>

              {/* Search buttons */}
              <div className="flex space-x-2">
                <button
                  onClick={handleSearch}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition flex items-center"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <svg
                        className="animate-spin mr-2 h-5 w-5 text-white"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V4C5.8 4 2 7.8 2 11h2zm3.13 9a8 8 0 0110-10 8 8 0 11-10 10l1.74-4H9.13z"
                        ></path>
                      </svg>
                      <span>Searching...</span>
                    </>
                  ) : (
                    "Search"
                  )}
                </button>

                <button
                  onClick={handleClearSearch}
                  className="px-4 py-2 border border-gray-300 text-gray-600 rounded hover:bg-gray-100 transition"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Error message */}
            {error && (
              <div className="bg-red-100 text-red-800 p-4 mb-4 rounded">
                <p>{error}</p>
                <p className="mt-2 text-sm">
                  Please try refining your search or contact support for
                  assistance.
                </p>
              </div>
            )}

            {/* Booking Results */}
            {!loading && bookings.length > 0 && (
              <div className="mt-6">
                <h3 className="text-lg font-semibold mb-2">Search Results</h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full bg-white">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          ID Booking
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Name
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Room Type
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Check-in
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Payment Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {bookings.map((booking, index) => (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {booking.idBooking}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {booking.Nama}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {booking.namaTypeKamar}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {booking.tanggalCheckin}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {booking.StatusBayar === "Lunas" ? (
                              <span className="px-2 py-1 text-xs font-medium rounded bg-green-100 text-green-800">
                                Lunas
                              </span>
                            ) : (
                              <span className="px-2 py-1 text-xs font-medium rounded bg-red-100 text-red-800">
                                Belum Lunas
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <button
                              onClick={() =>
                                handleViewDetails(booking.idBooking)
                              }
                              className="text-blue-600 hover:text-blue-900"
                            >
                              View Details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingValidation;
