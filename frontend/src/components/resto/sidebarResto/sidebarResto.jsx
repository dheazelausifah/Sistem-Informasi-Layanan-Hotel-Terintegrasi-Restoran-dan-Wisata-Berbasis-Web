import React, { useState, useEffect } from "react";
import axios from "axios";
import { HiMenuAlt3 } from "react-icons/hi";
import {
  MdOutlineDashboard,
  MdMenuBook,
  MdTableRestaurant,
} from "react-icons/md";
import { TbReportAnalytics } from "react-icons/tb";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FaUsers, FaUsersGear } from "react-icons/fa6";
import { CgLogOut } from "react-icons/cg";
import { AiOutlineFileText, AiOutlineStar } from "react-icons/ai";
import logo from "../../../assets/img/adminuser.png";

// ✅ Pindah ke luar supaya gak dianggap dependency useEffect
const menus = [
  {
    name: "Dashboard",
    link: "/admin/resto/dashboard",
    icon: MdOutlineDashboard,
  },
  { name: "Data Menu", link: "/admin/resto/menu", icon: MdMenuBook },
  { name: "Data Meja", link: "/admin/resto/meja", icon: MdTableRestaurant },
  { name: "Data Pelanggan", link: "/admin/resto/pelanggan", icon: FaUsers },
  { name: "Data Petugas", link: "/admin/resto/petugas", icon: FaUsersGear },
  {
    name: "Laporan",
    icon: TbReportAnalytics,
    submenu: [
      {
        name: "Laporan Transaksi",
        link: "/admin/resto/laporan",
        icon: AiOutlineFileText,
      },
      {
        name: "Laporan Menu",
        link: "/admin/resto/laporan/menu/favorit",
        icon: AiOutlineStar,
      },
    ],
  },
];

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(true);
  const [openSubmenu, setOpenSubmenu] = useState({});
  const [userName, setUserName] = useState("");

  useEffect(() => {
    // Get username from localStorage
    const storedName = sessionStorage.getItem("userName");
    setUserName(storedName || "Petugas");
  }, []);

  useEffect(() => {
    const newOpenSubmenu = {};

    menus.forEach((menu) => {
      if (menu.submenu) {
        const isSubLinkActive = menu.submenu.some((sub) =>
          location.pathname.startsWith(sub.link)
        );
        if (isSubLinkActive) {
          newOpenSubmenu[menu.name] = true;
        }
      }
    });

    setOpenSubmenu((prev) => ({ ...prev, ...newOpenSubmenu }));
  }, [location.pathname]);

  const handleLogout = async () => {
    try {
      await axios.delete(`${process.env.REACT_APP_API_URL}/logout/petugas`, {
        withCredentials: true,
      });

      // Hapus localStorage
      sessionStorage.removeItem("accessToken");
      sessionStorage.removeItem("userId");
      sessionStorage.removeItem("userRole");
      sessionStorage.removeItem("userEmail");
      sessionStorage.removeItem("userName");

      // Redirect ke halaman login
      navigate("/login/resto");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const toggleSubmenu = (menuName) => {
    setOpenSubmenu((prev) => ({
      ...prev,
      [menuName]: !prev[menuName],
    }));
  };

  return (
    <section className="flex gap-6">
      <div
        className={`bg-slate-100 min-h-screen ${
          open ? "w-60" : "w-16"
        } duration-500 text-blue-500 px-4 relative flex flex-col border-r border-gray-300`}
      >
        <div className="py-3 flex justify-end w-full">
          <HiMenuAlt3
            size={26}
            className="cursor-pointer absolute top-4 right-4"
            onClick={() => setOpen(!open)}
          />
        </div>

        <div
          className={`flex flex-col items-center transition-all duration-500 ${
            open ? "mt-4 mb-4" : "mt-6 mb-6"
          }`}
        >
          <img
            src={logo}
            alt="Logo"
            className={`rounded-full transition-all duration-500 ${
              open ? "w-16 h-16" : "w-10 h-10"
            }`}
          />
          {open && (
            <span className="mt-2 text-blue-600 text-sm font-semibold capitalize">
              {userName}
            </span>
          )}
          {open && (
            <span className="mt-1 text-blue-600 text-sm font-semibold">
              Admin Resto
            </span>
          )}
          {open && (
            <span className="mt-1 text-blue-600 text-sm font-semibold text-center text-wrap">
              The Ugul-Ugul Kepurun
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2 w-full">
          {menus.map((menu, i) => (
            <div key={i} className="relative w-full">
              {menu.submenu ? (
                <div
                  className={`${
                    openSubmenu[menu.name] ? "bg-blue-500 text-white" : ""
                  } rounded-md`}
                >
                  <button
                    onClick={() => toggleSubmenu(menu.name)}
                    className={`group flex items-center text-sm gap-3.5 font-medium p-2 w-full transition-all duration-300 rounded-md
                      ${
                        openSubmenu[menu.name]
                          ? "text-white"
                          : "hover:bg-blue-500 hover:text-white"
                      }
                    `}
                  >
                    <div>{React.createElement(menu.icon, { size: "20" })}</div>
                    <h2
                      className={`whitespace-pre duration-500 ${
                        !open && "opacity-0 translate-x-28 overflow-hidden"
                      }`}
                    >
                      {menu.name}
                    </h2>
                    {!open && (
                      <h2 className="absolute left-16 bg-white text-gray-900 font-semibold rounded-md drop-shadow-lg px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        {menu.name}
                      </h2>
                    )}
                  </button>

                  {openSubmenu[menu.name] && open && (
                    <div className="ml-2 mr-2 mb-3 flex flex-col gap-1 pb-2">
                      {menu.submenu.map((sub, index) => {
                        const isActive =
                          location.pathname === sub.link ||
                          (sub.name === "Laporan Transaksi" &&
                            location.pathname.startsWith(
                              "/admin/resto/laporan/view/"
                            ));
                        return (
                          <Link
                            key={index}
                            to={sub.link}
                            className={`
                              flex items-center gap-2 text-sm font-medium py-1.5 px-3 rounded-md transition-all duration-300
                              ${
                                isActive
                                  ? "bg-blue-300 text-white"
                                  : "text-white hover:bg-blue-400"
                              }
                            `}
                          >
                            {sub.icon &&
                              React.createElement(sub.icon, { size: "18" })}
                            {sub.name}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  to={menu.link}
                  className={`group flex items-center text-sm gap-3.5 font-medium p-2 rounded-md transition-all duration-300 w-full
                    ${
                      location.pathname === menu.link
                        ? "bg-blue-500 text-white"
                        : "hover:bg-blue-500 hover:text-white"
                    }
                  `}
                >
                  <div>{React.createElement(menu.icon, { size: "20" })}</div>
                  <h2
                    className={`whitespace-pre duration-500 ${
                      !open && "opacity-0 translate-x-28 overflow-hidden"
                    }`}
                  >
                    {menu.name}
                  </h2>
                  {!open && (
                    <h2 className="absolute left-16 bg-white font-semibold text-gray-900 rounded-md drop-shadow-lg px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      {menu.name}
                    </h2>
                  )}
                </Link>
              )}
            </div>
          ))}
        </div>

        <div className="flex-grow"></div>

        <div
          onClick={handleLogout}
          className="group flex items-center text-sm gap-3.5 font-medium p-2 rounded-md mb-8 bg-red-500 text-white hover:bg-red-600 w-full cursor-pointer transition-colors duration-300"
        >
          <div>
            <CgLogOut size={20} />
          </div>
          <h2
            className={`whitespace-pre duration-500 ${
              !open && "opacity-0 translate-x-28 overflow-hidden"
            }`}
          >
            Logout
          </h2>
          {!open && (
            <h2 className="absolute left-16 bg-white font-semibold text-gray-900 rounded-md drop-shadow-lg px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              Logout
            </h2>
          )}
        </div>
      </div>
    </section>
  );
};

export default Sidebar;
