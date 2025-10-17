import React, { useState } from "react";
import { createPortal } from "react-dom";

const TambahTypeKamar = ({ onClose, onTypeKamarAdded }) => {
  const [formData, setFormData] = useState({
    idTypeKamar: "",
    namaTypeKamar: "",
    fasilitasKamar: "",
    kapasitasKamar: "",
    hargaKamar: "",
    jumlahKamarTersedia: "",
    imageTypeKamar: null,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    // setFormData({ ...formData, [name]: value });
    setFormData({
      ...formData,
      [name]: name === "hargaKamar" ? parseFloat(value) || "" : value,
    });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file && file.size > 2 * 1024 * 1024) {
      setError("Ukuran gambar tidak boleh lebih dari 2MB");
      return;
    }
    setFormData({ ...formData, imageTypeKamar: file });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formDataToSend = new FormData();
    Object.keys(formData).forEach((key) => {
      formDataToSend.append(key, formData[key]);
    });

    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/addTypeKamar`,
        {
          method: "POST",
          body: formDataToSend,
        }
      );

      if (!response.ok) {
        throw new Error("Gagal menyimpan tipe kamar");
      }
      onTypeKamarAdded();
      onClose();
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
      <div className="bg-white p-6 rounded shadow-lg w-96">
        <h2 className="text-xl font-bold mb-4">Tambah Tipe Kamar</h2>
        {error && <p className="text-red-500">{error}</p>}
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            name="idTypeKamar"
            placeholder="ID Tipe Kamar"
            value={formData.idTypeKamar}
            onChange={handleChange}
            required
            className="w-full border p-2 rounded"
          />
          <input
            type="text"
            name="namaTypeKamar"
            placeholder="Nama Tipe Kamar"
            value={formData.namaTypeKamar}
            onChange={handleChange}
            required
            className="w-full border p-2 rounded"
          />
          <input
            type="file"
            name="imageTypeKamar"
            accept="image/*"
            onChange={handleFileChange}
            className="w-full border p-2 rounded"
          />
          <textarea
            name="fasilitasKamar"
            placeholder="Fasilitas Kamar"
            value={formData.fasilitasKamar}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          />

          <input
            type="number"
            name="kapasitasKamar"
            placeholder="Kapasitas Kamar"
            value={formData.kapasitasKamar}
            onChange={handleChange}
            required
            className="w-full border p-2 rounded"
          />

          <input
            type="number"
            name="hargaKamar"
            placeholder="Harga Kamar"
            value={formData.hargaKamar}
            onChange={handleChange}
            required
            className="w-full border p-2 rounded"
          />

          <input
            type="number"
            name="jumlahKamarTersedia"
            placeholder="Ketersediaan Kamar"
            value={formData.jumlahKamarTersedia}
            onChange={handleChange}
            required
            className="w-full border p-2 rounded"
          />
          <div className="flex justify-between py-2">
            <button
              type="button"
              className="bg-red-500 text-white px-6 py-2 rounded"
              onClick={onClose}
            >
              Batal
            </button>
            <button
              type="submit"
              className="bg-blue-500 text-white px-4 py-2 rounded"
              disabled={loading}
            >
              {loading ? "Menambah..." : "Simpan"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default TambahTypeKamar;
