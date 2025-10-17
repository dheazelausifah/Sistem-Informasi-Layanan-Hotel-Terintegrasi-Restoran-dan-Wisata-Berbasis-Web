import React, { useState, useEffect } from "react";
import Sidebar from "../sidebar/sidebarLoket";
import { Bell, User2, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";

const MenuRestoWisata = () => {
  const [menuItems, setMenuItems] = useState([]);
  const [filteredItems, setFilteredItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState("Semua Menu");

  // Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  useEffect(() => {
    const fetchMenu = async () => {
      try {
        setLoading(true);
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/allMenu`
        );

        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const data = await response.json();
        setMenuItems(data);
        setFilteredItems(data);
        setLoading(false);
      } catch (error) {
        console.error("Gagal mengambil data menu:", error);
        setError("Gagal memuat data menu. Silakan coba lagi nanti.");
        setLoading(false);
      }
    };

    fetchMenu();
  }, []);

  useEffect(() => {
    filterItems();
  }, [menuItems, searchQuery, activeFilter]);

  const filterItems = () => {
    let result = [...menuItems];

    // Apply search filter
    if (searchQuery) {
      result = result.filter((item) =>
        item.namaMenu.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply category filter
    if (activeFilter !== "Semua Menu") {
      if (activeFilter === "Reguler") {
        result = result.filter((item) => item.kategoriMenu === "Reguler");
      } else if (activeFilter === "Paket") {
        result = result.filter((item) => item.kategoriMenu === "Paket");
      } else if (activeFilter === "Makanan") {
        result = result.filter((item) => item.jenisMenu === "Makanan");
      } else if (activeFilter === "Minuman") {
        result = result.filter((item) => item.jenisMenu === "Minuman");
      } else if (activeFilter === "Tersedia") {
        result = result.filter(
          (item) => item.statusKetersediaan === "tersedia"
        );
      } else if (activeFilter === "Habis") {
        result = result.filter((item) => item.statusKetersediaan === "Habis");
      }
    }

    setFilteredItems(result);
  };

  const handleSearch = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleFilterClick = (filter) => {
    setActiveFilter(filter);
  };

  const toggleNotifications = () => {
    setShowNotifications(!showNotifications);
  };

  const formatDate = () => {
    const options = {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    };
    return new Date().toLocaleDateString("id-ID", options);
  };

  if (loading || error) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          {loading ? (
            <p className="text-gray-600">Memuat data menu...</p>
          ) : (
            <p className="text-red-500">{error}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Sidebar */}
      <Sidebar />

      {/* Main content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header */}
        <div className="bg-sky-100 shadow-md">
          <div className="flex justify-between items-center p-4 border-b">
            <div className="text-xl font-bold text-gray-800">
              MENU RESTO WISATA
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
                  <div className="text-xs text-gray-500">{formatDate()}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Subjudul */}
          <div className="bg-sky-300 p-4 shadow-inner">
            <h2 className="font-semibold text-gray-800">PILIHAN MENU</h2>
          </div>
        </div>

        {/* Search bar and filters */}
        <div className="p-4 bg-white">
          <div className="relative mb-4">
            <input
              type="text"
              placeholder="Cari menu..."
              className="w-full p-2 pl-10 border rounded-md"
              value={searchQuery}
              onChange={handleSearch}
            />
            <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
          </div>

          {/* Filter buttons */}
          <div className="flex gap-2 overflow-x-auto pb-2">
            {[
              "Semua Menu",
              "Makanan",
              "Minuman",
              "Reguler",
              "Paket",
              "Tersedia",
              "Habis",
            ].map((filter) => (
              <button
                key={filter}
                className={`px-3 py-1 rounded-full text-sm whitespace-nowrap ${
                  activeFilter === filter
                    ? "bg-blue-500 text-white"
                    : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                }`}
                onClick={() => handleFilterClick(filter)}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {/* Menu items grid */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-lg shadow-md overflow-hidden"
              >
                <div className="aspect-[4/3] w-full">
                  <img
                    src={`${process.env.REACT_APP_API_URL}${item.fotoMenu}`}
                    alt={item.namaMenu}
                    className="w-full h-full object-cover object-center"
                    onError={(e) => {
                      e.target.src = "/placeholder.jpg";
                    }}
                  />
                </div>
                <div className="p-3">
                  <h3 className="font-medium text-gray-900">{item.namaMenu}</h3>
                  <div className="flex justify-between items-center mt-1">
                    <span className="text-sm text-gray-500">
                      {item.deskripsiMenu}
                    </span>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-sm text-gray-500">
                        {item.kategoriMenu}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-xs rounded-full ${
                          item.statusKetersediaan === "tersedia"
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {item.statusKetersediaan}
                      </span>
                    </div>
                  </div>
                  <p className="text-blue-600 font-semibold mt-1">
                    Rp {parseInt(item.hargaMenu).toLocaleString()}
                  </p>
                  <button
                    className={`mt-2 w-full py-1.5 rounded text-white text-sm ${
                      item.statusKetersediaan === "tersedia"
                        ? "bg-green-500 hover:bg-green-600"
                        : "bg-gray-400 cursor-not-allowed"
                    }`}
                    disabled={item.statusKetersediaan !== "tersedia"}
                    onClick={() =>
                      navigate(`/loket/datapesananresto/${item.idMenu}`)
                    }
                  >
                    Tambah ke Pesanan
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MenuRestoWisata;
