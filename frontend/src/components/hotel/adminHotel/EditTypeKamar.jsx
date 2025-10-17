import React, { useState } from "react";
import { createPortal } from "react-dom";

const EditTypeKamar = ({ typeKamarData, onClose, onTypeKamarEdited }) => {
  const [formData, setFormData] = useState({
    namaTypeKamar: typeKamarData.namaTypeKamar || "",
    fasilitasKamar: typeKamarData.fasilitasKamar || "",
    kapasitasKamar: typeKamarData.kapasitasKamar || "",
    hargaKamar: typeKamarData.hargaKamar || "",
    fotoKamar: null,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleFileChange = (e) =>
    setFormData({ ...formData, fotoKamar: e.target.files[0] });

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      let response;

      if (formData.fotoKamar) {
        const formDataToSend = new FormData();
        formDataToSend.append("namaTypeKamar", formData.namaTypeKamar);
        formDataToSend.append("fasilitasKamar", formData.fasilitasKamar);
        formDataToSend.append("kapasitasKamar", formData.kapasitasKamar);
        formDataToSend.append("hargaKamar", formData.hargaKamar);
        formDataToSend.append("imageTypeKamar", formData.fotoKamar);

        response = await fetch(
          `${process.env.REACT_APP_API_URL}/updateTypeKamar/${typeKamarData.idTypeKamar}`,
          {
            method: "PUT",
            body: formDataToSend,
          }
        );
      } else {
        const jsonPayload = {
          namaTypeKamar: formData.namaTypeKamar,
          fasilitasKamar: formData.fasilitasKamar,
          kapasitasKamar: formData.kapasitasKamar,
          hargaKamar: formData.hargaKamar,
        };

        response = await fetch(
          `${process.env.REACT_APP_API_URL}/updateTypeKamar/${typeKamarData.idTypeKamar}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(jsonPayload),
          }
        );
      }

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.msg || "Gagal mengupdate data");
      }

      console.log("Data berhasil diupdate:", result);
      if (onTypeKamarEdited) {
        await onTypeKamarEdited();
      }
      onClose();
    } catch (error) {
      console.error("Error updating type kamar:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
      <div className="bg-white p-6 rounded shadow-lg w-96">
        <h2 className="text-xl font-bold mb-4">Edit Tipe Kamar</h2>
        {error && <p className="text-red-500">{error}</p>}
        <form onSubmit={handleEditSubmit} className="space-y-3">
          <input
            type="text"
            name="namaTypeKamar"
            value={formData.namaTypeKamar}
            onChange={handleChange}
            className="w-full border p-2 rounded"
            required
          />
          <textarea
            name="fasilitasKamar"
            value={formData.fasilitasKamar}
            onChange={handleChange}
            className="w-full border p-2 rounded"
            required
          />
          <input
            type="number"
            name="kapasitasKamar"
            placeholder="Kapasitas Kamar"
            value={formData.kapasitasKamar}
            onChange={handleChange}
            className="w-full border p-2 rounded"
            required
          />
          <input
            type="number"
            name="hargaKamar"
            value={formData.hargaKamar}
            onChange={handleChange}
            className="w-full border p-2 rounded"
            required
          />
          <input
            type="file"
            name="fotoKamar"
            accept="image/*"
            onChange={handleFileChange}
            className="w-full border p-2 rounded"
          />
          <div className="flex justify-between pt-2">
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
              {loading ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default EditTypeKamar;
