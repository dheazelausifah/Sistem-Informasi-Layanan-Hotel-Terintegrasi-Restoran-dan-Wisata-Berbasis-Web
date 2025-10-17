import React, { useState, useEffect } from "react";

const EditPelanggan = ({ pelangganData, onClose, onPelangganEdited }) => {
  const [formData, setFormData] = useState({
    idPelanggan: "",
    namaPelanggan: "",
    nomorTelepon: "",
    email: "",
    password: "",
  });

  useEffect(() => {
    if (pelangganData) {
      setFormData({
        idPelanggan: pelangganData.idPelanggan,
        namaPelanggan: pelangganData.namaPelanggan,
        nomorTelepon: pelangganData.nomorTelepon || "",
        email: pelangganData.email || "",
        password: pelangganData.password || "",
      });
    }
  }, [pelangganData]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validasi nomor telepon (opsional)
    if (!/^\d+$/.test(formData.nomorTelepon)) {
      alert("Nomor telepon harus berupa angka!");
      return;
    }

    // Validasi email
    if (!/\S+@\S+\.\S+/.test(formData.email)) {
      alert("Format email tidak valid!");
      return;
    }

    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/updatePelanggan/${formData.idPelanggan}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        }
      );

      const result = await response.json();

      if (response.ok) {
        alert("Data pelanggan berhasil diperbarui!");
        onPelangganEdited();
        onClose();
      } else {
        alert(`Gagal mengupdate data pelanggan: ${result.message}`);
      }
    } catch (error) {
      console.error("Error updating pelanggan:", error);
      alert("Terjadi kesalahan saat memperbarui data");
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-gray-900 bg-opacity-50 z-50">
      <div className="bg-white p-6 rounded-lg shadow-lg w-96">
        <h2 className="text-xl font-bold mb-4">Edit Pelanggan</h2>
        <form onSubmit={handleSubmit}>
          <label className="block mb-2">Nama Pelanggan:</label>
          <input
            type="text"
            name="namaPelanggan"
            value={formData.namaPelanggan}
            onChange={handleChange}
            className="w-full p-2 border rounded mb-4"
            required
          />

          <label className="block mb-2">Nomor Telepon:</label>
          <input
            type="text"
            name="nomorTelepon"
            value={formData.nomorTelepon}
            onChange={handleChange}
            className="w-full p-2 border rounded mb-4"
          />

          <label className="block mb-2">Email:</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            className="w-full p-2 border rounded mb-4"
          />

          <label className="block mb-2">Password:</label>
          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            className="w-full p-2 border rounded mb-4"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="bg-gray-500 text-white px-4 py-2 rounded"
            >
              Batal
            </button>
            <button
              type="submit"
              className="bg-blue-500 text-white px-4 py-2 rounded"
            >
              Simpan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditPelanggan;
