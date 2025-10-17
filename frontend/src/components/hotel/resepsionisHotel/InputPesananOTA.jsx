import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Header from "./HeaderResepsionis";
import SidebarResepsionis from "./SidebarResepsionis";

// Komponen Input Field Reusable
const InputField = ({
  label,
  type,
  name,
  value,
  onChange,
  placeholder,
  required = false,
  min,
  readOnly = false,
}) => (
  <div className="mb-4">
    <label className="block text-gray-700 text-base font-semibold mb-2">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    <input
      type={type}
      name={name}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      required={required}
      min={min}
      readOnly={readOnly}
      className={`w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 
        ${readOnly ? "bg-gray-100 cursor-not-allowed" : ""}`}
    />
  </div>
);

// Komponen Select Field Reusable
const SelectField = ({
  label,
  name,
  value,
  onChange,
  options,
  required = false,
}) => (
  <div className="mb-4">
    <label className="block text-gray-700 text-base font-semibold mb-2">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    <select
      name={name}
      value={value}
      onChange={onChange}
      required={required}
      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
    >
      <option value="">Pilih {label}</option>
      {options.map((option, index) => (
        <option
          key={index}
          value={typeof option === "object" ? option.value : option}
        >
          {typeof option === "object" ? option.label : option}
        </option>
      ))}
    </select>
  </div>
);

