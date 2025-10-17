import { useState, useEffect } from "react";
import { IoBedOutline } from "react-icons/io5";
import { FaPlus, FaEdit, FaTrash } from "react-icons/fa";
import HeaderHotel from "./HeaderHotel";
import SidebarHotel from "./SidebarHotel";
import TambahKamar from "./TambahKamar";
import EditKamar from "./EditKamar";

const KelolaKamar = () => {
  const [filter, setFilter] = useState("semua");
  const [typeFilter, setTypeFilter] = useState("semua");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [kamarList, setKamarList] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);

  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL}/allKamar`);
      if (!response.ok) throw new Error("Gagal mengambil data kamar");
      const data = await response.json();
      setKamarList(data.data);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const handleDeleteKamar = async (idKamar) => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus kamar ini?")) return;
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/deleteKamar/${idKamar}`,
        {
          method: "DELETE",
        }
      );
      if (!response.ok) throw new Error("Gagal menghapus kamar");
      setKamarList((prev) => prev.filter((room) => room.idKamar !== idKamar));
      alert("Kamar berhasil dihapus!");
    } catch (error) {
      console.error("Error deleting data:", error);
      alert("Terjadi kesalahan saat menghapus kamar");
    }
  };

  const handleEdit = (room) => {
    setSelectedRoom(room);
    setIsEditModalOpen(true);
  };

  const handleEditClose = () => {
    setIsEditModalOpen(false);
    setSelectedRoom(null);
    fetchRooms();
  };

  const filteredRooms = kamarList.filter((room) => {
    const statusKamar = room.statusKamar ? room.statusKamar.toLowerCase() : "";
    const filterStatus = filter.toLowerCase().replace("-", " ");

    const matchStatus =
      filter === "semua" || statusKamar.includes(filterStatus);
    const matchType =
      typeFilter === "semua" ||
      room.idTypeKamar.toString() === typeFilter.toString();

    return matchStatus && matchType;
  });

  return (
    <div className="flex h-screen">
      <SidebarHotel />
      <div className="flex-1 overflow-auto px-6 py-6">
        <HeaderHotel />
        <h2 className="text-2xl font-semibold flex items-center mb-4">
          <IoBedOutline className="mr-2" /> Kelola Kamar
        </h2>

        <div className="flex space-x-4 mb-10">
          <div className="flex items-center space-x-1">
            <label>Status Kamar:</label>
            <select
              className="border p-2 rounded"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="semua">Semua</option>
              <option value="tersedia">Tersedia</option>
              <option value="tidak tersedia">Tidak Tersedia</option>
              {/* <option value="cleaned">Cleaned</option> */}
            </select>
          </div>

          <div className="flex items-center space-x-1">
            <label>Tipe Kamar:</label>
            <select
              className="border p-2 rounded"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="semua">Semua</option>
              <option value="TK001">Suite Superior</option>
              <option value="TK002">Suite Triple</option>
              <option value="TK003">Standart Double</option>
            </select>
          </div>
        </div>

        <div className="mt-6">
          {" "}
          {/* Memberikan margin atas agar tabel turun ke bawah */}
          <button
            className="bg-green-600 text-white px-4 py-2 rounded-md mb-4 flex items-center"
            onClick={() => setIsModalOpen(true)}
          >
            <FaPlus className="mr-2" /> Tambah Kamar
          </button>
          {isModalOpen && (
            <TambahKamar
              onClose={() => setIsModalOpen(false)}
              onSave={fetchRooms}
            />
          )}
          {isEditModalOpen && selectedRoom && (
            <EditKamar
              kamarData={selectedRoom}
              onClose={handleEditClose}
              onSave={fetchRooms}
            />
          )}
          <table className="min-w-max w-full divide-y divide-gray-200 text-xs md:text-sm">
            <thead className="bg-gray-200 text-black-700">
              <tr>
                <th className="px-4 py-2 ">No</th>
                <th className="px-4 py-2 ">Id Kamar</th>
                <th className="px-4 py-2 ">Tipe Kamar</th>
                <th className="px-4 py-2 ">No. Kamar</th>
                <th className="px-4 py-2 ">Status</th>
                <th className="px-4 py-2 ">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredRooms.map((room, index) => (
                <tr
                  key={room.idKamar}
                  className="odd:bg-white even:bg-gray-50 text-center"
                >
                  <td className="px-4 py-2 ">{index + 1}</td>
                  <td className="px-4 py-2 ">{room.idKamar}</td>
                  <td className="px-4 py-2 ">{room.idTypeKamar}</td>
                  <td className="px-4 py-2 ">{room.nomorKamar}</td>
                  <td
                    className={`px-4 py-2 font-semibold text-center
                  ${room.statusKamar === "tersedia" ? "text-green-600" : ""}
                  ${room.statusKamar === "tidak tersedia" ? "text-red-600" : ""}
                `}
                  >
                    {room.statusKamar}
                  </td>
                  <td className="px-4 py-2 ">
                    <button
                      className="text-blue-600 hover:text-blue-800"
                      onClick={() => handleEdit(room)}
                    >
                      <FaEdit />
                    </button>
                    <button
                      className="text-red-600 hover:text-red-800 ml-2"
                      onClick={() => handleDeleteKamar(room.idKamar)}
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
    </div>
  );
};

export default KelolaKamar;
