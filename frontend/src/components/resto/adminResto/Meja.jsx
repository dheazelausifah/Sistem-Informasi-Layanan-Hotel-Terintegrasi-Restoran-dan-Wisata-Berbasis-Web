import React, { useState, useEffect } from "react";
import Sidebar from "../sidebarResto/sidebarResto";
import TambahMeja from "./TambahMeja";
import EditMeja from "./EditMeja";
import TambahBerhasil from "../alert/TambahBerhasil";
import EditBerhasil from "../alert/EditBerhasil";
import PeringatanHapus from "../alert/PeringatanHapus";
import HapusBerhasil from "../alert/HapusBerhasil";
import { FaInfoCircle } from "react-icons/fa";
import GagalAlert from "../alert/Gagal";
import NavbarAdminResto from "../navbarResto/navbarAdminResto";
import { useNavigate } from "react-router-dom";

const Meja = () => {
  const [mejaData, setMejaData] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("StatusMeja");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedMeja, setSelectedMeja] = useState(null);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isSuccessEditModalOpen, setIsSuccessEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isSuccessDeleteModalOpen, setIsSuccessDeleteModalOpen] =
    useState(false);
  const [isErrorAlertOpen, setIsErrorAlertOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true); // ✅ state isLoading

  const navigate = useNavigate();
  const fetchMejaData = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL}/allmeja`);
      const data = await response.json();
      setMejaData(data);
    } catch (error) {
      console.error("Error fetching meja data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/login/resto");
      return;
    }

    // Jika token valid, ambil data meja
    fetchMejaData();
  }, [navigate]);

  // ✅ Tampilkan loading spinner jika masih loading
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin h-12 w-12 rounded-full border-4 border-blue-500 border-t-transparent"></div>
      </div>
    );
  }

  const handleDeleteClick = (idMeja) => {
    setSelectedMeja(idMeja);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/deleteMeja/${selectedMeja}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        throw new Error("Gagal menghapus meja");
      }

      setIsDeleteModalOpen(false);
      setIsSuccessDeleteModalOpen(true);
    } catch (error) {
      console.error("Error deleting meja:", error);
      setIsDeleteModalOpen(false);
      setIsSuccessDeleteModalOpen(false);
      setIsErrorAlertOpen(true);
    }
  };

  const handleEditClick = (meja) => {
    setSelectedMeja(meja);
    setIsEditModalOpen(true);
  };

  // Perbaikan fungsi filter
  const filteredMejaData = mejaData.filter((meja) => {
    // Search berdasarkan nomor meja (case insensitive)
    const searchTerm = search.toLowerCase().trim();
    const matchesSearch =
      searchTerm === "" ||
      meja.nomorMeja.toString().toLowerCase().includes(searchTerm);

    // Filter berdasarkan status (case insensitive)
    const matchesStatus =
      statusFilter === "StatusMeja" ||
      meja.statusMeja.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  // Perbaikan perhitungan jumlah status
  const jumlahTersedia = mejaData.filter(
    (meja) => meja.statusMeja.toLowerCase() === "tersedia"
  ).length;
  const jumlahTerpakai = mejaData.filter(
    (meja) => meja.statusMeja.toLowerCase() === "terpakai"
  ).length;
  const jumlahNonaktif = mejaData.filter(
    (meja) => meja.statusMeja.toLowerCase() === "nonaktif"
  ).length;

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
            {/* Informasi Status Meja */}
            <div className="bg-white border border-blue-200 rounded-xl shadow-sm">
              <div className="flex items-center justify-between px-4 py-1 border-b border-blue-100 bg-blue-50">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center mr-3">
                    <FaInfoCircle className="text-white text-sm" />
                  </div>
                  <h2 className="text-base font-medium text-blue-800">
                    Status Meja & Total
                  </h2>
                </div>
                <div className="text-right">
                  <span className="text-xs text-blue-600">Total Meja</span>
                  <div className="text-lg font-medium text-blue-700">
                    {mejaData.length}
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
                      status: "terpakai",
                      label: "Terpakai",
                      count: jumlahTerpakai,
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
                        Meja {label.toLowerCase()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Search and Filter */}
            <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <input
                    type="text"
                    placeholder="Cari nomor meja..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full border border-gray-300 px-4 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent placeholder-gray-400"
                  />
                </div>

                <div className="w-48">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full border border-gray-300 px-4 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
                  >
                    <option value="StatusMeja">Semua Status</option>
                    <option value="tersedia">Tersedia</option>
                    <option value="terpakai">Terpakai</option>
                    <option value="nonaktif">Non-Aktif</option>
                  </select>
                </div>

                <button
                  className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-2 rounded-lg transition-all duration-200 font-normal shadow-sm hover:shadow-md flex items-center gap-2"
                  onClick={() => setIsModalOpen(true)}
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4v16m8-8H4"
                    />
                  </svg>
                  Tambah Meja
                </button>
              </div>
            </div>

            {/* Tabel Meja */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full table-auto border-collapse text-sm">
                  <thead className="bg-slate-100">
                    <tr>
                      {["ID", "Nomor Meja", "Status", "Actions"].map(
                        (header) => (
                          <th
                            key={header}
                            className="px-6 py-4 font-medium text-gray-800 text-left border-b border-blue-100"
                          >
                            {header}
                          </th>
                        )
                      )}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredMejaData.length > 0 ? (
                      filteredMejaData.map((meja, index) => (
                        <tr
                          key={meja.idMeja}
                          className={`hover:bg-blue-50 transition-colors ${
                            index % 2 === 0 ? "bg-white" : "bg-gray-50/50"
                          }`}
                        >
                          <td className="px-6 py-4 text-gray-700 font-semibold text-xs">
                            {meja.idMeja}
                          </td>
                          <td className="px-6 py-4 font-normal text-gray-800">
                            {meja.nomorMeja}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-normal ${
                                meja.statusMeja.toLowerCase() === "tersedia"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : meja.statusMeja.toLowerCase() === "terpakai"
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-rose-100 text-rose-700"
                              }`}
                            >
                              {meja.statusMeja}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex gap-2">
                              <button
                                className="bg-amber-400 hover:bg-amber-500 text-white px-3 py-1 rounded text-sm font-normal transition-all duration-200 shadow-sm hover:shadow-md"
                                onClick={() => handleEditClick(meja)}
                              >
                                Edit
                              </button>
                              <button
                                className="bg-rose-500 hover:bg-rose-600 text-white px-3 py-1 rounded text-sm font-normal transition-all duration-200 shadow-sm hover:shadow-md"
                                onClick={() => handleDeleteClick(meja.idMeja)}
                              >
                                Hapus
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan="4"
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
                                  d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z"
                                />
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M8 7V3a2 2 0 012-2h4a2 2 0 012 2v4"
                                />
                              </svg>
                            </div>
                            <p className="text-base font-normal text-blue-600 mb-1">
                              {search || statusFilter !== "StatusMeja"
                                ? "Tidak ada data meja yang sesuai"
                                : "Belum ada data meja"}
                            </p>
                            <p className="text-sm text-blue-400">
                              {search || statusFilter !== "StatusMeja"
                                ? "Coba ubah pencarian atau filter"
                                : "Tambahkan meja baru untuk memulai mengelola data"}
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Info hasil pencarian */}
            {(search || statusFilter !== "StatusMeja") && (
              <div className="bg-white rounded-lg p-3 shadow-sm border border-gray-200">
                <div className="text-sm text-gray-600 text-center">
                  Menampilkan{" "}
                  <span className="font-medium text-blue-600">
                    {filteredMejaData.length}
                  </span>{" "}
                  dari{" "}
                  <span className="font-medium text-gray-700">
                    {mejaData.length}
                  </span>{" "}
                  meja
                </div>
              </div>
            )}

            {/* Bottom padding untuk scroll yang lebih baik */}
            <div className="h-8"></div>
          </div>
        </div>
      </div>

      {/* Modal Components */}
      {isModalOpen && (
        <TambahMeja
          onClose={() => setIsModalOpen(false)}
          onMejaAdded={() => setIsSuccessModalOpen(true)}
        />
      )}
      {isEditModalOpen && selectedMeja && (
        <EditMeja
          mejaData={selectedMeja}
          onClose={() => setIsEditModalOpen(false)}
          onMejaEdited={() => setIsSuccessEditModalOpen(true)}
        />
      )}
      {isSuccessModalOpen && (
        <TambahBerhasil
          onClose={() => {
            setIsSuccessModalOpen(false);
            fetchMejaData();
          }}
        />
      )}
      {isSuccessEditModalOpen && (
        <EditBerhasil
          onClose={() => {
            setIsSuccessEditModalOpen(false);
            fetchMejaData();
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
            fetchMejaData();
          }}
        />
      )}
      {isErrorAlertOpen && (
        <GagalAlert
          message={
            <div className="space-y-2 text-gray-700 text-center leading-relaxed">
              <p className="font-medium">Karena meja sudah pernah dipesan!</p>
              <p className="text-sm">Nonaktifkan meja jika tidak digunakan </p>
            </div>
          }
          onClose={() => setIsErrorAlertOpen(false)}
        />
      )}
    </div>
  );
};

export default Meja;