const InputPesananOTA = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState("");

  // State untuk daftar pilihan
  const [tipeKamarList, setTipeKamarList] = useState([]);
  const [metodePembayaranList, setMetodePembayaranList] = useState([]);

  // Default form data
  const initialFormData = {
    idBooking: "",
    namaPelanggan: "",
    email: "",
    nomorTelepon: "",
    asalBooking: "",
    idTypeKamar: "",
    metodePembayaran: "",
    tanggalCheckin: "",
    tanggalCheckout: "",
    jenisPembayaran: "Penuh",
    jumlahPesanKamar: "1",
    jumlahTamu: "1 Dewasa",
    idPetugas: "PT02",
    totalBayar: 0,
    statusBayar: "Lunas", // Set default sebagai "Lunas"
  };

  const [formData, setFormData] = useState(initialFormData);

  // Fetch data awal
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        // Fetch tipe kamar
        const tipeKamarResponse = await axios.get(
          `${process.env.REACT_APP_API_URL}/typeKamarWithPrice`
        );
        setTipeKamarList(tipeKamarResponse.data);

        // Fetch metode pembayaran
        const metodePembayaranResponse = await axios.get(
          `${process.env.REACT_APP_API_URL}/pesanan/metodepembayaran`
        );
        setMetodePembayaranList(
          metodePembayaranResponse.data.map((item) => ({
            value: item.id,
            label: item.metodePembayaran,
          }))
        );
      } catch (error) {
        console.error("Gagal mengambil data awal:", error);
        setError("Gagal memuat data awal");
      }
    };

    fetchInitialData();
  }, []);

  // Hitung total bayar
  useEffect(() => {
    const calculateTotal = () => {
      const selectedKamar = tipeKamarList.find(
        (kamar) => kamar.id === formData.idTypeKamar
      );

      if (
        !selectedKamar ||
        !formData.tanggalCheckin ||
        !formData.tanggalCheckout
      )
        return 0;

      const hargaKamar = selectedKamar.harga || 0;
      const checkinDate = new Date(formData.tanggalCheckin);
      const checkoutDate = new Date(formData.tanggalCheckout);

      // Hitung jumlah malam (minimal 1 malam)
      const jumlahMalam = Math.max(
        1,
        Math.ceil((checkoutDate - checkinDate) / (1000 * 60 * 60 * 24))
      );

      // Total = harga kamar * jumlah malam * jumlah kamar
      return hargaKamar * jumlahMalam * Number(formData.jumlahPesanKamar);
    };

    const totalBayar = calculateTotal();
    setFormData((prev) => ({
      ...prev,
      totalBayar,
    }));
  }, [
    formData.idTypeKamar,
    formData.tanggalCheckin,
    formData.tanggalCheckout,
    formData.jumlahPesanKamar,
    tipeKamarList,
  ]);

  // Handler perubahan input
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Submit handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      // Validasi data wajib
      const requiredFields = [
        "idBooking",
        "namaPelanggan",
        "nomorTelepon",
        "tanggalCheckin",
        "tanggalCheckout",
        "idTypeKamar",
        "jumlahPesanKamar",
        "metodePembayaran",
        "asalBooking",
      ];

      const missingFields = requiredFields.filter((field) => !formData[field]);

      if (missingFields.length > 0) {
        throw new Error(
          `Harap isi semua field wajib: ${missingFields.join(", ")}`
        );
      }

      // Siapkan data untuk dikirim sesuai dengan struktur backend
      const dataToSend = {
        idBooking: formData.idBooking,
        namaPelanggan: formData.namaPelanggan,
        email: formData.email || "",
        nomorTelepon: formData.nomorTelepon,
        asalBooking: formData.asalBooking,
        idTypeKamar: formData.idTypeKamar,
        jumlahPesanKamar: Number(formData.jumlahPesanKamar),
        jumlahTamu: formData.jumlahTamu,
        tanggalCheckin: formData.tanggalCheckin,
        tanggalCheckout: formData.tanggalCheckout,
        metodePembayaran: formData.metodePembayaran,
        jenisPembayaran: formData.jenisPembayaran,
        idPetugas: formData.idPetugas,
        totalBayar: Number(formData.totalBayar),
        statusBayar: "Lunas", // PASTIKAN SELALU LUNAS UNTUK OTA
      };

      // Kirim data ke API
      const response = await axios.post(
        `${process.env.REACT_APP_API_URL}/addbookingOTA`,
        dataToSend,
        {
          headers: {
            "Content-Type": "application/json",
          },
          timeout: 10000,
        }
      );

      // Tampilkan pesan sukses
      setMessage("Booking berhasil ditambahkan dengan status LUNAS!");
      alert("Booking berhasil ditambahkan dengan status LUNAS!");

      // Reset form
      setFormData(initialFormData);
    } catch (error) {
      console.error("Error saat submit:", error);

      if (error.response) {
        console.error("Server error:", error.response.data);
        setError(
          `Error dari server: ${
            error.response.data.msg ||
            error.response.data.message ||
            error.response.statusText
          }`
        );
      } else if (error.request) {
        console.error("No response from server:", error.request);
        setError(
          "Server tidak merespons. Periksa koneksi atau coba lagi nanti."
        );
      } else {
        setError(`Terjadi kesalahan: ${error.message}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Handler untuk batal
  const handleBatal = () => navigate("/resepsionis/hotel/booking-status");

  // Handler untuk import Excel
  const handleImportExcel = () => {
    navigate("/import-ota");
  };

  return (
    <div className="flex min-h-screen text-xs md:text-sm">
      {/* Header */}
      <Header />

      <div className="flex flex-1">
        {/* Sidebar */}
        <div className="w-64 bg-[#6D9BDC] h-full fixed top-0 left-0 p-0 text-white">
          <SidebarResepsionis />
        </div>

        {/* Main Content */}
        <div className="flex-1 ml-64 p-4 pt-32">
          {/* Judul dan Tombol Import */}
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold">
              Input Pesanan dari Aplikasi OTA
            </h2>
            <div className="flex gap-2">
              <button
                onClick={handleImportExcel}
                className="bg-green-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-green-700 transition"
              >
                Import dari Excel
              </button>
            </div>
          </div>

          {/* Pesan Error */}
          {error && (
            <div
              className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4"
              role="alert"
            >
              <strong className="font-bold">Error! </strong>
              <span className="block sm:inline">{error}</span>
            </div>
          )}

          {/* Pesan Sukses */}
          {message && (
            <div
              className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4"
              role="alert"
            >
              <span className="block sm:inline">{message}</span>
            </div>
          )}

          {/* Form Pesanan */}
          <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
            <h2 className="text-lg font-semibold mb-5 pb-3 border-b border-gray-400">
              Form Pesanan dari OTA (Status: LUNAS)
            </h2>

            <form onSubmit={handleSubmit}>
              {/* Bagian 1: Informasi Booking */}
              <div className="mb-6">
                <h3 className="text-md font-semibold mb-4 text-blue-600 border-b border-blue-200 pb-2">
                  Informasi Booking
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <InputField
                    label="ID Pesanan OTA"
                    type="text"
                    name="idBooking"
                    placeholder="Masukkan ID pesanan"
                    value={formData.idBooking}
                    onChange={handleChange}
                    required={true}
                  />

                  <SelectField
                    label="Asal Pesanan"
                    name="asalBooking"
                    value={formData.asalBooking}
                    onChange={handleChange}
                    options={[
                      "Agoda",
                      "OYO",
                      "Traveloka",
                    ]}
                    required={true}
                  />
                </div>
              </div>

              {/* Bagian 2: Data Pelanggan */}
              <div className="mb-6">
                <h3 className="text-md font-semibold mb-4 text-blue-600 border-b border-blue-200 pb-2">
                  Data Pelanggan
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <InputField
                    label="Nama Pelanggan"
                    type="text"
                    name="namaPelanggan"
                    placeholder="Masukkan nama pelanggan"
                    value={formData.namaPelanggan}
                    onChange={handleChange}
                    required={true}
                  />

                  <InputField
                    label="Nomor Telepon"
                    type="text"
                    name="nomorTelepon"
                    placeholder="Masukkan nomor telepon"
                    value={formData.nomorTelepon}
                    onChange={handleChange}
                    required={true}
                  />

                  <div className="md:col-span-2">
                    <InputField
                      label="Email"
                      type="email"
                      name="email"
                      placeholder="Masukkan email (opsional)"
                      value={formData.email}
                      onChange={handleChange}
                    />
                  </div>
                </div>
              </div>

              {/* Bagian 3: Detail Kamar */}
              <div className="mb-6">
                <h3 className="text-md font-semibold mb-4 text-blue-600 border-b border-blue-200 pb-2">
                  Detail Kamar
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <SelectField
                    label="Tipe Kamar"
                    name="idTypeKamar"
                    value={formData.idTypeKamar}
                    onChange={handleChange}
                    options={tipeKamarList.map((item) => ({
                      value: item.id,
                      label: `${item.nama} (Rp ${Number(item.harga || 0).toLocaleString("id-ID", {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })})`,
                    }))}
                    required={true}
                  />

                  <InputField
                    label="Jumlah Tamu"
                    type="text"
                    name="jumlahTamu"
                    placeholder="Contoh: 2 Dewasa, 1 Anak"
                    value={formData.jumlahTamu}
                    onChange={handleChange}
                    required={true}
                  />

                  <InputField
                    label="Jumlah Kamar"
                    name="jumlahPesanKamar"
                    type="number"
                    value={formData.jumlahPesanKamar}
                    onChange={handleChange}
                    required={true}
                    min="1"
                  />
                </div>
              </div>

              {/* Bagian 4: Tanggal Menginap */}
              <div className="mb-6">
                <h3 className="text-md font-semibold mb-4 text-blue-600 border-b border-blue-200 pb-2">
                  Tanggal Menginap
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-1 gap-4 max-w-md">
                  <InputField
                    label="Tanggal Check-in"
                    type="date"
                    name="tanggalCheckin"
                    value={formData.tanggalCheckin}
                    onChange={handleChange}
                    required={true}
                  />

                  <InputField
                    label="Tanggal Check-out"
                    type="date"
                    name="tanggalCheckout"
                    value={formData.tanggalCheckout}
                    onChange={handleChange}
                    required={true}
                  />
                </div>
              </div>

              {/* Bagian 5: Pembayaran */}
              <div className="mb-6">
                <h3 className="text-md font-semibold mb-4 text-blue-600 border-b border-blue-200 pb-2">
                  Informasi Pembayaran
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <SelectField
                    label="Metode Pembayaran"
                    name="metodePembayaran"
                    value={formData.metodePembayaran}
                    onChange={handleChange}
                    options={metodePembayaranList}
                    required={true}
                  />

                  <SelectField
                    label="Jenis Pembayaran"
                    name="jenisPembayaran"
                    value={formData.jenisPembayaran}
                    onChange={handleChange}
                    options={["Penuh", "DP", "Cicilan"]}
                    required={true}
                  />

                  <InputField
                    label="Total Bayar"
                    type="text"
                    name="totalBayar"
                    value={`Rp ${formData.totalBayar.toLocaleString("id-ID")}`}
                    onChange={handleChange}
                    required={true}
                    readOnly={true}
                  />

                  <div className="mb-4">
                    <label className="block text-gray-700 text-base font-semibold mb-2">
                      Status Pembayaran
                    </label>
                    <div className="w-full px-3 py-2 border border-green-300 rounded-md bg-green-50 text-green-700 font-semibold">
                      LUNAS (Otomatis untuk OTA)
                    </div>
                  </div>
                </div>
              </div>

              {/* Tombol Aksi */}
              <div className="flex justify-between mt-6 pt-4 border-t border-gray-200">
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className={`px-6 py-2 rounded-md text-white font-semibold ${
                      isLoading
                        ? "bg-gray-400 cursor-not-allowed"
                        : "bg-blue-600 hover:bg-blue-700 transition"
                    }`}
                  >
                    {isLoading ? "Menyimpan..." : "Simpan Pesanan (LUNAS)"}
                  </button>
                  <button
                    type="button"
                    onClick={handleBatal}
                    className="px-6 py-2 rounded-md bg-red-600 text-white font-semibold hover:bg-red-700 transition"
                  >
                    Batal
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InputPesananOTA;
