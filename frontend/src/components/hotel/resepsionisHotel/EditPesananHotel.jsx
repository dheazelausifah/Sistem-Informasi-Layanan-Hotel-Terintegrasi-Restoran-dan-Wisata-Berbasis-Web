import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, useLocation } from "react-router-dom";

const EditPesananHotel = () => {
  const { state } = useLocation(); // Untuk mengambil data yang dikirimkan dari halaman sebelumnya
  const { data: order } = state || {};
  const [isOpen, setIsOpen] = useState(false);
  const [idTipeKamar, setIdTipeKamar] = useState(order?.idTipeKamar || "");
  const [jumlahKamar, setJumlahKamar] = useState(order?.jmlKamar || 1);
  const [tanggalCheckout, setTanggalCheckout] = useState(
    order?.tanggalCheckout || ""
  );
  const [selectedRoomNumbers, setSelectedRoomNumbers] = useState(
    order?.roomNumbers || []
  );
  const [availableRoomNumbers, setAvailableRoomNumbers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tipeKamarOptions, setTipeKamarOptions] = useState([
    { id: "Suite", nama: "Suite" },
    { id: "Twin", nama: "Twin" },
    { id: "Standar", nama: "Standar" },
  ]);

  const navigate = useNavigate();

  // Fetch available room numbers when room type changes
  useEffect(() => {
    if (idTipeKamar) {
      fetchAvailableRoomNumbers();
    }
  }, [idTipeKamar]);

  const fetchAvailableRoomNumbers = async () => {
    try {
      // Assuming there's an API endpoint to fetch available room numbers by type
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/available-rooms/${idTipeKamar}`
      );

      // This is a fallback in case the API doesn't exist or fails
      // You would replace this with the actual data from your API
      const mockRoomNumbers = [
        { id: 101, nomor: "101" },
        { id: 102, nomor: "102" },
        { id: 103, nomor: "103" },
        { id: 104, nomor: "104" },
        { id: 105, nomor: "105" },
      ];

      setAvailableRoomNumbers(response?.data?.rooms || mockRoomNumbers);
    } catch (error) {
      console.error("Error fetching room numbers", error);
      // Fallback data if API fails
      setAvailableRoomNumbers([
        { id: 101, nomor: "101" },
        { id: 102, nomor: "102" },
        { id: 103, nomor: "103" },
        { id: 104, nomor: "104" },
        { id: 105, nomor: "105" },
      ]);
    }
  };

  const toggleModal = () => {
    setIsOpen(!isOpen);
  };

  const handleRoomNumberChange = (e) => {
    const selectedOptions = Array.from(
      e.target.selectedOptions,
      (option) => option.value
    );
    setSelectedRoomNumbers(selectedOptions);
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const response = await axios.put(
        `${process.env.REACT_APP_API_URL}/update-pesanan/${order.id}`,
        {
          idTipeKamar,
          jmlKamar: jumlahKamar,
          tanggalCheckout,
          roomNumbers: selectedRoomNumbers,
        }
      );

      if (response.status === 200) {
        alert("Pesanan berhasil diperbarui!");
        navigate("/notifikasi-pesanan");
      }
    } catch (error) {
      console.error("Error updating order", error);
      alert("Gagal memperbarui pesanan.");
    } finally {
      setLoading(false);
      setIsOpen(false); // Tutup modal setelah submit
    }
  };

  return (
    <div className="p-4">
      <h1 className="text-xl font-bold mb-4">Edit Pesanan Hotel</h1>

      <button
        className="bg-orange-500 text-white px-4 py-2 rounded-md mb-4"
        onClick={toggleModal}
      >
        Edit Pesanan
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex justify-center items-center">
          <div className="bg-white p-6 rounded-md shadow-md w-1/3">
            <h2 className="text-lg font-semibold mb-4 text-center">
              Edit Pesanan
            </h2>

            <div className="mb-4">
              <label htmlFor="idTipeKamar" className="block mb-2">
                Tipe Kamar
              </label>
              <select
                id="idTipeKamar"
                value={idTipeKamar}
                onChange={(e) => setIdTipeKamar(e.target.value)}
                className="w-full p-2 border rounded-md"
              >
                <option value="">Pilih Tipe Kamar</option>
                {tipeKamarOptions.map((tipe) => (
                  <option key={tipe.id} value={tipe.id}>
                    {tipe.nama}
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-4">
              <label htmlFor="jumlahKamar" className="block mb-2">
                Jumlah Kamar
              </label>
              <input
                type="number"
                id="jumlahKamar"
                value={jumlahKamar}
                onChange={(e) => setJumlahKamar(parseInt(e.target.value))}
                min="1"
                className="w-full p-2 border rounded-md"
              />
            </div>

            <div className="mb-4">
              <label htmlFor="roomNumbers" className="block mb-2">
                Nomor Kamar
              </label>
              <select
                id="roomNumbers"
                multiple
                value={selectedRoomNumbers}
                onChange={handleRoomNumberChange}
                className="w-full p-2 border rounded-md h-32"
              >
                {availableRoomNumbers.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.nomor}
                  </option>
                ))}
              </select>
              <small className="text-gray-500">
                Tekan Ctrl/Cmd untuk memilih beberapa kamar
              </small>
            </div>

            <div className="mb-4">
              <label htmlFor="tanggalCheckout" className="block mb-2">
                Tanggal Checkout
              </label>
              <input
                type="date"
                id="tanggalCheckout"
                value={tanggalCheckout}
                onChange={(e) => setTanggalCheckout(e.target.value)}
                className="w-full p-2 border rounded-md"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                className="bg-gray-500 text-white px-4 py-2 rounded-md"
                onClick={toggleModal}
              >
                Cancel
              </button>

              <button
                className={`${
                  loading ? "bg-gray-400 cursor-not-allowed" : "bg-green-600"
                } text-white px-4 py-2 rounded-md`}
                onClick={handleSubmit}
                disabled={loading}
              >
                {loading ? "Updating..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EditPesananHotel;
