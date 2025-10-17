import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Home,
  LogOut,
  Landmark,
  BedDouble,
  Utensils,
  CreditCard,
  FileText,
  Menu,
  X,
} from "lucide-react";
import axios from "axios";

// This component is now used internally by the MenuWisataPelanggan component
const SidebarPelanggan = ({ userName, onToggleSidebar, isVisible = false }) => {
  // On mobile: sidebar is either shown (true) or hidden (false)
  // On desktop: sidebar is either expanded (true) or collapsed (false)
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Check if device is mobile
  useEffect(() => {
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    // Initial check
    checkIfMobile();

    // Listen for resize events
    window.addEventListener("resize", checkIfMobile);

    // Cleanup
    return () => window.removeEventListener("resize", checkIfMobile);
  }, []);

  const menuItems = [
    {
      label: "Home",
      icon: <Home size={20} />,
      path: "/dashboardPelanggan",
      relatedPaths: ["/dashboardPelanggan"],
    },
    {
      label: "Pesanan Wisata",
      icon: <Landmark size={20} />,
      path: "/menuWisataPelanggan",
      relatedPaths: ["/menuWisataPelanggan", "/pesanwisatapelanggan"],
    },
    {
      label: "Pesanan Hotel",
      icon: <BedDouble size={20} />,
      path: "/menuHotelPelanggan",
      relatedPaths: ["/menuHotelPelanggan", "/pesanhotelpelanggan"],
    },
    {
      label: "Pesanan Resto",
      icon: <Utensils size={20} />,
      path: "/menuRestoPelanggan",
      relatedPaths: ["/menuRestoPelanggan", "/pesanrestopelanggan"],
    },
    {
      label: "Pembayaran",
      icon: <CreditCard size={20} />,
      path: "/pembayaranPelanggan",
      relatedPaths: ["/pembayaranPelanggan"],
    },
    {
      label: "Riwayat Pesanan",
      icon: <FileText size={20} />,
      path: "/riwayatPesananPelanggan/:idPelanggan",
      relatedPaths: ["/riwayatPesananPelanggan", "/detailRiwayatPesanan"],
    },
  ];

  const handleLogout = async () => {
    try {
      // Tambahkan loading state jika diperlukan
      console.log("Memulai proses logout...");

      const response = await axios.delete(
        `${process.env.REACT_APP_API_URL}/logoutPelanggan`,
        {
          withCredentials: true, // Penting agar cookie dikirim
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      console.log("Logout response:", response.data);

      // Hapus sessionStorage yang berkaitan dengan pelanggan
      sessionStorage.removeItem("accessToken");
      sessionStorage.removeItem("userData");

      // Clear semua sessionStorage jika perlu
      // sessionStorage.clear();

      console.log("SessionStorage cleared");

      // Arahkan ke halaman login pelanggan menggunakan replace
      navigate("/loginpelanggan", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);

      // Tetap hapus data lokal dan arahkan ke login meski gagal
      sessionStorage.removeItem("accessToken");
      sessionStorage.removeItem("userData");

      // Force reload untuk memastikan state bersih
      window.location.href = "/loginpelanggan";
    }
  };

  // Improved isActive function to check current path against both main and related paths
  const isActive = (menuItem) => {
    const currentPath = location.pathname.toLowerCase();

    // Check if the path exactly matches
    if (currentPath === menuItem.path.toLowerCase()) {
      return true;
    }

    // Check if the current path starts with any of the related paths
    // This will handle cases like dynamic routes with parameters
    return menuItem.relatedPaths.some((path) =>
      currentPath.startsWith(path.toLowerCase())
    );
  };

  // Toggle sidebar state
  const toggleSidebar = () => {
    if (onToggleSidebar) {
      onToggleSidebar(); // Use the parent's toggle function for mobile
    } else {
      setSidebarExpanded(!sidebarExpanded); // Use local state for desktop
    }
  };

  // Mobile overlay sidebar that slides in from the left
  if (isMobile) {
    return (
      <>
        {/* The actual sidebar for mobile */}
        <div
          className={`fixed inset-0 z-50 transition-all duration-300 ${
            isVisible
              ? "opacity-100 pointer-events-auto"
              : "opacity-0 pointer-events-none"
          }`}
        >
          {/* Dark overlay background */}
          <div
            className="absolute inset-0 bg-black bg-opacity-50"
            onClick={toggleSidebar}
          ></div>

          {/* Sidebar content */}
          <div
            className={`absolute top-0 left-0 h-full w-64 bg-gradient-to-b from-blue-400 to-blue-700 text-white transition-all duration-300 transform ${
              isVisible ? "translate-x-0" : "-translate-x-full"
            }`}
          >
            <div className="flex justify-between items-center p-4">
              <button onClick={toggleSidebar} className="text-white">
                <X size={24} />
              </button>
            </div>

            <div className="flex items-center px-4 mb-8">
              <div className="w-10 h-10 rounded-full bg-blue-200 text-blue-700 flex items-center justify-center font-bold">
                {userName ? userName.charAt(0).toUpperCase() : "U"}
              </div>
              <span className="ml-3">{userName || "User"}</span>
            </div>

            <ul className="space-y-2 px-2">
              {menuItems.map((item, index) => (
                <li key={index}>
                  <a
                    href={item.path}
                    className={`flex items-center justify-start px-3 py-2 rounded-md hover:bg-blue-600 transition-colors ${
                      isActive(item) ? "bg-yellow-100 text-black" : ""
                    }`}
                  >
                    <div>{item.icon}</div>
                    <span className="ml-3">{item.label}</span>
                  </a>
                </li>
              ))}
            </ul>

            <div className="absolute bottom-4 left-4 right-4">
              <button
                onClick={handleLogout}
                className="flex items-center justify-start w-full space-x-2 bg-red-500 text-white px-3 py-2 rounded-md hover:bg-red-600"
              >
                <LogOut size={20} />
                <span className="ml-2">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  // Desktop version - collapsible sidebar (no overlay)
  return (
    <div
      className={`h-screen bg-gradient-to-b from-blue-400 to-blue-700 text-white transition-all duration-300 ${
        sidebarExpanded ? "w-64 p-4" : "w-16 p-2"
      } flex flex-col`}
    >
      <div className="flex justify-between items-center mb-6">
        {sidebarExpanded && (
          <h1 className="text-xl font-bold">The Ugul-Ugul Kepurun</h1>
        )}
        <button
          onClick={toggleSidebar}
          className={sidebarExpanded ? "" : "mx-auto"}
        >
          <Menu size={20} />
        </button>
      </div>

      <div
        className={`flex items-center mb-8 ${
          sidebarExpanded ? "" : "justify-center"
        }`}
      >
        <div className="w-10 h-10 rounded-full bg-blue-200 text-blue-700 flex items-center justify-center font-bold">
          {userName ? userName.charAt(0).toUpperCase() : "U"}
        </div>
        {sidebarExpanded && <span className="ml-3">{userName || "User"}</span>}
      </div>

      <ul className="space-y-2">
        {menuItems.map((item, index) => (
          <li key={index}>
            <a
              href={item.path}
              className={`flex items-center ${
                sidebarExpanded ? "justify-start" : "justify-center"
              } 
                px-3 py-2 rounded-md hover:bg-blue-600 transition-colors ${
                  isActive(item) ? "bg-yellow-100 text-black" : ""
                }`}
            >
              <div>{item.icon}</div>
              {sidebarExpanded && <span className="ml-3">{item.label}</span>}
            </a>
          </li>
        ))}
      </ul>

      <div className="mt-auto">
        <button
          onClick={handleLogout}
          className={`flex items-center ${
            sidebarExpanded ? "justify-start" : "justify-center"
          } 
            w-full space-x-2 bg-red-500 text-white px-3 py-2 mt-6 rounded-md hover:bg-red-600`}
        >
          <LogOut size={20} />
          {sidebarExpanded && <span className="ml-2">Logout</span>}
        </button>
      </div>
    </div>
  );
};

// Export the menu button so it can be used directly in other components
export const MobileMenuButton = ({ onClick }) => (
  <button onClick={onClick} className="text-gray-700 focus:outline-none pr-2">
    <Menu size={24} />
  </button>
);

export default SidebarPelanggan;
