import React, { useState, useEffect } from "react";
import Sidebar from "../sidebarResto/sidebarResto";
import EditPetugasResto from "./EditPetugasResto";
import EditBerhasil from "../alert/EditBerhasil";
import { FaInfoCircle } from "react-icons/fa";
import TambahPetugasResto from "./TambahPetugasResto";
import TambahBerhasil from "../alert/TambahBerhasil";
import NavbarAdminResto from "../navbarResto/navbarAdminResto";
import { useNavigate } from "react-router-dom";

const PetugasResto = () => {
  const [petugasData, setPetugasData] = useState([]);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedPetugas, setSelectedPetugas] = useState(null);
  const [isSuccessEditModalOpen, setIsSuccessEditModalOpen] = useState(false);
  const [isSuccessTambahModalOpen, setIsSuccessTambahModalOpen] =
    useState(false);
  const navigate = useNavigate();

  // ✅ Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/login/resto");
    }
  }, [navigate]);

  useEffect(() => {
    fetchPetugasData();
  }, []);

  const fetchPetugasData = async () => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/allPetugas/resto`
      );
      const data = await response.json();
      console.log("Response Petugas Data:", data);

      if (Array.isArray(data)) {
        setPetugasData(data);
      } else {
        setPetugasData([]);
      }
    } catch (error) {
      console.error("Error fetching petugas data:", error);
    }
  };

  const handleEditClick = (petugas) => {
    setSelectedPetugas(petugas);
    setIsEditModalOpen(true);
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
            {/* Informasi Hak Akses */}
            <div className="bg-white border border-indigo-200 rounded-xl shadow-sm">
              <div className="flex items-center justify-between px-4 py-1 border-b border-indigo-100 bg-indigo-50">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center mr-3">
                    <FaInfoCircle className="text-white text-sm" />
                  </div>
                  <h2 className="text-base font-medium text-indigo-800">
                    Hak Akses & Total Petugas
                  </h2>
                </div>
                <div className="text-right">
                  <span className="text-xs text-indigo-600">Total</span>
                  <div className="text-lg font-medium text-indigo-700">
                    {petugasData.length}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-indigo-25">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    {
                      kode: "HA04",
                      label: "Admin Resto",
                      color: "bg-purple-500",
                    },
                    {
                      kode: "HA07",
                      label: "Pelayan Resto",
                      color: "bg-blue-500",
                    },
                    {
                      kode: "HA08",
                      label: "Kasir Resto",
                      color: "bg-teal-500",
                    },
                    {
                      kode: "HA09",
                      label: "Operator Dapur",
                      color: "bg-orange-500",
                    },
                  ].map(({ kode, label, color }) => {
                    const jumlah = petugasData.filter(
                      (p) => p.idHakAkses === kode
                    ).length;
                    return (
                      <div
                        key={kode}
                        className="bg-white rounded-lg p-3 border border-gray-100 hover:shadow-md transition-all duration-200"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span
                            className={`text-xs font-normal text-white ${color} px-2 py-1 rounded-full`}
                          >
                            {kode}
                          </span>
                          <span className="text-lg font-medium text-gray-700">
                            {jumlah}
                          </span>
                        </div>
                        <div className="text-xs text-gray-600">{label}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Search bar */}
            <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <input
                    type="text"
                    placeholder="Cari nama petugas..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full border border-gray-300 px-4 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent placeholder-gray-400"
                  />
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
                  Tambah Petugas
                </button>
              </div>
            </div>

            {/* Tabel petugas */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full table-auto border-collapse text-sm">
                  <thead className="bg-indigo-50">
                    <tr>
                      {[
                        "ID",
                        "Nama Petugas",
                        "Nomor Telepon",
                        "Email",
                        "Role",
                        "Password",
                        "Status",
                        "Actions",
                      ].map((header) => (
                        <th
                          key={header}
                          className="px-6 py-4 font-medium text-indigo-800 text-left border-b border-indigo-100"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {petugasData.length > 0 ? (
                      petugasData
                        .filter((petugas) =>
                          petugas.namaPetugas
                            .toLowerCase()
                            .includes(search.toLowerCase())
                        )
                        .map((petugas, index) => (
                          <tr
                            key={petugas.idPetugas}
                            className={`hover:bg-indigo-50 transition-colors ${
                              index % 2 === 0 ? "bg-white" : "bg-gray-50/50"
                            }`}
                          >
                            <td className="px-6 py-4 text-gray-700 font-mono text-xs">
                              {petugas.idPetugas || "-"}
                            </td>
                            <td className="px-6 py-4 font-normal text-gray-800">
                              {petugas.namaPetugas || "-"}
                            </td>
                            <td className="px-6 py-4 text-gray-600">
                              {petugas.nomorTelepon || "-"}
                            </td>
                            <td className="px-6 py-4 text-gray-600">
                              {petugas.email || "-"}
                            </td>
                            <td className="px-6 py-4">
                              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-normal bg-indigo-100 text-indigo-700">
                                {petugas.hakAkses?.role || "-"}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <span className="font-mono text-sm text-gray-500">
                                ••••••••
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <span
                                className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-normal ${
                                  petugas.statusPetugas === "Aktif"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-rose-100 text-rose-700"
                                }`}
                              >
                                {petugas.statusPetugas || "-"}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <button
                                className="bg-indigo-500 hover:bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-normal transition-all duration-200 shadow-sm hover:shadow-md"
                                onClick={() => handleEditClick(petugas)}
                              >
                                Edit
                              </button>
                            </td>
                          </tr>
                        ))
                    ) : (
                      <tr>
                        <td
                          colSpan="8"
                          className="text-center py-12 text-gray-500"
                        >
                          <div className="flex flex-col items-center">
                            <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mb-4">
                              <svg
                                className="w-8 h-8 text-indigo-400"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z"
                                />
                              </svg>
                            </div>
                            <p className="text-base font-normal text-indigo-600 mb-1">
                              Belum ada data petugas
                            </p>
                            <p className="text-sm text-indigo-400">
                              Tambahkan petugas baru untuk memulai mengelola
                              data
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bottom padding untuk scroll yang lebih baik */}
            <div className="h-8"></div>
          </div>
        </div>
      </div>

      {/* Modal Tambah Petugas */}
      {isModalOpen && (
        <TambahPetugasResto
          onClose={() => setIsModalOpen(false)}
          onPetugasAdded={() => {
            setIsModalOpen(false);
            setIsSuccessTambahModalOpen(true);
            fetchPetugasData();
          }}
        />
      )}

      {/* Modal Edit petugas */}
      {isEditModalOpen && selectedPetugas && (
        <div className="fixed top-0 left-0 w-full h-full flex items-center justify-center bg-black bg-opacity-50 z-50">
          <EditPetugasResto
            petugasData={selectedPetugas}
            onClose={() => setIsEditModalOpen(false)}
            onPetugasEdited={() => {
              setIsEditModalOpen(false);
              setIsSuccessEditModalOpen(true);
              fetchPetugasData();
            }}
          />
        </div>
      )}

      {/* Modal Edit Berhasil */}
      {isSuccessEditModalOpen && (
        <EditBerhasil
          onClose={() => {
            setIsSuccessEditModalOpen(false);
            fetchPetugasData();
          }}
        />
      )}

      {/* Modal Tambah Berhasil */}
      {isSuccessTambahModalOpen && (
        <TambahBerhasil onClose={() => setIsSuccessTambahModalOpen(false)} />
      )}
    </div>
  );
};

export default PetugasResto;
