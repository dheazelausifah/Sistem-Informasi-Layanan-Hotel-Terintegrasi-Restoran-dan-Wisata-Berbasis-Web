import React, { useState } from "react";
import { createPortal } from "react-dom";

const TambahMenu = ({ onClose, onMenuAdded }) => {
  const [formData, setFormData] = useState({
    idMenu: "",
    namaMenu: "",
    kategoriMenu: "Reguler",
    jenisMenu: "Makanan",
    hargaMenu: "",
    deskripsiMenu: "",
    statusKetersediaan: "Tersedia",
    fotoMenu: null, // File gambar
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleFileChange = (e) => {
    setFormData({ ...formData, fotoMenu: e.target.files[0] });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const formDataToSend = new FormData();
    Object.keys(formData).forEach((key) => {
      formDataToSend.append(key, formData[key]);
    });

    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL}/addMenu`, {
        method: "POST",
        body: formDataToSend,
      });

      if (response.ok) {
        onMenuAdded(); // Refresh daftar menu
        onClose();
      } else {
        console.error("Gagal menambahkan menu");
      }
    } catch (error) {
      console.error("Error saat menambahkan menu:", error);
    }
  };

  return createPortal(
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
      <div className="bg-white p-6 rounded shadow-lg w-96">
        <h2 className="text-xl font-bold mb-4">Tambah Menu</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            name="idMenu"
            placeholder="ID Menu"
            value={formData.idMenu}
            onChange={handleChange}
            required
            className="w-full border p-2 rounded"
          />
          <input
            type="text"
            name="namaMenu"
            placeholder="Nama Menu"
            value={formData.namaMenu}
            onChange={handleChange}
            required
            className="w-full border p-2 rounded"
          />
          <select
            name="kategoriMenu"
            value={formData.kategoriMenu}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          >
            <option value="Reguler">Reguler</option>
            <option value="Paket">Paket</option>
            <option value="Prasmanan">Prasmanan</option>
          </select>
          <select
            name="jenisMenu"
            value={formData.jenisMenu}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          >
            <option value="Makanan">Makanan</option>
            <option value="Minuman">Minuman</option>
          </select>
          <input
            type="number"
            name="hargaMenu"
            placeholder="Harga Menu"
            value={formData.hargaMenu}
            onChange={handleChange}
            required
            className="w-full border p-2 rounded"
          />
          <textarea
            name="deskripsiMenu"
            placeholder="Deskripsi Menu"
            value={formData.deskripsiMenu}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          />
          <select
            name="statusKetersediaan"
            value={formData.statusKetersediaan}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          >
            <option value="tersedia">Tersedia</option>
            <option value="habis">Habis</option>
          </select>
          <input
            type="file"
            name="fotoMenu"
            accept="image/*"
            onChange={handleFileChange}
            className="w-full border p-2 rounded"
          />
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

export default TambahMenu;
