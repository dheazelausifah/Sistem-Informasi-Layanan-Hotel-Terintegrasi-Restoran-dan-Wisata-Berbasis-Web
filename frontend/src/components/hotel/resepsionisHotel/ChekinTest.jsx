import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Search,
  Calendar,
  User,
  MapPin,
  DollarSign,
  CheckCircle,
  AlertCircle,
  Clock,
  Hotel,
  Bed,
  Users,
  Wifi,
  Coffee,
  ArrowLeft,
  ArrowRight,
  Home,
  Star,
  RefreshCw,
} from "lucide-react";

const CheckinTest = () => {
  const navigate = useNavigate();
  const { idBooking } = useParams();

  const [bookings, setBookings] = useState([]);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [roomAllocations, setRoomAllocations] = useState([]);
  const [availableRoomsByType, setAvailableRoomsByType] = useState([]);
  const [loading, setLoading] = useState(false);
  const [checkinResult, setCheckinResult] = useState(null);
  const [error, setError] = useState(null);

  // Fetch all bookings on component mount
  useEffect(() => {
    fetchBookings();
  }, []);

  // Handle URL parameter changes
  useEffect(() => {
    if (idBooking && bookings.length > 0) {
      const booking = bookings.find((b) => b.idBooking === idBooking);
      if (booking) {
        selectBookingInternal(booking);
      } else {
        setError(`Booking with ID ${idBooking} not found`);
        navigate("/checkin/test", { replace: true });
      }
    } else if (!idBooking) {
      setSelectedBooking(null);
      setRoomAllocations([]);
      setAvailableRoomsByType([]);
      setError(null);
      setCheckinResult(null);
    }
  }, [idBooking, bookings, navigate]);

  // Filter bookings based on search term
  useEffect(() => {
    if (searchTerm) {
      const filtered = bookings.filter(
        (booking) =>
          booking.idBooking?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          booking.pelanggan?.namaPelanggan
            ?.toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          booking.pelanggan?.noTelepon?.includes(searchTerm)
      );
      setFilteredBookings(filtered);
    } else {
      setFilteredBookings(bookings);
    }
  }, [searchTerm, bookings]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/allbooking`
      );
      if (response.ok) {
        const data = await response.json();
        const bookingStatus = data.filter(
          (booking) => booking.statusBooking === "Booking"
        );
        console.log("Bookings fetched:", bookingStatus.length);
        setBookings(bookingStatus);
        setFilteredBookings(bookingStatus);
      } else {
        setError("Failed to fetch bookings");
      }
    } catch (err) {
      setError("Error fetching bookings: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableRoomsForBooking = async (
    bookingId,
    retrySimple = false
  ) => {
    try {
      setLoading(true);
      setError(null);

      console.log("🔍 Fetching available rooms for booking:", bookingId);

      const params = new URLSearchParams({
        idBooking: bookingId,
      });

      // Use simple endpoint if retry is needed
      const endpoint = retrySimple ? "availablerooms/simple" : "availablerooms";
      const url = `${process.env.REACT_APP_API_URL}/${endpoint}?${params}`;
      console.log("📡 API URL:", url);

      const response = await fetch(url);

      if (response.ok) {
        const data = await response.json();
        console.log("✅ Available rooms data received:", data);

        // Enhanced debugging
        console.log(
          "🔍 Room types structure:",
          JSON.stringify(data.roomTypes, null, 2)
        );

        if (data.roomTypes && Array.isArray(data.roomTypes)) {
          // Validate room types structure
          const validRoomTypes = data.roomTypes.filter((rt) => {
            const isValid =
              rt &&
              typeof rt === "object" &&
              rt.roomType &&
              Array.isArray(rt.availableRooms);
            if (!isValid) {
              console.warn("⚠️ Invalid room type structure:", rt);
            }
            return isValid;
          });

          console.log(
            `✅ Valid room types: ${validRoomTypes.length}/${data.roomTypes.length}`
          );

          // Log each room type's available rooms
          validRoomTypes.forEach((rt, index) => {
            console.log(
              `📋 Room Type ${index + 1} (${rt.roomType.idTypeKamar}):`,
              {
                name: rt.roomType.namaTypeKamar,
                totalAvailable: rt.totalAvailable,
                availableRooms:
                  rt.availableRooms?.map((r) => ({
                    id: r.idKamar,
                    number: r.nomorKamar,
                  })) || [],
              }
            );
          });

          setAvailableRoomsByType(validRoomTypes);
          console.log("✅ Room types set:", validRoomTypes.length);
          return validRoomTypes;
        } else {
          console.warn("⚠️ No room types in response or invalid format");
          if (!retrySimple) {
            console.log("🔄 Retrying with simple endpoint...");
            return await fetchAvailableRoomsForBooking(bookingId, true);
          }
          setAvailableRoomsByType([]);
          return [];
        }
      } else {
        const errorData = await response.json();
        console.error("❌ Error response:", errorData);

        if (!retrySimple && response.status === 500) {
          console.log(
            "🔄 Retrying with simple endpoint due to server error..."
          );
          return await fetchAvailableRoomsForBooking(bookingId, true);
        }

        setError(errorData.msg || "Failed to fetch available rooms");
        return [];
      }
    } catch (err) {
      console.error("❌ Fetch error:", err);

      if (!retrySimple) {
        console.log("🔄 Retrying with simple endpoint due to network error...");
        return await fetchAvailableRoomsForBooking(bookingId, true);
      }

      setError("Error fetching available rooms: " + err.message);
      return [];
    } finally {
      setLoading(false);
    }
  };

  const selectBookingInternal = async (booking) => {
    console.log("🎯 Selecting booking:", booking.idBooking);
    console.log("📋 Booking data:", booking);

    setSelectedBooking(booking);
    setCheckinResult(null);
    setError(null);
    setAvailableRoomsByType([]);
    setRoomAllocations([]);

    // Validate booking has required data
    if (!booking.detailBooking || booking.detailBooking.length === 0) {
      setError("No room details found for this booking");
      return;
    }

    console.log("📝 Detail booking:", booking.detailBooking);

    // Fetch available rooms for this booking
    const roomsData = await fetchAvailableRoomsForBooking(booking.idBooking);

    // Initialize room allocations based on detail booking
    if (booking.detailBooking && booking.detailBooking.length > 0) {
      const allocations = booking.detailBooking.map((detail) => {
        const allocation = {
          idDetailBooking: detail.idDetailBooking,
          idKamar: "",
          roomType: detail.typeKamar?.namaTypeKamar || "Unknown Room Type",
          quantity: detail.jumlahPesanKamar || 1,
          typeId: detail.idTypeKamar,
          hargaKamar: detail.typeKamar?.hargaKamar || 0,
          kapasitasKamar: detail.typeKamar?.kapasitasKamar || 0,
          fasilitasKamar: detail.typeKamar?.fasilitasKamar || "",
        };

        console.log("🏗️ Creating allocation:", allocation);
        return allocation;
      });

      console.log("✅ Room allocations initialized:", allocations);

      // Validate that all allocations have idDetailBooking
      const invalidAllocations = allocations.filter(
        (alloc) => !alloc.idDetailBooking
      );
      if (invalidAllocations.length > 0) {
        console.error("❌ Invalid allocations:", invalidAllocations);
        setError("Invalid booking details found. Please contact support.");
        return;
      }

      setRoomAllocations(allocations);
    }
  };

  const selectBooking = (booking) => {
    navigate(`/checkin/test/${booking.idBooking}`);
  };

  const updateRoomAllocation = (index, idKamar) => {
    console.log("🔄 Updating room allocation:", { index, idKamar });

    const updated = [...roomAllocations];
    updated[index].idKamar = idKamar;
    setRoomAllocations(updated);

    console.log("✅ Allocation updated:", updated[index]);
    console.log(
      "📊 All allocations:",
      updated.map((a) => ({
        idDetailBooking: a.idDetailBooking,
        idKamar: a.idKamar,
        roomType: a.roomType,
      }))
    );
  };

  const processCheckin = async () => {
    if (!selectedBooking) {
      setError("Please select a booking first");
      return;
    }

    console.log("🚀 Starting check-in process for:", selectedBooking.idBooking);
    console.log("📋 Room allocations to validate:", roomAllocations);

    // Validate all rooms are allocated
    const unallocated = roomAllocations.filter(
      (allocation) => !allocation.idKamar || allocation.idKamar === ""
    );
    if (unallocated.length > 0) {
      console.error("❌ Unallocated rooms:", unallocated);
      setError(
        `Please allocate all rooms before check-in. ${unallocated.length} room(s) not allocated.`
      );
      return;
    }

    // Validate data integrity
    const validAllocations = [];
    for (let i = 0; i < roomAllocations.length; i++) {
      const allocation = roomAllocations[i];

      if (!allocation.idDetailBooking) {
        setError(`Missing detail booking ID for allocation ${i + 1}`);
        return;
      }

      if (!allocation.idKamar || allocation.idKamar === "") {
        setError(`Missing room ID for allocation ${i + 1}`);
        return;
      }

      const parsedIdKamar = parseInt(allocation.idKamar);
      if (isNaN(parsedIdKamar) || parsedIdKamar <= 0) {
        setError(
          `Invalid room ID for allocation ${i + 1}: ${allocation.idKamar}`
        );
        return;
      }

      validAllocations.push({
        idDetailBooking: allocation.idDetailBooking,
        idKamar: parsedIdKamar,
      });
    }

    const requestData = {
      idBooking: selectedBooking.idBooking,
      roomAllocations: validAllocations,
    };

    console.log(
      "📤 Sending check-in request:",
      JSON.stringify(requestData, null, 2)
    );

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/proses/checkin/hotel`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestData),
        }
      );

      const result = await response.json();
      console.log("📥 Check-in response:", {
        status: response.status,
        data: result,
      });

      if (response.ok) {
        console.log("✅ Check-in successful!");
        setCheckinResult(result);
        fetchBookings();
        setTimeout(() => {
          navigate("/checkin/test");
        }, 3000);
      } else {
        console.error("❌ Check-in failed:", result);
        setError(result.msg || `Check-in failed (Status: ${response.status})`);
      }
    } catch (err) {
      console.error("💥 Check-in error:", err);
      setError("Network error during check-in: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBackToBookings = () => {
    navigate("/checkin/test");
  };

  const handleRefreshRooms = async () => {
    if (selectedBooking) {
      console.log("🔄 Refreshing available rooms...");
      await fetchAvailableRoomsForBooking(selectedBooking.idBooking);
    }
  };

  const getAvailableRoomsForType = (typeId) => {
    console.log(`🔍 Getting rooms for type ${typeId}`);
    console.log(`📊 Available room types:`, availableRoomsByType);

    const roomType = availableRoomsByType.find((rt) => {
      // More robust matching
      const match =
        rt.roomType &&
        (rt.roomType.idTypeKamar === typeId ||
          rt.roomType.idTypeKamar === typeId.toString());
      console.log(`🔍 Checking room type:`, {
        rtId: rt.roomType?.idTypeKamar,
        searchId: typeId,
        match: match,
      });
      return match;
    });

    const rooms = roomType ? roomType.availableRooms || [] : [];
    console.log(`🔍 Found room type:`, roomType);
    console.log(
      `🏠 Available rooms for type ${typeId}:`,
      rooms.length,
      "rooms found"
    );
    console.log(
      `📋 Room details:`,
      rooms.map((r) => ({
        id: r.idKamar,
        number: r.nomorKamar,
        type: r.namaTypeKamar,
      }))
    );

    return rooms;
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("id-ID");
  };

  const getRoomIcon = (roomType) => {
    if (roomType.toLowerCase().includes("suite"))
      return <Star className="h-5 w-5 text-yellow-500" />;
    if (roomType.toLowerCase().includes("deluxe"))
      return <Bed className="h-5 w-5 text-blue-500" />;
    return <Hotel className="h-5 w-5 text-gray-500" />;
  };

  const getFacilityIcons = (facilities) => {
    const icons = [];
    if (facilities && facilities.toLowerCase().includes("wifi"))
      icons.push(<Wifi key="wifi" className="h-4 w-4 text-blue-500" />);
    if (facilities && facilities.toLowerCase().includes("bar"))
      icons.push(<Coffee key="coffee" className="h-4 w-4 text-brown-500" />);
    return icons;
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="bg-white rounded-lg shadow-lg p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-800 flex items-center">
            <Hotel className="h-6 w-6 mr-2 text-blue-600" />
            Hotel Check-in System
          </h1>

          {/* Breadcrumb */}
          <div className="flex items-center text-sm text-gray-600">
            <Home className="h-4 w-4 mr-1" />
            <span
              className="cursor-pointer hover:text-blue-600 transition-colors"
              onClick={handleBackToBookings}
            >
              Check-in
            </span>
            {selectedBooking && (
              <>
                <ArrowRight className="h-4 w-4 mx-2" />
                <span className="text-gray-800 font-medium">
                  {selectedBooking.idBooking}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Search Section */}
        {!selectedBooking && (
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by Booking ID, Customer Name, or Phone..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && !selectedBooking && (
          <div className="flex items-center justify-center py-8">
            <Clock className="animate-spin h-6 w-6 text-blue-500 mr-2" />
            <span>Loading bookings...</span>
          </div>
        )}

        {/* Bookings List */}
        {!selectedBooking && !loading && (
          <div className="grid gap-4 max-h-96 overflow-y-auto">
            {filteredBookings.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Hotel className="h-16 w-16 mx-auto mb-4 opacity-30" />
                <p className="text-lg">No bookings found ready for check-in</p>
              </div>
            ) : (
              filteredBookings.map((booking) => (
                <div
                  key={booking.idBooking}
                  className="border border-gray-200 rounded-lg p-6 hover:bg-blue-50 hover:border-blue-300 cursor-pointer transition-all duration-200 transform hover:scale-[1.02]"
                  onClick={() => selectBooking(booking)}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center mb-3">
                        <h3 className="font-semibold text-xl text-gray-800 mr-3">
                          {booking.idBooking}
                        </h3>
                        <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
                          {booking.statusBooking}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                        <div className="flex items-center">
                          <User className="h-4 w-4 mr-2 text-blue-500" />
                          <span className="font-medium">
                            {booking.pelanggan?.namaPelanggan || "N/A"}
                          </span>
                        </div>
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 mr-2 text-green-500" />
                          <span>
                            {formatDate(booking.tanggalCheckin)} -{" "}
                            {formatDate(booking.tanggalCheckout)}
                          </span>
                        </div>
                        <div className="flex items-center">
                          <Users className="h-4 w-4 mr-2 text-purple-500" />
                          <span>{booking.jumlahTamu} Guest(s)</span>
                        </div>
                        <div className="flex items-center">
                          <DollarSign className="h-4 w-4 mr-2 text-green-600" />
                          <span className="font-semibold text-green-600">
                            {formatCurrency(booking.totalBayar)}
                          </span>
                        </div>
                      </div>
                      {booking.detailBooking &&
                        booking.detailBooking.length > 0 && (
                          <div className="mt-3 flex items-center text-xs text-gray-500">
                            <Hotel className="h-3 w-3 mr-1" />
                            Rooms:{" "}
                            {booking.detailBooking
                              .map(
                                (detail) =>
                                  `${detail.jumlahPesanKamar || 1}x ${
                                    detail.typeKamar?.namaTypeKamar || "Unknown"
                                  }`
                              )
                              .join(", ")}
                          </div>
                        )}
                    </div>
                    <ArrowRight className="h-5 w-5 text-gray-400 ml-4" />
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Selected Booking Details */}
        {selectedBooking && (
          <div className="space-y-6">
            {/* Booking Info Card */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 border border-blue-200">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-blue-800 flex items-center">
                  <CheckCircle className="h-5 w-5 mr-2" />
                  Booking Details: {selectedBooking.idBooking}
                </h2>
                <div className="flex items-center space-x-2">
                  <span className="px-3 py-1 bg-blue-200 text-blue-800 rounded-full text-sm font-medium">
                    {selectedBooking.statusBooking}
                  </span>
                  <button
                    onClick={handleRefreshRooms}
                    disabled={loading}
                    className="px-3 py-1 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-full text-sm font-medium transition-colors flex items-center"
                  >
                    <RefreshCw
                      className={`h-3 w-3 mr-1 ${
                        loading ? "animate-spin" : ""
                      }`}
                    />
                    Refresh Rooms
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="flex items-center p-3 bg-white rounded-lg border border-blue-100">
                  <User className="h-5 w-5 mr-3 text-blue-600" />
                  <div>
                    <div className="text-xs text-gray-500 uppercase tracking-wide">
                      Customer
                    </div>
                    <div className="font-medium text-gray-800">
                      {selectedBooking.pelanggan?.namaPelanggan}
                    </div>
                  </div>
                </div>

                <div className="flex items-center p-3 bg-white rounded-lg border border-blue-100">
                  <Calendar className="h-5 w-5 mr-3 text-green-600" />
                  <div>
                    <div className="text-xs text-gray-500 uppercase tracking-wide">
                      Check-in
                    </div>
                    <div className="font-medium text-gray-800">
                      {formatDate(selectedBooking.tanggalCheckin)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center p-3 bg-white rounded-lg border border-blue-100">
                  <Calendar className="h-5 w-5 mr-3 text-red-600" />
                  <div>
                    <div className="text-xs text-gray-500 uppercase tracking-wide">
                      Check-out
                    </div>
                    <div className="font-medium text-gray-800">
                      {formatDate(selectedBooking.tanggalCheckout)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center p-3 bg-white rounded-lg border border-blue-100">
                  <Users className="h-5 w-5 mr-3 text-purple-600" />
                  <div>
                    <div className="text-xs text-gray-500 uppercase tracking-wide">
                      Guests
                    </div>
                    <div className="font-medium text-gray-800">
                      {selectedBooking.jumlahTamu} person(s)
                    </div>
                  </div>
                </div>

                <div className="flex items-center p-3 bg-white rounded-lg border border-blue-100">
                  <DollarSign className="h-5 w-5 mr-3 text-green-600" />
                  <div>
                    <div className="text-xs text-gray-500 uppercase tracking-wide">
                      Total Amount
                    </div>
                    <div className="font-medium text-green-600">
                      {formatCurrency(selectedBooking.totalBayar)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center p-3 bg-white rounded-lg border border-blue-100">
                  <span className="text-lg mr-3">📞</span>
                  <div>
                    <div className="text-xs text-gray-500 uppercase tracking-wide">
                      Phone
                    </div>
                    <div className="font-medium text-gray-800">
                      {selectedBooking.pelanggan?.noTelepon}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Debug Info - Remove in production */}
            {availableRoomsByType.length > 0 &&
              process.env.NODE_ENV === "development" && (
                <div className="bg-gray-50 border rounded-lg p-4 text-xs">
                  <details>
                    <summary className="cursor-pointer font-medium">
                      Debug: Available Rooms Data
                    </summary>
                    <pre className="mt-2 text-xs overflow-auto">
                      {JSON.stringify(availableRoomsByType, null, 2)}
                    </pre>
                  </details>
                </div>
              )}

            {/* Loading state for available rooms */}
            {loading && (
              <div className="flex items-center justify-center py-8 bg-gray-50 rounded-lg">
                <Clock className="animate-spin h-6 w-6 text-blue-500 mr-2" />
                <span>Loading available rooms...</span>
              </div>
            )}

            {/* Room Selection Section */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-800 flex items-center">
                  <Bed className="h-5 w-5 mr-2 text-indigo-600" />
                  Room Selection & Assignment
                </h3>
                <div className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                  {
                    roomAllocations.filter((a) => a.idKamar && a.idKamar !== "")
                      .length
                  }{" "}
                  of {roomAllocations.length} rooms assigned
                </div>
              </div>

              {roomAllocations.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Hotel className="h-16 w-16 mx-auto mb-4 opacity-30" />
                  <p className="text-lg">
                    No room details found for this booking
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {roomAllocations.map((allocation, index) => {
                    const availableRooms = getAvailableRoomsForType(
                      allocation.typeId
                    );
                    const isAssigned =
                      allocation.idKamar && allocation.idKamar !== "";
                    const selectedRoom = availableRooms.find(
                      (r) =>
                        r.idKamar &&
                        r.idKamar.toString() === allocation.idKamar.toString()
                    );

                    return (
                      <div
                        key={`${allocation.idDetailBooking}-${index}`}
                        className={`border-2 rounded-xl p-6 transition-all duration-300 ${
                          isAssigned
                            ? "border-green-300 bg-green-50"
                            : "border-gray-200 bg-white hover:border-indigo-300"
                        }`}
                      >
                        {/* Room Type Header */}
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center">
                            {getRoomIcon(allocation.roomType)}
                            <div className="ml-3">
                              <h4 className="font-semibold text-lg text-gray-800">
                                {allocation.roomType}
                              </h4>
                              <div className="flex items-center space-x-4 text-sm text-gray-600">
                                <span className="flex items-center">
                                  <Users className="h-4 w-4 mr-1" />
                                  {allocation.kapasitasKamar} guests
                                </span>
                                <span className="flex items-center">
                                  <DollarSign className="h-4 w-4 mr-1" />
                                  {formatCurrency(allocation.hargaKamar)}/night
                                </span>
                              </div>
                              <div className="text-xs text-gray-500 mt-1">
                                Detail ID: {allocation.idDetailBooking} | Type
                                ID: {allocation.typeId}
                              </div>
                            </div>
                          </div>

                          <div className="text-right">
                            <div
                              className={`text-sm font-medium ${
                                availableRooms.length > 0
                                  ? "text-green-600"
                                  : "text-red-600"
                              }`}
                            >
                              {availableRooms.length} Available
                            </div>
                            {isAssigned && (
                              <div className="flex items-center text-green-600 text-sm mt-1">
                                <CheckCircle className="h-4 w-4 mr-1" />
                                Assigned
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Facilities */}
                        {allocation.fasilitasKamar && (
                          <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                            <div className="flex items-center text-sm text-gray-600">
                              <span className="font-medium mr-2">
                                Facilities:
                              </span>
                              <span>{allocation.fasilitasKamar}</span>
                              <div className="flex space-x-1 ml-2">
                                {getFacilityIcons(allocation.fasilitasKamar)}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Currently Selected Room */}
                        {isAssigned && selectedRoom && (
                          <div className="mb-4 p-4 bg-green-100 border border-green-200 rounded-lg">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center">
                                <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                                <span className="font-medium text-green-800">
                                  Currently Assigned: Room{" "}
                                  {selectedRoom.nomorKamar} (ID:{" "}
                                  {selectedRoom.idKamar})
                                </span>
                              </div>
                              <button
                                onClick={() => updateRoomAllocation(index, "")}
                                className="text-sm text-red-600 hover:text-red-800 underline"
                              >
                                Change Room
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Room Selection Grid */}
                        {!isAssigned && availableRooms.length > 0 && (
                          <div>
                            <div className="mb-3 text-sm font-medium text-gray-700">
                              Select a room:
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                              {availableRooms.map((room) => (
                                <button
                                  key={`room-${room.idKamar}`}
                                  onClick={() => {
                                    console.log("🏠 Room selected:", {
                                      roomId: room.idKamar,
                                      roomNumber: room.nomorKamar,
                                      allocationIndex: index,
                                      allocation: allocation,
                                    });
                                    updateRoomAllocation(
                                      index,
                                      room.idKamar.toString()
                                    );
                                  }}
                                  className="p-4 border-2 border-gray-200 rounded-lg hover:border-indigo-500 hover:bg-indigo-50 transition-all duration-200 group"
                                >
                                  <div className="text-center">
                                    <Hotel className="h-6 w-6 mx-auto mb-2 text-gray-400 group-hover:text-indigo-500" />
                                    <div className="font-semibold text-gray-800 group-hover:text-indigo-700">
                                      Room {room.nomorKamar}
                                    </div>
                                    <div className="text-xs text-gray-500 mt-1">
                                      {room.namaTypeKamar}
                                    </div>
                                    <div className="text-xs text-blue-500 mt-1">
                                      ID: {room.idKamar}
                                    </div>
                                  </div>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* No Rooms Available */}
                        {availableRooms.length === 0 && (
                          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                            <div className="flex items-center text-red-700">
                              <AlertCircle className="h-5 w-5 mr-2" />
                              <span className="font-medium">
                                No rooms available for this room type
                              </span>
                            </div>
                            <p className="text-sm text-red-600 mt-1">
                              All rooms of this type are currently occupied
                              during the selected dates.
                            </p>
                            <button
                              onClick={handleRefreshRooms}
                              className="mt-2 text-sm text-blue-600 hover:text-blue-800 underline flex items-center"
                            >
                              <RefreshCw className="h-3 w-3 mr-1" />
                              Refresh room availability
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Progress Bar */}
            {roomAllocations.length > 0 && (
              <div className="bg-white border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">
                    Assignment Progress
                  </span>
                  <span className="text-sm text-gray-500">
                    {
                      roomAllocations.filter(
                        (a) => a.idKamar && a.idKamar !== ""
                      ).length
                    }{" "}
                    of {roomAllocations.length} completed
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-gradient-to-r from-green-500 to-green-600 h-3 rounded-full transition-all duration-500"
                    style={{
                      width: `${
                        (roomAllocations.filter(
                          (a) => a.idKamar && a.idKamar !== ""
                        ).length /
                          roomAllocations.length) *
                        100
                      }%`,
                    }}
                  ></div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t">
              <button
                onClick={processCheckin}
                disabled={
                  loading ||
                  roomAllocations.some(
                    (allocation) =>
                      !allocation.idKamar || allocation.idKamar === ""
                  ) ||
                  roomAllocations.length === 0
                }
                className="flex-1 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-medium transition-all duration-200 flex items-center justify-center"
              >
                {loading ? (
                  <>
                    <Clock className="animate-spin h-5 w-5 mr-2" />
                    Processing Check-in...
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-5 w-5 mr-2" />
                    Complete Check-in (
                    {
                      roomAllocations.filter(
                        (a) => a.idKamar && a.idKamar !== ""
                      ).length
                    }
                    /{roomAllocations.length})
                  </>
                )}
              </button>

              <button
                onClick={handleBackToBookings}
                className="px-6 py-3 bg-gray-500 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors flex items-center justify-center"
              >
                <ArrowLeft className="h-5 w-5 mr-2" />
                Back to Bookings
              </button>
            </div>

            {/* Validation Message */}
            {roomAllocations.some(
              (allocation) => !allocation.idKamar || allocation.idKamar === ""
            ) &&
              roomAllocations.length > 0 && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-center text-yellow-800">
                    <AlertCircle className="h-5 w-5 mr-2" />
                    <span className="font-medium">
                      Please assign all rooms before proceeding with check-in
                    </span>
                  </div>
                </div>
              )}
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-400 rounded-lg p-4 flex items-start">
            <AlertCircle className="h-5 w-5 text-red-500 mr-3 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <h4 className="text-red-800 font-medium mb-1">Error Occurred</h4>
              <p className="text-red-700 text-sm">{error}</p>
              <button
                onClick={() => setError(null)}
                className="mt-2 text-sm text-red-600 hover:text-red-800 underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Success Result */}
        {checkinResult && (
          <div className="bg-green-50 border-l-4 border-green-400 rounded-lg p-6">
            <div className="flex items-start">
              <CheckCircle className="h-6 w-6 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <h4 className="text-green-800 font-semibold text-lg mb-2">
                  🎉 Check-in Successful!
                </h4>
                <p className="text-green-700 text-sm mb-4">
                  {checkinResult.msg}
                </p>
                <p className="text-green-600 text-xs mb-4">
                  You will be redirected to the bookings list in 3 seconds...
                </p>

                {checkinResult.informasiPemesanan && (
                  <div className="mb-4 p-4 bg-white rounded-lg border border-green-200">
                    <h5 className="font-medium text-green-800 mb-3 flex items-center">
                      <User className="h-4 w-4 mr-2" />
                      Booking Information
                    </h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      <div>
                        Customer:{" "}
                        <span className="font-medium">
                          {checkinResult.informasiPemesanan.namaPelanggan}
                        </span>
                      </div>
                      <div>
                        Check-in:{" "}
                        <span className="font-medium">
                          {checkinResult.informasiPemesanan.tanggalCheckin}
                        </span>
                      </div>
                      <div>
                        Check-out:{" "}
                        <span className="font-medium">
                          {checkinResult.informasiPemesanan.tanggalCheckout}
                        </span>
                      </div>
                      <div>
                        Guests:{" "}
                        <span className="font-medium">
                          {checkinResult.informasiPemesanan.jumlahTamu}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {checkinResult.roomAllocations && (
                  <div className="p-4 bg-white rounded-lg border border-green-200">
                    <h5 className="font-medium text-green-800 mb-3 flex items-center">
                      <Hotel className="h-4 w-4 mr-2" />
                      Room Assignments
                    </h5>
                    <div className="space-y-2">
                      {checkinResult.roomAllocations.map((room, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between py-2 px-3 bg-green-50 rounded border border-green-200"
                        >
                          <div className="flex items-center">
                            <Bed className="h-4 w-4 mr-2 text-green-600" />
                            <span className="font-medium">
                              Room {room.nomorKamar}
                            </span>
                            <span className="text-gray-600 ml-2">
                              ({room.namaTypeKamar})
                            </span>
                          </div>
                          <span className="text-green-700 font-medium">
                            {room.hargaKamar}/night
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CheckinTest;
