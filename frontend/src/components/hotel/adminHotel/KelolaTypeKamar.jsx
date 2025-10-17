import HeaderHotel from "./HeaderHotel";
import SidebarHotel from "./SidebarHotel";
import TambahTypeKamar from "./TambahTypeKamar";
import EditTypeKamar from "./EditTypeKamar";
import { useState, useEffect } from "react";
import { FaPlus, FaEdit, FaTrash } from "react-icons/fa";

const TypeKamar = () => {
  const [roomTypes, setRoomTypes] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);

  // Fetch data tipe kamar dari database
  const fetchRoomTypes = async () => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/allTypeKamar`
      );
      if (!response.ok) throw new Error("Gagal mengambil data");
      const data = await response.json();

      // Pastikan hargaKamar bertipe angka
      const formattedData = data.map((room) => ({
        ...room,
        hargaKamar: parseFloat(room.hargaKamar), // Konversi ke float
      }));

      setRoomTypes(formattedData);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const handleDelete = async (idTypeKamar) => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus tipe kamar ini?"))
      return;

    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/deleteTypeKamar/${idTypeKamar}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) throw new Error("Gagal menghapus tipe kamar");

      setRoomTypes((prev) =>
        prev.filter((room) => room.idTypeKamar !== idTypeKamar)
      );
      alert("Tipe kamar berhasil dihapus!");
    } catch (error) {
      console.error("Error deleting data:", error);
      alert("Terjadi kesalahan saat menghapus tipe kamar");
    }
  };

  const handleEdit = (room) => {
    setSelectedRoom(room);
    setIsEditModalOpen(true);
  };

  useEffect(() => {
    fetchRoomTypes();
  }, []);

  return (
    <div className="flex">
      <SidebarHotel />
      <div className="flex flex-col flex-1 h-screen bg-gray-100">
        <HeaderHotel />
        <div className="bbg-white shadow-lg rounded-lg p-6 w-full max-w-7xl mx-auto mt-16">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold">Data Tipe Kamar</h2>
            <button
              className="bg-green-600 text-white px-3 py-2 rounded flex items-center"
              onClick={() => setShowModal(true)}
            >
              <FaPlus className="mr-2" /> Tambah
            </button>
          </div>

          <table className="min-w-max w-full text-xs md:text-sm border-collapse border-none">
            <thead className="bg-gray-100">
              <tr className="text-left">
                <th className="px-4 py-2 text-center">No</th>
                <th className="px-4 py-2 text-center">ID</th>
                <th className="px-4 py-2 text-center">Tipe Kamar</th>
                <th className="px-4 py-2 text-center">Image</th>
                <th className="px-4 py-2 text-center">Fasilitas</th>
                <th className="px-2 py-2 text-center">Kapasitas</th>
                <th className="px-2 py-2 text-center">Harga Kamar</th>
                <th className="px-2 py-2 text-center">Ketersediaan Kamar</th>
                <th className="px-4 py-2 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {roomTypes.map((room, index) => (
                <tr key={room.idTypeKamar} className="hover:bg-gray-50">
                  <td className="px-4 py-2 text-center">{index + 1}</td>
                  <td className="px-4 py-2 text-center">{room.idTypeKamar}</td>
                  <td className="px-4 py-2 text-center">
                    {room.namaTypeKamar}
                  </td>
                  <td className="px-4 py-2 text-center">
                    <img
                      src={`${process.env.REACT_APP_API_URL}${room.imageTypeKamar}`}
                      alt={room.namaTypeKamar}
                      className="w-24 h-16 object-cover rounded-md mx-auto"
                      onError={(e) => (e.target.src = "/default-image.jpg")}
                    />
                  </td>
                  <td className="px-4 py-2 text-left whitespace-normal break-words w-64">
                    {room.fasilitasKamar}
                  </td>
                  <td className="px-4 py-2 text-center whitespace-normal break-words w-30">
                    {room.kapasitasKamar}
                  </td>
                  <td className="px-4 py-2 text-center">
                    {new Intl.NumberFormat("id-ID", {
                      style: "currency",
                      currency: "IDR",
                    }).format(room.hargaKamar)}
                  </td>
                  <td className="px-4 py-2 text-center">
                    {room.jumlahKamarTersedia}
                  </td>
                  <td className="px-4 py-2 text-center">
                    <button
                      className="text-blue-600"
                      onClick={() => handleEdit(room)}
                    >
                      <FaEdit />
                    </button>
                    <button
                      className="text-red-600 ml-2"
                      onClick={() => handleDelete(room.idTypeKamar)}
                    >
                      <FaTrash />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah */}
      {showModal && (
        <TambahTypeKamar
          onClose={() => setShowModal(false)}
          onTypeKamarAdded={fetchRoomTypes}
        />
      )}

      {/* Modal Edit */}
      {isEditModalOpen && selectedRoom && (
        <EditTypeKamar
          typeKamarData={selectedRoom}
          onClose={() => setIsEditModalOpen(false)}
          onTypeKamarEdited={fetchRoomTypes}
        />
      )}
    </div>
  );
};

export default TypeKamar;
