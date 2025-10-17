import React, { useState, useEffect } from "react";
import { useLocation, Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { HiMenuAlt3 } from "react-icons/hi";
import { GoHomeFill } from "react-icons/go";
import { IoExitOutline } from "react-icons/io5";
import { RiHotelFill } from "react-icons/ri";
import { IoIosRestaurant } from "react-icons/io";
import { GrUnorderedList } from "react-icons/gr";
import { FaListCheck } from "react-icons/fa6";
import { MdHistoryEdu } from "react-icons/md";
import { MdPhotoCameraBack } from "react-icons/md";
import logoUgul from "../../../assets/img/logo_ugul.png";

const SidebarLoket = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(true);
  const [userName, setUserName] = useState("");

  useEffect(() => {
    // Get username from localStorage with more robust handling
    const fetchUserData = () => {
      const storedName = sessionStorage.getItem("userName");
      if (storedName) {
        setUserName(storedName);
        console.log("User name loaded:", storedName);
      } else {
        console.log("User name not found in sessionStorage");
        // If the name isn't in localStorage, we could try to get it from other sources
        // or redirect to login if the user isn't authenticated
      }
    };

    fetchUserData();

    // Add event listener for storage changes
    window.addEventListener("storage", fetchUserData);

    return () => {
      window.removeEventListener("storage", fetchUserData);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await axios.delete(`${process.env.REACT_APP_API_URL}/logout/petugas`, {
        withCredentials: true,
      });
      // Remove localStorage items
      sessionStorage.removeItem("accessToken");
      sessionStorage.removeItem("userId");
      sessionStorage.removeItem("userRole");
      sessionStorage.removeItem("userEmail");
      sessionStorage.removeItem("userName");

      // Redirect to login page
      navigate("/loginwisata");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const menus = [
    {
      name: "Dashboard",
      link: "/loket/dashboard",
      icon: GoHomeFill,
      activePaths: ["/loket/dashboard"],
    },
    {
      name: "Layanan Wisata",
      link: "/loket/pesananwisata",
      icon: MdPhotoCameraBack,
      activePaths: [
        "/loket/pesananwisata",
        "/loket/menuwisata",
        "/loket/datapesananwisata/:id",
      ],
    },
    {
      name: "Layanan Hotel",
      link: "/loket/menuhotelwisata",
      icon: RiHotelFill,
      activePaths: ["/loket/menuhotelwisata", "/loket/datapesananhotel/:id"],
    },
    {
      name: "Layanan Resto",
      link: "/loket/menurestowisata",
      icon: IoIosRestaurant,
      activePaths: ["/loket/menurestowisata", "/loket/datapesananresto/:id"],
    },
    {
      name: "Rincian Pesanan",
      link: "/loket/RincianPesanan",
      icon: GrUnorderedList,
      activePaths: [
        "/loket/RincianPesanan",
        "/loket/ubahdatapesanan",
        "/loket/pembayaranwisata",
        "/loket/transaksipesanan",
        "/loket/cetaktiket",
      ],
    },
    {
      name: "Reservasi",
      link: "/loket/reservasi",
      icon: FaListCheck,
      activePaths: [
        "/loket/reservasi",
        "/loket/pelunasanpembayaran/:id",
        "/loket/cetaktiket",
      ],
    },
    {
      name: "Riwayat Pesanan",
      link: "/loket/riwayatpesanan",
      icon: MdHistoryEdu,
      activePaths: ["/loket/riwayatpesanan", "/loket/viewriwayat/:id"],
    },
  ];

  return (
    <section className="flex gap-6">
      <div
        className={`bg-sky-200 min-h-screen ${
          open ? "w-60" : "w-16"
        } duration-500 text-black relative px-4`}
      >
        <div className="py-3 flex flex-col items-center">
          <HiMenuAlt3
            size={26}
            className="cursor-pointer self-end"
            onClick={() => setOpen(!open)}
          />
          <img
            src={logoUgul}
            alt="The Ugul Ugul Kepurun"
            className={`rounded-full transition-all duration-300 ${
              open ? "w-16 h-16" : "w-10 h-10"
            }`}
          />
          <h1 className={`text-lg font-bold mt-2 ${!open ? "hidden" : ""}`}>
            The Ugul Ugul Kepurun
          </h1>
          {open && (
            <span className="mt-1 text-black text-sm font-semibold capitalize">
              {userName ? `Halo, ${userName}!` : "Selamat datang!"}
            </span>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-3 w-full">
          {menus.map((menu, i) => {
            const isActive = menu.activePaths.some((path) => {
              if (path.includes(":")) {
                const regexPath = new RegExp(
                  "^" + path.replace(/:\w+/g, "[^/]+") + "$"
                );
                return regexPath.test(location.pathname);
              }
              return location.pathname.startsWith(path);
            });

            return (
              <Link
                to={menu.link}
                key={i}
                className={`group flex items-center text-sm gap-3.5 font-medium p-2 rounded-md 
                  ${
                    isActive
                      ? "bg-white text-black"
                      : "hover:bg-white hover:text-black"
                  }`}
              >
                <div>{React.createElement(menu.icon, { size: 20 })}</div>
                <h2
                  style={{ transitionDelay: `${(i + 3) * 100}ms` }}
                  className={`whitespace-pre duration-500 ${
                    !open ? "opacity-0 translate-x-28 overflow-hidden" : ""
                  }`}
                >
                  {menu.name}
                </h2>
                {!open && (
                  <h2 className="absolute left-48 bg-white font-semibold whitespace-pre text-gray-900 rounded-md drop-shadow-lg px-0 py-0 w-0 overflow-hidden group-hover:px-2 group-hover:py-1 group-hover:left-14 group-hover:duration-300 group-hover:w-fit">
                    {menu.name}
                  </h2>
                )}
              </Link>
            );
          })}

          {/* Logout Button */}
          <div
            onClick={handleLogout}
            className="group flex items-center text-sm gap-3.5 font-medium p-2 rounded-md 
            hover:bg-red-500 hover:text-white cursor-pointer mt-2"
          >
            <div>
              <IoExitOutline size={20} />
            </div>
            <h2
              style={{ transitionDelay: `${(menus.length + 3) * 100}ms` }}
              className={`whitespace-pre duration-500 ${
                !open ? "opacity-0 translate-x-28 overflow-hidden" : ""
              }`}
            >
              Logout
            </h2>
            {!open && (
              <h2 className="absolute left-48 bg-white font-semibold whitespace-pre text-gray-900 rounded-md drop-shadow-lg px-0 py-0 w-0 overflow-hidden group-hover:px-2 group-hover:py-1 group-hover:left-14 group-hover:duration-300 group-hover:w-fit">
                Logout
              </h2>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default SidebarLoket;
