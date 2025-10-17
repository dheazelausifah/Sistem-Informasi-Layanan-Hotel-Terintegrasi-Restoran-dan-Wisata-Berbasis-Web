import React, { useState, useEffect } from "react";
import Sidebar from "../sidebarResto/sidebarResto";
import EditPelanggan from "./Editpelanggan";
import EditBerhasil from "../alert/EditBerhasil";
import { FaInfoCircle, FaChevronLeft, FaChevronRight } from "react-icons/fa";
import NavbarAdminResto from "../navbarResto/navbarAdminResto";
import { useNavigate } from "react-router-dom";
const PelangganResto = () => {
  const [pelangganData, setPelangganData] = useState([]);
  const [search, setSearch] = useState("");
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedPelanggan, setSelectedPelanggan] = useState(null);
  const [isSuccessEditModalOpen, setIsSuccessEditModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;
  const navigate = useNavigate();

  // ✅ Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/login/resto");
    }
  }, [navigate]);

  useEffect(() => {
    fetchPelangganData();
  }, []);

  const fetchPelangganData = async () => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/resto/Plg`
      );
      const data = await response.json();
      console.log("Response Pelanggan Data:", data);

      if (Array.isArray(data)) {
        setPelangganData(data);
      } else {
        setPelangganData([]);
      }
    } catch (error) {
      console.error("Error fetching pelanggan data:", error);
    }
  };

  const handleEditClick = (pelanggan) => {
    setSelectedPelanggan(pelanggan);
    setIsEditModalOpen(true);
  };

  // Filter data based on search
  const filteredData = pelangganData.filter((pelanggan) =>
    pelanggan.namaPelanggan.toLowerCase().includes(search.toLowerCase())
  );

  // Calculate pagination
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentData = filteredData.slice(startIndex, endIndex);

  // Pagination handlers
  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handlePageClick = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  // Generate page numbers for pagination
  const getPageNumbers = () => {
    const pageNumbers = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pageNumbers.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) {
          pageNumbers.push(i);
        }
        pageNumbers.push("...");
        pageNumbers.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pageNumbers.push(1);
        pageNumbers.push("...");
        for (let i = totalPages - 3; i <= totalPages; i++) {
          pageNumbers.push(i);
        }
      } else {
        pageNumbers.push(1);
        pageNumbers.push("...");
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pageNumbers.push(i);
        }
        pageNumbers.push("...");
        pageNumbers.push(totalPages);
      }
    }

    return pageNumbers;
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
            {/* Informasi pelanggan */}
            <div className="bg-white border border-blue-200 rounded-xl shadow-sm">
              <div className="flex items-center justify-between px-4 py-1 border-b border-blue-100 bg-blue-50">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center mr-3">
                    <FaInfoCircle className="text-white text-sm" />
                  </div>
                  <h2 className="text-base font-medium text-blue-800">
                    Informasi Pelanggan
                  </h2>
                </div>
                <div className="text-right">
                  <span className="text-xs text-blue-600">Total</span>
                  <div className="text-lg font-medium text-blue-700">
                    {pelangganData.length}
                  </div>
                </div>
              </div>

              <div className="p-4">
                <p className="text-sm text-blue-700">
                  Total {pelangganData.length} pelanggan telah terdaftar di
                  resto.
                  {search && (
                    <span className="block mt-1">
                      Menampilkan {filteredData.length} hasil pencarian.
                    </span>
                  )}
                </p>
              </div>
            </div>

            {/* Search bar */}
            <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <input
                    type="text"
                    placeholder="Cari nama pelanggan..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setCurrentPage(1); // Reset to first page when searching
                    }}
                    className="w-full border border-gray-300 px-4 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent placeholder-gray-400"
                  />
                </div>
              </div>
            </div>

            {/* Tabel pelanggan */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full table-auto border-collapse text-sm">
                  <thead className="bg-blue-50">
                    <tr>
                      {[
                        "ID",
                        "Nama Pelanggan",
                        "Nomor Telepon",
                        "Email",
                        "Password",
                        "Actions",
                      ].map((header) => (
                        <th
                          key={header}
                          className="px-6 py-4 font-medium text-blue-800 text-left border-b border-blue-100"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {currentData.length > 0 ? (
                      currentData.map((pelanggan, index) => (
                        <tr
                          key={pelanggan.idPelanggan}
                          className={`hover:bg-blue-50 transition-colors ${
                            index % 2 === 0 ? "bg-white" : "bg-gray-50/50"
                          }`}
                        >
                          <td className="px-6 py-4 text-gray-700 font-mono text-xs">
                            {pelanggan.idPelanggan || "-"}
                          </td>
                          <td className="px-6 py-4 font-normal text-gray-800">
                            {pelanggan.namaPelanggan || "-"}
                          </td>
                          <td className="px-6 py-4 text-gray-600">
                            {pelanggan.nomorTelepon || "-"}
                          </td>
                          <td className="px-6 py-4 text-gray-600">
                            {pelanggan.email || "-"}
                          </td>
                          <td className="px-6 py-4">
                            <span className="font-mono text-sm text-gray-500">
                              {pelanggan.password ? "••••••••" : "-"}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <button
                              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-normal transition-all duration-200 shadow-sm hover:shadow-md"
                              onClick={() => handleEditClick(pelanggan)}
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan="6"
                          className="text-center py-12 text-gray-500"
                        >
                          <div className="flex flex-col items-center">
                            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                              <svg
                                className="w-8 h-8 text-blue-400"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                                />
                              </svg>
                            </div>
                            <p className="text-base font-normal text-blue-600 mb-1">
                              {search
                                ? "Tidak ada hasil pencarian"
                                : "Belum ada data pelanggan"}
                            </p>
                            <p className="text-sm text-blue-400">
                              {search
                                ? "Coba kata kunci lain"
                                : "Data pelanggan akan muncul di sini"}
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {filteredData.length > itemsPerPage && (
                <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-gray-700">
                      Menampilkan {startIndex + 1} -{" "}
                      {Math.min(endIndex, filteredData.length)} dari{" "}
                      {filteredData.length} data
                    </div>

                    <div className="flex items-center space-x-2">
                      {/* Previous Button */}
                      <button
                        onClick={handlePreviousPage}
                        disabled={currentPage === 1}
                        className={`flex items-center px-3 py-2 text-sm font-medium rounded-md ${
                          currentPage === 1
                            ? "text-gray-400 cursor-not-allowed"
                            : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                        }`}
                      >
                        <FaChevronLeft className="w-3 h-3 mr-1" />
                        Previous
                      </button>

                      {/* Page Numbers */}
                      <div className="flex items-center space-x-1">
                        {getPageNumbers().map((pageNum, index) =>
                          pageNum === "..." ? (
                            <span
                              key={`ellipsis-${index}`}
                              className="px-3 py-2 text-sm text-gray-500"
                            >
                              ...
                            </span>
                          ) : (
                            <button
                              key={pageNum}
                              onClick={() => handlePageClick(pageNum)}
                              className={`px-3 py-2 text-sm font-medium rounded-md ${
                                currentPage === pageNum
                                  ? "bg-blue-500 text-white"
                                  : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                              }`}
                            >
                              {pageNum}
                            </button>
                          )
                        )}
                      </div>

                      {/* Next Button */}
                      <button
                        onClick={handleNextPage}
                        disabled={currentPage === totalPages}
                        className={`flex items-center px-3 py-2 text-sm font-medium rounded-md ${
                          currentPage === totalPages
                            ? "text-gray-400 cursor-not-allowed"
                            : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                        }`}
                      >
                        Next
                        <FaChevronRight className="w-3 h-3 ml-1" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom padding untuk scroll yang lebih baik */}
            <div className="h-8"></div>
          </div>
        </div>
      </div>

      {/* Modal Edit Pelanggan */}
      {isEditModalOpen && selectedPelanggan && (
        <div className="fixed top-0 left-0 w-full h-full flex items-center justify-center bg-black bg-opacity-50 z-50">
          <EditPelanggan
            pelangganData={selectedPelanggan}
            onClose={() => setIsEditModalOpen(false)}
            onPelangganEdited={() => {
              setIsEditModalOpen(false);
              setIsSuccessEditModalOpen(true);
              fetchPelangganData();
            }}
          />
        </div>
      )}

      {/* Modal Edit Berhasil */}
      {isSuccessEditModalOpen && (
        <EditBerhasil
          onClose={() => {
            setIsSuccessEditModalOpen(false);
            fetchPelangganData();
          }}
        />
      )}
    </div>
  );
};

export default PelangganResto;
