import React, { useState, useEffect } from "react";
import Sidebar from "../sidebar/sidebarLoket";
import { Bell, User2, Coffee, Wifi, Tv, Bath, Car, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";

const MenuHotelWisata = () => {
  const [typeKamar, setTypeKamar] = useState([]);
  const [availableRooms, setAvailableRooms] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  // Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        // Fetch type kamar
        const typeResponse = await fetch(
          `${process.env.REACT_APP_API_URL}/allTypeKamar`
        );
        if (!typeResponse.ok) {
          throw new Error(`HTTP error! Status: ${typeResponse.status}`);
        }
        const typeData = await typeResponse.json();

        // Pastikan typeData adalah array
        if (!Array.isArray(typeData)) {
          throw new Error("Data type kamar tidak valid");
        }

        setTypeKamar(typeData);

        // Fetch kamar untuk mendapatkan status ketersediaan
        const kamarResponse = await fetch(
          `${process.env.REACT_APP_API_URL}/allKamar`
        );
        if (!kamarResponse.ok) {
          throw new Error(`HTTP error! Status: ${kamarResponse.status}`);
        }
        const kamarData = await kamarResponse.json();

        // Pastikan kamarData adalah array
        if (!Array.isArray(kamarData)) {
          console.warn("kamarData bukan array:", kamarData);
          // Jika response berbentuk object dengan property data
          const actualKamarData = kamarData.data || kamarData.kamar || [];
          if (!Array.isArray(actualKamarData)) {
            throw new Error("Data kamar tidak valid atau tidak ditemukan");
          }
          // Gunakan data yang benar
          const availabilityMap = {};
          typeData.forEach((type) => {
            const availableRoomsForType = actualKamarData.filter(
              (kamar) =>
                kamar.idTypeKamar === type.idTypeKamar &&
                kamar.statusKamar === "tersedia"
            ).length;
            availabilityMap[type.idTypeKamar] = availableRoomsForType;
          });
          setAvailableRooms(availabilityMap);
        } else {
          // Buat mapping idTypeKamar ke jumlah kamar tersedia
          const availabilityMap = {};
          typeData.forEach((type) => {
            const availableRoomsForType = kamarData.filter(
              (kamar) =>
                kamar.idTypeKamar === type.idTypeKamar &&
                kamar.statusKamar === "tersedia"
            ).length;
            availabilityMap[type.idTypeKamar] = availableRoomsForType;
          });
          setAvailableRooms(availabilityMap);
        }

        setLoading(false);
      } catch (error) {
        console.error("Gagal mengambil data:", error);
        setError(`Gagal memuat data: ${error.message}`);
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const toggleNotifications = () => {
    setShowNotifications(!showNotifications);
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

  const currentDate = new Date();

  // Filter kamar berdasarkan pencarian
  const filteredKamar = typeKamar.filter((item) =>
    item.namaTypeKamar.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Helper function untuk menampilkan ikon fasilitas
  const renderFacilityIcon = (facility) => {
    const facilityLower = facility.toLowerCase();
    if (facilityLower.includes("wifi")) return <Wifi className="h-4 w-4" />;
    if (facilityLower.includes("tv")) return <Tv className="h-4 w-4" />;
    if (facilityLower.includes("kamar mandi"))
      return <Bath className="h-4 w-4" />;
    if (facilityLower.includes("parkir")) return <Car className="h-4 w-4" />;
    if (facilityLower.includes("kopi")) return <Coffee className="h-4 w-4" />;
    if (facilityLower.includes("telpon")) return <Phone className="h-4 w-4" />;
    return null;
  };

  if (loading || error) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          {loading ? (
            <p className="text-gray-600">Memuat data tipe kamar...</p>
          ) : (
            <p className="text-red-500">{error}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <Sidebar />

      {/* Konten utama */}
      <div className="flex-1 flex flex-col h-full">
        {/* Header */}
        <div className="bg-sky-100 shadow-md">
          <div className="flex justify-between items-center p-4 border-b">
            <div className="text-xl font-bold text-gray-800">
              PEMESANAN HOTEL
            </div>
            <div className="flex items-center space-x-4">
              {/* <div className="relative cursor-pointer" onClick={toggleNotifications}>
                <Bell className="h-6 w-6 text-gray-700" />
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-64 bg-white border rounded-md shadow-lg z-10">
                    <div className="p-3 border-b">
                      <h3 className="font-semibold">Notifikasi</h3>
                    </div>
                    <div className="p-3">
                      <p className="text-sm text-gray-600">Tidak ada notifikasi baru</p>
                    </div>
                  </div>
                )}
              </div> */}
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

          {/* Subjudul */}
          <div className="bg-sky-300 p-4 shadow-inner">
            <h2 className="font-semibold text-gray-800">PILIHAN KAMAR</h2>
          </div>
        </div>

        {/* Search bar */}
        <div className="bg-white p-4 shadow-sm">
          <div className="max-w-md mx-auto">
            <div className="relative flex items-center">
              <input
                type="text"
                className="w-full border rounded-md py-2 px-4 pr-10 focus:outline-none focus:ring-2 focus:ring-blue-300"
                placeholder="Cari Kamar..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                <svg
                  className="h-5 w-5 text-gray-400"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Konten scrollable - Daftar Kamar */}
        <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredKamar.length > 0 ? (
              filteredKamar.map((item) => {
                const roomsAvailable = availableRooms[item.idTypeKamar] || 0;
                const isAvailable = roomsAvailable > 0;

                return (
                  <div
                    key={item.idTypeKamar}
                    className="bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow"
                  >
                    {/* Gambar Kamar */}
                    <div className="relative h-48 bg-gray-100">
                      <img
                        src={`${process.env.REACT_APP_API_URL}${item.imageTypeKamar}`}
                        alt={item.namaTypeKamar}
                        className="w-full h-full object-cover object-center"
                        onError={(e) => {
                          e.target.src = "/placeholder.jpg";
                        }}
                      />
                      {/* Badge status kamar */}
                      <div
                        className={`absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-medium ${
                          isAvailable
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {isAvailable
                          ? `Tersedia (${roomsAvailable})`
                          : "Tidak Tersedia"}
                      </div>
                    </div>

                    {/* Detail Kamar */}
                    <div className="p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="text-lg font-semibold text-gray-800">
                          {item.namaTypeKamar}
                        </h3>
                        <div className="text-right">
                          <div className="text-xs text-gray-500">
                            Harga per malam
                          </div>
                          <div className="text-base font-bold text-green-600">
                            Rp {parseInt(item.hargaKamar).toLocaleString()}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center mb-3 text-sm text-gray-600">
                        <span>Kapasitas: {item.kapasitasKamar} orang</span>
                      </div>

                      {/* Fasilitas */}
                      <div className="mb-4">
                        <h4 className="text-xs font-medium text-gray-500 mb-1">
                          Fasilitas Kamar:
                        </h4>
                        <div className="flex flex-wrap gap-1">
                          {item.fasilitasKamar &&
                            item.fasilitasKamar
                              .split(",")
                              .slice(0, 3)
                              .map((facility, index) => (
                                <div
                                  key={index}
                                  className="flex items-center bg-blue-50 text-blue-700 px-2 py-1 rounded-full text-xs"
                                >
                                  {renderFacilityIcon(facility.trim())}
                                  <span className="ml-1">
                                    {facility.trim()}
                                  </span>
                                </div>
                              ))}
                          {item.fasilitasKamar &&
                            item.fasilitasKamar.split(",").length > 3 && (
                              <div className="flex items-center bg-gray-50 text-gray-500 px-2 py-1 rounded-full text-xs">
                                <span>
                                  +{item.fasilitasKamar.split(",").length - 3}{" "}
                                  lainnya
                                </span>
                              </div>
                            )}
                        </div>
                      </div>

                      {isAvailable ? (
                        <Link
                          to={`/loket/datapesananhotel/${item.idTypeKamar}`}
                        >
                          <button className="w-full bg-green-500 hover:bg-green-600 text-white text-sm px-3 py-2 rounded-md transition">
                            Pesan Kamar
                          </button>
                        </Link>
                      ) : (
                        <button
                          className="w-full bg-gray-300 text-gray-500 text-sm px-3 py-2 rounded-md cursor-not-allowed"
                          disabled
                        >
                          Kamar Tidak Tersedia
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="col-span-full flex justify-center items-center h-64">
                <p className="text-gray-500">
                  Tidak ada tipe kamar yang ditemukan
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MenuHotelWisata;
