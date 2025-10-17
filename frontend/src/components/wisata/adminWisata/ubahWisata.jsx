import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const UbahWisata = ({ wisata, onClose, onSave }) => {
  const [formData, setFormData] = useState({ ...wisata });
  const [showPopup, setShowPopup] = useState(false);
  const navigate = useNavigate();

  // ✅ Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  const handleChange = (e) => {
    const { name, value, files } = e.target;

    if (name === "statusKetersediaan") {
      let newFormData = { ...formData, [name]: value };
      if (value === "tidak tersedia" || value === "Nonaktif") {
        newFormData.jumlahKetersediaan = 0;
      }
      setFormData(newFormData);
    } else if (name === "fotoWisata") {
      // Hanya izinkan perubahan foto jika status bukan Nonaktif
      if (formData.statusKetersediaan !== "Nonaktif") {
        setFormData((prevData) => ({
          ...prevData,
          [name]: files[0],
        }));
      }
    } else {
      setFormData((prevData) => ({
        ...prevData,
        [name]: value,
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const data = new FormData();
    data.append("namaWisata", formData.namaWisata);
    data.append("deskripsiWisata", formData.deskripsiWisata);
    data.append("hargaWisata", formData.hargaWisata);
    data.append("jenisWisata", formData.jenisWisata);
    data.append("statusKetersediaan", formData.statusKetersediaan);
    data.append("jumlahKetersediaan", formData.jumlahKetersediaan);

    if (formData.fotoWisata instanceof File) {
      data.append("fotoWisata", formData.fotoWisata);
    }

    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/updatewisata/${wisata.idWisata}`,
        {
          method: "PUT",
          body: data,
        }
      );

      if (response.ok) {
        onSave();
      } else {
        console.error("Failed to update wisata");
      }
    } catch (error) {
      console.error("Error updating wisata:", error);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-gray-900 bg-opacity-50 p-2">
      <div className="bg-blue-100 p-4 rounded-lg shadow-lg w-full max-w-lg border border-gray-300">
        <h2 className="text-xl font-semibold text-orange-500 mb-3 text-center">
          Ubah Wisata
        </h2>
        <hr className="border-gray-400 mb-3" />
        <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-2">
          <div className="col-span-2 flex flex-col md:flex-row gap-2">
            <div className="w-full">
              <label className="block font-bold text-black text-sm">
                Nama Wisata
              </label>
              <input
                type="text"
                name="namaWisata"
                value={formData.namaWisata}
                onChange={handleChange}
                className="border p-1 w-full rounded bg-white text-sm"
                disabled={formData.statusKetersediaan === "Nonaktif"}
              />
            </div>
            <div className="w-full">
              <label className="block font-bold text-black text-sm">
                Deskripsi Wisata
              </label>
              <input
                type="text"
                name="deskripsiWisata"
                value={formData.deskripsiWisata}
                onChange={handleChange}
                className="border p-1 w-full rounded bg-white text-sm"
                disabled={formData.statusKetersediaan === "Nonaktif"}
              />
            </div>
          </div>

          <div className="col-span-2 flex flex-col md:flex-row gap-2">
            <div className="w-full">
              <label className="block font-bold text-black text-sm">
                Harga Wisata
              </label>
              <input
                type="number"
                name="hargaWisata"
                value={formData.hargaWisata}
                onChange={handleChange}
                className="border p-1 w-full rounded bg-white text-sm"
                disabled={formData.statusKetersediaan === "Nonaktif"}
              />
            </div>
            <div className="w-full">
              <label className="block font-bold text-black text-sm">
                Jenis Wisata
              </label>
              <select
                name="jenisWisata"
                value={formData.jenisWisata}
                onChange={handleChange}
                className="border p-1 w-full rounded bg-white text-sm"
                disabled={formData.statusKetersediaan === "Nonaktif"}
              >
                <option value="">Pilih</option>
                <option value="Paket">Paket</option>
                <option value="Reguler">Reguler</option>
              </select>
            </div>
          </div>
          <div className="col-span-2 flex flex-col md:flex-row gap-2">
            <div className="w-full">
              <label className="block font-bold text-black text-sm">
                Status Ketersediaan
              </label>
              <select
                name="statusKetersediaan"
                value={formData.statusKetersediaan}
                onChange={handleChange}
                className="border p-1 w-full rounded bg-white text-sm"
              >
                <option value="">Pilih</option>
                <option value="tersedia">Tersedia</option>
                <option value="tidak tersedia">Tidak Tersedia</option>
                <option value="Nonaktif">Nonaktif</option>
              </select>
            </div>
            <div className="w-full">
              <label className="block font-bold text-black text-sm">
                Jumlah Ketersediaan
              </label>
              <input
                type="number"
                name="jumlahKetersediaan"
                value={formData.jumlahKetersediaan}
                onChange={handleChange}
                className="border p-1 w-full rounded bg-white text-sm"
                disabled={
                  formData.statusKetersediaan === "tidak tersedia" ||
                  formData.statusKetersediaan === "Nonaktif"
                }
              />
            </div>
          </div>

          <div className="col-span-2">
            <label className="block font-bold text-black text-sm">
              Foto Wisata
            </label>
            {typeof formData.fotoWisata === "string" && (
              <img
                src={`${process.env.REACT_APP_API_URL}/${formData.fotoWisata}`}
                alt="Foto Wisata Lama"
                className="w-32 h-20 object-cover rounded mb-1 cursor-pointer"
                onClick={() => setShowPopup(true)}
              />
            )}
            <input
              type="file"
              name="fotoWisata"
              onChange={handleChange}
              className="border p-1 w-full rounded bg-white text-sm"
              disabled={formData.statusKetersediaan === "Nonaktif"}
            />
          </div>

          <div className="col-span-2 flex justify-between mt-3">
            <button
              type="button"
              className="bg-red-500 text-white px-3 py-1 rounded font-bold text-sm"
              onClick={() => onClose()}
            >
              BATAL
            </button>
            <button
              type="submit"
              className="bg-green-500 text-white px-3 py-1 rounded font-bold text-sm"
            >
              SIMPAN
            </button>
          </div>
        </form>
      </div>

      {showPopup && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-75">
          <div className="relative">
            <button
              className="absolute top-2 right-2 bg-red-500 text-white px-2 py-1 rounded-full"
              onClick={() => setShowPopup(false)}
            >
              X
            </button>
            <img
              src={`${process.env.REACT_APP_API_URL}/${formData.fotoWisata}`}
              alt="Foto Wisata"
              className="max-w-full max-h-screen rounded"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default UbahWisata;
