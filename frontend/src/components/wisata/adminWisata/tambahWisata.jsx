import React, { useState, useEffect } from "react"; // ⬅️ Tambahkan useEffect
import Sidebar from "../sidebar/sidebar";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import TambahBerhasil from "../../resto/alert/TambahBerhasil";

const TambahWisata = () => {
  const [formData, setFormData] = useState({
    idWisata: "",
    namaWisata: "",
    deskripsiWisata: "",
    hargaWisata: "",
    fotoWisata: null,
    jenisWisata: "",
    statusKetersediaan: "",
    jumlahKetersediaan: "",
  });

  const navigate = useNavigate();
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);

  // ✅ Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  const handleCancel = () => {
    navigate("/admin/kelolawisata");
  };

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    setFormData({
      ...formData,
      [name]: files ? files[0] : value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const data = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      data.append(key, value);
    });

    try {
      await axios.post(`${process.env.REACT_APP_API_URL}/addWisata`, data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setIsSuccessModalOpen(true);
    } catch (error) {
      console.error("Error saat tambah wisata:", error);
      alert(
        "Terjadi kesalahan: " + (error.response?.data?.msg || error.message)
      );
    }
  };

  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar />
      <div className="flex-1 p-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">Tambah Wisata</h1>
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-blue-100 p-6 rounded-lg shadow"
        >
          <div>
            <label className="block font-semibold mb-1">ID Wisata</label>
            <input
              type="text"
              name="idWisata"
              value={formData.idWisata}
              onChange={handleChange}
              placeholder="ID Wisata"
              className="border p-2 w-full rounded"
              required
            />

            <label className="block font-semibold mt-2 mb-1">Nama Wisata</label>
            <input
              type="text"
              name="namaWisata"
              value={formData.namaWisata}
              onChange={handleChange}
              placeholder="Nama Wisata"
              className="border p-2 w-full rounded"
              required
            />

            <label className="block font-semibold mt-2 mb-1">
              Deskripsi Wisata
            </label>
            <textarea
              name="deskripsiWisata"
              value={formData.deskripsiWisata}
              onChange={handleChange}
              placeholder="Deskripsi Wisata"
              className="border p-2 w-full rounded"
              required
            />

            <label className="block font-semibold mt-2 mb-1">
              Harga Wisata
            </label>
            <input
              type="number"
              name="hargaWisata"
              value={formData.hargaWisata}
              onChange={handleChange}
              placeholder="Harga Wisata"
              className="border p-2 w-full rounded"
              required
            />
          </div>

          <div>
            <label className="block font-semibold mb-1">Foto Wisata</label>
            <input
              type="file"
              name="fotoWisata"
              accept="image/*"
              onChange={handleChange}
              className="border p-2 w-full rounded bg-white appearance-none"
              required
            />

            <label className="block font-semibold mt-2 mb-1">
              Jenis Wisata
            </label>
            <select
              name="jenisWisata"
              value={formData.jenisWisata}
              onChange={handleChange}
              className="border p-2 w-full rounded"
              required
            >
              <option value="">Pilih</option>
              <option value="Reguler">Reguler</option>
              <option value="Paket">Paket</option>
            </select>

            <label className="block font-semibold mt-2 mb-1">
              Status Ketersediaan
            </label>
            <select
              name="statusKetersediaan"
              value={formData.statusKetersediaan}
              onChange={handleChange}
              className="border p-2 w-full rounded"
              required
            >
              <option value="">Pilih</option>
              <option value="tersedia">Tersedia</option>
              <option value="tidak tersedia">Tidak Tersedia</option>
            </select>

            <label className="block font-semibold mt-2 mb-1">
              Jumlah Ketersediaan
            </label>
            <input
              type="number"
              name="jumlahKetersediaan"
              value={formData.jumlahKetersediaan}
              onChange={handleChange}
              placeholder="Inputkan Jumlah Tiket"
              className="border p-2 w-full rounded"
              required
            />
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
          <TambahBerhasil onClose={() => navigate("/admin/kelolawisata")} />
        )}
      </div>
    </div>
  );
};

export default TambahWisata;
