import { useEffect, useState } from "react";
import axios from "axios";
import { FaFilter, FaEdit, FaTrash } from "react-icons/fa";
import HeaderHotel from "./HeaderHotel";
import SidebarHotel from "./SidebarHotel";
import DaftarUserHotel from "./DaftarUserHotel";
import EditUsersHotel from "./EditUsersHotel";

const KelolaUsersHotel = () => {
  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRole, setSelectedRole] = useState("");
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  useEffect(() => {
    fetchPetugas();
  }, []);

  const fetchPetugas = async () => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/allPetugas/hotel`
      );
      setUsers(response.data);
    } catch (error) {
      console.error("Error fetching petugas:", error);
    }
  };

  const handleEdit = (user) => {
    setSelectedUser(user);
    setShowEditForm(true);
  };

  const handleDelete = async (idPetugas) => {
    const konfirmasi = window.confirm(
      "Apakah Anda yakin ingin menghapus petugas ini?"
    );
    if (!konfirmasi) return;

    try {
      const response = await axios.delete(
        `${process.env.REACT_APP_API_URL}/delete/${idPetugas}`
      );

      if (response.status === 200) {
        alert("✅ Petugas berhasil dihapus!");
        fetchPetugas(); // refresh data
      } else {
        alert("⚠️ Terjadi kesalahan saat menghapus petugas.");
        console.warn("Respon tidak 200 OK:", response);
      }
    } catch (error) {
      console.error("Error deleting petugas:", error);

      // Tampilkan pesan error yang lebih informatif jika tersedia
      const msg =
        error.response?.data?.msg ||
        "❌ Gagal menghapus petugas karena kesalahan server.";
      alert(msg);
    }
  };

  const filteredUsers = users.filter(
    (user) =>
      (!selectedRole ||
        selectedRole === "Semua" ||
        user.hakAkses?.role === selectedRole) &&
      (!searchTerm ||
        user.namaPetugas.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="flex h-screen bg-gray-100">
      <SidebarHotel />
      <div className="flex flex-col flex-1">
        <HeaderHotel />
        <div className="p-20 bg-gray-100 min-h-screen">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Users Hotel</h2>
            <div className="flex items-center space-x-2">
              <input
                type="text"
                placeholder="Search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="border rounded px-3 py-2"
              />
              <div className="relative">
                <button
                  className="bg-gray-200 px-3 py-2 rounded flex items-center"
                  onClick={() => setShowFilterDropdown(!showFilterDropdown)}
                >
                  <FaFilter className="mr-2" /> Filter
                </button>
                {showFilterDropdown && (
                  <div className="absolute bg-white shadow-md rounded mt-2 w-40">
                    <ul className="text-left">
                      {[
                        "Semua",
                        "Admin Hotel",
                        "Resepsionis",
                      ].map((role) => (
                        <li
                          key={role}
                          className="px-4 py-2 hover:bg-gray-200 cursor-pointer"
                          onClick={() => {
                            setSelectedRole(role);
                            setShowFilterDropdown(false);
                          }}
                        >
                          {role}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white shadow-lg rounded-lg p-10 max-w-10xl mx-auto">
            <table className="w-full border rounded-lg overflow-hidden shadow-sm text-sm">
              <thead className="bg-gray-200">
                <tr>
                  <th className="px-4 py-2 text-center">No</th>
                  <th className="px-4 py-2 text-center">ID Users</th>
                  <th className="px-4 py-2 text-center">Username</th>
                  <th className="px-4 py-2 text-center">Nomor Telepon</th>
                  <th className="px-4 py-2 text-center">Email</th>
                  <th className="px-4 py-2 text-center">Role</th>
                  <th className="px-4 py-2 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user, index) => (
                  <tr key={user.idPetugas} className="border-t">
                    <td className="px-4 py-2 text-center">{index + 1}</td>
                    <td className="px-4 py-2 text-center">{user.idPetugas}</td>
                    <td className="px-4 py-2 text-center">
                      {user.namaPetugas}
                    </td>
                    <td className="px-4 py-2 text-center">
                      {user.nomorTelepon}
                    </td>
                    <td className="px-4 py-2 text-center">{user.email}</td>
                    <td className="px-4 py-2 text-center">
                      {user.hakAkses?.role || "N/A"}
                    </td>
                    <td className="px-4 py-2 flex space-x-2 justify-center">
                      <button
                        onClick={() => handleEdit(user)}
                        className="text-blue-600"
                      >
                        <FaEdit />
                      </button>
                      <button
                        className="text-red-600 ml-2"
                        onClick={() => handleDelete(user.idPetugas)}
                      >
                        <FaTrash />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex justify-start p-4">
              <button
                onClick={() => setShowAddForm(true)}
                className="bg-green-600 text-white px-4 py-2 rounded"
              >
                Daftar User
              </button>
            </div>
          </div>
        </div>
      </div>

      {showAddForm && (
        <DaftarUserHotel
          onClose={() => setShowAddForm(false)}
          onSuccess={fetchPetugas}
        />
      )}
      {showEditForm && selectedUser && (
        <EditUsersHotel
          onClose={() => {
            setShowEditForm(false);
            setSelectedUser(null);
          }}
          onSuccess={fetchPetugas}
          selectedUser={selectedUser}
        />
      )}
    </div>
  );
};

export default KelolaUsersHotel;
