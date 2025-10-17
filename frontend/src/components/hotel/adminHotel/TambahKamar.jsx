import { useState } from "react";
import { createPortal } from "react-dom";

const TambahKamar = ({ onClose, onSave }) => {
  const [formData, setFormData] = useState({
    idKamar: "KMR001",
    idTypeKamar: "TK001",
    nomorKamar: "101",
    statusKamar: "tersedia",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const kamarOptions = Array.from({ length: 20 }, (_, i) => {
    const num = String(i + 1).padStart(3, "0");
    return `KMR${num}`;
  });

  const typeKamarOptions = [
    { id: "TK001", nama: "Suite Superior" },
    { id: "TK002", nama: "Suite Triple" },
    { id: "TK003", nama: "Standart Double" },
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const payload = {
      idKamar: formData.idKamar,
      idTypeKamar: formData.idTypeKamar,
      nomorKamar: formData.nomorKamar,
      statusKamar: formData.statusKamar,
    };

    try {
      const response = await fetch("https://server.sistemugul.my.id/addKamar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const text = await response.text();
      const data = JSON.parse(text);

      if (!response.ok) throw new Error(data.msg || `Error ${response.status}`);

      onSave();
      onClose();
    } catch (error) {
      console.error("Error:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
      <div className="bg-white p-6 rounded-lg shadow-lg w-96">
        <h2 className="text-xl font-bold mb-4">Form Input Data Kamar</h2>
        {error && <p className="text-red-500">{error}</p>}
        <form onSubmit={handleSubmit} className="space-y-3">
          <select
            name="idKamar"
            value={formData.idKamar}
            onChange={handleChange}
            required
            className="w-full border p-2 rounded"
          >
            {kamarOptions.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>

          <select
            name="idTypeKamar"
            value={formData.idTypeKamar}
            onChange={handleChange}
            required
            className="w-full border p-2 rounded"
          >
            {typeKamarOptions.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nama}
              </option>
            ))}
          </select>

          <input
            type="text"
            name="nomorKamar"
            placeholder="Nomor Kamar"
            value={formData.nomorKamar}
            onChange={handleChange}
            required
            className="w-full border p-2 rounded"
          />

          <select
            name="statusKamar"
            value={formData.statusKamar}
            onChange={handleChange}
            required
            className="w-full border p-2 rounded"
          >
            <option value="tersedia">Tersedia</option>
            <option value="tidak tersedia">Tidak Tersedia</option>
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

export default TambahKamar;
