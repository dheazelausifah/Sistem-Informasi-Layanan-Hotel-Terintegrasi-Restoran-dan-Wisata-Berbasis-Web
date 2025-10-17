import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import Sidebar from "../sidebar/sidebar";
import UbahWisata from "./ubahWisata";
import HapusWisata from "./hapusWisata";
import TambahBerhasil from "../../resto/alert/TambahBerhasil";
import EditBerhasil from "../../resto/alert/EditBerhasil";
import HapusBerhasil from "../../resto/alert/HapusBerhasil";
import Gagal from "../../resto/alert/Gagal";

const KelolaWisata = () => {
  const [data, setData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedWisata, setSelectedWisata] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isSuccessEditModalOpen, setIsSuccessEditModalOpen] = useState(false);
  const [isSuccessTambahModalOpen, setIsSuccessTambahModalOpen] =
    useState(false);
  const [isSuccessDeleteModalOpen, setIsSuccessDeleteModalOpen] =
    useState(false);
  const [isFailedDeleteModalOpen, setIsFailedDeleteModalOpen] = useState(false);

  const navigate = useNavigate(); // ✅ Deklarasikan navigate di dalam komponen

  // ✅ Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  const currentDate = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const fetchData = async () => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/allwisata`
      );
      const result = await response.json();
      setData(result);
    } catch (error) {
      console.error("Error fetching data:", error);
      setIsFailedDeleteModalOpen(true);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleEditClick = (wisata) => {
    setSelectedWisata(wisata);
    setIsModalOpen(true);
  };

  const closeModal = (isSuccess = false) => {
    setIsModalOpen(false);
    setSelectedWisata(null);
    if (isSuccess) {
      setIsSuccessEditModalOpen(true);
    }
  };

  const handleSuccessEditClose = () => {
    setIsSuccessEditModalOpen(false);
    fetchData();
  };

  const handleDeleteClick = (wisata) => {
    setSelectedWisata(wisata);
    setIsDeleteModalOpen(true);
  };

  const handleSuccessDeleteClose = () => {
    setIsSuccessDeleteModalOpen(false);
    fetchData();
  };

  const filteredData = data.filter((item) =>
    item.namaWisata.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar />
      <div className="flex-1 p-6 overflow-hidden">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold text-gray-800">Kelola Wisata</h1>
          <div className="text-right">
            <p className="text-sm text-gray-700 font-medium">Admin</p>
            <p className="text-xs text-gray-500">{currentDate}</p>
          </div>
        </div>

        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold text-gray-700">Daftar Wisata</h2>
          <input
            type="text"
            placeholder="Cari Wisata"
            className="border p-2 rounded"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="overflow-x-auto bg-white p-6 rounded-lg shadow">
          {/* Fixed Header dengan Tombol Tambah - Sticky Position */}
          <div className="flex justify-end items-center mb-4 sticky top-0 bg-white z-10 py-2 -mx-6 px-6 border-b border-gray-100">
            <Link
              to="/admin/kelolawisata/tambahwisata"
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded text-sm transition-colors duration-200"
            >
              + Tambah Wisata
            </Link>
          </div>

          {/* Scrollable Table Container */}
          <div className="max-h-[500px] overflow-y-auto">
            <table className="w-full border-collapse border border-gray-300 text-sm">
              <thead className="sticky top-0 bg-gray-50 z-5">
                <tr className="text-left">
                  <th className="border border-gray-300 px-4 py-3 font-semibold text-gray-700">
                    ID Wisata
                  </th>
                  <th className="border border-gray-300 px-4 py-3 font-semibold text-gray-700">
                    Nama Wisata
                  </th>
                  <th className="border border-gray-300 px-4 py-3 font-semibold text-gray-700">
                    Deskripsi
                  </th>
                  <th className="border border-gray-300 px-4 py-3 font-semibold text-gray-700">
                    Harga
                  </th>
                  <th className="border border-gray-300 px-4 py-3 font-semibold text-gray-700">
                    Foto
                  </th>
                  <th className="border border-gray-300 px-4 py-3 font-semibold text-gray-700">
                    Status
                  </th>
                  <th className="border border-gray-300 px-4 py-3 font-semibold text-gray-700">
                    Jumlah
                  </th>
                  <th className="border border-gray-300 px-4 py-3 font-semibold text-gray-700">
                    Jenis
                  </th>
                  <th className="border border-gray-300 px-4 py-3 font-semibold text-gray-700">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredData.map((item, index) => (
                  <tr key={index} className="text-center hover:bg-gray-50 transition-colors duration-150">
                    <td className="border border-gray-300 px-4 py-3">
                      {item.idWisata}
                    </td>
                    <td className="border border-gray-300 px-4 py-3 font-medium">
                      {item.namaWisata}
                    </td>
                    <td className="border border-gray-300 px-4 py-3 text-left max-w-xs">
                      <div className="truncate" title={item.deskripsiWisata}>
                        {item.deskripsiWisata}
                      </div>
                    </td>
                    <td className="border border-gray-300 px-4 py-3 font-medium text-green-600">
                      Rp {new Intl.NumberFormat('id-ID').format(item.hargaWisata)}
                    </td>
                    <td className="border border-gray-300 px-4 py-3">
                      <div className="flex justify-center">
                        <img
                          src={`${process.env.REACT_APP_API_URL}${item.fotoWisata}`}
                          alt={item.namaWisata}
                          className="w-20 h-20 object-cover rounded-lg shadow-sm"
                          onError={(e) => (e.target.src = "/fallback-image.png")}
                        />
                      </div>
                    </td>
                    <td
                      className={`border border-gray-300 px-4 py-3 font-semibold ${
                        item.statusKetersediaan.toLowerCase() === "tersedia"
                          ? "text-green-500"
                          : "text-red-500"
                      }`}
                    >
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        item.statusKetersediaan.toLowerCase() === "tersedia"
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                      }`}>
                        {item.statusKetersediaan}
                      </span>
                    </td>
                    <td className="border border-gray-300 px-4 py-3 font-medium">
                      {item.jumlahKetersediaan}
                    </td>
                    <td className="border border-gray-300 px-4 py-3">
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                        {item.jenisWisata}
                      </span>
                    </td>
                    <td className="border border-gray-300 px-4 py-3">
                      <div className="flex flex-col space-y-2">
                        <button
                          type="button"
                          className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-xs transition-colors duration-200"
                          onClick={() => handleDeleteClick(item)}
                        >
                          Hapus
                        </button>
                        <button
                          className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-xs transition-colors duration-200"
                          onClick={() => handleEditClick(item)}
                        >
                          Ubah
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* Modal Container dengan z-index tinggi */}
      {isSuccessEditModalOpen && (
        <div className="fixed inset-0 z-50">
          <EditBerhasil onClose={handleSuccessEditClose} />
        </div>
      )}
      {isSuccessTambahModalOpen && (
        <div className="fixed inset-0 z-50">
          <TambahBerhasil onClose={() => setIsSuccessTambahModalOpen(false)} />
        </div>
      )}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="relative max-w-4xl w-full max-h-[90vh] overflow-y-auto bg-white rounded-lg shadow-xl">
            <UbahWisata
              wisata={selectedWisata}
              onClose={(isSuccess) => closeModal(isSuccess)}
              onSave={() => closeModal(true)}
            />
          </div>
        </div>
      )}
      {isDeleteModalOpen && selectedWisata && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="relative max-w-md w-full bg-white rounded-lg shadow-xl">
            <HapusWisata
              wisata={selectedWisata}
              onClose={() => setIsDeleteModalOpen(false)}
              onSuccess={() => {
                setIsSuccessDeleteModalOpen(true);
              }}
              onFailure={() => setIsFailedDeleteModalOpen(true)}
            />
          </div>
        </div>
      )}
      {isSuccessDeleteModalOpen && (
        <div className="fixed inset-0 z-50">
          <HapusBerhasil
            onClose={() => {
              handleSuccessDeleteClose();
              fetchData(); // Panggil fetchData() saat modal sukses ditutup
            }}
          />
        </div>
      )}
      {isFailedDeleteModalOpen && (
        <div className="fixed inset-0 z-50">
          <Gagal
            message={
              <div className="space-y-2 text-gray-700 text-center leading-relaxed">
                <p className="font-medium">
                  Karena Wisata sudah pernah dipesan!
                </p>
                <p className="text-sm">
                  Nonaktifkan Wisata jika tidak digunakan{" "}
                </p>
              </div>
            }
            onClose={() => setIsFailedDeleteModalOpen(false)}
          />
        </div>
      )}
      </div>
  );
};

export default KelolaWisata;