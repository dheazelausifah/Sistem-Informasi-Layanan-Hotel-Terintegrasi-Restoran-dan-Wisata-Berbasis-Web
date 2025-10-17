import React, { useState, useEffect } from "react";
import Sidebar from "../sidebarResto/sidebarResto";
import NavbarAdminResto from "../navbarResto/navbarAdminResto";
import TambahMenu from "./TambahMenu";
import EditMenu from "./EditMenu";
import TambahBerhasil from "../alert/TambahBerhasil";
import EditBerhasil from "../alert/EditBerhasil";
import PeringatanHapus from "../alert/PeringatanHapus";
import HapusBerhasil from "../alert/HapusBerhasil";
import GagalAlert from "../alert/Gagal";
import { useNavigate } from "react-router-dom";

const Menu = () => {
  const [menuData, setMenuData] = useState([]);
  const [search, setSearch] = useState("");
  const [jenisFilter, setJenisFilter] = useState("");
  const [kategoriFilter, setKategoriFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedMenuId, setSelectedMenuId] = useState(null);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isSuccessEditModalOpen, setIsSuccessEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isSuccessDeleteModalOpen, setIsSuccessDeleteModalOpen] =
    useState(false);
  const [isErrorAlertOpen, setIsErrorAlertOpen] = useState(false);
  const navigate = useNavigate();

  // ✅ Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/login/resto");
    }
  }, [navigate]);
  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  useEffect(() => {
    fetchMenuData();
  }, []);

  useEffect(() => {
    console.log("Modal state changed:", isModalOpen);
  }, [isModalOpen]);

  const fetchMenuData = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL}/allMenu`);
      const data = await response.json();
      setMenuData(data);
    } catch (error) {
      console.error("Error fetching menu data:", error);
      setIsErrorAlertOpen(true);
    }
  };

  const handleDeleteClick = (idMenu) => {
    setSelectedMenuId(idMenu);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/deleteMenu/${selectedMenuId}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        throw new Error("Gagal menghapus menu");
      }

      setIsDeleteModalOpen(false);
      setIsSuccessDeleteModalOpen(true);
    } catch (error) {
      console.error("Error deleting menu item:", error);
      setIsDeleteModalOpen(false);
      setIsSuccessDeleteModalOpen(false);
      setIsErrorAlertOpen(true);
    }
  };

  const handleEditClick = (menu) => {
    setSelectedMenuId(menu);
    setIsEditModalOpen(true);
  };

  const formatRupiah = (value) =>
    `Rp ${Number(value)
      .toFixed(0)
      .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

  // Filter data
  const filteredData = menuData.filter(
    (item) =>
      item.namaMenu.toLowerCase().includes(search.toLowerCase()) &&
      (kategoriFilter === "" ||
        item.kategoriMenu.toLowerCase() === kategoriFilter.toLowerCase()) &&
      (jenisFilter === "" ||
        item.jenisMenu.toLowerCase() === jenisFilter.toLowerCase()) &&
      (statusFilter === "" ||
        item.statusKetersediaan.toLowerCase() === statusFilter.toLowerCase())
  );

  // Calculate status counts
  const jumlahTersedia = menuData.filter(
    (item) => item.statusKetersediaan.toLowerCase() === "tersedia"
  ).length;
  const jumlahHabis = menuData.filter(
    (item) => item.statusKetersediaan.toLowerCase() === "habis"
  ).length;
  const jumlahNonaktif = menuData.filter(
    (item) => item.statusKetersediaan.toLowerCase() === "nonaktif"
  ).length;

  // Pagination logic
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentData = filteredData.slice(startIndex, endIndex);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, jenisFilter, kategoriFilter, statusFilter]);

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const renderPagination = () => {
    if (totalPages <= 1) return null;

    const pages = [];
    const maxVisiblePages = 5;

    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    // Previous button
    if (currentPage > 1) {
      pages.push(
        <button
          key="prev"
          onClick={() => handlePageChange(currentPage - 1)}
          className="px-3 py-2 mx-1 text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
        >
          ‹
        </button>
      );
    }

    // Page numbers
    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button
          key={i}
          onClick={() => handlePageChange(i)}
          className={`px-3 py-2 mx-1 rounded-md ${
            i === currentPage
              ? "bg-blue-500 text-white"
              : "text-gray-500 bg-white border border-gray-300 hover:bg-gray-50"
          }`}
        >
          {i}
        </button>
      );
    }

    // Next button
    if (currentPage < totalPages) {
      pages.push(
        <button
          key="next"
          onClick={() => handlePageChange(currentPage + 1)}
          className="px-3 py-2 mx-1 text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
        >
          ›
        </button>
      );
    }

    return (
      <div className="flex items-center justify-between mt-4">
        <div className="text-sm text-gray-700">
          Menampilkan {startIndex + 1} -{" "}
          {Math.min(endIndex, filteredData.length)} dari {filteredData.length}{" "}
          menu
        </div>
        <div className="flex">{pages}</div>
      </div>
    );
  };

  return (
    <div className="flex h-screen bg-white overflow-hidden">
      {/* Sidebar - Fixed */}
      <div className="flex-shrink-0">
        <Sidebar />
      </div>

      {/* Main Content - Scrollable */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Navbar Admin - Fixed */}
        <div className="flex-shrink-0">
          <NavbarAdminResto />
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto bg-gray-50">
          <div className="p-6 space-y-4">
            {/* Informasi Status Menu */}
            <div className="bg-white border border-blue-200 rounded-xl shadow-sm">
              <div className="flex items-center justify-between px-4 py-1 border-b border-blue-100 bg-blue-50">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center mr-3">
                    <svg
                      className="w-4 h-4 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                  <h2 className="text-base font-medium text-blue-800">
                    Status Menu & Total
                  </h2>
                </div>
                <div className="text-right">
                  <span className="text-xs text-blue-600">Total Menu</span>
                  <div className="text-lg font-medium text-blue-700">
                    {menuData.length}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-blue-25">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                  {[
                    {
                      status: "tersedia",
                      label: "Tersedia",
                      count: jumlahTersedia,
                      color: "bg-emerald-100",
                      text: "text-emerald-600",
                    },
                    {
                      status: "habis",
                      label: "Habis",
                      count: jumlahHabis,
                      color: "bg-amber-100",
                      text: "text-amber-600",
                    },
                    {
                      status: "nonaktif",
                      label: "Non-Aktif",
                      count: jumlahNonaktif,
                      color: "bg-red-100",
                      text: "text-red-600",
                    },
                  ].map(({ status, label, count, color, text }) => (
                    <div
                      key={status}
                      className="bg-white rounded-lg p-3 border border-gray-100 hover:shadow-md transition-all duration-200"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span
                          className={`text-xs font-normal ${text} ${color} px-2 py-1 rounded-full`}
                        >
                          {label}
                        </span>
                        <span className="text-lg font-medium text-gray-700">
                          {count}
                        </span>
                      </div>
                      <div className="text-xs text-gray-600">
                        Menu {label.toLowerCase()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Search and Filter */}
            <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
              <div className="flex gap-4">
                <input
                  type="text"
                  placeholder="Cari menu..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="border border-gray-300 p-2 rounded w-1/3 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
                />
                <select
                  className="border border-gray-300 p-2 rounded w-1/4 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
                  value={jenisFilter}
                  onChange={(e) => setJenisFilter(e.target.value)}
                >
                  <option value="">Filter Jenis</option>
                  <option value="Makanan">Makanan</option>
                  <option value="Minuman">Minuman</option>
                </select>
                <select
                  className="border border-gray-300 p-2 rounded w-1/4 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
                  value={kategoriFilter}
                  onChange={(e) => setKategoriFilter(e.target.value)}
                >
                  <option value="">Filter Kategori</option>
                  <option value="Reguler">Reguler</option>
                  <option value="Paket">Paket</option>
                  <option value="Prasmanan">Prasmanan</option>
                </select>
                <select
                  className="border border-gray-300 p-2 rounded w-1/4 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">Filter Status</option>
                  <option value="tersedia">Tersedia</option>
                  <option value="habis">Habis</option>
                  <option value="nonaktif">Non-Aktif</option>
                </select>
                <div className="flex justify-end">
                  <button
                    className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded transition-colors"
                    onClick={() => setIsModalOpen(true)}
                  >
                    Tambah
                  </button>
                </div>
              </div>
            </div>

            {/* Tabel Menu */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full table-fixed border-collapse bg-white text-sm">
                  <thead className="bg-gray-100 sticky top-0 z-10">
                    <tr>
                      {[
                        "ID",
                        "Nama",
                        "Jenis",
                        "Kategori",
                        "Harga",
                        "Deskripsi",
                        "Status",
                        "Foto",
                        "Actions",
                      ].map((header) => (
                        <th
                          key={header}
                          className="px-4 py-2 font-medium text-gray-900 border-b text-left"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {currentData.length > 0 ? (
                      currentData.map((item, index) => (
                        <tr
                          key={item.idMenu}
                          className={`hover:bg-gray-50 ${
                            index % 2 === 0 ? "bg-white" : "bg-gray-50/50"
                          }`}
                        >
                          <td className="px-4 py-2 text-gray-900">
                            {item.idMenu}
                          </td>
                          <td className="px-4 py-2 text-gray-700">
                            {item.namaMenu}
                          </td>
                          <td className="px-4 py-2 text-gray-700">
                            {item.jenisMenu}
                          </td>
                          <td className="px-4 py-2 text-gray-700">
                            {item.kategoriMenu}
                          </td>
                          <td className="px-4 py-2 text-gray-700">
                            {formatRupiah(item.hargaMenu)}
                          </td>
                          <td className="px-4 py-2 text-gray-700">
                            {item.deskripsiMenu}
                          </td>
                          <td className="px-4 py-2">
                            <span
                              className={`px-2 py-0.5 rounded-md text-xs font-medium capitalize
                                ${
                                  item.statusKetersediaan.toLowerCase() ===
                                  "tersedia"
                                    ? "bg-green-200 text-green-800"
                                    : item.statusKetersediaan.toLowerCase() ===
                                      "habis"
                                    ? "bg-yellow-200 text-yellow-800"
                                    : item.statusKetersediaan.toLowerCase() ===
                                      "nonaktif"
                                    ? "bg-red-200 text-red-800"
                                    : "bg-gray-200 text-gray-800"
                                }`}
                            >
                              {item.statusKetersediaan}
                            </span>
                          </td>
                          <td className="px-4 py-2">
                            <div className="w-16 h-16">
                              <img
                                src={`${process.env.REACT_APP_API_URL}${item.fotoMenu}`}
                                alt={item.namaMenu}
                                className="w-full h-full object-cover rounded-md"
                              />
                            </div>
                          </td>
                          <td className="px-4 py-2 flex flex-col space-y-2">
                            <button
                              className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 rounded transition-colors"
                              onClick={() => handleEditClick(item)}
                            >
                              Edit
                            </button>
                            <button
                              className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded transition-colors"
                              onClick={() => handleDeleteClick(item.idMenu)}
                            >
                              Hapus
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan="9"
                          className="text-center py-12 text-gray-500"
                        >
                          <div className="flex flex-col items-center">
                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                              <svg
                                className="w-8 h-8 text-gray-400"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                                />
                              </svg>
                            </div>
                            <p className="text-base font-medium text-gray-600 mb-1">
                              {search ||
                              jenisFilter ||
                              kategoriFilter ||
                              statusFilter
                                ? "Tidak ada menu yang sesuai"
                                : "Belum ada data menu"}
                            </p>
                            <p className="text-sm text-gray-400">
                              {search ||
                              jenisFilter ||
                              kategoriFilter ||
                              statusFilter
                                ? "Coba ubah pencarian atau filter"
                                : "Tambahkan menu baru untuk memulai"}
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {renderPagination()}
            </div>

            {/* Bottom padding untuk scroll yang lebih baik */}
            <div className="h-8"></div>
          </div>
        </div>
      </div>

      {/* Modal Tambah Menu */}
      {isModalOpen && (
        <TambahMenu
          onClose={() => setIsModalOpen(false)}
          onMenuAdded={() => setIsSuccessModalOpen(true)}
        />
      )}

      {/* Modal Edit Menu */}
      {isEditModalOpen && selectedMenuId && (
        <EditMenu
          menuData={selectedMenuId}
          onClose={() => setIsEditModalOpen(false)}
          onMenuEdited={() => {
            setIsEditModalOpen(false);
            setIsSuccessEditModalOpen(true);
          }}
        />
      )}

      {/* Modal Tambah Berhasil */}
      {isSuccessModalOpen && (
        <TambahBerhasil
          onClose={() => {
            setIsSuccessModalOpen(false);
            fetchMenuData();
          }}
        />
      )}

      {/* Modal Edit Berhasil */}
      {isSuccessEditModalOpen && (
        <EditBerhasil
          onClose={() => {
            setIsSuccessEditModalOpen(false);
            fetchMenuData();
          }}
        />
      )}

      {isDeleteModalOpen && (
        <PeringatanHapus
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirm={handleConfirmDelete}
        />
      )}

      {isSuccessDeleteModalOpen && (
        <HapusBerhasil
          onClose={() => {
            setIsSuccessDeleteModalOpen(false);
            fetchMenuData();
          }}
        />
      )}

      {isErrorAlertOpen && (
        <GagalAlert
          message={
            <div className="space-y-2 text-gray-700 text-center leading-relaxed">
              <p className="font-medium">Karena menu sudah pernah dipesan!</p>
              <p className="text-sm">Nonaktifkan menu jika tidak digunakan </p>
            </div>
          }
          onClose={() => setIsErrorAlertOpen(false)}
        />
      )}
    </div>
  );
};

export default Menu;
