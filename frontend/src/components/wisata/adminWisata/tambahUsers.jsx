import React, { useState, useEffect } from "react"; // ✅ Tambahkan useEffect
import Sidebar from "../sidebar/sidebar";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import TambahBerhasil from "../../resto/alert/TambahBerhasil";

const TambahUser = () => {
  const [formData, setFormData] = useState({
    idPetugas: "",
    idHakAkses: "",
    namaPetugas: "",
    nomorTelepon: "",
    email: "",
    password: "",
    jenisPetugas: "wisata",
    statusPetugas: "Aktif",
  });

  const navigate = useNavigate(); // ✅ Hanya satu kali

  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);

  // ✅ Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  const handleCancel = () => {
    navigate("/admin/kelolausers");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${process.env.REACT_APP_API_URL}/addPetugas`, formData);
      setIsSuccessModalOpen(true);
    } catch (error) {
      console.error("Error adding user:", error);
      alert(
        "Terjadi kesalahan: " + (error.response?.data?.msg || error.message)
      );
    }
  };

  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar />
      <div className="flex-1 p-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">Tambah User</h1>
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-blue-100 p-6 rounded-lg shadow"
        >
          <div>
            <label className="block font-semibold mb-1">ID Petugas</label>
            <input
              type="text"
              name="idPetugas"
              value={formData.idPetugas}
              onChange={handleChange}
              placeholder="ID Petugas"
              className="border p-2 w-full rounded"
              required
            />

            <label className="block font-semibold mt-2 mb-1">
              ID Hak Akses
            </label>
            <input
              type="text"
              name="idHakAkses"
              value={formData.idHakAkses}
              onChange={handleChange}
              placeholder="ID Hak Akses"
              className="border p-2 w-full rounded"
              required
            />

            <label className="block font-semibold mt-2 mb-1">
              Nama Petugas
            </label>
            <input
              type="text"
              name="namaPetugas"
              value={formData.namaPetugas}
              onChange={handleChange}
              placeholder="Nama Petugas"
              className="border p-2 w-full rounded"
              required
            />

            <label className="block font-semibold mt-2 mb-1">
              Jenis Petugas
            </label>
            <select
              name="jenisPetugas"
              value={formData.jenisPetugas}
              onChange={handleChange}
              className="border p-2 w-full rounded"
            >
              <option value="wisata">Wisata</option>
              <option value="resto">Resto</option>
              <option value="hotel">Hotel</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold mb-1">Nomor Telepon</label>
            <input
              type="text"
              name="nomorTelepon"
              value={formData.nomorTelepon}
              onChange={handleChange}
              placeholder="Nomor Telepon"
              className="border p-2 w-full rounded"
              required
            />

            <label className="block font-semibold mt-2 mb-1">Email</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Email"
              className="border p-2 w-full rounded"
              required
            />

            <label className="block font-semibold mt-2 mb-1">Password</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Password"
              className="border p-2 w-full rounded"
              required
            />

            <label className="block font-semibold mt-2 mb-1">
              Status Petugas
            </label>
            <select
              name="statusPetugas"
              value={formData.statusPetugas}
              onChange={handleChange}
              className="border p-2 w-full rounded"
            >
              <option value="Aktif">Aktif</option>
              <option value="Nonaktif">Nonaktif</option>
            </select>
          </div>

          <div className="col-span-2 flex justify-center space-x-4 mt-2">
            <button
              type="button"
              className="bg-red-500 text-white px-4 py-2 rounded"
              onClick={handleCancel}
            >
              BATAL
            </button>
            <button
              type="submit"
              className="bg-green-500 text-white px-4 py-2 rounded"
            >
              SIMPAN
            </button>
          </div>
        </form>
        {isSuccessModalOpen && (
          <TambahBerhasil onClose={() => navigate("/admin/kelolausers")} />
        )}
      </div>
    </div>
  );
};

export default TambahUser;
