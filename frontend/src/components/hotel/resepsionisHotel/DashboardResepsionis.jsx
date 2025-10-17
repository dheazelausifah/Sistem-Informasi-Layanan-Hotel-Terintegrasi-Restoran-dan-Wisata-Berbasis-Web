import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Header from "./HeaderResepsionis";
import SidebarResepsionis from "./SidebarResepsionis";
import bedIcon from "../../../assets/img/badDashboarad.png";
// Import semua gambar kamar dari assets
import standarRoomImg from "../../../assets/img/standarRoom.png";
import twinRoomImg from "../../../assets/img/twinRoom.png";
import suiteRoomImg from "../../../assets/img/suiteRoom.png";

const DashboardResepsionis = () => {
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState({
    statistics: {
      availableRooms: 0,
      todayCheckIn: 0,
      todayCheckOut: 0,
      unpaidOrders: 0,
    },
    roomDetails: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showFacilitiesModal, setShowFacilitiesModal] = useState(false);
  const [selectedRoomName, setSelectedRoomName] = useState("");

  // Function untuk mendapatkan gambar berdasarkan nama kamar
  const getRoomImage = (roomName) => {
    const roomNameLower = roomName.toLowerCase();

    if (roomNameLower.includes("suite")) {
      return suiteRoomImg;
    } else if (roomNameLower.includes("twin")) {
      return twinRoomImg;
    } else if (roomNameLower.includes("standard")) {
      return standarRoomImg;
    } else {
      // Default ke standard room jika tidak cocok
      return standarRoomImg;
    }
  };

  // Fetch dashboard data from API
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/dashboard`
        );

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          throw new Error("Server returned HTML instead of JSON");
        }

        const result = await response.json();

        if (result.success) {
          const updatedData = {
            ...result.data,
            roomDetails: result.data.roomDetails.map((room) => ({
              ...room,
              image: getRoomImage(room.name),
            })),
          };
          setDashboardData(updatedData);
        } else {
          throw new Error(result.message || "Failed to fetch data");
        }
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
        setError(err.message);

        // Fallback data untuk development/testing
        setDashboardData({
          statistics: {
            availableRooms: 8,
            todayCheckIn: 2,
            todayCheckOut: 1,
            unpaidOrders: 1,
          },
          roomDetails: [
            {
              name: "Standard Double Room",
              capacity: 2,
              roomSize: "160 sqft",
              available: "Sisa 6 Kamar!",
              availableCount: 6,
              price: "Rp106.104",
              priceNumeric: 106104,
              facilities: [
                "🛏️ 1 kasur double",
                "🏡 Balkon/teras",
                "🚭 Bebas asap rokok",
                "🚿 Shower",
              ],
              image: standarRoomImg,
              isAvailable: true,
            },
            {
              name: "Standard Twin Room",
              capacity: 2,
              roomSize: "180 sqft",
              available: "Kamar Habis!",
              availableCount: 0,
              price: "Rp106.104",
              priceNumeric: 106104,
              facilities: [
                "🛏️ 2 kasur single",
                "🏡 Balkon/teras",
                "🚭 Bebas asap rokok",
                "🚿 Shower",
              ],
              image: twinRoomImg,
              isAvailable: false,
            },
            {
              name: "Suite Superior Room",
              capacity: 3,
              roomSize: "250 sqft",
              available: "Sisa 3 Kamar!",
              availableCount: 3,
              price: "Rp190.987",
              priceNumeric: 190987,
              facilities: [
                "🛏️ 1 kasur single & 1 kasur double",
                "🏡 Balkon/teras",
                "🚭 Bebas asap rokok",
                "🚿 Shower",
              ],
              image: suiteRoomImg,
              isAvailable: true,
            },
          ],
        });
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Handle More Info button click dengan navigasi
  const handleMoreInfo = (type) => {
    switch (type) {
      case "available-rooms":
        navigate("/resepsionis/hotel/dashboard");
        break;
      case "todays-checkin":
        navigate("/resepsionis/hotel/checkin-status");
        break;
      case "todays-checkout":
        navigate("/resepsionis/hotel/checkout");
        break;
      case "unpaid-orders":
        navigate("/resepsionis/hotel/booking-status");
        break;
      default:
        console.log("Unknown type:", type);
    }
  };

  // Handle show all facilities
  const handleShowAllFacilities = (roomName) => {
    setSelectedRoomName(roomName);
    setShowFacilitiesModal(true);
  };

  // Static facilities data untuk tampilan informasi
  const getStaticFacilities = () => {
    return {
      "Kamar mandi & perlengkapan mandi": [
        "Cermin",
        "Handuk",
        "Kamar mandi pribadi",
        "Shower",
        "Air panas",
      ],
      Hiburan: [
        "Telepon",
        "TV satelit/kabel",
        "WiFi gratis di semua kamar",
        "TV layar datar",
      ],
      Kenyamanan: [
        "AC",
        "Kipas angin",
        "Layanan dibangunkan tidur",
        "Linen",
        "Soket dekat kasur",
        "Meja kerja",
      ],
      "Makanan dan minuman": ["Meja makan", "Mini bar", "Kulkas mini"],
      "Tata ruang & furnitur": [
        "Area tempat duduk",
        "Furnitur outdoor",
        "Jendela",
        "Lantai ubin/marmer",
        "Meja",
        "Ruang makan terpisah",
        "Balkon/teras",
      ],
      "Pakaian dan Binatu": [
        "Fasilitas setrika",
        "Lemari pakaian",
        "Gantungan baju",
      ],
      "Fasilitas keamanan dan keselamatan": [
        "Fitur keselamatan/keamanan",
        "Pemadam api",
        "Brankas",
        "Kunci kartu",
      ],
    };
  };

  // Facilities Modal Component
  const FacilitiesModal = () => {
    if (!showFacilitiesModal) return null;

    const staticFacilities = getStaticFacilities();

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4">
          <div className="flex justify-between items-center p-6 border-b">
            <h2 className="text-xl font-semibold text-gray-800">
              Fasilitas Lengkap
            </h2>
            <button
              onClick={() => setShowFacilitiesModal(false)}
              className="text-gray-500 hover:text-gray-700"
            >
              <span className="text-2xl">&times;</span>
            </button>
          </div>

          <div className="p-6 overflow-y-auto max-h-[60vh]">
            <p className="text-sm text-gray-600 mb-6">{selectedRoomName}</p>

            {Object.entries(staticFacilities).map(([category, facilities]) => (
              <div key={category} className="mb-6">
                <h3 className="font-semibold text-gray-800 mb-3">{category}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {facilities.map((facility, index) => (
                    <div
                      key={index}
                      className="flex items-center text-sm text-gray-600"
                    >
                      <span className="w-2 h-2 bg-gray-400 rounded-full mr-3"></span>
                      {facility}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="p-6 border-t bg-gray-50">
            <button
              onClick={() => setShowFacilitiesModal(false)}
              className="w-full bg-blue-500 text-white py-3 px-4 rounded-lg hover:bg-blue-600 transition-colors"
            >
              Kembali
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex h-screen text-xs md:text-sm">
        <SidebarResepsionis />
        <div className="flex-1 overflow-auto px-4 py-4 pt-20">
          <Header />
          <div className="flex-1 overflow-auto p-4">
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading dashboard data...</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen text-xs md:text-sm">
        <SidebarResepsionis />
        <div className="flex-1 overflow-auto px-4 py-4 mt-16">
          <Header />
          <div className="flex-1 overflow-auto pt-20 mt-4">
            <div className="flex items-center justify-center h-24">
              <div className="text-center">
                <div className="text-red-500 text-xl mb-4">⚠️</div>
                <p className="text-red-600 mb-4">Error: {error}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const statisticsCards = [
    {
      title: "Available Room",
      count: dashboardData.statistics.availableRooms,
      color: "bg-[#10834E]",
      infoColor: "bg-[#019450]",
      type: "available-rooms",
    },
    {
      title: "Today's Check-In",
      count: dashboardData.statistics.todayCheckIn,
      color: "bg-[#347AB6]",
      infoColor: "bg-[#2F6EA4]",
      type: "todays-checkin",
    },
    {
      title: "Today's Check-Out",
      count: dashboardData.statistics.todayCheckOut,
      color: "bg-[#EF9841]",
      infoColor: "bg-[#E67F09]",
      type: "todays-checkout",
    },
    {
      title: "Pesanan Belum Dibayar",
      count: dashboardData.statistics.unpaidOrders,
      color: "bg-[#D24B33]",
      infoColor: "bg-[#C93636]",
      type: "unpaid-orders",
    },
  ];

  return (
    <>
      <div className="flex h-screen text-xs md:text-sm">
        <SidebarResepsionis />
        <div className="flex-1 overflow-auto px-4 py-4">
          <Header />
          <div className="mt-4">
            {" "}
            {/* Reduced margin-top */}
            <div className="flex justify-between items-center mb-4 ml-5">
              <h1 className="text-xl font-semibold">Dashboard</h1>
            </div>
            {/* Statistics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 ml-5">
              {statisticsCards.map((item, index) => (
                <div
                  key={index}
                  className={`${item.color} text-white p-3 w-[220px] h-[150px] rounded-lg shadow-md flex flex-col justify-between`}
                >
                  <div className="flex justify-between items-center">
                    <h2 className="text-4xl font-extrabold">{item.count}</h2>
                    <img
                      src={bedIcon}
                      alt="Bed Icon"
                      className="w-14 h-12 opacity-40"
                    />
                  </div>
                  <p className="text-md font-semibold">{item.title}</p>
                  <div
                    className={`${item.infoColor} py-2 w-full rounded-b-lg text-center`}
                  >
                    <button
                      onClick={() => handleMoreInfo(item.type)}
                      className="text-white text-sm font-semibold hover:underline transition-all duration-200"
                    >
                      More Info
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {/* Room Details */}
            <div className="space-y-4">
              {dashboardData.roomDetails.length > 0 ? (
                dashboardData.roomDetails.map((room, index) => (
                  <div
                    key={index}
                    className="bg-white p-4 rounded-md shadow-md flex flex-col md:flex-row justify-between items-center"
                  >
                    {/* Room Info Section */}
                    <div className="flex-1 pr-4">
                      <h3 className="text-lg font-bold">{room.name}</h3>
                      <div className="flex flex-col space-y-1 mt-2">
                        <p className="text-gray-600 text-sm">
                          Kapasitas: {room.capacity || "N/A"} orang
                        </p>
                      </div>
                      <p
                        className={`font-semibold text-sm mt-2 ${
                          room.availableCount > 0
                            ? "text-green-600"
                            : "text-red-500"
                        }`}
                      >
                        {room.available}
                      </p>
                      <div className="mt-2">
                        <p className="text-red-600 text-xl font-bold">
                          {room.price}
                        </p>
                        <p className="text-gray-600 text-sm">
                          Room size: {room.roomSize || "160 sqft"}
                        </p>
                      </div>
                    </div>

                    {/* Facilities Section */}
                    <div className="flex-1 px-4">
                      <h4 className="font-semibold text-sm mb-1">Fasilitas</h4>
                      <ul className="text-gray-600 text-xs">
                        {room.facilities && room.facilities.length > 0 ? (
                          room.facilities.slice(0, 4).map((facility, i) => (
                            <li key={i} className="mb-1">
                              {facility.startsWith("🛏️") ||
                              facility.startsWith("🏡") ||
                              facility.startsWith("🚭") ||
                              facility.startsWith("🚿")
                                ? facility
                                : `• ${facility}`}
                            </li>
                          ))
                        ) : (
                          <li className="text-gray-400">
                            Fasilitas tidak tersedia
                          </li>
                        )}
                      </ul>

                      {/* Selalu tampilkan tombol jika ada fasilitas lebih dari 0 */}
                      {room.facilities && room.facilities.length > 0 && (
                        <button
                          onClick={() => handleShowAllFacilities(room.name)}
                          className="mt-2 text-blue-500 font-semibold underline text-xs"
                        >
                          + Lihat Semua Fasilitas
                        </button>
                      )}
                    </div>

                    {/* Image and Status Section */}
                    <div className="flex flex-col items-center">
                      <img
                        src={room.image}
                        alt={room.name}
                        className="w-[180px] h-[120px] rounded-md object-cover mb-2"
                      />
                      <span
                        className={`text-xs px-2 py-1 rounded ${
                          room.isAvailable
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {room.isAvailable ? "Tersedia" : "Habis"}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-500">Tidak ada data kamar tersedia</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Facilities Modal */}
      <FacilitiesModal />
    </>
  );
};

export default DashboardResepsionis;
