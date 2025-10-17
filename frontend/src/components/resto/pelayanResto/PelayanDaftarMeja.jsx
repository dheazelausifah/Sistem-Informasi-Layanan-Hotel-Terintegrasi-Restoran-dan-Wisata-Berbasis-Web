import React, { useEffect, useState } from "react";
import SidebarRestoPelayan from "../sidebarResto/SidebarPelayanResto";
import NavbarPelayan from "../navbarResto/NavbarPelayan";
import {
  FiSearch,
  FiFilter,
  FiRefreshCw,
  FiInfo,
  FiAlertCircle,
  FiUsers,
  FiCoffee,
  FiX,
  FiCheck,
  FiAlertTriangle,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";

const PelayanDaftarMeja = () => {
  const [mejas, setMejas] = useState([]);
  const [filteredMejas, setFilteredMejas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [counts, setCounts] = useState({
    total: 0,
    tersedia: 0,
    terpakai: 0,
    nonaktif: 0,
  });

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedMeja, setSelectedMeja] = useState(null);
  const [newStatus, setNewStatus] = useState("");
  const [updateLoading, setUpdateLoading] = useState(false);
  const [updateMessage, setUpdateMessage] = useState({ type: "", text: "" });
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
    fetchMejas();
  }, []);

  const fetchMejas = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${process.env.REACT_APP_API_URL}/allmeja`);
      const data = await response.json();
      setMejas(data);
      setFilteredMejas(data);

      // Calculate counts
      const total = data.length;
      const tersedia = data.filter(
        (meja) => meja.statusMeja === "tersedia"
      ).length;
      const terpakai = data.filter(
        (meja) => meja.statusMeja === "terpakai"
      ).length;
      const nonaktif = data.filter(
        (meja) => meja.statusMeja === "nonaktif"
      ).length;

      setCounts({ total, tersedia, terpakai, nonaktif });
    } catch (error) {
      console.error("Error fetching meja:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let filtered = [...mejas];

    if (searchTerm) {
      filtered = filtered.filter((meja) =>
        meja.nomorMeja.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter) {
      filtered = filtered.filter((meja) => meja.statusMeja === statusFilter);
    }

    setFilteredMejas(filtered);
  }, [searchTerm, statusFilter, mejas]);

  const handleResetFilters = () => {
    setSearchTerm("");
    setStatusFilter("");
  };

  // Get status color for the table card
  const getStatusColor = (status) => {
    switch (status) {
      case "tersedia":
        return "bg-emerald-500";
      case "terpakai":
        return "bg-rose-500";
      case "nonaktif":
        return "bg-slate-500";
      default:
        return "bg-blue-500";
    }
  };

  // Get status icon based on status
  const getStatusIcon = (status) => {
    switch (status) {
      case "tersedia":
        return <FiCoffee className="text-emerald-500 w-5 h-5" />;
      case "terpakai":
        return <FiUsers className="text-rose-500 w-5 h-5" />;
      case "tonaktif":
        return <FiAlertCircle className="text-slate-500 w-5 h-5" />;
      default:
        return <FiInfo className="text-blue-500 w-5 h-5" />;
    }
  };

  // Open modal with selected table data
  const openUpdateModal = (meja) => {
    setSelectedMeja(meja);
    setNewStatus(meja.statusMeja);
    setIsModalOpen(true);
    setUpdateMessage({ type: "", text: "" });
  };

  // Close modal and reset state
  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedMeja(null);
    setNewStatus("");
    setUpdateMessage({ type: "", text: "" });
  };

  // Handle status update
  const handleUpdateStatus = async () => {
    if (!selectedMeja || newStatus === selectedMeja.statusMeja) {
      return;
    }

    try {
      setUpdateLoading(true);
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/pelayanUpdateMeja/${selectedMeja.idMeja}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ statusMeja: newStatus }),
        }
      );

      const result = await response.json();

      if (response.ok) {
        setUpdateMessage({
          type: "success",
          text: "Status meja berhasil diperbarui",
        });

        // Update local state
        const updatedMejas = mejas.map((meja) =>
          meja.idMeja === selectedMeja.idMeja
            ? { ...meja, statusMeja: newStatus }
            : meja
        );

        setMejas(updatedMejas);

        // Recalculate counts
        const total = updatedMejas.length;
        const tersedia = updatedMejas.filter(
          (meja) => meja.statusMeja === "tersedia"
        ).length;
        const terpakai = updatedMejas.filter(
          (meja) => meja.statusMeja === "terpakai"
        ).length;
        const nonaktif = updatedMejas.filter(
          (meja) => meja.statusMeja === "nonaktif"
        ).length;

        setCounts({ total, tersedia, terpakai, nonaktif });

        // Close modal after a delay to show success message
        setTimeout(() => {
          closeModal();
        }, 1500);
      } else {
        setUpdateMessage({
          type: "error",
          text: result.msg || "Gagal memperbarui status meja",
        });
      }
    } catch (error) {
      console.error("Error updating meja:", error);
      setUpdateMessage({ type: "error", text: "Terjadi kesalahan koneksi" });
    } finally {
      setUpdateLoading(false);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <SidebarRestoPelayan />
      <div className="flex flex-col flex-1 overflow-hidden">
        <NavbarPelayan />
        <div className="flex-1 p-6 overflow-hidden">
          {/* Status cards section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div className="bg-white rounded-xl border border-emerald-100 shadow-sm overflow-hidden hover:shadow-md transition-all">
              <div className="flex items-center p-4">
                <div className="p-3 rounded-lg bg-emerald-100 mr-4">
                  <FiCoffee className="text-emerald-500 w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Meja Tersedia
                  </p>
                  <div className="flex items-end">
                    <h3 className="text-2xl font-bold text-gray-800">
                      {counts.tersedia}
                    </h3>
                    <p className="text-sm ml-2 text-emerald-600">
                      Siap digunakan
                    </p>
                  </div>
                </div>
              </div>
              <div className="h-1 bg-emerald-500 w-full"></div>
            </div>

            <div className="bg-white rounded-xl border border-rose-100 shadow-sm overflow-hidden hover:shadow-md transition-all">
              <div className="flex items-center p-4">
                <div className="p-3 rounded-lg bg-rose-100 mr-4">
                  <FiUsers className="text-rose-500 w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Meja Terpakai
                  </p>
                  <div className="flex items-end">
                    <h3 className="text-2xl font-bold text-gray-800">
                      {counts.terpakai}
                    </h3>
                    <p className="text-sm ml-2 text-rose-600">
                      Sedang digunakan
                    </p>
                  </div>
                </div>
              </div>
              <div className="h-1 bg-rose-500 w-full"></div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-all">
              <div className="flex items-center p-4">
                <div className="p-3 rounded-lg bg-slate-100 mr-4">
                  <FiInfo className="text-slate-500 w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Total Meja
                  </p>
                  <div className="flex items-end">
                    <h3 className="text-2xl font-bold text-gray-800">
                      {counts.total}
                    </h3>
                    <p className="text-sm ml-2 text-slate-600">Keseluruhan</p>
                  </div>
                </div>
              </div>
              <div className="h-1 bg-slate-500 w-full"></div>
            </div>
          </div>

          {/* Search and Filters */}
          <div className="mb-4 bg-white p-3 rounded-xl border border-gray-200 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center md:space-x-4 md:space-y-0 space-y-4">
              {/* Search bar */}
              <div className="relative flex-grow">
                <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Cari nomor meja..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 p-3 border border-gray-200 rounded-lg w-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
                />
              </div>

              {/* Filter section */}
              <div className="flex flex-wrap gap-3">
                <div className="relative min-w-[180px]">
                  <FiFilter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="pl-10 py-3 pr-8 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent appearance-none w-full"
                  >
                    <option value="">Semua Status</option>
                    <option value="tersedia">Tersedia</option>
                    <option value="terpakai">Terpakai</option>
                    <option value="nonaktif">Nonaktif</option>
                  </select>
                </div>

                <button
                  onClick={handleResetFilters}
                  className="px-4 py-3 bg-red-500 hover:bg-red-600 text-white rounded-lg transition text-sm flex items-center gap-2 whitespace-nowrap shadow-sm"
                >
                  <FiRefreshCw className="w-4 h-4" /> Reset Filter
                </button>
              </div>
            </div>
          </div>

          {/* Meja Grid Content */}
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm overflow-y-auto h-[calc(100%-180px)]">
            {loading ? (
              <div className="flex flex-col items-center justify-center h-64">
                <div className="w-12 h-12 border-4 border-blue-400 border-t-transparent rounded-full animate-spin"></div>
                <p className="mt-4 text-gray-600">Memuat data meja...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                {filteredMejas.length > 0 ? (
                  filteredMejas.map((meja) => (
                    <div
                      key={meja.idMeja}
                      className="group relative bg-white rounded-xl shadow-md border border-gray-100 hover:border-blue-300 transition-all hover:shadow-lg overflow-hidden transform hover:-translate-y-1 cursor-pointer"
                      onClick={() => openUpdateModal(meja)}
                    >
                      {/* Status indicator at top */}
                      <div
                        className={`h-1 ${getStatusColor(
                          meja.statusMeja
                        )} w-full`}
                      ></div>

                      {/* Content */}
                      <div className="flex flex-col items-center justify-center p-6 h-38">
                        {/* Table icon */}
                        <div className="mb-3 p-3 rounded-full bg-gray-100 group-hover:bg-blue-50 transition-colors">
                          {getStatusIcon(meja.statusMeja)}
                        </div>

                        {/* Table number */}
                        <h3 className="text-lg  text-gray-800 mb-3 font-semibold">
                          {meja.nomorMeja}
                        </h3>

                        {/* Status pill */}
                        <span
                          className={`px-4 py-1.5 rounded-full text-sm font-medium ${
                            meja.statusMeja === "tersedia"
                              ? "text-emerald-700 bg-emerald-100"
                              : meja.statusMeja === "terpakai"
                              ? "text-rose-700 bg-rose-100"
                              : "text-slate-700 bg-slate-100"
                          }`}
                        >
                          {meja.statusMeja.charAt(0).toUpperCase() +
                            meja.statusMeja.slice(1)}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="col-span-full flex flex-col items-center justify-center py-16 text-gray-500">
                    <FiInfo className="w-12 h-12 text-gray-400 mb-3" />
                    <p className="text-xl font-medium">Meja tidak ditemukan</p>
                    <p className="text-sm mt-2">
                      Coba ubah filter pencarian Anda
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Update Status Modal */}
      {isModalOpen && selectedMeja && (
        <div className="fixed inset-0 bg-black bg-opacity-40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex justify-between items-center px-6 py-4 border-b">
              <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <FiAlertTriangle className="w-5 h-5 text-yellow-500" />
                Update Status Meja
              </h3>
              <button
                onClick={closeModal}
                className="p-2 rounded-full hover:bg-gray-100 transition"
              >
                <FiX className="w-5 h-5 text-gray-600" />
              </button>
            </div>

            <div className="px-6 py-4">
              <div className="space-y-4 mb-6">
                <div className="flex justify-between text-sm text-gray-600">
                  <span className="font-medium">Nomor Meja:</span>
                  <span className="text-gray-600 text-xs rounded-full px-4 py-1  bg-gray-200 font-medium">
                    {selectedMeja.nomorMeja}
                  </span>
                </div>
                <div className="flex justify-between text-sm text-gray-600">
                  <span className="font-medium">Status Saat Ini:</span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      selectedMeja.statusMeja === "tersedia"
                        ? "text-emerald-700 bg-emerald-100"
                        : selectedMeja.statusMeja === "terpakai"
                        ? "text-rose-700 bg-rose-100"
                        : "text-slate-700 bg-slate-100"
                    }`}
                  >
                    {selectedMeja.statusMeja}
                  </span>
                </div>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Update Status Meja:
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="tersedia">Tersedia</option>
                  <option value="terpakai">Terpakai</option>
                  <option value="nonaktif">Nonaktif</option>
                </select>
              </div>

              {updateMessage.text && (
                <div
                  className={`mb-4 px-4 py-2 rounded-lg text-sm ${
                    updateMessage.type === "success"
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  {updateMessage.text}
                </div>
              )}

              <div className="flex justify-end gap-3">
                <button
                  onClick={closeModal}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition"
                >
                  Batal
                </button>
                <button
                  onClick={handleUpdateStatus}
                  disabled={
                    updateLoading || newStatus === selectedMeja.statusMeja
                  }
                  className={`px-4 py-2 rounded-lg text-sm text-white flex items-center gap-2 transition ${
                    updateLoading || newStatus === selectedMeja.statusMeja
                      ? "bg-blue-300 cursor-not-allowed"
                      : "bg-blue-600 hover:bg-blue-700"
                  }`}
                >
                  {updateLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Memproses...</span>
                    </>
                  ) : (
                    <>
                      <FiCheck className="w-4 h-4" />
                      <span>Simpan Perubahan</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PelayanDaftarMeja;
