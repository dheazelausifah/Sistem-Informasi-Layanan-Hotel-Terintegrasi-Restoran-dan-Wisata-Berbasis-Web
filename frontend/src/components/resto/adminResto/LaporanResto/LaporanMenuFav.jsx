import React, { useState, useEffect, useCallback } from "react";
import { FaFileExport, FaFilter, FaInfoCircle } from "react-icons/fa";
import Sidebar from "../../sidebarResto/sidebarResto";
import NavbarAdminResto from "../../navbarResto/navbarAdminResto";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import FilterMenuFav from "./FilterMenuFav";
import { useNavigate } from "react-router-dom";

const LaporanMenuFav = () => {
  const [filteredData, setFilteredData] = useState([]);
  const [search, setSearch] = useState("");
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState({
    startDate: "",
    endDate: "",
    kategoriMenu: "",
    jenisMenu: "",
  });
  const navigate = useNavigate();

  // ✅ Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/login/resto");
    }
  }, [navigate]);

  const fetchMenuFav = useCallback(async () => {
    try {
      // Build query parameters based on filter options
      const params = new URLSearchParams();
      if (filterOptions.startDate)
        params.append("startDate", filterOptions.startDate);
      if (filterOptions.endDate)
        params.append("endDate", filterOptions.endDate);
      if (filterOptions.kategoriMenu && filterOptions.kategoriMenu !== "all")
        params.append("kategoriMenu", filterOptions.kategoriMenu);
      if (filterOptions.jenisMenu && filterOptions.jenisMenu !== "all")
        params.append("jenisMenu", filterOptions.jenisMenu);

      const queryString = params.toString();
      const url = `${process.env.REACT_APP_API_URL}/laporan/menu/favorit${
        queryString ? `?${queryString}` : ""
      }`;

      const response = await fetch(url);
      const result = await response.json();

      if (response.ok) {
        // Apply search filter
        if (search.trim()) {
          const filtered = result.filter((item) => {
            const namaMenu = item.namaMenu?.toLowerCase() || "";
            return namaMenu.includes(search.toLowerCase());
          });
          setFilteredData(filtered);
        } else {
          setFilteredData(result);
        }
      } else {
        console.error("Gagal mengambil data:", result.message);
        setFilteredData([]);
      }
    } catch (err) {
      console.error("Error:", err);
      setFilteredData([]);
    }
  }, [filterOptions, search]);

  useEffect(() => {
    fetchMenuFav();
  }, [fetchMenuFav]);

  const handleApplyFilter = (options) => {
    setFilterOptions(options);
  };

  const handleResetFilter = () => {
    setFilterOptions({
      startDate: "",
      endDate: "",
      kategoriMenu: "",
      jenisMenu: "",
    });
    setSearch("");
  };

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFont("times", "normal");

    const tanggalSekarang = new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    doc.setFontSize(14);
    doc.text("Laporan Menu Favorit", 105, 15, { align: "center" });
    doc.setFontSize(16);
    doc.text("The Ugul Ugul Kepurun", 105, 22, { align: "center" });
    doc.setFontSize(10);
    doc.text("Jl. Pasar Butuh Baturan, Kepurun, Klaten", 105, 28, {
      align: "center",
    });
    doc.text("Jawa Tengah 55583", 105, 33, { align: "center" });
    doc.line(10, 36, 200, 36);

    // Filter details
    doc.setFontSize(11);
    doc.text(`Tanggal: ${tanggalSekarang}`, 14, 43);

    let yPos = 43;

    if (filterOptions.startDate && filterOptions.endDate) {
      yPos += 6;
      doc.text(
        `Periode: ${new Date(filterOptions.startDate).toLocaleDateString(
          "id-ID"
        )} - ${new Date(filterOptions.endDate).toLocaleDateString("id-ID")}`,
        14,
        yPos
      );
    }

    if (filterOptions.kategoriMenu && filterOptions.kategoriMenu !== "all") {
      yPos += 6;
      doc.text(`Kategori: ${filterOptions.kategoriMenu}`, 14, yPos);
    }

    if (filterOptions.jenisMenu && filterOptions.jenisMenu !== "all") {
      yPos += 6;
      doc.text(`Jenis: ${filterOptions.jenisMenu}`, 14, yPos);
    }

    yPos += 6;
    doc.text(`Jumlah Menu: ${filteredData.length}`, 14, yPos);

    const body = filteredData.map((item) => [
      item.no,
      item.namaMenu,
      item.kategoriMenu,
      item.jenisMenu,
      item.totalDipesan,
    ]);

    autoTable(doc, {
      startY: yPos + 10,
      head: [["No", "Nama Menu", "Kategori", "Jenis", "Jumlah Pesan"]],
      body,
      styles: {
        font: "times",
        fontSize: 10,
      },
      headStyles: {
        fillColor: [230, 126, 34],
      },
    });

    doc.save("laporan_menu_favorit.pdf");
  };

  return (
    <div className="flex h-screen bg-white overflow-hidden">
      {/* Sidebar - Fixed */}
      <div className="flex-shrink-0">
        <Sidebar />
      </div>

      {/* Main Content - Scrollable */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Navbar Admin - Fixed */}
        <div className="flex-shrink-0">
          <NavbarAdminResto />
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto bg-gray-50">
          <div className="p-6 space-y-4">
            {/* Informasi Laporan */}
            <div className="bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4 rounded-lg shadow-md">
              <div className="flex items-center mb-2">
                <FaInfoCircle className="mr-2 text-xl text-yellow-500" />
                <span className="text-lg font-semibold">Informasi Laporan</span>
              </div>
              <ul className="pl-6">
                <li>
                  Laporan ini menampilkan menu yang paling sering dipesan.
                </li>
                {filterOptions.startDate && filterOptions.endDate && (
                  <li>
                    Periode:{" "}
                    {new Date(filterOptions.startDate).toLocaleDateString(
                      "id-ID"
                    )}{" "}
                    -{" "}
                    {new Date(filterOptions.endDate).toLocaleDateString(
                      "id-ID"
                    )}
                  </li>
                )}
                {filterOptions.kategoriMenu &&
                  filterOptions.kategoriMenu !== "all" && (
                    <li>Kategori: {filterOptions.kategoriMenu}</li>
                  )}
                {filterOptions.jenisMenu &&
                  filterOptions.jenisMenu !== "all" && (
                    <li>Jenis: {filterOptions.jenisMenu}</li>
                  )}
              </ul>
            </div>

            {/* Search and Filter Controls */}
            <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  placeholder="Cari menu..."
                  className="border border-gray-300 px-4 py-2 rounded-lg flex-1 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
                  value={search}
                  onChange={handleSearchChange}
                />
                <button
                  className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-all duration-200"
                  onClick={() => setIsFilterModalOpen(true)}
                >
                  <FaFilter /> Filter Laporan
                </button>
                <button
                  className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-all duration-200"
                  onClick={exportPDF}
                >
                  <FaFileExport /> Export PDF
                </button>
              </div>
            </div>

            {/* Tabel Menu Favorit */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="max-h-96 overflow-auto">
                <table className="min-w-full table-auto text-sm bg-white">
                  <thead className="bg-gray-100 sticky top-0">
                    <tr>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">
                        No
                      </th>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">
                        Nama Menu
                      </th>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">
                        Kategori
                      </th>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">
                        Jenis
                      </th>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">
                        Jumlah Dipesan
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredData.length > 0 ? (
                      filteredData.map((menu) => (
                        <tr key={menu.no}>
                          <td className="px-6 py-3">{menu.no}</td>
                          <td className="px-6 py-3">{menu.namaMenu}</td>
                          <td className="px-6 py-3">{menu.kategoriMenu}</td>
                          <td className="px-6 py-3">{menu.jenisMenu}</td>
                          <td className="px-6 py-3">{menu.totalDipesan}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan="5"
                          className="text-center py-4 text-gray-500"
                        >
                          Tidak ada data tersedia.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bottom padding untuk scroll yang lebih baik */}
            <div className="h-8"></div>
          </div>
        </div>
      </div>

      {/* Modal Components */}
      {isFilterModalOpen && (
        <FilterMenuFav
          startDate={filterOptions.startDate}
          endDate={filterOptions.endDate}
          kategoriMenu={filterOptions.kategoriMenu}
          jenisMenu={filterOptions.jenisMenu}
          onClose={() => setIsFilterModalOpen(false)}
          onReset={handleResetFilter}
          onApply={handleApplyFilter}
        />
      )}
    </div>
  );
};

export default LaporanMenuFav;
