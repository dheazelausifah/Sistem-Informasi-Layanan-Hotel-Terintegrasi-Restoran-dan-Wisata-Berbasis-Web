import { useState, useEffect } from "react";
import { FaEye, FaEyeSlash } from "react-icons/fa";

export default function DaftarUserHotel({ onClose, onSuccess }) {
const [formData, setFormData] = useState({
  idPetugas: "",
  namaPetugas: "",
  nomorTelepon: "",
  email: "",
  idHakAkses: "",
  password: "",
  jenisPetugas: "hotel",       // default value
  statusPetugas: "Aktif",      // default value
});


  const [hakAksesList, setHakAksesList] = useState([]);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState(""); // "success" atau "error"

  useEffect(() => {
    const fetchHakAkses = async () => {
      try {
        const response = await fetch("https://server.sistemugul.my.id/all-hak-akses");
        if (!response.ok) throw new Error("Gagal mengambil data");
        const data = await response.json();
        setHakAksesList(data);
      } catch (error) {
        console.error("Gagal mengambil data hak akses:", error);
      }
    };
    fetchHakAkses();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      const response = await fetch("https://server.sistemugul.my.id/addPetugas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        setMessage("✅ Petugas berhasil ditambahkan!");
        setMessageType("success");
setFormData({
  idPetugas: "",
  namaPetugas: "",
  nomorTelepon: "",
  email: "",
  idHakAkses: "",
  password: "",
  jenisPetugas: "hotel",
  statusPetugas: "Aktif",
});


        if (onSuccess) onSuccess();

        setTimeout(() => {
          setMessage(""); // Hapus pesan setelah 2 detik
          onClose();
        }, 2000);
      } else {
        setMessage("❌ Gagal menambahkan petugas.");
        setMessageType("error");
      }
    } catch (error) {
      setMessage("⚠️ Terjadi kesalahan pada server.");
      setMessageType("error");
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-gray-800 bg-opacity-50">
      <div className="bg-white rounded-lg shadow-lg p-6 w-[600px] relative">
        {/* Notifikasi di atas */}
        {message && (
          <div
            className={`text-sm text-center p-2 rounded mb-2 transition-opacity duration-500 ${
              messageType === "success"
                ? "bg-green-500 text-white"
                : "bg-red-500 text-white"
            }`}
          >
            {message}
          </div>
        )}

        <div className="bg-blue-400 text-white p-2 rounded-t">
          <h2 className="text-sm font-semibold">Form Data Users Hotel</h2>
        </div>

        <form onSubmit={handleSubmit} className="p-4">
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-3">
              <label className="block text-sm font-semibold">ID Petugas</label>
              <input
                type="text"
                name="idPetugas"
                value={formData.idPetugas}
                onChange={handleChange}
                className="w-full border rounded px-3 py-1.5 text-sm"
                required
              />

              <label className="block text-sm font-semibold">
                Nama Petugas
              </label>
              <input
                type="text"
                name="namaPetugas"
                value={formData.namaPetugas}
                onChange={handleChange}
                className="w-full border rounded px-3 py-1.5 text-sm"
                required
              />

              <label className="block text-sm font-semibold">
                Nomor Telepon
              </label>
              <input
                type="text"
                name="nomorTelepon"
                value={formData.nomorTelepon}
                onChange={handleChange}
                className="w-full border rounded px-3 py-1.5 text-sm"
                required
              />
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-semibold">Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full border rounded px-3 py-1.5 text-sm"
                required
              />

              <label className="block text-sm font-semibold">Hak Akses</label>
              <select
                name="idHakAkses"
                value={formData.idHakAkses}
                onChange={handleChange}
                className="w-full border rounded px-3 py-1.5 text-sm"
                required
              >
                <option value="">Pilih Hak Akses</option>
                {hakAksesList.length > 0 ? (
                  hakAksesList.map((hak) => (
                    <option key={hak.idHakAkses} value={hak.idHakAkses}>
                      {hak.role}
                    </option>
                  ))
                ) : (
                  <option disabled>Data tidak tersedia</option>
                )}
              </select>

              <label className="block text-sm font-semibold">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-1.5 text-sm pr-10"
                  required
                />
                <span
                  className="absolute inset-y-0 right-3 flex items-center cursor-pointer"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </span>
              </div>
            </div>
            <div className="space-y-3">
<label className="block text-sm font-semibold">Jenis Petugas</label>
<input
  type="text"
  name="jenisPetugas"
  value={formData.jenisPetugas}
  onChange={handleChange}
  className="w-full border rounded px-3 py-1.5 text-sm"
  readOnly
/>

<label className="block text-sm font-semibold">Status Petugas</label>
<select
  name="statusPetugas"
  value={formData.statusPetugas}
  onChange={handleChange}
  className="w-full border rounded px-3 py-1.5 text-sm"
>
  <option value="Aktif">Aktif</option>
  <option value="Nonaktif">Nonaktif</option>
</select>

            </div>
          </div>

          <div className="flex justify-end mt-4 space-x-2">
            <button
              type="submit"
              className="bg-blue-500 text-white px-4 py-2 rounded text-sm hover:bg-blue-600"
            >
              Simpan
            </button>
            <button
              type="button"
              className="bg-red-500 text-white px-6 py-2 rounded text-sm hover:bg-red-600"
              onClick={onClose}
            >
              Batal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
