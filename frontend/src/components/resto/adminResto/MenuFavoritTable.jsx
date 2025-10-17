// MenuFavoritTable.jsx - dengan tampilan 4 item kemudian scroll
import React, { useState, useEffect } from "react";
import { FaStar, FaUtensils } from "react-icons/fa";

const MenuFavoritTable = () => {
  const [menuFavorit, setMenuFavorit] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMenuFavorit();
  }, []);

  const fetchMenuFavorit = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/dashboard/resto/adminmenu/favorit`
      );
      const result = await response.json();

      if (response.ok) {
        setMenuFavorit(result);
      } else {
        console.error("Gagal mengambil data menu favorit:", result.message);
        setMenuFavorit([]);
      }
    } catch (error) {
      console.error("Error:", error);
      setMenuFavorit([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-4 h-full flex flex-col">
        <div className="flex items-center mb-4 flex-shrink-0">
          <FaStar className="text-yellow-500 mr-2" />
          <h3 className="text-lg font-semibold text-gray-800">Menu Favorit</h3>
        </div>
        <div className="flex items-center justify-center flex-1">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-4 h-full flex flex-col">
      {/* Header - Fixed height */}
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <div className="flex items-center">
          <FaStar className="text-yellow-500 mr-2" />
          <h3 className="text-lg font-semibold text-gray-800">Menu Favorit</h3>
        </div>
        <span className="text-xs text-gray-500">30 hari terakhir</span>
      </div>

      {/* Content Area - Fixed height untuk 4 item + scroll untuk sisanya */}
      <div className="flex-1 min-h-0">
        {menuFavorit.length > 0 ? (
          <div
            className="space-y-2 overflow-y-auto pr-1"
            style={{
              maxHeight: "calc(4 * 64px + 3 * 8px)", // 4 items * 64px height + 3 gaps * 8px
              height: "fit-content",
            }}
          >
            {menuFavorit.map((menu) => (
              <div
                key={menu.no}
                className="flex items-center p-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors border border-gray-200 h-16 flex-shrink-0"
              >
                <div className="flex-shrink-0 mr-3">
                  {menu.fotoMenu ? (
                    <img
                      src={`${process.env.REACT_APP_API_URL}${menu.fotoMenu}`}
                      alt={menu.namaMenu}
                      className="w-10 h-10 rounded-lg object-cover border border-orange-200"
                      onError={(e) => {
                        e.target.style.display = "none";
                        e.target.nextSibling.style.display = "flex";
                      }}
                    />
                  ) : null}
                  <div
                    className={`w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center ${
                      menu.fotoMenu ? "hidden" : ""
                    }`}
                  >
                    <FaUtensils className="text-orange-500 text-sm" />
                  </div>
                </div>

                <div className="flex-1 min-w-0 mr-2">
                  <h4 className="text-xs font-medium text-gray-900 truncate leading-tight">
                    {menu.namaMenu}
                  </h4>
                  <p className="text-xs text-gray-500 truncate">
                    {menu.jenisMenu}
                  </p>
                </div>

                <div className="flex-shrink-0 text-right">
                  <div className="bg-orange-100 text-orange-800 text-xs font-semibold px-2 py-1 rounded-full mb-1">
                    {menu.totalDipesan}x
                  </div>
                  <span className="text-xs text-gray-400">#{menu.no}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <FaUtensils className="text-3xl mb-2 opacity-50" />
            <p className="text-sm text-center">Belum ada data menu favorit</p>
          </div>
        )}

        {/* Indicator jika ada lebih dari 4 item */}
        {menuFavorit.length > 4 && (
          <div className="text-center mt-2 text-xs text-gray-400">
            Scroll untuk melihat lebih banyak ({menuFavorit.length} total)
          </div>
        )}
      </div>
    </div>
  );
};

export default MenuFavoritTable;
