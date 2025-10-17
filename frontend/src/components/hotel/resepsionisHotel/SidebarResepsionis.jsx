import { useLocation, useNavigate } from "react-router-dom";
import {
  FaTachometerAlt,
  FaBell,
  FaDoorOpen,
  FaBed,
  FaUtensils,
  FaTicketAlt,
  FaClipboardList,
  FaSignOutAlt,
} from "react-icons/fa";
import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { IoIosArrowDown, IoIosArrowUp } from "react-icons/io";

const SidebarResepsionis = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isNotifOpen, setNotifOpen] = useState(false);

  // Dropdown paths
  const notifPaths = [
    { name: "Booking", path: "/resepsionis/hotel/booking-status" },
    { name: "Check-In", path: "/resepsionis/hotel/checkin-status" },
    { name: "Check-Out", path: "/resepsionis/hotel/checkout-status" },
  ];

  // Open dropdown if current path matches any of the dropdown items
  useEffect(() => {
    const isInDropdown = notifPaths.some(
      (item) => location.pathname === item.path
    );
    if (isInDropdown) {
      setNotifOpen(true);
    }
  }, [location.pathname]);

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
    <div className="w-64 bg-[#6D9BDC] h-screen min-h-screen p-5 text-white flex flex-col justify-between pt-[100px]">
      <nav className="mt-15">
        <ul className="space-y-3">
          {/* Dashboard */}
          <li>
            <Link
              to="/resepsionis/hotel/dashboard"
              className={`flex items-center space-x-3 p-3 rounded-md transition ${
                location.pathname === "/resepsionis/hotel/dashboard"
                  ? "bg-[#A3C3E1]"
                  : "hover:bg-[#A3C3E1]"
              }`}
            >
              <FaTachometerAlt />
              <span>Dashboard</span>
            </Link>
          </li>

          {/* Status Pesanan Dropdown */}
          <li>
            <div
              onClick={() => setNotifOpen(!isNotifOpen)}
              className="flex items-center justify-between p-3 rounded-md cursor-pointer hover:bg-[#A3C3E1]"
            >
              <div className="flex items-center space-x-3">
                <FaBell />
                <span>Status Pesanan</span>
              </div>
              {isNotifOpen ? <IoIosArrowUp /> : <IoIosArrowDown />}
            </div>
            {isNotifOpen && (
              <ul className="ml-8 mt-2 space-y-2">
                {notifPaths.map((item) => (
                  <li key={item.name}>
                    <Link
                      to={item.path}
                      className={`block p-2 rounded-md transition ${
                        location.pathname === item.path
                          ? "bg-[#A3C3E1]"
                          : "hover:bg-[#A3C3E1]"
                      }`}
                    >
                      {item.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </li>

          {/* Menu lainnya */}
          {[
            {
              name: "Pesanan Resepsionis",
              icon: <FaDoorOpen />,
              path: "/resepsionis/hotel/pesananResepsionis",
            },
            {
              name: "Check-out",
              icon: <FaBed />,
              path: "/resepsionis/hotel/checkout",
            },
            {
              name: "Tiket Wisata",
              icon: <FaTicketAlt />,
              path: "/resepsionis/hotel/tiket-wisata",
            },
            {
              name: "Restaurant",
              icon: <FaUtensils />,
              path: "/resepsionis/hotel/restoran",
            },
            {
              name: "Riwayat Pesanan",
              icon: <FaClipboardList />,
              path: "/resepsionis/hotel/riwayat-pesanan",
            },
          ].map((item) => (
            <li key={item.name}>
              <Link
                to={item.path}
                className={`flex items-center space-x-3 p-3 rounded-md cursor-pointer transition ${
                  location.pathname === item.path
                    ? "bg-[#A3C3E1]"
                    : "hover:bg-[#A3C3E1]"
                }`}
              >
                {item.icon}
                <span>{item.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* Logout */}
      <div
        className="flex items-center space-x-3 hover:bg-red-600 p-3 rounded-md cursor-pointer"
        onClick={handleLogout}
      >
        <FaSignOutAlt />
        <span>Logout</span>
      </div>
    </div>
  );
};

export default SidebarResepsionis;
