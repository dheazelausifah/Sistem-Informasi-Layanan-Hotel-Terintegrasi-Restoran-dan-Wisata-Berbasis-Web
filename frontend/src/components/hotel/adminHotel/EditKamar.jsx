import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";

const EditKamar = ({ kamarData, onClose, onKamarEdited }) => {
  const [formData, setFormData] = useState({
    idKamar: kamarData.idKamar || "",
    idTypeKamar: kamarData.idTypeKamar || "",
    nomorKamar: kamarData.nomorKamar || "",
    statusKamar: kamarData.statusKamar || "",
  });

  const [typeKamarList, setTypeKamarList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchTypeKamar = async () => {
      try {
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/alltypeKamar`
        );
        const data = await response.json();
        setTypeKamarList(data);
      } catch (error) {
        console.error("Error fetching type kamar:", error);
      }
    };
    fetchTypeKamar();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/updateKamar/${formData.idKamar}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        }
      );

      const responseData = await response.json();
      console.log("Respons dari server:", responseData);

      if (!response.ok) {
        throw new Error(
          responseData.msg || "Terjadi kesalahan saat update kamar"
        );
      }

      if (onKamarEdited) {
        await onKamarEdited();
      }

      setTimeout(() => {
        onClose();
      }, 300);
    } catch (error) {
      console.error("Error updating kamar:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
      <div className="bg-white p-6 rounded shadow-lg w-96">
        <h2 className="text-xl font-bold mb-4">Edit Kamar</h2>
        {error && <p className="text-red-500">{error}</p>}
        <form onSubmit={handleEditSubmit} className="space-y-3">
          <select
            name="idTypeKamar"
            value={formData.idTypeKamar}
            onChange={handleChange}
            className="w-full border p-2 rounded"
            required
          >
            <option value="" disabled hidden>
              Pilih Tipe Kamar
            </option>
            {typeKamarList.map((item) => (
              <option key={item.idTypeKamar} value={item.idTypeKamar}>
                {item.namaTypeKamar}
              </option>
            ))}
          </select>

          <input
            type="text"
            name="nomorKamar"
            placeholder="Nomor Kamar"
            value={formData.nomorKamar}
            onChange={handleChange}
            className="w-full border p-2 rounded"
            required
          />

          <select
            name="statusKamar"
            value={formData.statusKamar}
            onChange={handleChange}
            className="w-full border p-2 rounded"
            required
          >
            <option value="" disabled hidden>
              Pilih Status
            </option>
            <option value="tersedia">Tersedia</option>
            <option value="tidak tersedia">Tidak Tersedia</option>
            {/* <option value="Cleaned">Cleaned</option> */}
          </select>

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
              {loading ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default EditKamar;
