import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../../sidebarResto/sidebarResto";
import NavbarAdminResto from "../../navbarResto/navbarAdminResto";
import { FaFileExport, FaFilter, FaInfoCircle } from "react-icons/fa";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import FilterLaporanResto from "./FiterLaporanResto";

const PesananResto = () => {
  const [pesananData, setPesananData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [search, setSearch] = useState("");
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const navigate = useNavigate();
  // ✅ Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/login/resto");
    }
  }, [navigate]);

  const [filterOptions, setFilterOptions] = useState({
    tanggalAwal: "",
    tanggalAkhir: "",
    jenisPesanan: "all",
  });

  useEffect(() => {
    fetchPesananData();
  }, []);

  const fetchPesananData = async () => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/laporan/resto`
      );
      const result = await response.json();

      if (response.ok) {
        setPesananData(result.data);
      } else {
        console.error("Error fetching pesanan data:", result.msg);
      }
    } catch (error) {
      console.error("Error fetching pesanan data:", error);
    }
  };

  const applyFilter = useCallback(() => {
    const { tanggalAwal, tanggalAkhir, jenisPesanan } = filterOptions;

    const filtered = pesananData
      .filter((pesanan) => {
        const namaPelanggan =
          pesanan.pelanggan?.namaPelanggan?.toLowerCase() || "";
        const idPesanan = pesanan.idPesananResto?.toLowerCase() || "";
        const keyword = search.toLowerCase();

        return namaPelanggan.includes(keyword) || idPesanan.includes(keyword);
      })

      .filter((pesanan) =>
        jenisPesanan === "all" ? true : pesanan.jenisPesanan === jenisPesanan
      )
      .filter((pesanan) => {
        const tanggal = new Date(pesanan.tanggalKehadiran);
        const awal = tanggalAwal ? new Date(tanggalAwal) : null;
        const akhir = tanggalAkhir ? new Date(tanggalAkhir) : null;

        if (awal && tanggal < awal) return false;
        if (akhir && tanggal > akhir) return false;
        return true;
      });

    setFilteredData(filtered);
  }, [pesananData, search, filterOptions]);

  useEffect(() => {
    applyFilter();
  }, [applyFilter]);

  const exportPDF = () => {
    const doc = new jsPDF();

    // Set font Times New Roman
    doc.setFont("times", "normal");

    // Tanggal sekarang
    const tanggalSekarang = new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    // Menghitung jumlah transaksi dan total keseluruhan
    const jumlahTransaksi = filteredData.length;

    // Memperbaiki perhitungan total dengan konversi eksplisit ke angka
    const totalTransaksi = filteredData.reduce((acc, pesanan) => {
      // Memastikan nilai adalah angka dengan konversi eksplisit
      const amount =
        pesanan.pembayarans &&
        pesanan.pembayarans[0] &&
        pesanan.pembayarans[0].totalTagihan
          ? Number(pesanan.pembayarans[0].totalTagihan)
          : 0;
      return acc + amount;
    }, 0);

    // Header / KOP
    doc.setFontSize(14);
    doc.text("Laporan Transaksi Restoran", 105, 15, { align: "center" });
    doc.setFontSize(16);
    doc.text("The Ugul Ugul Kepurun", 105, 22, { align: "center" });
    doc.setFontSize(10);
    doc.text("Jl. Pasar Butuh Baturan, Kepurun, Manisrenggo, Klaten", 105, 28, {
      align: "center",
    });
    doc.text(" Jawa Tengah 55583 | Telp: (0272) 123456", 105, 33, {
      align: "center",
    });
    doc.line(10, 36, 200, 36); // Garis pembatas

    // Info tanggal & jumlah transaksi
    doc.setFontSize(11);
    doc.text(`Tanggal: ${tanggalSekarang}`, 14, 43);
    doc.text(`Jumlah Transaksi: ${jumlahTransaksi}`, 14, 49);

    // Isi body tabel
    const bodyData = filteredData.map((pesanan, index) => {
      // Memastikan nilai totalTagihan dikonversi ke number untuk tampilan
      const totalTagihan =
        pesanan.pembayarans &&
        pesanan.pembayarans[0] &&
        pesanan.pembayarans[0].totalTagihan
          ? Number(pesanan.pembayarans[0].totalTagihan)
          : 0;

      return [
        index + 1,
        pesanan.idPesananResto,
        new Date(pesanan.tanggalKehadiran).toLocaleDateString("id-ID"),
        pesanan.pelanggan?.namaPelanggan || "N/A",
        pesanan.jenisPesanan,
        pesanan.detailPesananResto.length,
        `Rp ${totalTagihan.toLocaleString("id-ID")}`,
      ];
    });

    // Buat tabel - mengurangi startY dari 60 menjadi 52 untuk mengurangi jarak
    autoTable(doc, {
      startY: 52,
      head: [
        [
          "No",
          "ID Pesanan",
          "Tanggal",
          "Nama Pelanggan",
          "Jenis Pesanan",
          "Qty",
          "Total",
        ],
      ],
      body: bodyData,
      styles: {
        font: "times",
        fontSize: 9,
      },
      headStyles: {
        fillColor: [230, 126, 34],
      },
      // Menambahkan footer untuk baris total terpisah setelah tabel utama selesai
      didDrawPage: function (data) {
        // Menyimpan posisi tabel untuk referensi
        const tableWidth = data.table.width;
        const finalY = data.cursor.y;

        // Menggambar baris total setelah tabel
        autoTable(doc, {
          startY: finalY + 2, // Sedikit jarak setelah tabel
          body: [
            [
              { content: "", colSpan: 5 },
              {
                content: "Total",
                styles: { fontStyle: "bold", halign: "right" },
              },
              {
                content: `Rp ${totalTransaksi.toLocaleString("id-ID")}`,
                styles: { fontStyle: "bold" },
              },
            ],
          ],
          styles: {
            font: "times",
            fontSize: 9,
            fillColor: [220, 220, 220],
          },
          tableWidth: tableWidth, // Memastikan lebar sama dengan tabel utama
          margin: data.table.margin, // Menggunakan margin yang sama dengan tabel utama
        });
      },
    });

    const akhirY = doc.lastAutoTable.finalY + 10;

    // Tanda tangan
    doc.setFontSize(10);
    doc.text(`Klaten, ${tanggalSekarang}`, 150, akhirY + 30);
    doc.text("Manajer", 160, akhirY + 50);

    // Simpan file PDF
    doc.save("pesanan_resto.pdf");
  };

  const handleApplyFilter = (options) => {
    setFilterOptions(options);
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
            <div className="bg-green-100 border-l-4 border-green-500 text-green-700 p-4 rounded-lg shadow-md">
              <div className="flex items-center mb-2">
                <FaInfoCircle className="text-green-500 text-xl mr-2" />
                <span className="text-lg font-semibold text-green-800">
                  Informasi Laporan
                </span>
              </div>
              <div className="pl-6">
                <li>Buatlah Laporan Sesuai Dengan Kebutuhan</li>
              </div>
            </div>

            {/* Search and Filter Controls */}
            <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  placeholder="Cari Pesanan..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="border border-gray-300 px-4 py-2 rounded-lg flex-1 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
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

            {/* Tabel Laporan Transaksi */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="max-h-96 overflow-auto">
                <table className="min-w-full table-auto border-collapse bg-white text-sm">
                  <thead className="bg-gray-100 sticky top-0 z-10">
                    <tr>
                      {[
                        "ID Pesanan",
                        "Tanggal",
                        "Nama Pelanggan",
                        "Jenis Pesanan",
                        "Qty",
                        "Total",
                        "Status",
                        "Action",
                      ].map((header) => (
                        <th
                          key={header}
                          className="px-6 py-3 font-medium text-gray-900 border-b text-left"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredData.length > 0 ? (
                      filteredData.map((pesanan) => (
                        <tr key={pesanan.idPesananResto} className="border-t">
                          <td className="px-6 py-3">
                            {pesanan.idPesananResto}
                          </td>
                          <td className="px-6 py-3">
                            {new Date(
                              pesanan.tanggalKehadiran
                            ).toLocaleDateString("id-ID")}
                          </td>
                          <td className="px-6 py-3">
                            {pesanan.pelanggan?.namaPelanggan || "N/A"}
                          </td>
                          <td className="px-6 py-3">{pesanan.jenisPesanan}</td>
                          <td className="px-6 py-3">
                            {pesanan.detailPesananResto.length}
                          </td>
                          <td className="px-6 py-3">
                            {pesanan.pembayarans[0]?.totalTagihan || "N/A"}
                          </td>
                          <td className="px-6 py-3">
                            {pesanan.pembayarans[0]?.statusPembayaran ||
                              "Pending"}
                          </td>
                          <td className="px-6 py-3">
                            <button
                              className="bg-green-500 text-white px-3 py-1 rounded"
                              onClick={() =>
                                navigate(
                                  `/admin/resto/laporan/view/${pesanan.idPesananResto}`
                                )
                              }
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan="8"
                          className="text-center py-4 text-gray-500"
                        >
                          Tidak ada data pesanan tersedia.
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
        <FilterLaporanResto
          onClose={() => setIsFilterModalOpen(false)}
          onApply={handleApplyFilter}
        />
      )}
    </div>
  );
};

export default PesananResto;
