import React, { useState } from "react";
import { createPortal } from "react-dom";

const EditMenu = ({ menuData, onClose, onMenuEdited }) => {
  const [formData, setFormData] = useState({
    namaMenu: menuData.namaMenu,
    kategoriMenu: menuData.kategoriMenu,
    jenisMenu: menuData.jenisMenu,
    hargaMenu: menuData.hargaMenu,
    deskripsiMenu: menuData.deskripsiMenu,
    statusKetersediaan: menuData.statusKetersediaan,
    fotoMenu: null, // Untuk menyimpan file gambar baru
  });

  // const [previewImage, setPreviewImage] = useState(menuData.fotoMenu || null); // Preview foto menu lama

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setFormData({ ...formData, fotoMenu: file });

    // // Menampilkan preview gambar yang diunggah
    // if (file) {
    //   const reader = new FileReader();
    //   reader.onloadend = () => {
    //     setPreviewImage(reader.result);
    //   };
    //   reader.readAsDataURL(file);
    // }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      const processedData = {
        namaMenu: formData.namaMenu,
        kategoriMenu: formData.kategoriMenu,
        jenisMenu: formData.jenisMenu,
        hargaMenu: formData.hargaMenu,
        deskripsiMenu: formData.deskripsiMenu,
        statusKetersediaan: formData.statusKetersediaan,
      };

      let response;
      if (formData.fotoMenu) {
        const formDataToSend = new FormData();
        Object.entries(processedData).forEach(([key, value]) => {
          formDataToSend.append(key, value);
        });
        formDataToSend.append("fotoMenu", formData.fotoMenu);

        response = await fetch(
          `${process.env.REACT_APP_API_URL}/updateMenu/${menuData.idMenu}`,
          {
            method: "PUT",
            body: formDataToSend,
          }
        );
      } else {
        response = await fetch(
          `${process.env.REACT_APP_API_URL}/updateMenu/${menuData.idMenu}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(processedData),
          }
        );
      }

      if (response.ok) {
        onClose();
        if (onMenuEdited) onMenuEdited();
      }
    } catch (error) {
      console.error("Error updating menu:", error);
    }
  };

  return createPortal(
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
      <div className="bg-white p-6 rounded shadow-lg w-96">
        <h2 className="text-xl font-bold mb-4">Edit Menu</h2>
        <form onSubmit={handleEditSubmit} className="space-y-3">
          <input
            type="text"
            name="namaMenu"
            value={formData.namaMenu}
            onChange={handleChange}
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
            value={formData.hargaMenu}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          />
          <textarea
            name="deskripsiMenu"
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
            <option value="nonaktif">Nonaktif</option>
          </select>
          <input
            type="file"
            name="fotoMenu"
            accept="image/*"
            onChange={handleFileChange}
            className="w-full border p-2 rounded"
          />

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

export default EditMenu;
