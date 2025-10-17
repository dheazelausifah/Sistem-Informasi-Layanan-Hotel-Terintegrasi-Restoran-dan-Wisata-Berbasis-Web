import React, { useState } from "react";
import { createPortal } from "react-dom";

const TambahMeja = ({ onClose, onMejaAdded }) => {
  const [formData, setFormData] = useState({
    idMeja: "", // User harus mengisi ID Meja
    nomorMeja: "",
    statusMeja: "tersedia",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.idMeja || !formData.nomorMeja) {
      alert("ID Meja dan Nomor Meja wajib diisi!");
      return;
    }

    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL}/addMeja`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        onMejaAdded();
        onClose();
      } else {
        console.error("Gagal menambahkan meja");
      }
    } catch (error) {
      console.error("Error saat menambahkan meja:", error);
    }
  };

  return createPortal(
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
      <div className="bg-white p-6 rounded shadow-lg w-96">
        <h2 className="text-xl font-bold mb-4">Tambah Meja</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            name="idMeja"
            placeholder="ID Meja"
            value={formData.idMeja}
            onChange={handleChange}
            required
            className="w-full border p-2 rounded"
          />

          <input
            type="text"
            name="nomorMeja"
            placeholder="Nomor Meja"
            value={formData.nomorMeja}
            onChange={handleChange}
            required
            className="w-full border p-2 rounded "
          />

          <select
            name="statusMeja"
            value={formData.statusMeja}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          >
            <option value="tersedia">Tersedia</option>
            <option value="terpakai">Terpakai</option>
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

export default TambahMeja;
