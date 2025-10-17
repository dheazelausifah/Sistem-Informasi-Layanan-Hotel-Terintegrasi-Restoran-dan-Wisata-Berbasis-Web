import React, { useState } from "react";
import { createPortal } from "react-dom";

const EditMeja = ({ mejaData, onClose, onMejaEdited }) => {
  const [formData, setFormData] = useState({
    idMeja: mejaData.idMeja,
    nomorMeja: mejaData.nomorMeja,
    statusMeja: mejaData.statusMeja,
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/updateMeja/${mejaData.idMeja}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nomorMeja: formData.nomorMeja,
            statusMeja: formData.statusMeja,
          }),
        }
      );

      if (response.ok) {
        onClose(); // Tutup modal
        if (onMejaEdited) {
          onMejaEdited(); // Panggil callback jika ada
        }
      }
    } catch (error) {
      console.error("Error updating meja:", error);
    }
  };

  return createPortal(
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
      <div className="bg-white p-6 rounded shadow-lg w-96">
        <h2 className="text-xl font-bold mb-4">Edit Meja</h2>
        <form onSubmit={handleEditSubmit} className="space-y-3">
          <input
            type="text"
            name="idMeja"
            value={formData.idMeja}
            disabled
            className="w-full border p-2 rounded bg-gray-200 cursor-not-allowed"
          />

          <input
            type="text"
            name="nomorMeja"
            value={formData.nomorMeja}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          />

          <select
            name="statusMeja"
            value={formData.statusMeja}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          >
            <option value="tersedia">Tersedia</option>
            <option value="terpakai">Terpakai</option>
            <option value="nonaktif">Nonaktif</option>
          </select>

          <div className="flex justify-between mt-4">
            <button
              type="button"
              className="bg-gray-500 text-white px-4 py-2 rounded"
              onClick={onClose}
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
    </div>,
    document.body
  );
};

export default EditMeja;
