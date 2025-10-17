import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom"; // Import useNavigate
import { AlertCircle, CheckCircle } from "lucide-react";

// API configuration
const API_CONFIG = {
  baseURL: `${process.env.REACT_APP_API_URL}`,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
};

// Alert component for success and error messages
const AlertPopup = ({ type, message, onClose, onNavigate }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6">
        <div className="flex items-center mb-4">
          {type === "success" ? (
            <CheckCircle className="text-green-500 mr-3" size={24} />
          ) : (
            <AlertCircle className="text-red-500 mr-3" size={24} />
          )}
          <h3 className="text-lg font-medium">
            {type === "success" ? "Success" : "Error"}
          </h3>
        </div>

        <div className="mb-6">
          {typeof message === "string" ? (
            <p>{message}</p>
          ) : (
            <div>
              <p className="mb-2">{message.main}</p>
              {message.details && (
                <div className="mt-2 p-3 bg-gray-50 rounded text-sm">
                  <pre className="whitespace-pre-wrap">
                    {JSON.stringify(message.details, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end space-x-2">
          {type === "success" && onNavigate ? (
            <>
              <button
                onClick={onClose}
                className="px-4 py-2 border border-red-300 text-red-600 rounded hover:bg-red-50 transition duration-200"
              >
                Close
              </button>
            </>
          ) : (
            <button
              onClick={onClose}
              className={`px-4 py-2 rounded text-white ${
                type === "success"
                  ? "bg-green-500 hover:bg-green-600"
                  : "bg-blue-500 hover:bg-blue-600"
              }`}
            >
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// Simple room selection modal component
const SimpleRoomSelectionModal = ({
  roomType,
  availableRooms,
  onSelect,
  onClose,
  remainingToSelect,
  alreadySelectedIds = [],
}) => {
  const [selectedRooms, setSelectedRooms] = useState([]);

  // Filter out rooms that have already been selected
  const availableRoomsFiltered = availableRooms.filter(
    (room) =>
      !alreadySelectedIds.includes(room.idKamar) && room.status === "tersedia"
  );

  const handleAddRoom = () => {
    if (
      selectedRooms.length < remainingToSelect &&
      availableRoomsFiltered.length > selectedRooms.length
    ) {
      setSelectedRooms((prev) => [...prev, null]);
    }
  };

  const handleRoomChange = (index, room) => {
    setSelectedRooms((prev) => {
      const newSelection = [...prev];
      newSelection[index] = room;
      return newSelection;
    });
  };

  const handleRemoveRoom = (index) => {
    setSelectedRooms((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    const validRooms = selectedRooms.filter((room) => room !== null);

    if (validRooms.length === 0) {
      alert("Please select at least one room before proceeding");
      return;
    }

    onSelect(validRooms);
    onClose();
  };

  const currentlySelectedIds = selectedRooms
    .filter((room) => room !== null)
    .map((room) => room.idKamar);

  const remainingAvailableRooms = availableRoomsFiltered.filter(
    (room) => !currentlySelectedIds.includes(room.idKamar)
  );

  useEffect(() => {
    if (
      selectedRooms.length === 0 &&
      remainingToSelect > 0 &&
      availableRoomsFiltered.length > 0
    ) {
      setSelectedRooms([null]);
    }
  }, [availableRoomsFiltered, remainingToSelect]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full">
        <div className="flex justify-between items-center p-4 border-b">
          <h3 className="text-lg font-medium">
            Pilih Nomor Kamar ({remainingToSelect} kamar)
          </h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        </div>

        <div className="p-4">
          <p className="mb-4">
            Pilih {remainingToSelect} nomor kamar untuk tipe{" "}
            {roomType.namaTypeKamar} (Kode: {roomType.idTypeKamar}):
          </p>

          {availableRoomsFiltered.length > 0 ? (
            <div className="mb-4 space-y-3 max-h-60 overflow-y-auto">
              {selectedRooms.map((selectedRoom, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <select
                    value={selectedRoom ? selectedRoom.idKamar : ""}
                    onChange={(e) => {
                      const roomId = e.target.value;
                      const room = availableRoomsFiltered.find(
                        (r) => r.idKamar === roomId
                      );
                      handleRoomChange(index, room);
                    }}
                    className="flex-1 border rounded p-2"
                  >
                    <option value="">Pilih Kamar</option>
                    {selectedRoom &&
                      !remainingAvailableRooms.find(
                        (r) => r.idKamar === selectedRoom.idKamar
                      ) && (
                        <option value={selectedRoom.idKamar}>
                          Kamar {selectedRoom.nomorKamar} -{" "}
                          {selectedRoom.status}
                        </option>
                      )}
                    {remainingAvailableRooms.map((room) => (
                      <option key={room.idKamar} value={room.idKamar}>
                        Kamar {room.nomorKamar} - {room.status}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => handleRemoveRoom(index)}
                    className="p-2 text-red-500 hover:text-red-700"
                  >
                    ✕
                  </button>
                </div>
              ))}

              {selectedRooms.length < remainingToSelect && (
                <button
                  onClick={handleAddRoom}
                  className="w-full p-2 border border-dashed border-gray-300 rounded text-gray-500 hover:bg-gray-50"
                >
                  + Tambah Kamar
                </button>
              )}
            </div>
          ) : (
            <p className="text-center text-red-500 py-4">
              Tidak ada kamar yang tersedia
            </p>
          )}

          <div className="flex justify-between items-center mt-4">
            <div className="text-sm">
              {selectedRooms.filter((r) => r !== null).length} dari{" "}
              {remainingToSelect} kamar dipilih
            </div>
            <div className="flex space-x-2">
              <button
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
              >
                Batal
              </button>
              <button
                onClick={handleSubmit}
                disabled={selectedRooms.filter((r) => r !== null).length === 0}
                className={`px-4 py-2 rounded text-white ${
                  selectedRooms.filter((r) => r !== null).length > 0
                    ? "bg-green-500 hover:bg-green-600"
                    : "bg-gray-300 cursor-not-allowed"
                }`}
              >
                Pilih Kamar
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Main Component
const AssignRooms = ({
  idBooking,
  checkInDate,
  checkOutDate,
  roomDetails,
  roomTypeIds,
  onSubmit,
  onCancel,
}) => {
  // Add navigate hook
  const navigate = useNavigate();

  const [roomAssignments, setRoomAssignments] = useState({});
  const [showModal, setShowModal] = useState(false);
  const [activeSelection, setActiveSelection] = useState(null);
  const [availableRoomsData, setAvailableRoomsData] = useState({});
  const [loading, setLoading] = useState({});
  const [error, setError] = useState({});
  const [alert, setAlert] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [idTypes, setIdTypes] = useState("");

  // Single, unified request function
  const makeAPIRequest = async (endpoint, data = null, method = "GET") => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.timeout);

    try {
      const config = {
        method,
        headers: API_CONFIG.headers,
        signal: controller.signal,
      };

      if (data && (method === "POST" || method === "PUT")) {
        config.body = JSON.stringify(data);
      }

      const response = await fetch(`${API_CONFIG.baseURL}${endpoint}`, config);
      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (err) {
      clearTimeout(timeoutId);
      if (err.name === "AbortError") {
        throw new Error("Request timeout");
      }
      throw err;
    }
  };

  // Fetch available rooms
  const fetchAvailableRooms = async (typeId) => {
    if (availableRoomsData[typeId] || loading[typeId]) return;

    setLoading((prev) => ({ ...prev, [typeId]: true }));
    setError((prev) => ({ ...prev, [typeId]: null }));

    try {
      const formattedCheckIn = formatDateForAPI(checkInDate);
      const formattedCheckOut = formatDateForAPI(checkOutDate);

      const params = new URLSearchParams({
        idTypeKamar: typeId,
        checkInDate: formattedCheckIn,
        checkOutDate: formattedCheckOut,
      });

      const response = await makeAPIRequest(`/availablerooms?${params}`);

      if (response && response.availableRooms) {
        setAvailableRoomsData((prev) => ({
          ...prev,
          [typeId]: response.availableRooms,
        }));
      } else if (response && Array.isArray(response)) {
        setAvailableRoomsData((prev) => ({
          ...prev,
          [typeId]: response,
        }));
      } else {
        setAvailableRoomsData((prev) => ({
          ...prev,
          [typeId]: [],
        }));
        setError((prev) => ({
          ...prev,
          [typeId]: "No available rooms data received",
        }));
      }
    } catch (err) {
      console.error(`Error fetching available rooms for ${typeId}:`, err);
      setError((prev) => ({
        ...prev,
        [typeId]: `Failed to fetch available rooms: ${err.message}`,
      }));
      setAvailableRoomsData((prev) => ({
        ...prev,
        [typeId]: [],
      }));
    } finally {
      setLoading((prev) => ({ ...prev, [typeId]: false }));
    }
  };

  // Format date for API
  const formatDateForAPI = (dateStr) => {
    if (!dateStr) return "";

    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return dateStr;
    }

    if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
      const [day, month, year] = dateStr.split("/");
      return `${year}-${month}-${day}`;
    }

    return dateStr;
  };

  // Open room selection modal
  const openRoomSelection = (typeId) => {
    if (!availableRoomsData[typeId]) {
      fetchAvailableRooms(typeId);
    }

    setActiveSelection(typeId);
    setShowModal(true);
  };

  // Handle room selection from modal
  const handleRoomSelect = (rooms) => {
    if (!activeSelection) return;

    setRoomAssignments((prev) => {
      const currentAssignments = prev[activeSelection] || [];
      return {
        ...prev,
        [activeSelection]: [...currentAssignments, ...rooms],
      };
    });

    setShowModal(false);
  };

  // Utility functions
  const getRoomsNeeded = (typeId) => {
    const roomType = roomDetails?.find((r) => r.idTypeKamar === typeId);
    return roomType ? roomType.jumlahKamar || 1 : 1;
  };

  const getRoomsAssigned = (typeId) => {
    return roomAssignments[typeId]?.length || 0;
  };

  const getRoomsRemaining = (typeId) => {
    return Math.max(0, getRoomsNeeded(typeId) - getRoomsAssigned(typeId));
  };

  const getAllSelectedRoomIds = () => {
    return Object.values(roomAssignments)
      .flat()
      .map((room) => room.idKamar);
  };

  const isRoomTypeComplete = (typeId) => {
    return getRoomsRemaining(typeId) === 0;
  };

  const isFormComplete = () => {
    if (!roomDetails) return false;

    return roomDetails.every((room) => {
      const roomsNeeded = room.jumlahKamar || 1;
      const roomsAssigned = roomAssignments[room.idTypeKamar]?.length || 0;
      return roomsAssigned >= roomsNeeded;
    });
  };

  const removeAssignedRoom = (typeId, roomId) => {
    setRoomAssignments((prev) => {
      if (!prev[typeId]) return prev;

      return {
        ...prev,
        [typeId]: prev[typeId].filter((room) => room.idKamar !== roomId),
      };
    });
  };

  // Navigation handler
  const handleNavigateToCheckInStatus = () => {
    navigate("/resepsionis/hotel/checkin-status");
  };

  // FIXED: Single, clean check-in function
  const handleCheckIn = React.useCallback(async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    try {
      const roomAllocations = roomDetails.flatMap((detail) => {
        const rooms = roomAssignments[detail.idTypeKamar] || [];
        return rooms.map((room) => ({
          idDetailBooking: detail.idDetailBooking,
          idKamar: room.idKamar,
          jenisId: idTypes[detail.idTypeKamar] || "KTP",
        }));
      });
      // Validasi dasar
      if (roomAllocations.length === 0) {
        throw new Error("Belum ada kamar yang dialokasikan");
      }
      // Debounce manual
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/hotel/proses/checkin`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idBooking, roomAllocations }),
          signal: controller.signal,
        }
      );
      clearTimeout(timeout);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Check-in gagal");
      }
      const result = await response.json();
      // Hanya tampilkan alert jika komponen masih mounted
      setAlert({
        type: "success",
        message: "Check-in berhasil diproses!",
      });
    } catch (error) {
      console.error("Check-in error:", error);
      setAlert({
        type: "error",
        message: error.message || "Endpoint check-in tidak ditemukan",
      });
    } finally {
      setIsProcessing(false);
    }
  }, [idBooking, roomDetails, roomAssignments, isProcessing, idTypes]);
  // Handle form submission
  const handleSubmit = React.useCallback(
    (e) => {
      e?.preventDefault(); // Jika menggunakan form
      if (!isFormComplete()) {
        setAlert({ type: "error", message: "Harap alokasikan semua kamar" });
        return;
      }
      handleCheckIn();
    },
    [isFormComplete, handleCheckIn]
  );
  // Function to handle ID type change
  const handleIdTypeChange = (idTypeKamar, jenisId) => {
    setIdTypes((prev) => ({ ...prev, [idTypeKamar]: jenisId }));
  };

  const closeAlert = () => {
    setAlert(null);
  };

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-4">Assign Rooms for Check-in</h2>
      <p className="mb-4 text-gray-600">
        Booking ID: {idBooking} | Check-in: {checkInDate} | Check-out:{" "}
        {checkOutDate}
      </p>

      <div className="bg-white rounded-lg shadow">
        <div className="p-1">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-2">ROOM TYPE</th>
                <th className="text-center py-2">QUANTITY</th>
                <th className="text-left py-2">PRICE PER ROOM</th>
                <th className="text-left py-2">SUBTOTAL</th>
                <th className="text-left py-2">STATUS</th>
                <th className="text-left py-2">JENIS ID</th>
                <th className="text-left py-2">ACTION</th>
              </tr>
            </thead>
            <tbody>
              {roomDetails &&
                roomDetails.map((roomType, idx) => {
                  const assignedRooms =
                    roomAssignments[roomType.idTypeKamar] || [];
                  const totalAssigned = assignedRooms.length;
                  const totalNeeded = roomType.jumlahKamar || 1;
                  const isComplete = totalAssigned >= totalNeeded;

                  return (
                    <tr key={idx} className="border-b border-gray-100">
                      <td className="py-3">
                        {roomType.namaTypeKamar ||
                          `Room Type ${roomType.idTypeKamar}`}
                      </td>
                      <td className="py-3">{totalNeeded}</td>
                      <td className="py-3">
                        Rp {(roomType.hargaKamar || 0).toLocaleString()}
                      </td>
                      <td className="py-3">
                        Rp {(roomType.subtotal || 0).toLocaleString()}
                      </td>
                      <td className="py-3">
                        <span
                          className={`py-1 px-2 text-xs font-medium rounded-full ${
                            isComplete
                              ? "bg-green-100 text-green-800"
                              : "bg-yellow-100 text-yellow-800"
                          }`}
                        >
                          {totalAssigned}/{totalNeeded} Teralokasi
                        </span>
                      </td>
                      <td className="py-3">
                        <select
                          className="border border-gray-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={idTypes[roomType.idTypeKamar] || "KTP"} // default "KTP"
                          onChange={(e) =>
                            handleIdTypeChange(
                              roomType.idTypeKamar,
                              e.target.value
                            )
                          }
                        >
                          <option value="">Pilih Jenis ID</option>
                          <option value="KTP">KTP</option>
                          <option value="Passport">Passport</option>
                        </select>
                      </td>

                      <td className="py-3">
                        <button
                          onClick={() =>
                            openRoomSelection(roomType.idTypeKamar)
                          }
                          disabled={isProcessing}
                          className={`py-1 px-3 rounded text-sm ${
                            isComplete
                              ? "bg-green-500 hover:bg-green-600 text-white"
                              : "bg-blue-500 hover:bg-blue-600 text-white"
                          } disabled:bg-gray-400 disabled:cursor-not-allowed`}
                        >
                          {isComplete ? "Ubah Kamar" : "Pilih Nomor Kamar"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Room Assignment Status Panel */}
      {Object.keys(roomAssignments).length > 0 && (
        <div className="mt-6 bg-white rounded-lg shadow p-4">
          <h3 className="font-medium text-lg mb-3">Room Assignment Status</h3>

          {roomDetails &&
            roomDetails.map((roomType, idx) => {
              const assignedRooms = roomAssignments[roomType.idTypeKamar] || [];

              return (
                <div key={idx} className="mb-4">
                  <h4 className="font-medium">
                    {roomType.namaTypeKamar ||
                      `Room Type ${roomType.idTypeKamar}`}
                  </h4>

                  {assignedRooms.length > 0 ? (
                    <div className="mt-2">
                      {assignedRooms.map((room, roomIdx) => (
                        <div
                          key={roomIdx}
                          className="flex items-center justify-between py-1 px-3 bg-gray-50 rounded mb-1"
                        >
                          <span className="text-sm text-green-600">
                            Room {room.nomorKamar}
                          </span>
                          <button
                            onClick={() =>
                              removeAssignedRoom(
                                roomType.idTypeKamar,
                                room.idKamar
                              )
                            }
                            disabled={isProcessing}
                            className="text-xs text-red-500 hover:text-red-700 disabled:text-gray-400"
                          >
                            Hapus
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center py-1">
                      <span className="text-sm text-amber-500">
                        Belum Dialokasikan
                      </span>
                    </div>
                  )}

                  {getRoomsRemaining(roomType.idTypeKamar) > 0 && (
                    <div className="mt-1 text-xs text-red-500">
                      Perlu alokasi {getRoomsRemaining(roomType.idTypeKamar)}{" "}
                      kamar lagi
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex justify-end mt-6 space-x-3">
        <button
          onClick={onCancel}
          disabled={isProcessing}
          className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 disabled:bg-gray-200 disabled:cursor-not-allowed"
        >
          Cancel
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleSubmit();
          }}
          disabled={!isFormComplete() || isProcessing}
          className={`px-4 py-2 rounded text-white ${
            isFormComplete() && !isProcessing
              ? "bg-green-600 hover:bg-green-700"
              : "bg-gray-400 cursor-not-allowed"
          }`}
        >
          {isProcessing ? (
            <>
              <svg
                className="animate-spin -ml-1 mr-2 h-4 w-4 text-white inline"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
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
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
              Processing...
            </>
          ) : (
            "Confirm Check-in"
          )}
        </button>
      </div>

      {/* Room Selection Modal */}
      {showModal && activeSelection && (
        <SimpleRoomSelectionModal
          roomType={
            roomDetails.find((r) => r.idTypeKamar === activeSelection) || {
              namaTypeKamar: "Room",
              idTypeKamar: activeSelection,
            }
          }
          availableRooms={availableRoomsData[activeSelection] || []}
          onSelect={handleRoomSelect}
          onClose={() => setShowModal(false)}
          remainingToSelect={getRoomsRemaining(activeSelection)}
          alreadySelectedIds={getAllSelectedRoomIds()}
        />
      )}

      {/* Alert Popup with Navigation */}
      {alert && (
        <AlertPopup
          type={alert.type}
          message={alert.message}
          onClose={closeAlert}
          onNavigate={
            alert.type === "success" ? handleNavigateToCheckInStatus : null
          }
        />
      )}

      {/* Loading indicator */}
      {Object.values(loading).some(Boolean) && !alert && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-40">
          <div className="bg-white p-5 rounded-lg shadow">
            <div className="flex items-center">
              <svg
                className="animate-spin h-5 w-5 mr-3 text-blue-500"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v2a6 6 0 00-6 6h2z"
                ></path>
              </svg>
              <span>Loading...</span>
            </div>
          </div>
        </div>
      )}

      {/* Error message display */}
      {activeSelection && error[activeSelection] && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded text-red-700">
          <p className="font-medium">Error loading available rooms:</p>
          <p>{error[activeSelection]}</p>
          <button
            onClick={() => fetchAvailableRooms(activeSelection)}
            className="mt-2 text-blue-600 hover:text-blue-800"
          >
            Try Again
          </button>
        </div>
      )}
    </div>
  );
};

export default AssignRooms;
