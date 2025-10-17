import React, { useState, useEffect } from "react";

const EditPetugasResto = ({ petugasData, onClose, onPetugasEdited }) => {
  const [formData, setFormData] = useState({
    idPetugas: "",
    namaPetugas: "",
    nomorTelepon: "",
    email: "",
    password: "",
    statusPetugas: "aktif",
    idHakAkses: "",
  });

  useEffect(() => {
    if (petugasData) {
      setFormData({
        idPetugas: petugasData.idPetugas,
        namaPetugas: petugasData.namaPetugas,
        nomorTelepon: petugasData.nomorTelepon || "",
        email: petugasData.email || "",
        password: "", // Kosongkan password field untuk keamanan
        statusPetugas: petugasData.statusPetugas || "aktif",
        idHakAkses: petugasData.idHakAkses || "",
      });
    }
  }, [petugasData]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!/^[0-9]+$/.test(formData.nomorTelepon)) {
      alert("Nomor telepon harus berupa angka!");
      return;
    }

    if (!/\S+@\S+\.\S+/.test(formData.email)) {
      alert("Format email tidak valid!");
      return;
    }

    try {
      // Buat copy dari formData
      const dataToSend = { ...formData };

      // Jika password kosong atau tidak diubah, hapus dari data yang dikirim
      if (!formData.password || formData.password.trim() === "") {
        delete dataToSend.password;
      }

      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/update/${formData.idPetugas}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(dataToSend),
        }
      );

      const result = await response.json();

      if (response.ok) {
        onPetugasEdited();
        onClose();
      } else {
        alert(`Gagal mengupdate data petugas: ${result.msg}`);
      }
    } catch (error) {
      console.error("Error updating petugas:", error);
      alert("Terjadi kesalahan saat memperbarui data");
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-gray-900 bg-opacity-50 z-50">
      <div className="bg-white p-6 rounded-lg shadow-lg w-96">
        <h2 className="text-lg font-bold mb-4">Edit Petugas</h2>
        <form onSubmit={handleSubmit}>
          <label className="block text-sm font-medium mb-1">
            Nama Petugas:
          </label>
          <input
            type="text"
            name="namaPetugas"
            value={formData.namaPetugas}
            onChange={handleChange}
            className="w-full p-2 border rounded mb-3"
            required
          />

          <label className="block text-sm font-medium mb-1">
            Nomor Telepon:
          </label>
          <input
            type="text"
            name="nomorTelepon"
            value={formData.nomorTelepon}
            onChange={handleChange}
            className="w-full p-2 border rounded mb-3"
          />

          <label className="block text-sm font-medium mb-1">Email:</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            className="w-full p-2 border rounded mb-3"
          />

          <label className="block text-sm font-medium mb-1">
            Password:
            <span className="text-gray-500 text-xs ml-2">
              (Kosongkan jika tidak ingin mengubah password)
            </span>
          </label>
          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Masukkan password baru (opsional)"
            className="w-full p-2 border rounded mb-3"
          />

          <label className="block text-sm font-medium mb-1">
            Status Petugas:
          </label>
          <select
            name="statusPetugas"
            value={formData.statusPetugas}
            onChange={handleChange}
            className="w-full p-2 border rounded mb-3"
          >
            <option value="aktif">Aktif</option>
            <option value="nonaktif">Nonaktif</option>
          </select>

          <label className="block text-sm font-medium mb-1">
            ID Hak Akses:
          </label>
          <input
            type="text"
            name="idHakAkses"
            value={formData.idHakAkses}
            onChange={handleChange}
            className="w-full p-2 border rounded mb-3"
          />

          <div className="flex justify-end gap-3 mt-4">
            <button
              type="button"
              onClick={onClose}
              className="bg-gray-500 text-white px-4 py-2 rounded text-sm"
            >
              Batal
            </button>
            <button
              type="submit"
              className="bg-blue-500 text-white px-4 py-2 rounded text-sm"
            >
              Simpan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditPetugasResto;
