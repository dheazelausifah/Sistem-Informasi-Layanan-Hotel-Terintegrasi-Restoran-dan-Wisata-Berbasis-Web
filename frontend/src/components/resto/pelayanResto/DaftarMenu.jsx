import React, { useEffect, useState } from "react";
import SidebarRestoPelayan from "../sidebarResto/SidebarPelayanResto";
import NavbarPelayan from "../navbarResto/NavbarPelayan";
import {
  FiSearch,
  FiFilter,
  FiRefreshCw,
  FiCoffee,
  FiTag,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";

// Format rupiah
const formatRupiah = (value) =>
  `Rp ${Number(value)
    .toFixed(0)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

const DaftarMenu = () => {
  const [menus, setMenus] = useState([]);
  const [filteredMenus, setFilteredMenus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [jenisFilter, setJenisFilter] = useState("");
  const [kategoriFilter, setKategoriFilter] = useState("");
  const navigate = useNavigate(); // ✅ Deklarasikan navigate di dalam komponen
  // ✅ Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/login/resto");
    } else {
      setLoading(false); // lanjut render kalau token ada
    }
  }, [navigate]);

  useEffect(() => {
    const fetchMenus = async () => {
      try {
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/allMenu`
        );
        const data = await response.json();
        const processedData = data.map((menu) => ({
          ...menu,
          hargaMenu: menu.hargaMenu !== undefined ? menu.hargaMenu : 0,
        }));
        setMenus(processedData);
        setFilteredMenus(processedData);
      } catch (error) {
        console.error("Error fetching menu:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchMenus();
  }, []);

  useEffect(() => {
    let filtered = [...menus];

    if (searchTerm) {
      filtered = filtered.filter((menu) =>
        menu.namaMenu.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter) {
      filtered = filtered.filter(
        (menu) => menu.statusKetersediaan === statusFilter
      );
    }

    if (jenisFilter) {
      filtered = filtered.filter((menu) => menu.jenisMenu === jenisFilter);
    }

    if (kategoriFilter) {
      filtered = filtered.filter(
        (menu) => menu.kategoriMenu === kategoriFilter
      );
    }

    setFilteredMenus(filtered);
  }, [searchTerm, statusFilter, jenisFilter, kategoriFilter, menus]);

  const handleResetFilters = () => {
    setSearchTerm("");
    setStatusFilter("");
    setJenisFilter("");
    setKategoriFilter("");
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-100">
      <SidebarRestoPelayan />
      <div className="flex flex-col flex-1 overflow-hidden">
        <NavbarPelayan />
        <div className="flex-1 p-4 overflow-hidden">
          {/* Search and Filters - with improved layout structure */}
          <div className="mb-4 bg-white p-3 rounded-lg border border-gray-200">
            <div className="flex flex-col md:flex-row md:items-center md:space-x-4 md:space-y-0 space-y-4">
              {/* Search bar with proper spacing */}
              <div className="relative flex-grow">
                <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Cari menu..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 p-2 border border-gray-200 rounded-lg w-full text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                />
              </div>

              {/* Filter section with responsive layout */}
              <div className="flex flex-wrap gap-2">
                <div className="relative min-w-[120px]">
                  <FiFilter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="pl-9 py-2 pr-8 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-400 appearance-none w-full"
                  >
                    <option value="">Status</option>
                    <option value="tersedia">Tersedia</option>
                    <option value="habis">Habis</option>
                  </select>
                </div>

                <div className="relative min-w-[120px]">
                  <FiCoffee className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <select
                    value={jenisFilter}
                    onChange={(e) => setJenisFilter(e.target.value)}
                    className="pl-9 py-2 pr-8 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-400 appearance-none w-full"
                  >
                    <option value="">Jenis</option>
                    <option value="Makanan">Makanan</option>
                    <option value="Minuman">Minuman</option>
                  </select>
                </div>

                <div className="relative min-w-[120px]">
                  <FiTag className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <select
                    value={kategoriFilter}
                    onChange={(e) => setKategoriFilter(e.target.value)}
                    className="pl-9 py-2 pr-8 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-400 appearance-none w-full"
                  >
                    <option value="">Kategori</option>
                    <option value="Reguler">Reguler</option>
                    <option value="Paket">Paket</option>
                  </select>
                </div>

                <button
                  onClick={handleResetFilters}
                  className="px-3 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition text-sm flex items-center gap-1 whitespace-nowrap"
                >
                  <FiRefreshCw className="w-4 h-4" /> Reset
                </button>
              </div>
            </div>
          </div>

          {/* Scrollable Menu Content */}
          <div className=" bg-white p-3 rounded-lg border border-gray-200 overflow-y-auto h-[calc(100%-80px)]">
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <div className="text-gray-500">Loading menu...</div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {filteredMenus.length > 0 ? (
                  filteredMenus.map((menu) => (
                    <div
                      key={menu.idMenu}
                      className="bg-white rounded-lg shadow-lg border border-gray-200 hover:border-blue-300 transition-transform"
                    >
                      <div className="h-44 sm:h-40 overflow-hidden">
                        {/* Image container without overlaid status */}
                        <div className="w-full h-full p-2">
                          <img
                            src={`${process.env.REACT_APP_API_URL}${menu.fotoMenu}`}
                            alt={menu.namaMenu}
                            className="w-full h-full object-cover rounded-md"
                            style={{
                              objectFit: "cover",
                              objectPosition: "center",
                            }}
                          />
                        </div>
                      </div>
                      <div className="p-3">
                        {/* Nama Menu */}
                        <h3 className="font-medium text-gray-800 text-sm truncate mb-2">
                          {menu.namaMenu}
                        </h3>

                        {/* Kategori di kiri, Status di kanan */}
                        <div className="flex justify-between items-center">
                          <div className="text-gray-500 text-xs truncate max-w-[60%]">
                            {menu.kategoriMenu || "Uncategorized"}
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs ${
                              menu.statusKetersediaan === "tersedia"
                                ? "bg-green-100 text-green-800 "
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {menu.statusKetersediaan === "tersedia"
                              ? "Tersedia"
                              : "Habis"}
                          </span>
                        </div>

                        {/* Harga */}
                        <div className="mt-2 text-blue-600 font-bold text-sm">
                          {formatRupiah(menu.hargaMenu)}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="col-span-full text-center text-gray-500 py-12">
                    Menu tidak ditemukan
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DaftarMenu;
