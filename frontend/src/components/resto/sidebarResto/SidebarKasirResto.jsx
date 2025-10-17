import React, { useState, useEffect } from "react";
import axios from "axios";
import { HiMenuAlt3 } from "react-icons/hi";
import { AiOutlineOrderedList } from "react-icons/ai";
import { RiMoneyDollarCircleLine } from "react-icons/ri";
import { MdMonitor, MdOutlinePayments } from "react-icons/md";
import { CgLogOut } from "react-icons/cg";
import { Link, useLocation, useNavigate } from "react-router-dom";
import logo from "../../../assets/img/adminuser.png";

const menus = [
  {
    name: "Pembayaran Pesanan",
    link: "/kasir/resto/pesanan/masuk",
    icon: AiOutlineOrderedList,
  },
  {
    name: "Pelunasan Pesanan",
    link: "/kasir/resto/pelunasan/pesanan",
    icon: MdOutlinePayments,
  },
  {
    name: "Daftar Pesanan",
    link: "/kasir/resto/daftar/pesanan",
    icon: RiMoneyDollarCircleLine,
  },
  {
    name: "Riwayat Transaksi",
    link: "/kasir/resto/riwayan/pesanan",
    icon: MdMonitor,
  },
];

const SidebarKasirResto = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(true);
  const [userName, setUserName] = useState("");

  useEffect(() => {
    const storedName = sessionStorage.getItem("userName");
    setUserName(storedName || "Kasir");
  }, []);

  const handleLogout = async () => {
    try {
      await axios.delete(`${process.env.REACT_APP_API_URL}/logout/petugas`, {
        withCredentials: true,
      });
      sessionStorage.removeItem("accessToken");
      sessionStorage.removeItem("userId");
      sessionStorage.removeItem("userRole");
      sessionStorage.removeItem("userEmail");
      sessionStorage.removeItem("userName");
      navigate("/login/resto");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <section className="flex gap-6">
      <div
        className={`bg-blue-800  min-h-screen ${
          open ? "w-60" : "w-16"
        } duration-500 text-white px-4 relative flex flex-col `}
      >
        <div className="py-3 flex justify-end w-full">
          <HiMenuAlt3
            size={26}
            className="cursor-pointer absolute top-4 right-4 text-white"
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
            <span className="mt-2 text-white text-sm font-semibold capitalize">
              Halo! {userName}
            </span>
          )}
          {open && (
            <span className="mt-1 text-white text-sm font-semibold text-center text-wrap">
              The Ugul-UgulKepurun <br /> Resto
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2 w-full mt-2">
          {menus.map((menu, i) => (
            <Link
              key={i}
              to={menu.link}
              className={`group flex items-center text-sm gap-3.5 font-medium p-2 rounded-md transition-all duration-300 w-full
                ${
                  location.pathname === menu.link
                    ? "bg-green-100 text-gray-900"
                    : "hover:bg-blue-700"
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
          ))}
        </div>

        <div className="flex-grow"></div>

        <div
          onClick={handleLogout}
          className="group flex items-center text-sm gap-3.5 font-medium p-2 rounded-md mb-8 bg-red-500 hover:bg-red-600 w-full cursor-pointer transition-colors duration-300"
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

export default SidebarKasirResto;
