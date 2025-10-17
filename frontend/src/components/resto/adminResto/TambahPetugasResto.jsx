import React, { useState } from "react";
import { createPortal } from "react-dom";

const TambahPetugasResto = ({ onClose, onPetugasAdded }) => {
  const [formData, setFormData] = useState({
    idPetugas: "", // Harus diisi
    idHakAkses: "", // Harus diisi
    namaPetugas: "",
    nomorTelepon: "",
    email: "",
    password: "", // Disimpan dalam bentuk asli (tidak dienkripsi di frontend)
    jenisPetugas: "resto",
    statusPetugas: "aktif", // Default untuk petugas resto
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !formData.idPetugas ||
      !formData.idHakAkses ||
      !formData.namaPetugas ||
      !formData.email ||
      !formData.password
    ) {
      alert("Semua field wajib diisi!");
      return;
    }

    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/addPetugas`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        }
      );

      if (response.ok) {
        onPetugasAdded(); // Notifikasi bahwa petugas berhasil ditambahkan
        onClose(); // Tutup modal
      } else {
        console.error("Gagal menambahkan petugas");
      }
    } catch (error) {
      console.error("Error saat menambahkan petugas:", error);
    }
  };

  return createPortal(
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
      <div className="bg-white p-6 rounded shadow-lg w-96">
        <h2 className="text-xl font-bold mb-4">Tambah Petugas</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            name="idPetugas"
            placeholder="ID Petugas"
            value={formData.idPetugas}
            onChange={handleChange}
            required
            className="w-full border p-2 rounded"
          />

          <input
            type="text"
            name="idHakAkses"
            placeholder="ID Hak Akses"
            value={formData.idHakAkses}
            onChange={handleChange}
            required
            className="w-full border p-2 rounded"
          />

          <input
            type="text"
            name="namaPetugas"
            placeholder="Nama Petugas"
            value={formData.namaPetugas}
            onChange={handleChange}
            required
            className="w-full border p-2 rounded"
          />

          <input
            type="text"
            name="nomorTelepon"
            placeholder="Nomor Telepon"
            value={formData.nomorTelepon}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          />

          <input
            type="email"
            name="email"
            placeholder="Email"
            value={formData.email}
            onChange={handleChange}
            required
            className="w-full border p-2 rounded"
          />

          <input
            type="password"
            name="password"
            placeholder="Password"
            value={formData.password}
            onChange={handleChange}
            required
            className="w-full border p-2 rounded"
          />

          <select
            name="jenisPetugas"
            value={formData.jenisPetugas}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          >
            <option value="hotel">Hotel</option>
            <option value="resto">Resto</option>
            <option value="wisata">Wisata</option>
          </select>
          <select
            name="Status Petugas"
            value={formData.statusPetugas}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          >
            <option value="hotel">Aktif</option>
            <option value="resto">Nonaktif</option>
          </select>

          <div className="flex justify-between py-2">
            <button
              type="button"
              className="bg-red-500 text-white px-4 py-2 rounded"
              onClick={onClose}
            >
              Batal
            </button>
            <button
              type="submit"
              className="bg-blue-500 text-white px-4 py-2 rounded"
            >
              Tambah
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default TambahPetugasResto;
