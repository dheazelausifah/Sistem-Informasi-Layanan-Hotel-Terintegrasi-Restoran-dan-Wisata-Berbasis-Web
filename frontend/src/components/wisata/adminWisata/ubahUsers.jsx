import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import EditBerhasil from "../../resto/alert/EditBerhasil";

const UbahUsers = ({ user, onClose }) => {
  const [formData, setFormData] = useState({
    ...user,
    password: "", // Reset password field to empty
  });
  const [showAlert, setShowAlert] = useState(false);
  const navigate = useNavigate();

  // ✅ Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  const handleChange = (e) => {
    setFormData((prevData) => ({
      ...prevData,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      // Buat copy dari formData untuk dikirim
      const dataToSend = { ...formData };

      // Jika password kosong, hapus dari data yang akan dikirim
      if (!formData.password || formData.password.trim() === "") {
        delete dataToSend.password;
      }

      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/update/${user.idPetugas}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(dataToSend),
        }
      );

      if (response.ok) {
        setShowAlert(true);
        setTimeout(() => {
          setShowAlert(false);
          window.location.reload();
        }, 1000);
      } else {
        console.error("Gagal memperbarui user");
      }
    } catch (error) {
      console.error("Error updating user:", error);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-gray-900 bg-opacity-50 p-4">
      <div className="bg-blue-100 p-6 rounded-lg shadow-lg w-full max-w-xl border border-gray-300">
        <h2 className="text-2xl font-semibold text-orange-500 mb-4 text-center">
          Ubah User
        </h2>
        <hr className="border-gray-400 mb-4" />
        {showAlert && (
          <EditBerhasil
            onClose={() => {
              setShowAlert(false);
              window.location.reload();
            }}
          />
        )}
        <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
          <div className="col-span-2 flex flex-col md:flex-row gap-4">
            <div className="w-full">
              <label className="block font-bold text-black">ID Hak Akses</label>
              <input
                type="text"
                name="idHakAkses"
                value={formData.idHakAkses}
                onChange={handleChange}
                className="border p-1 w-full rounded bg-white"
              />
            </div>
            <div className="w-full">
              <label className="block font-bold text-black">Nama Petugas</label>
              <input
                type="text"
                name="namaPetugas"
                value={formData.namaPetugas}
                onChange={handleChange}
                className="border p-1 w-full rounded bg-white"
              />
            </div>
          </div>

          <div className="col-span-2 flex flex-col md:flex-row gap-4">
            <div className="w-full">
              <label className="block font-bold text-black">
                Nomor Telepon
              </label>
              <input
                type="text"
                name="nomorTelepon"
                value={formData.nomorTelepon}
                onChange={handleChange}
                className="border p-1 w-full rounded bg-white"
              />
            </div>
            <div className="w-full">
              <label className="block font-bold text-black">Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="border p-1 w-full rounded bg-white"
              />
            </div>
          </div>

          <div className="col-span-2">
            <label className="block font-bold text-black">Password</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Kosongkan jika tidak ingin mengubah password"
              className="border p-1 w-full rounded bg-white"
            />
            <small className="text-gray-600 text-sm">
              *Kosongkan field ini jika tidak ingin mengubah password
            </small>
          </div>

          <div className="col-span-2 flex justify-between mt-4">
            <button
              type="button"
              className="bg-red-500 text-white px-4 py-2 rounded font-bold"
              onClick={onClose}
            >
              BATAL
            </button>
            <button
              type="submit"
              className="bg-green-500 text-white px-4 py-2 rounded font-bold"
            >
              SIMPAN
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UbahUsers;
