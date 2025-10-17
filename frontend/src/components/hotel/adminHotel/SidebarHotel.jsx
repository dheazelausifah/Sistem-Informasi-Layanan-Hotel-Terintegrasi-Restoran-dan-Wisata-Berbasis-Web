import { useLocation, useNavigate } from "react-router-dom";
import {
  FaTachometerAlt,
  FaDoorOpen,
  FaUsers,
  FaClipboardList,
  FaSignOutAlt,
} from "react-icons/fa";
import { IoBedSharp } from "react-icons/io5";
import { Link } from "react-router-dom";

const SidebarHotel = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL}/logout`, {
        method: "DELETE",
        credentials: "include",
      });

      // Hapus semua data authentication
      localStorage.clear(); // Hapus semua localStorage
      sessionStorage.clear(); // Hapus semua sessionStorage

      // Atau hapus specific items:
      // localStorage.removeItem("token");
      // localStorage.removeItem("user");
      // localStorage.removeItem("authToken");

      if (response.ok) {
        // Redirect dengan replace untuk mencegah back button
        navigate("/login/hotel", { replace: true });
        // Atau reload page untuk reset semua state
        // window.location.href = "/login/hotel";
      } else {
        console.error("Logout gagal");
        navigate("/login/hotel", { replace: true });
      }
    } catch (error) {
      console.error("Error saat logout:", error);
      // Hapus semua data authentication meskipun ada error
      localStorage.clear();
      sessionStorage.clear();
      navigate("/login/hotel", { replace: true });
    }
  };

  return (
    <div className="w-64 bg-[#6D9BDC] h-screen min-h-screen p-5 text-white flex flex-col pt-20">
      {/* Menu Sidebar */}
      <nav className="flex-grow">
        <ul className="space-y-3">
          {[
            {
              name: "Dashboard",
              icon: <FaTachometerAlt />,
              path: "/admin/hotel/dashboard",
            },
            {
              name: "Kelola Kamar",
              icon: <FaDoorOpen />,
              path: "/admin/hotel/kelola-kamar",
            },
            {
              name: "Kelola Tipe Kamar",
              icon: <IoBedSharp />,
              path: "/admin/hotel/kelola-type-kamar",
            },
            {
              name: "Kelola Users",
              icon: <FaUsers />,
              path: "/admin/hotel/kelola-users",
            },
            {
              name: "Laporan Pesanan",
              icon: <FaClipboardList />,
              path: "/admin/hotel/laporan-pesanan",
            },
          ].map((item) => (
            <li key={item.name}>
              <Link
                to={item.path}
                className={`flex items-center space-x-3 p-3 rounded-md cursor-pointer transition ${
                  location.pathname === item.path
                    ? "bg-[#A3C3E1] font-semibold"
                    : "hover:bg-[#A3C3E1]"
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                <span className="text-sm">{item.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* Logout */}
      <div className="mt-auto">
        <button
          onClick={handleLogout}
          className="flex items-center space-x-3 hover:bg-red-600 p-2 rounded-md cursor-pointer w-full"
        >
          <FaSignOutAlt />
          <span className="text-sm">Logout</span>
        </button>
      </div>
    </div>
  );
};

export default SidebarHotel;
