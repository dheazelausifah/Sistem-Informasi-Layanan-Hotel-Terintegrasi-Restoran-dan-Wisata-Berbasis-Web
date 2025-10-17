import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Header from "./HeaderResepsionis";
import SidebarResepsionis from "./SidebarResepsionis";

const ImportPesananOTA = () => {
  // State untuk menyimpan file Excel yang dipilih
  const [selectedFile, setSelectedFile] = useState(null);

  // State untuk menandai proses upload sedang berlangsung
  const [isUploading, setIsUploading] = useState(false);

  // State untuk menyimpan hasil upload dari backend (berhasil/gagal)
  const [uploadResult, setUploadResult] = useState(null);

  // State untuk menampilkan/menyembunyikan panduan format
  const [showFormatGuide, setShowFormatGuide] = useState(false);

  const navigate = useNavigate();

  // Handler saat file dipilih dari input
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validasi ekstensi file (hanya .xlsx dan .xls yang diperbolehkan)
      const fileExt = file.name.split(".").pop().toLowerCase();
      const allowedExtensions = ["xlsx", "xls"];

      if (!allowedExtensions.includes(fileExt)) {
        alert("Hanya file Excel (.xlsx atau .xls) yang diperbolehkan!");
        e.target.value = ""; // Reset input file
        setSelectedFile(null);
        return;
      }

      // Validasi ukuran file (maks 5MB)
      const maxSize = 5 * 1024 * 1024; // 5MB dalam bytes
      if (file.size > maxSize) {
        alert("Ukuran file maksimal 5MB!");
        e.target.value = ""; // Reset input file
        setSelectedFile(null);
        return;
      }

      setSelectedFile(file);
    }
  };

  // Handler untuk proses upload file Excel ke server
  const handleUpload = async () => {
    if (!selectedFile) {
      alert("Pilih file Excel terlebih dahulu!");
      return;
    }

    setIsUploading(true);
    setUploadResult(null);

    try {
      // Buat FormData untuk upload file
      const formData = new FormData();
      formData.append("file", selectedFile);

      // Kirim POST request ke endpoint backend menggunakan axios
      const response = await axios.post(
        `${process.env.REACT_APP_API_URL}/import-ota`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      // Tangani respons dari backend
      if (response.data.success) {
        setUploadResult({
          success: true,
          message: response.data.msg,
          total: response.data.results.total,
          successCount: response.data.results.success,
          failedCount: response.data.results.failed,
          errors: response.data.results.errors || [],
        });
      } else {
        // Jika backend mengembalikan success: false
        setUploadResult({
          success: false,
          message: response.data.msg || "Terjadi kesalahan saat mengimpor data",
          errors: response.data.error ? [response.data.error] : [],
        });
      }
    } catch (error) {
      // Tangani error dari axios
      setUploadResult({
        success: false,
        message: "Terjadi kesalahan saat menghubungi server",
        errors: [
          error.response?.data?.msg || error.message || "Error tidak dikenali",
        ],
      });
    } finally {
      setIsUploading(false);
    }
  };

  // Toggle panduan format
  const toggleFormatGuide = () => {
    setShowFormatGuide(!showFormatGuide);
  };

  return (
    <div className="flex min-h-screen text-xs md:text-sm">
      {/* Sidebar tetap di kiri */}
      <div className="w-64 bg-[#6D9BDC] h-screen fixed top-0 left-0 p-0 text-white">
        <SidebarResepsionis />
      </div>

      {/* Konten utama */}
      <div className="flex-1 flex flex-col overflow-hidden ml-64">
        <Header />
        <div className="p-6 mt-4">
          {/* Judul halaman dan tombol aksi */}
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold">
              Import Pesanan OTA dari Excel
            </h2>
            <div className="flex gap-2">
              <button
                onClick={() => navigate("/input-pesanan-ota")}
                className="bg-blue-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition"
              >
                Input Manual
              </button>
            </div>
          </div>

          {/* Form Upload Excel */}
          <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
            <h2 className="text-lg font-semibold mb-5 pb-3 border-b border-gray-400">
              Upload File Excel
            </h2>

            <div className="mb-6">
              <p className="text-sm text-gray-600 mb-4">
                Upload file Excel berisi data pesanan OTA. Pastikan format file
                sesuai ketentuan.
              </p>

              {/* Toggle button untuk panduan format */}
              <button
                onClick={toggleFormatGuide}
                className="text-blue-600 hover:text-blue-800 text-sm mb-4 flex items-center"
              >
                {showFormatGuide
                  ? "Sembunyikan panduan format"
                  : "Lihat panduan format"}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className={`h-4 w-4 ml-1 transition-transform ${
                    showFormatGuide ? "rotate-180" : ""
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              {/* Panduan Format Field - Updated to match controller requirements */}
              {showFormatGuide && (
                <div className="bg-blue-50 p-4 rounded-md mb-4 border border-blue-200">
                  <h3 className="font-semibold text-blue-800 mb-2">
                    Format Field Excel yang Diperlukan:
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    <div className="col-span-2">
                      <p className="font-bold text-red-600 mb-2">
                        Kolom Wajib:
                      </p>
                    </div>
                    {[
                      {
                        label: "namaPelanggan",
                        example: "John Doe",
                        required: true,
                      },
                      {
                        label: "namaTypeKamar",
                        example: "Standard",
                        required: true,
                      },
                      {
                        label: "subtotal",
                        example: "500000 (akan disimpan sebagai totalBayar)",
                        required: true,
                      },
                    ].map((field, index) => (
                      <div key={index} className="flex">
                        <span
                          className={`font-medium w-40 ${
                            field.required ? "text-red-600" : ""
                          }`}
                        >
                          {field.label}
                        </span>
                        <span className="text-gray-600">
                          : (contoh: {field.example})
                        </span>
                      </div>
                    ))}

                    <div className="col-span-2 mt-2">
                      <p className="font-bold mt-2 mb-1">Kolom Opsional:</p>
                    </div>
                    {[
                      {
                        label: "idBooking",
                        example: "AGD12345 (otomatis jika kosong)",
                      },
                      { label: "email", example: "email@domain.com" },
                      { label: "telepon", example: "081234567890" },
                      { label: "jumlahPesanKamar", example: "1 (default: 1)" },
                      {
                        label: "jumlahTamu",
                        example: "2 (default: jumlahPesanKamar)",
                      },
                      {
                        label: "tanggalBooking",
                        example: "YYYY/MM/DD atau format Excel",
                      },
                      {
                        label: "tanggalCheckin",
                        example: "YYYY/MM/DD atau format Excel",
                      },
                      {
                        label: "tanggalCheckout",
                        example: "YYYY/MM/DD atau format Excel",
                      },
                      {
                        label: "asalBooking",
                        example: "Traveloka, Agoda, OYO",
                      },
                      {
                        label: "metodePembayaran",
                        example: "TransferBank, Cash, QRIS",
                      },
                      {
                        label: "hargaPerUnit",
                        example: "250000 (default: harga dari tipe kamar)",
                      },
                    ].map((field, index) => (
                      <div key={index + 10} className="flex">
                        <span className="font-medium w-40">{field.label}</span>
                        <span className="text-gray-600">: {field.example}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 p-2 bg-yellow-50 border border-yellow-100 rounded">
                    <p className="font-semibold text-orange-700 mb-1">
                      Catatan Penting:
                    </p>
                    <ul className="list-disc list-inside text-xs text-gray-700 space-y-1">
                      <li>
                        Pastikan nama kolom Excel{" "}
                        <span className="font-semibold">persis sama</span>{" "}
                        dengan format di atas (case sensitive).
                      </li>
                      <li>
                        Field <span className="font-semibold">subtotal</span> di
                        Excel akan disimpan sebagai{" "}
                        <span className="font-semibold">totalBayar</span> di
                        database.
                      </li>
                      <li>
                        Format tanggal yang didukung: DD/MM/YYYY atau format
                        Excel native.
                      </li>
                      <li>
                        Metode pembayaran terbatas pada:{" "}
                        <span className="font-semibold">
                          TransferBank, Cash, QRIS
                        </span>{" "}
                        (nilai lain akan default ke TransferBank).
                      </li>
                      <li>
                        Platform OTA yang didukung:{" "}
                        <span className="font-semibold">
                          Agoda, OYO, Traveloka
                        </span>
                        .
                      </li>
                      <li>File maksimal 5MB dengan format .xlsx atau .xls.</li>
                    </ul>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2">
                <label className="block text-base font-semibold text-black">
                  Pilih File Excel
                </label>
                <input
                  type="file"
                  accept=".xlsx, .xls"
                  onChange={handleFileChange}
                  className="block w-full text-sm text-gray-500
                    file:mr-4 file:py-2 file:px-4
                    file:rounded-md file:border-0
                    file:text-sm file:font-semibold
                    file:bg-blue-50 file:text-blue-700
                    hover:file:bg-blue-100"
                />
                {/* Tampilkan nama file jika ada */}
                {selectedFile && (
                  <div className="mt-2 text-sm text-gray-600">
                    File terpilih: {selectedFile.name} (
                    {(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                  </div>
                )}
              </div>
            </div>

            {/* Tombol aksi */}
            <div className="flex justify-end gap-4">
              <button
                onClick={() => navigate("/input-pesanan-ota")}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition"
              >
                Batal
              </button>
              <button
                onClick={handleUpload}
                disabled={!selectedFile || isUploading}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition disabled:bg-blue-300"
              >
                {isUploading ? "Mengupload..." : "Upload dan Proses"}
              </button>
            </div>

            {/* Tampilkan hasil upload */}
            {uploadResult && (
              <div
                className={`mt-6 p-4 rounded-md ${
                  uploadResult.success
                    ? "bg-green-50 border border-green-200"
                    : "bg-red-50 border border-red-200"
                }`}
              >
                <h3
                  className={`font-semibold ${
                    uploadResult.success ? "text-green-700" : "text-red-700"
                  }`}
                >
                  {uploadResult.message}
                </h3>

                {/* Jika sukses, tampilkan detail hasil */}
                {uploadResult.success && (
                  <div className="mt-2 text-sm">
                    <p>Total data: {uploadResult.total}</p>
                    <p>Berhasil diimpor: {uploadResult.successCount}</p>
                    <p>Gagal diimpor: {uploadResult.failedCount}</p>

                    {/* Tampilkan detail error jika ada */}
                    {uploadResult.failedCount > 0 &&
                      uploadResult.errors &&
                      uploadResult.errors.length > 0 && (
                        <div className="mt-2">
                          <h4 className="font-semibold text-red-600">
                            Detail Kesalahan:
                          </h4>
                          <ul className="list-disc list-inside text-red-600 text-xs max-h-40 overflow-y-auto">
                            {uploadResult.errors.map((error, index) => (
                              <li key={index}>{error}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                    {/* Tombol aksi lanjutan */}
                    <div className="mt-4 flex gap-2">
                      <button
                        onClick={() => {
                          setSelectedFile(null);
                          setUploadResult(null);
                          document.querySelector('input[type="file"]').value =
                            "";
                        }}
                        className="px-3 py-1 bg-gray-500 text-white text-xs rounded-md hover:bg-gray-600 transition"
                      >
                        Upload File Lain
                      </button>
                    </div>
                  </div>
                )}

                {/* Jika gagal, tampilkan pesan error */}
                {!uploadResult.success && (
                  <div className="mt-2">
                    <p className="text-sm text-red-600">
                      {uploadResult.message}
                    </p>
                    {uploadResult.errors && uploadResult.errors.length > 0 && (
                      <div className="mt-2">
                        <h4 className="font-semibold text-red-600">
                          Detail Kesalahan:
                        </h4>
                        <ul className="list-disc list-inside text-red-600 text-xs max-h-40 overflow-y-auto">
                          {uploadResult.errors.map((error, index) => (
                            <li key={index}>{error}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImportPesananOTA;
