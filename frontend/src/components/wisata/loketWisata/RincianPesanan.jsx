import React, { useEffect, useState } from "react";
import Sidebar from "../sidebar/sidebarLoket";
import {
  Edit,
  Trash2,
  Plus,
  CheckCircle,
  X,
  Sparkles,
  Heart,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import HapusBerhasil from "../../resto/alert/HapusBerhasil";
import axios from "axios"; // Import axios for API calls
import { User2 } from "lucide-react";

// Success Alert Component
const SuccessAlert = ({
  onClose,
  message = "Semua pesanan berhasil disimpan! 🎉",
}) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Trigger animation
    setTimeout(() => setIsVisible(true), 100);

    // Auto close after 4 seconds
    const timer = setTimeout(() => {
      handleClose();
    }, 4000);

    return () => clearTimeout(timer);
  }, []);

  const handleClose = () => {
    setIsVisible(false);
    setTimeout(onClose, 300);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30">
      <div
        className={`
        relative bg-gradient-to-br from-green-50 to-emerald-50 
        border-2 border-green-200 rounded-2xl shadow-2xl p-6 mx-4 max-w-md w-full
        transform transition-all duration-300 ease-out
        ${isVisible ? "scale-100 opacity-100" : "scale-75 opacity-0"}
      `}
      >
        {/* Close button */}
        <button
          onClick={handleClose}
          className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 
                   transition-colors duration-200 p-1 rounded-full hover:bg-white/50"
        >
          <X size={20} />
        </button>

        {/* Floating sparkles animation */}
        <div className="absolute -top-2 -left-2">
          <Sparkles className="text-yellow-400 animate-pulse" size={24} />
        </div>
        <div className="absolute -top-1 -right-8">
          <Sparkles className="text-pink-400 animate-ping" size={16} />
        </div>
        <div className="absolute -bottom-2 -right-2">
          <Heart className="text-red-400 animate-bounce" size={20} />
        </div>

        {/* Main content */}
        <div className="text-center pt-2">
          {/* Success icon with animation */}
          <div className="mx-auto mb-4 relative">
            <div className="animate-bounce">
              <CheckCircle className="mx-auto text-green-500" size={64} />
            </div>
            {/* Ring animation */}
            <div
              className="absolute inset-0 rounded-full border-4 border-green-300 
                          animate-ping opacity-20"
            ></div>
          </div>

          {/* Success message */}
          <h3 className="text-xl font-bold text-gray-800 mb-2">
            Yeay! Berhasil! 🎊
          </h3>

          <p className="text-gray-600 mb-6 leading-relaxed">{message}</p>

          {/* Fun emoji animation */}
          <div className="flex justify-center space-x-2 mb-4">
            <span
              className="text-2xl animate-bounce"
              style={{ animationDelay: "0ms" }}
            >
              🎉
            </span>
            <span
              className="text-2xl animate-bounce"
              style={{ animationDelay: "100ms" }}
            >
              ✨
            </span>
            <span
              className="text-2xl animate-bounce"
              style={{ animationDelay: "200ms" }}
            >
              🎊
            </span>
            <span
              className="text-2xl animate-bounce"
              style={{ animationDelay: "300ms" }}
            >
              💫
            </span>
          </div>

          {/* Action button */}
          <button
            onClick={handleClose}
            className="bg-gradient-to-r from-green-500 to-emerald-500 text-white 
                     px-6 py-2 rounded-full font-semibold shadow-lg
                     hover:from-green-600 hover:to-emerald-600 
                     transform hover:scale-105 transition-all duration-200
                     focus:outline-none focus:ring-4 focus:ring-green-300"
          >
            Mantap! 👍
          </button>
        </div>

        {/* Subtle background pattern */}
        <div
          className="absolute inset-0 opacity-5 rounded-2xl"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}
        ></div>
      </div>
    </div>
  );
};

const RincianPesanan = () => {
  const [pesanan, setPesanan] = useState([]);
  const [pesananResto, setPesananResto] = useState([]);
  const [namaPelanggan, setNamaPelanggan] = useState("");
  const [showAlert, setShowAlert] = useState(false);
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);
  const [idPesanan, setIdPesanan] = useState("");
  const [idPesananResto, setIdPesananResto] = useState("");
  const [pesananHotel, setPesananHotel] = useState([]);
  const [idBookingHotel, setIdBookingHotel] = useState("");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showNotifications, setShowNotifications] = useState(false);
  const navigate = useNavigate();

  // Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  const formatDate = (date) => {
    const options = {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    };
    return date.toLocaleDateString("id-ID", options);
  };

  useEffect(() => {
    // Load wisata data
    const data = JSON.parse(sessionStorage.getItem("rincianPesanan")) || [];

    // Group similar items by idWisata
    const groupedPesanan = data.reduce((acc, current) => {
      // Only process wisata items
      if (!current.idWisata) return acc;

      const existingItem = acc.find(
        (item) => item.idWisata === current.idWisata
      );
      if (existingItem) {
        existingItem.jumlahTiket = (
          parseInt(existingItem.jumlahTiket) + parseInt(current.jumlahTiket)
        ).toString();
        existingItem.totalBayar =
          (existingItem.totalBayar || 0) + (current.totalBayar || 0);
      } else {
        acc.push(current);
      }
      return acc;
    }, []);

    setPesanan(groupedPesanan);

    // Load resto data
    const restoData =
      JSON.parse(sessionStorage.getItem("rincianPesanan")) || [];
    // Filter only resto items
    const restoItems = restoData.filter((item) => item.idMenu);
    setPesananResto(restoItems);

    // Load hotel data - FIX: Ensure we only include items with idTypeKamar
    const hotelData =
      JSON.parse(sessionStorage.getItem("rincianPesanan")) || [];
    // Filter only hotel items and ensure they're valid
    const hotelItems = hotelData.filter(
      (item) => item.idTypeKamar && !item._deleted
    );
    setPesananHotel(hotelItems);

    // PERBAIKAN: Always load nama pelanggan from localStorage first
    const storedName = sessionStorage.getItem("namaPelanggan") || "";
    setNamaPelanggan(storedName);

    // Generate ID only if there are wisata items in the order AND no ID exists yet
    const existingId = sessionStorage.getItem("idPesananWisata");

    if (groupedPesanan.length > 0) {
      // Only create or maintain ID if there are items
      if (!existingId) {
        // Generate new ID if none exists and there are items
        const now = new Date();
        const pad = (n) => n.toString().padStart(2, "0");
        const newId = `WSTL${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(
          now.getDate()
        )}${pad(now.getHours())}${pad(now.getMinutes())}${pad(
          now.getSeconds()
        )}`;
        sessionStorage.setItem("idPesananWisata", newId);
        setIdPesanan(newId);
      } else {
        setIdPesanan(existingId);
      }
    } else {
      // If no items, clear the ID from localStorage and state
      sessionStorage.removeItem("idPesananWisata");
      setIdPesanan("");
    }

    // Generate ID for resto items if there are any
    const existingRestoId = sessionStorage.getItem("idPesananResto");

    if (restoItems.length > 0) {
      if (!existingRestoId) {
        // Generate new resto ID if none exists and there are items
        const now = new Date();
        const pad = (n) => n.toString().padStart(2, "0");
        const newRestoId = `WPRS-${now.getFullYear()}${pad(
          now.getMonth() + 1
        )}${pad(now.getDate())}${pad(now.getHours())}${pad(
          now.getMinutes()
        )}${pad(now.getSeconds())}`;
        sessionStorage.setItem("idPesananResto", newRestoId);
        setIdPesananResto(newRestoId);
      } else {
        setIdPesananResto(existingRestoId);
      }
    } else {
      sessionStorage.removeItem("idPesananResto");
      setIdPesananResto("");
    }

    // Generate ID for hotel bookings if there are any
    const existingHotelId = sessionStorage.getItem("idBookingHotel");

    if (hotelItems.length > 0) {
      if (!existingHotelId) {
        // Generate new hotel booking ID if none exists and there are items
        const now = new Date();
        const pad = (n) => n.toString().padStart(2, "0");
        const newHotelId = `WHTL${now.getFullYear()}${pad(
          now.getMonth() + 1
        )}${pad(now.getDate())}${pad(now.getHours())}${pad(
          now.getMinutes()
        )}${pad(now.getSeconds())}`;
        sessionStorage.setItem("idBookingHotel", newHotelId);
        setIdBookingHotel(newHotelId);
      } else {
        setIdBookingHotel(existingHotelId);
      }
    } else {
      sessionStorage.removeItem("idBookingHotel");
      setIdBookingHotel("");
    }

    const intervalId = setInterval(() => {
      setCurrentDate(new Date());
    }, 60000);

    return () => clearInterval(intervalId);
  }, []);

  // Calculations for wisata
  const totalBayar = pesanan.reduce(
    (acc, item) => acc + (item.totalBayar || 0),
    0
  );
  const totalTiket = pesanan.reduce(
    (acc, item) => acc + (parseInt(item.jumlahTiket) || 0),
    0
  );

  // Calculations for resto
  const totalBayarResto = pesananResto.reduce(
    (acc, item) => acc + (item.totalBayar || 0),
    0
  );
  const totalMenuResto = pesananResto.reduce(
    (acc, item) => acc + (parseInt(item.jumlahPesan) || 0),
    0
  );

  // Calculations for hotel
  const totalBayarHotel = pesananHotel.reduce(
    (acc, item) => acc + (item.totalBayar || 0),
    0
  );
  const totalKamar = pesananHotel.reduce(
    (acc, item) => acc + (parseInt(item.jumlahPesanKamar) || 0),
    0
  );

  // Grand total of all orders
  const grandTotal = totalBayar + totalBayarResto + totalBayarHotel;

  const buatIdPesanan = () => {
    return idPesanan || "-";
  };

  const buatIdPesananResto = () => {
    return idPesananResto || "-";
  };

  const buatIdBookingHotel = () => {
    return idBookingHotel || "-";
  };

  const handleUbah = (index) => {
    const selected = pesanan?.[index];
    if (!selected) return;

    // Store both the index and the ID to ensure we can find the right item
    sessionStorage.setItem("editPesananIndex", index);
    sessionStorage.setItem("editPesananId", selected.idWisata);

    console.log("Menyimpan data untuk edit:", {
      index: index,
      idWisata: selected.idWisata,
    });

    navigate("/loket/ubahdatapesanan");
  };

  const handleUbahResto = (index) => {
    const selected = pesananResto?.[index];
    if (!selected) {
      console.error("Pesanan resto tidak ditemukan di indeks", index);
      return;
    }

    // Validasi bahwa ini adalah pesanan resto (bukan wisata)
    if (!selected.idMenu || !selected.namaMenu) {
      console.error("Ini bukan pesanan resto");
      alert("Error: Item yang dipilih bukan pesanan resto");
      return;
    }

    // Find the global index in the original full array
    const allPesanan =
      JSON.parse(sessionStorage.getItem("rincianPesanan")) || [];
    const globalIndex = allPesanan.findIndex(
      (item) =>
        item.idMenu === selected.idMenu &&
        item.tanggalKehadiran === selected.tanggalKehadiran &&
        item.jumlahPesan === selected.jumlahPesan
    );

    if (globalIndex === -1) {
      console.error("Pesanan resto tidak ditemukan di sessionStorage");
      alert("Error: Tidak dapat menemukan pesanan ini di database");
      return;
    }

    // Store the global index in localStorage
    sessionStorage.setItem("editPesananRestoIndex", globalIndex);
    console.log("Menyimpan indeks pesanan resto untuk diedit:", globalIndex);
    console.log("Data pesanan resto:", selected);

    // Navigate to edit page
    navigate("/loket/ubahpesananresto");
  };
  const handleUbahHotel = (index) => {
    const selected = pesananHotel?.[index];
    if (!selected) {
      console.error("Pesanan hotel tidak ditemukan di indeks", index);
      alert("Error: Pesanan hotel tidak ditemukan");
      return;
    }

    // Find the global index in the original full array
    const allPesanan =
      JSON.parse(sessionStorage.getItem("rincianPesanan")) || [];

    // More robust matching criteria
    let globalIndex = -1;

    for (let i = 0; i < allPesanan.length; i++) {
      const item = allPesanan[i];

      // Check for a hotel booking
      if (
        // Check if it's a hotel type
        (item.jenis === "hotel" || item.idTypeKamar) &&
        // Match key properties
        item.idTypeKamar === selected.idTypeKamar &&
        // Match dates if available
        item.tanggalCheckIn === selected.tanggalCheckIn &&
        // Check any unique IDs if available
        ((!item.idKamar && !selected.idKamar) ||
          item.idKamar === selected.idKamar) &&
        // Make sure it's not a deleted item
        !item._deleted
      ) {
        globalIndex = i;
        break;
      }
    }

    if (globalIndex === -1) {
      // Try a different matching approach if the first one fails
      for (let i = 0; i < allPesanan.length; i++) {
        const item = allPesanan[i];

        // Less strict matching - just check hotel type and key properties
        if (
          (item.jenis === "hotel" || item.idTypeKamar) &&
          item.namaHotel === selected.namaHotel &&
          item.namaTypeKamar === selected.namaTypeKamar &&
          !item._deleted
        ) {
          globalIndex = i;
          break;
        }
      }
    }

    if (globalIndex === -1) {
      console.error("Pesanan hotel tidak ditemukan di sessionStorage");
      console.log("Data yang dicari:", selected);
      console.log(
        "Data yang ada:",
        allPesanan.filter((item) => item.jenis === "hotel" || item.idTypeKamar)
      );
      alert("Error: Tidak dapat menemukan pesanan hotel ini di database");
      return;
    }

    // Store the global index in localStorage
    sessionStorage.setItem("editPesananHotelIndex", globalIndex);
    console.log("Menyimpan indeks pesanan hotel untuk diedit:", globalIndex);
    console.log("Data pesanan hotel:", selected);

    // Navigate to edit page
    navigate("/loket/ubahpesananhotel");
  };
  const handleDelete = (index) => {
    const updatedPesanan = [...pesanan];
    updatedPesanan.splice(index, 1);

    // Update localStorage with all items (resto + wisata)
    const allItems = JSON.parse(sessionStorage.getItem("rincianPesanan")) || [];
    const updatedAllItems = allItems.filter((item) => !item.idWisata);
    const updatedStorage = [...updatedAllItems, ...updatedPesanan];

    setPesanan(updatedPesanan);
    sessionStorage.setItem("rincianPesanan", JSON.stringify(updatedStorage));

    // Check if all items are deleted
    if (updatedStorage.length === 0) {
      sessionStorage.removeItem("idPesananWisata");
      sessionStorage.removeItem("idPesananResto");
      sessionStorage.removeItem("namaPelanggan");
      setIdPesanan("");
      setIdPesananResto("");
      setNamaPelanggan("");
    } else if (updatedPesanan.length === 0) {
      // If all wisata items are deleted but resto items remain
      sessionStorage.removeItem("idPesananWisata");
      setIdPesanan("");
    }

    setShowAlert(true);
  };

  const handleDeleteResto = (index) => {
    const updatedPesananResto = [...pesananResto];
    updatedPesananResto.splice(index, 1);

    // Update localStorage with all items (resto + wisata)
    const allItems = JSON.parse(sessionStorage.getItem("rincianPesanan")) || [];
    const updatedAllItems = allItems.filter(
      (item) => !item.idMenu || item.idWisata
    );
    const updatedStorage = [...updatedAllItems, ...updatedPesananResto];

    setPesananResto(updatedPesananResto);
    sessionStorage.setItem("rincianPesanan", JSON.stringify(updatedStorage));

    // Check if all items are deleted
    if (updatedStorage.length === 0) {
      sessionStorage.removeItem("idPesananWisata");
      sessionStorage.removeItem("idPesananResto");
      sessionStorage.removeItem("namaPelanggan");
      setIdPesanan("");
      setIdPesananResto("");
      setNamaPelanggan("");
    } else if (updatedPesananResto.length === 0) {
      // If all resto items are deleted but wisata items remain
      sessionStorage.removeItem("idPesananResto");
      setIdPesananResto("");
    }

    setShowAlert(true);
  };

  // Fix 2: Update handleDeleteHotel to properly mark items as deleted
  const handleDeleteHotel = (index) => {
    const updatedPesananHotel = [...pesananHotel];
    const itemToDelete = updatedPesananHotel[index];
    updatedPesananHotel.splice(index, 1);

    // Update localStorage with all items (resto + wisata + hotel)
    const allItems = JSON.parse(sessionStorage.getItem("rincianPesanan")) || [];

    // Mark the item as deleted instead of filtering it out
    const updatedAllItems = allItems.map((item) => {
      if (
        item.idTypeKamar &&
        item.namaTypeKamar === itemToDelete.namaTypeKamar &&
        item.tanggalCheckin === itemToDelete.tanggalCheckin &&
        item.jumlahPesanKamar === itemToDelete.jumlahPesanKamar
      ) {
        return { ...item, _deleted: true }; // Mark as deleted
      }
      return item;
    });

    // Filter out deleted items when setting state
    const nonDeletedItems = updatedAllItems.filter((item) => !item._deleted);

    setPesananHotel(updatedPesananHotel);
    sessionStorage.setItem("rincianPesanan", JSON.stringify(updatedAllItems));

    // Check if all items are deleted
    if (nonDeletedItems.length === 0) {
      sessionStorage.removeItem("idPesananWisata");
      sessionStorage.removeItem("idPesananResto");
      sessionStorage.removeItem("idBookingHotel");
      sessionStorage.removeItem("namaPelanggan");
      setIdPesanan("");
      setIdPesananResto("");
      setIdBookingHotel("");
      setNamaPelanggan("");
    } else if (updatedPesananHotel.length === 0) {
      // If all hotel items are deleted but other items remain
      sessionStorage.removeItem("idBookingHotel");
      setIdBookingHotel("");
    }

    setShowAlert(true);
  };

  const getTanggalPesanan = () => {
    return pesanan.length > 0 || pesananResto.length > 0
      ? new Date().toLocaleDateString()
      : "-";
  };

  // Revised handlePembayaran function
  // Revised handlePembayaran function
  // Revised handlePembayaran function
  const handlePembayaran = async () => {
    // Validasi pesanan kosong
    if (
      pesanan.length === 0 &&
      pesananResto.length === 0 &&
      pesananHotel.length === 0
    ) {
      console.error("Cannot proceed to payment with empty order");
      alert("Tidak dapat melakukan pembayaran karena tidak ada pesanan");
      return;
    }

    // Verify if dine-in orders have table numbers selected
    if (pesananResto.length > 0) {
      const dineInOrders = pesananResto.filter(
        (item) =>
          item.jenisPesanan &&
          item.jenisPesanan.toLowerCase().includes("dine in")
      );

      if (dineInOrders.length > 0) {
        const missingTableOrders = dineInOrders.filter(
          (item) =>
            !item.nomorMeja || item.nomorMeja === "-" || item.nomorMeja === ""
        );

        if (missingTableOrders.length > 0) {
          alert(
            "Untuk pesanan Dine in, harap pilih nomor meja terlebih dahulu"
          );
          return;
        }
      }
    }

    // ----- PERBAIKAN NAMA PELANGGAN -----

    // ----- PERBAIKAN NAMA PELANGGAN -----
    const namaPelangganDarisessionStorage =
      sessionStorage.getItem("namaPelanggan");

    // Log untuk debugging
    console.log(
      "[DEBUG] Nama dari sessionStorage:",
      namaPelangganDarisessionStorage
    );

    // Validasi nama pelanggan
    if (
      !namaPelangganDarisessionStorage ||
      namaPelangganDarisessionStorage.trim() === ""
    ) {
      alert("Mohon isi nama pelanggan terlebih dahulu");
      return;
    }

    // Gunakan nama dari localStorage sebagai sumber kebenaran
    const finalCustomerName = namaPelangganDarisessionStorage.trim();

    // Sinkronkan dengan state jika berbeda (untuk memastikan UI tetap konsisten)
    if (setNamaPelanggan && namaPelanggan !== finalCustomerName) {
      setNamaPelanggan(finalCustomerName);
    }

    // Log nama yang akan digunakan
    console.log("[NAMA PELANGGAN FINAL]:", finalCustomerName);

    try {
      // ----- PERBAIKAN GENERATE ID PELANGGAN -----

      // Fungsi untuk mendapatkan ID pelanggan unik yang belum ada di database
      const getUniqueCustomerId = async () => {
        // Coba maksimal 10 kali untuk mendapatkan ID unik
        for (let attempt = 0; attempt < 10; attempt++) {
          // Format ID: PLG + 3 angka (001-999)
          const randomNum = Math.floor(Math.random() * 999) + 1;
          const candidateId = `PLG${randomNum.toString().padStart(3, "0")}`;

          console.log(`Mencoba ID kandidat: ${candidateId}`);

          try {
            // Cek apakah ID sudah ada di database
            const checkResponse = await axios.get(
              `${process.env.REACT_APP_API_URL}/pelanggan/${candidateId}`
            );

            if (checkResponse.status === 404 || !checkResponse.data) {
              // ID tidak ditemukan, berarti bisa digunakan
              console.log(
                `ID ${candidateId} dapat digunakan (tidak ditemukan di database)`
              );
              return candidateId;
            }

            console.log(
              `ID ${candidateId} sudah ada di database, mencoba ID lain...`
            );
          } catch (error) {
            // Jika error 404, berarti ID belum ada dan bisa digunakan
            if (error.response && error.response.status === 404) {
              console.log(`ID ${candidateId} dapat digunakan (404 Not Found)`);
              return candidateId;
            }

            // Jika error lain, lanjutkan mencoba ID lain
            console.log(
              `Error saat memeriksa ID ${candidateId}:`,
              error.message
            );
          }
        }

        // Fallback jika gagal mendapat ID unik setelah 10 percobaan
        const timestamp = new Date().getTime() % 1000;
        return `PLG${timestamp.toString().padStart(3, "0")}`;
      };

      // Dapatkan ID pelanggan unik
      const idPelanggan = await getUniqueCustomerId();
      console.log("ID Pelanggan yang akan digunakan:", idPelanggan);

      // Menyimpan data pelanggan baru
      const newPelanggan = {
        idPelanggan: idPelanggan,
        namaPelanggan: finalCustomerName,
        // Tambahkan field lain yang diperlukan
      };

      console.log("Menyimpan data pelanggan baru:", newPelanggan);

      // Langsung buat pelanggan baru tanpa mencoba update yang sudah ada
      const responsePelanggan = await axios.post(
        `${process.env.REACT_APP_API_URL}/addPelanggan`,
        newPelanggan
      );
      console.log("Data pelanggan berhasil disimpan:", responsePelanggan.data);

      // Proses pesanan wisata jika ada
      if (pesanan.length > 0) {
        const idPetugas = "PTG02";
        const selectedDate = pesanan[0]?.tanggalKunjungan || "-";
        const startTime = pesanan[0]?.jamMulai || "-";
        const endTime = pesanan[0]?.jamAkhir || "-";
        const idPesananWisata = sessionStorage.getItem("idPesananWisata");
        const jenisPesanan = pesanan[0]?.jenisPesanan || "loket";

        const today = new Date();
        const TanggalPesan = `${today.getFullYear()}-${String(
          today.getMonth() + 1
        ).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

        const wisataData = {
          idPesananWisata,
          idPelanggan,
          idPetugas,
          tanggalPesan: TanggalPesan,
          tanggalKunjungan: selectedDate,
          jamMulaiKunjungan: startTime,
          jamSelesaiKunjungan: endTime,
          totalTiketKeseluruhan: totalTiket,
          totalBayar: totalBayar,
          jenisPesanan: jenisPesanan,
          detailPesanan: pesanan.map((item) => ({
            idWisata: item.idWisata,
            hargaPertiket: item.hargaWisata,
            jumlahTiket: item.jumlahTiket,
            subtotalBayar: item.totalBayar,
          })),
        };

        // Simpan pesanan wisata ke database
        const responseWisata = await axios.post(
          `${process.env.REACT_APP_API_URL}/addPesananWisata`,
          wisataData
        );
        console.log("Pesanan wisata berhasil disimpan:", responseWisata.data);

        // Update stok tiket
        for (const item of pesanan) {
          try {
            await axios.put(
              `${process.env.REACT_APP_API_URL}/updateStokTiket`,
              {
                idWisata: item.idWisata,
                jumlahTiket: item.jumlahTiket,
              }
            );
            console.log(
              `Stok tiket untuk ${item.namaWisata} berhasil diperbarui`
            );
          } catch (error) {
            console.error(
              `Error saat memperbarui stok tiket untuk ${item.namaWisata}:`,
              error
            );
          }
        }
      }

      // Proses pesanan hotel jika ada
      if (pesananHotel.length > 0) {
        const idPetugas = "PTG02";
        const now = new Date();
        const pad = (n) => n.toString().padStart(2, "0");
        const TanggalPesan = `${now.getFullYear()}-${pad(
          now.getMonth() + 1
        )}-${pad(now.getDate())}`;
        const idBookingHotel = sessionStorage.getItem("idBookingHotel");

        // Hitung total tamu dari semua item
        const totalTamu = pesananHotel.reduce(
          (sum, item) => sum + (item.jumlahTamu || 0),
          0
        );

        // PERBAIKAN: Ambil tanggal dari localStorage dan prioritaskan data dari item pesanan
        const tanggalCheckinFromStorage =
          sessionStorage.getItem("tanggalCheckin");
        const tanggalCheckoutFromStorage =
          sessionStorage.getItem("tanggalCheckout");

        // Cek juga tanggal dari item pesanan pertama jika tersedia
        const tanggalCheckinFromItem = pesananHotel[0]?.tanggalCheckin;
        const tanggalCheckoutFromItem = pesananHotel[0]?.tanggalCheckout;

        // Prioritaskan data dari item, kemudian localStorage, terakhir gunakan default
        const finalCheckin =
          tanggalCheckinFromItem ||
          tanggalCheckinFromStorage ||
          `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
            now.getDate()
          )}`;

        // Prioritaskan tanggal checkout dari item atau localStorage
        const finalCheckout =
          tanggalCheckoutFromItem ||
          tanggalCheckoutFromStorage ||
          (() => {
            const tomorrow = new Date(now);
            tomorrow.setDate(tomorrow.getDate() + 1);
            return `${tomorrow.getFullYear()}-${pad(
              tomorrow.getMonth() + 1
            )}-${pad(tomorrow.getDate())}`;
          })();

        // Log untuk debugging tanggal
        console.log("Tanggal Check-in yang digunakan:", finalCheckin);
        console.log("Tanggal Check-out yang digunakan:", finalCheckout);

        // Buat detailBooking dengan idDetailBooking unik per item
        const detailBooking = pesananHotel.map((item, index) => {
          const nowItem = new Date();
          const uniqueId = `DWHTL${nowItem.getFullYear()}${pad(
            nowItem.getMonth() + 1
          )}${pad(nowItem.getDate())}${pad(nowItem.getHours())}${pad(
            nowItem.getMinutes()
          )}${pad(nowItem.getSeconds())}${index}`;

          // Log untuk debug
          console.log(`Item ${index}:`, item);
          console.log(
            `jumlahKamar: ${item.jumlahKamar}, jmlPesanKamar: ${item.jmlPesanKamar}, jumlahPesanKamar: ${item.jumlahPesanKamar}`
          );

          // Cek semua kemungkinan properti untuk jumlah kamar
          const jumlahPesanKamar =
            item.jumlahKamar ||
            item.jmlPesanKamar ||
            item.jumlahPesanKamar ||
            1;

          return {
            idDetailBooking: uniqueId,
            idTypeKamar: item.idTypeKamar,
            jumlahPesanKamar: jumlahPesanKamar,
            hargaPerUnitKamar: item.hargaKamar,
            subtotal: item.totalBayar,
          };
        });

        const hotelData = {
          idBooking: idBookingHotel,
          idPelanggan, // Gunakan idPelanggan yang sama untuk konsistensi
          idPetugas,
          tanggalBooking: TanggalPesan,
          tanggalCheckin: finalCheckin,
          tanggalCheckout: finalCheckout,
          jumlahTamu: totalTamu,
          jumlahPesanKamar: totalKamar,
          totalBayar: totalBayarHotel,
          detailBookings: detailBooking,
          statusBooking: "Booking",
          asalBooking: "Loket Wisata",
        };

        console.log("Data pesanan hotel yang akan disimpan:", hotelData);

        // Tambahkan validasi data sebelum mengirim request
        const validateData = () => {
          // Validasi semua field required
          const requiredFields = {
            idBooking: hotelData.idBooking,
            idPelanggan: hotelData.idPelanggan,
            idPetugas: hotelData.idPetugas,
            tanggalBooking: hotelData.tanggalBooking,
            tanggalCheckin: hotelData.tanggalCheckin,
            tanggalCheckout: hotelData.tanggalCheckout,
            jumlahTamu: hotelData.jumlahTamu,
            jumlahPesanKamar: hotelData.jumlahPesanKamar,
            totalBayar: hotelData.totalBayar,
            detailBookings:
              hotelData.detailBookings && hotelData.detailBookings.length > 0,
          };

          const missingFields = Object.entries(requiredFields)
            .filter(([_, value]) => !value)
            .map(([key]) => key);

          if (missingFields.length > 0) {
            console.error("Field yang kosong:", missingFields);
            console.error("Data tidak lengkap:", hotelData);
            return false;
          }

          // Validasi detail booking
          for (const item of hotelData.detailBookings) {
            if (
              !item.idTypeKamar ||
              !item.jumlahPesanKamar ||
              !item.hargaPerUnitKamar
            ) {
              console.error("Detail booking tidak lengkap:", item);
              return false;
            }
          }

          // Validasi tanggal checkout harus setelah tanggal checkin
          const checkinDate = new Date(hotelData.tanggalCheckin);
          const checkoutDate = new Date(hotelData.tanggalCheckout);

          if (checkoutDate <= checkinDate) {
            console.error("Tanggal checkout harus setelah tanggal checkin");
            return false;
          }

          return true;
        };

        try {
          // Validasi data sebelum mengirim
          if (!validateData()) {
            alert("Data pesanan tidak lengkap. Silakan periksa kembali.");
            return;
          }

          const responseHotel = await axios.post(
            `${process.env.REACT_APP_API_URL}/addbooking`,
            hotelData
          );
          console.log("Pesanan hotel berhasil disimpan:", responseHotel.data);
          // Sukses handling
        } catch (error) {
          console.error("Error saat menyimpan pesanan hotel:", error);

          // Log detail error untuk debugging
          if (error.response) {
            // Server merespon dengan status error
            console.error("Error response data:", error.response.data);
            console.error("Error response status:", error.response.status);

            if (error.response.data && error.response.data.msg) {
              alert(`Error: ${error.response.data.msg}`);
            } else {
              alert(
                "Terjadi kesalahan saat memproses pesanan hotel. Silakan coba lagi."
              );
            }
          } else if (error.request) {
            // Request terkirim tapi tidak ada respon
            console.error("Error request:", error.request);
            alert("Tidak ada respons dari server. Periksa koneksi Anda.");
          } else {
            // Error message
            console.error("Error message:", error.message);
            alert("Terjadi kesalahan. Silakan coba lagi.");
          }
          return; // Stop execution if there's an error
        }
        // Modify the API call in your component:

        // Perbaikan: Gunakan array pesananHotel, bukan pesanan
        // Loop untuk memperbarui stok kamar hotel
        for (const item of pesananHotel) {
          try {
            // Validasi dan log
            console.log("Sending hotel room update to API:", {
              idTypeKamar: item.idTypeKamar,
              jumlahKamar: item.jumlahPesanKamar || item.jumlahKamar || 1,
            });

            if (!item.idTypeKamar) {
              console.error("Missing idTypeKamar in hotel item:", item);
              continue;
            }

            const jumlahKamar = parseInt(
              item.jumlahPesanKamar || item.jumlahKamar || 1
            );

            await axios.put(
              `${process.env.REACT_APP_API_URL}/updatekamarwisata`,
              {
                idTypeKamar: item.idTypeKamar,
                jumlahKamar: jumlahKamar,
              }
            );

            console.log(
              `Stok kamar untuk ${
                item.namaTypeKamar || "kamar"
              } berhasil diperbarui`
            );
          } catch (error) {
            console.error(
              `Error saat memperbarui stok kamar:`,
              error.response?.data?.msg || error.message
            );
            if (error.response) {
              console.error("Response data:", error.response.data);
            }
          }
        }
      }

      // Simpan ke latestBookingHotelId dan hapus dari localStorage
      const idBookingHotel = sessionStorage.getItem("idBookingHotel");
      if (idBookingHotel) {
        sessionStorage.setItem("latestBookingHotelId", idBookingHotel);
        sessionStorage.removeItem("idBookingHotel");
      }

      // Proses pesanan resto jika ada
      if (pesananResto.length > 0) {
        const idPetugas = "PTG02";
        const now = new Date();
        const pad = (n) => n.toString().padStart(2, "0");
        const TanggalPesan = `${now.getFullYear()}-${pad(
          now.getMonth() + 1
        )}-${pad(now.getDate())}`;
        const idPesananResto = sessionStorage.getItem("idPesananResto");

        // Find first dine-in order to get table info
        const dineInOrder = pesananResto.find(
          (item) =>
            item.jenisPesanan &&
            item.jenisPesanan.toLowerCase().includes("dine in")
        );

        // Use the table ID directly without modification
        const tableId = dineInOrder?.idMeja || null;

        // Log for debugging
        console.log("Jenis Pesanan:", pesananResto[0]?.jenisPesanan);
        console.log("Nomor Meja from sessionStorage:", dineInOrder?.nomorMeja);
        console.log("Table ID being sent to server:", tableId);

        // Buat detailPesanan dengan idDetailPesanan unik per item
        const detailPesanan = pesananResto.map((item, index) => {
          const nowItem = new Date();
          const uniqueId = `WDPRS-${nowItem.getFullYear()}${pad(
            nowItem.getMonth() + 1
          )}${pad(nowItem.getDate())}${pad(nowItem.getHours())}${pad(
            nowItem.getMinutes()
          )}${pad(nowItem.getSeconds())}${index}`;

          return {
            idDetailPesanan: uniqueId,
            idMenu: item.idMenu,
            hargaPermenu: item.hargaMenu,
            jumlahItemPesan: item.jumlahPesan,
            subtotalBayar: item.totalBayar,
            statusMakanan: "menunggu",
            catatanPesanan: item.catatanPesanan || "",
          };
        });

        const restoData = {
          idPesananResto,
          idPelanggan, // Gunakan idPelanggan yang sama untuk konsistensi
          idPetugas,
          idMeja: tableId,
          jenisPesanan: pesananResto[0]?.jenisPesanan,
          tanggalKehadiran: pesananResto[0]?.tanggalKehadiran || TanggalPesan,
          jumlahPesan: totalMenuResto,
          totalBayar: totalBayarResto,
          detailPesanan: detailPesanan,
        };

        console.log("Data pesanan resto yang akan disimpan:", restoData);

        const responseResto = await axios.post(
          `${process.env.REACT_APP_API_URL}/addPesananResto`,
          restoData
        );
        console.log("Pesanan resto berhasil disimpan:", responseResto.data);
      }

      // ---------- SIMPAN REFERENSI ID UNTUK NAVIGASI ----------
      // Simpan semua ID referensi sebelum pembersihan localStorage
      const idPesanan = sessionStorage.getItem("idPesananWisata");
      const idPesananResto = sessionStorage.getItem("idPesananResto");

      if (idPesanan) {
        sessionStorage.setItem("latestPesananId", idPesanan);
      }
      if (idPesananResto) {
        sessionStorage.setItem("latestPesananRestoId", idPesananResto);
      }

      // ---------- BERSIHKAN LOCALSTORAGE ----------
      // Hapus data temporary dari localStorage
      sessionStorage.removeItem("rincianPesanan");
      sessionStorage.removeItem("idPesananWisata");
      sessionStorage.removeItem("pesananWisataSent");
      sessionStorage.removeItem("idPesananResto");

      // PENTING: Jangan hapus namaPelanggan sampai navigasi selesai!

      // Buat back-up nama pelanggan untuk halaman pembayaran jika perlu
      sessionStorage.setItem("lastCustomerName", finalCustomerName);

      // Tampilkan alert sukses
      setShowSuccessAlert(true);

      // Tunggu sebentar sebelum navigasi untuk menampilkan alert
      setTimeout(() => {
        // Navigasi ke halaman pembayaran
        navigate("/loket/pembayaranwisata");
      }, 1500); // Delay 1.5 detik untuk menampilkan alert
    } catch (error) {
      console.error("Error saat menyimpan pesanan:", error);
      alert("Terjadi kesalahan saat memproses pesanan. Silakan coba lagi.");
    }
  };

  // TAMBAHKAN FUNGSI HANDLE BATAL
  const handleBatal = () => {
    // Buat custom modal konfirmasi yang lebih menarik
    const showCustomConfirm = () => {
      return new Promise((resolve) => {
        // Buat overlay
        const overlay = document.createElement("div");
        overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5);
        backdrop-filter: blur(5px);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 9999;
        animation: fadeIn 0.3s ease;
      `;

        // Buat modal
        const modal = document.createElement("div");
        modal.style.cssText = `
        background: white;
        border-radius: 20px;
        padding: 30px;
        max-width: 400px;
        width: 90%;
        text-align: center;
        box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
        transform: scale(0.8);
        animation: popIn 0.3s ease forwards;
      `;

        modal.innerHTML = `
        <div style="font-size: 60px; margin-bottom: 20px;">🗑️✨</div>
        <h2 style="color: #ff4757; margin: 0 0 15px 0; font-size: 24px;">
          Tunggu dulu! 🤔
        </h2>
        <p style="color: #666; margin: 0 0 25px 0; line-height: 1.5;">
          Kamu yakin mau <strong>hapus semua pesanan</strong>? 😱<br>
          Data yang sudah hilang nggak bisa balik lagi lho! 💔
        </p>
        <div style="display: flex; gap: 15px; justify-content: center;">
          <button id="cancelBtn" style="
            background: #f1f2f6;
            color: #666;
            border: none;
            padding: 12px 25px;
            border-radius: 10px;
            cursor: pointer;
            font-weight: bold;
            transition: all 0.2s;
          ">
            ❌ Gak jadi deh
          </button>
          <button id="confirmBtn" style="
            background: linear-gradient(45deg, #ff4757, #ff3742);
            color: white;
            border: none;
            padding: 12px 25px;
            border-radius: 10px;
            cursor: pointer;
            font-weight: bold;
            transition: all 0.2s;
          ">
            🗑️ Yakin, hapus aja!
          </button>
        </div>
      `;

        // Tambahkan animasi CSS
        const style = document.createElement("style");
        style.textContent = `
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes popIn {
          from { transform: scale(0.8); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        #cancelBtn:hover {
          background: #ddd !important;
          transform: translateY(-2px);
        }
        #confirmBtn:hover {
          transform: translateY(-2px);
          box-shadow: 0 5px 15px rgba(255, 71, 87, 0.4);
        }
      `;
        document.head.appendChild(style);

        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        // Event listeners
        document.getElementById("cancelBtn").onclick = () => {
          overlay.style.animation = "fadeOut 0.3s ease";
          setTimeout(() => {
            document.body.removeChild(overlay);
            document.head.removeChild(style);
            resolve(false);
          }, 300);
        };

        document.getElementById("confirmBtn").onclick = () => {
          overlay.style.animation = "fadeOut 0.3s ease";
          setTimeout(() => {
            document.body.removeChild(overlay);
            document.head.removeChild(style);
            resolve(true);
          }, 300);
        };

        // Tutup modal jika klik overlay
        overlay.onclick = (e) => {
          if (e.target === overlay) {
            document.getElementById("cancelBtn").click();
          }
        };
      });
    };

    // Tampilkan konfirmasi custom
    showCustomConfirm().then((konfirmasi) => {
      if (konfirmasi) {
        try {
          // Kosongkan semua state pesanan
          setPesanan([]);
          setPesananResto([]);
          setPesananHotel([]);
          setNamaPelanggan("");
          setIdPesanan("");
          setIdPesananResto("");
          setIdBookingHotel("");

          // Hapus semua data dari sessionStorage
          sessionStorage.removeItem("rincianPesanan");
          sessionStorage.removeItem("idPesananWisata");
          sessionStorage.removeItem("idPesananResto");
          sessionStorage.removeItem("idBookingHotel");
          sessionStorage.removeItem("namaPelanggan");
          sessionStorage.removeItem("tanggalCheckin");
          sessionStorage.removeItem("tanggalCheckout");
          sessionStorage.removeItem("editPesananIndex");
          sessionStorage.removeItem("editPesananId");
          sessionStorage.removeItem("editPesananRestoIndex");
          sessionStorage.removeItem("editPesananHotelIndex");
          sessionStorage.removeItem("latestPesananId");
          sessionStorage.removeItem("latestPesananRestoId");
          sessionStorage.removeItem("latestBookingHotelId");
          sessionStorage.removeItem("lastCustomerName");

          // Tampilkan notifikasi berhasil dengan style yang lucu
          showSuccessNotification();

          console.log(
            "Semua pesanan berhasil dibatalkan dan data sessionStorage dibersihkan"
          );
        } catch (error) {
          console.error("Error saat membatalkan pesanan:", error);
          showErrorNotification();
        }
      }
    });
  };

  // Fungsi notifikasi sukses yang lucu
  const showSuccessNotification = () => {
    const notification = document.createElement("div");
    notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: linear-gradient(45deg, #00d2d3, #54a0ff);
    color: white;
    padding: 20px;
    border-radius: 15px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
    z-index: 10000;
    animation: slideIn 0.5s ease;
    max-width: 300px;
  `;

    notification.innerHTML = `
    <div style="display: flex; align-items: center; gap: 10px;">
      <span style="font-size: 30px;">🎉</span>
      <div>
        <strong>Yeay! Berhasil! ✨</strong><br>
        <small>Semua pesanan sudah dibersihkan!</small>
      </div>
    </div>
  `;

    const style = document.createElement("style");
    style.textContent = `
    @keyframes slideIn {
      from { transform: translateX(100%); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
  `;
    document.head.appendChild(style);

    document.body.appendChild(notification);

    setTimeout(() => {
      notification.style.animation = "slideIn 0.5s ease reverse";
      setTimeout(() => {
        document.body.removeChild(notification);
        document.head.removeChild(style);
      }, 500);
    }, 3000);

    setShowAlert(true);
  };

  // Fungsi notifikasi error yang lucu
  const showErrorNotification = () => {
    const notification = document.createElement("div");
    notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: linear-gradient(45deg, #ff4757, #ff3742);
    color: white;
    padding: 20px;
    border-radius: 15px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
    z-index: 10000;
    animation: slideIn 0.5s ease;
    max-width: 300px;
  `;

    notification.innerHTML = `
    <div style="display: flex; align-items: center; gap: 10px;">
      <span style="font-size: 30px;">😭</span>
      <div>
        <strong>Waduh! Ada error! 😅</strong><br>
        <small>Coba lagi ya, semoga berhasil!</small>
      </div>
    </div>
  `;

    const style = document.createElement("style");
    style.textContent = `
    @keyframes slideIn {
      from { transform: translateX(100%); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
  `;
    document.head.appendChild(style);

    document.body.appendChild(notification);

    setTimeout(() => {
      notification.style.animation = "slideIn 0.5s ease reverse";
      setTimeout(() => {
        document.body.removeChild(notification);
        document.head.removeChild(style);
      }, 500);
    }, 3000);
  };

  // Determine if any of the items have jenisPemesanan = "reservasi"
  const isReservation = pesanan.some(
    (item) => item.jenisPesanan === "reservasi"
  );
  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar tetap di tempat */}
      <Sidebar />

      {/* Area kanan berisi header + konten utama */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header tetap di atas */}
        <div className="bg-sky-100 shadow-md">
          <div className="flex justify-between items-center p-4 border-b">
            <div className="text-xl font-bold text-gray-800">
              RINCIAN PESANAN
            </div>
            <div className="flex items-center space-x-4">
              {/* Notifikasi */}
              {/* <div className="relative cursor-pointer" onClick={toggleNotifications}>
                <Bell className="h-6 w-6 text-gray-700" />
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-64 bg-white border rounded-md shadow-lg z-10">
                    <div className="p-3 border-b">
                      <h3 className="font-semibold">Notifikasi</h3>
                    </div>
                    <div className="p-3">
                      <p className="text-sm text-gray-600">Tidak ada notifikasi baru</p>
                    </div>
                  </div>
                )}
              </div> */}

              {/* Profil */}
              <div className="flex items-center">
                <div className="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center">
                  <User2 className="h-5 w-5 text-gray-700" />
                </div>
                <div className="ml-2">
                  <div className="text-sm font-semibold">Loket Wisata</div>
                  <div className="text-xs text-gray-500">
                    {formatDate(currentDate)}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="bg-sky-300 p-4 shadow-inner">
            <h2 className="font-semibold text-gray-800">
              DATA RINCIAN PESANAN
            </h2>
          </div>
        </div>

        {/* Konten utama yang bisa discroll */}
        <div className="flex-1 overflow-y-auto bg-gray-50">
          <div className="flex gap-4 p-4">
            {/* Kolom Kiri */}
            <div className="flex-1 space-y-4">
              {/* Section Wisata */}
              <div className="border rounded-xl shadow bg-white">
                <h3 className="bg-blue-200 text-black px-4 py-2 font-semibold rounded-t-xl">
                  Pemesanan Tiket Wisata Ugul-ugul
                </h3>
                {pesanan.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    Belum ada pesanan wisata. Silakan tambahkan pesanan baru.
                  </div>
                ) : (
                  pesanan.map((item, idx) => {
                    const hargaWisata = parseInt(item.hargaWisata) || 0;
                    const totalBayarItem = item.totalBayar || 0;
                    const jumlahTiket = parseInt(item.jumlahTiket) || 0;
                    return (
                      <div key={idx} className="p-4 border-b last:border-b-0">
                        <div className="flex items-center gap-4">
                          <img
                            src={`${process.env.REACT_APP_API_URL}${item.fotoWisata}`}
                            alt={item.namaWisata}
                            className="w-20 h-20 object-cover rounded"
                          />
                          <div className="flex-1">
                            <h4 className="font-bold text-lg">
                              {item.namaWisata}
                            </h4>
                            <p className="text-sm text-gray-600">
                              {item.deskripsiWisata}
                            </p>
                            <p className="text-sm font-medium mt-1">
                              Jumlah Tiket: {jumlahTiket} | Tanggal Kunjungan:{" "}
                              {item.tanggalKunjungan}
                            </p>
                            <p className="text-sm font-medium">
                              Jam Kunjungan: {item.jamMulai} - {item.jamAkhir}
                            </p>
                            <p className="text-sm text-gray-700">
                              Harga Tiket: Rp.{hargaWisata.toLocaleString()} |
                              Sub Total:{" "}
                              <strong>
                                Rp.{totalBayarItem.toLocaleString()}
                              </strong>
                            </p>
                            <p className="text-sm font-medium mt-1">
                              Jenis Pemesanan:{" "}
                              <span className="font-semibold">
                                {item.jenisPesanan === "reservasi"
                                  ? "Reservasi"
                                  : "Loket"}
                              </span>
                            </p>
                            <div className="mt-2 flex gap-4">
                              <button
                                className="flex items-center text-blue-600 hover:underline text-sm"
                                onClick={() => handleUbah(idx)}
                              >
                                <Edit className="mr-1" size={16} /> Ubah Pesanan
                              </button>
                              <button
                                className="flex items-center text-red-600 hover:underline text-sm"
                                onClick={() => handleDelete(idx)}
                              >
                                <Trash2 className="mr-1" size={16} /> Hapus
                                Pesanan
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div className="p-4">
                  <button
                    onClick={() => navigate("/loket/menuwisata")}
                    className="bg-green-500 text-white px-4 py-2 rounded shadow hover:bg-green-600 flex items-center"
                  >
                    <Plus className="mr-2" size={18} /> Tambah Pesanan
                  </button>
                </div>
              </div>

              {/* Section Hotel */}
              <div className="border rounded-xl shadow bg-white">
                <h3 className="bg-blue-200 text-black px-4 py-2 font-semibold rounded-t-xl">
                  Pemesanan Kamar Hotel Ugul-ugul
                </h3>
                {pesananHotel.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    Belum ada pesanan hotel. Silakan tambahkan pesanan baru.
                  </div>
                ) : (
                  pesananHotel.map((item, idx) => {
                    const hargaKamar = parseInt(item.hargaKamar) || 0;
                    const totalBayarItem = item.totalBayar || 0;
                    const jumlahKamar = parseInt(item.jumlahPesanKamar) || 0;

                    // Calculate number of nights
                    const checkIn = new Date(item.tanggalCheckin);
                    const checkOut = new Date(item.tanggalCheckout);
                    const timeDiff = checkOut - checkIn;
                    const nightCount =
                      Math.ceil(timeDiff / (1000 * 60 * 60 * 24)) || 1;

                    return (
                      <div key={idx} className="p-4 border-b last:border-b-0">
                        <div className="flex items-center gap-4">
                          <img
                            src={`${process.env.REACT_APP_API_URL}${item.fotoHotel}`}
                            alt={item.namaTypeKamar}
                            className="w-20 h-20 object-cover rounded"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src =
                                "https://via.placeholder.com/80x80?text=No+Image";
                            }}
                          />
                          <div className="flex-1">
                            <h4 className="font-bold text-lg">
                              {item.namaTypeKamar}
                            </h4>
                            <p className="text-sm text-gray-600">
                              Fasilitas: {item.fasilitasKamar || "Standard"}
                            </p>
                            <p className="text-sm font-medium mt-1">
                              Jumlah Kamar: {jumlahKamar} | Lama Menginap:{" "}
                              {nightCount} Malam
                            </p>
                            <p className="text-sm font-medium">
                              Check In:{" "}
                              {new Date(
                                item.tanggalCheckin
                              ).toLocaleDateString()}{" "}
                              | Check Out:{" "}
                              {new Date(
                                item.tanggalCheckout
                              ).toLocaleDateString()}
                            </p>
                            <p className="text-sm text-gray-700">
                              Harga Kamar: Rp.{hargaKamar.toLocaleString()} |
                              Sub Total:{" "}
                              <strong>
                                Rp.{totalBayarItem.toLocaleString()}
                              </strong>
                            </p>
                            {item.jumlahTamu && (
                              <p className="text-sm text-gray-600">
                                Jumlah Tamu: {item.jumlahTamu} orang
                              </p>
                            )}
                            <div className="mt-2 flex gap-4">
                              <button
                                className="flex items-center text-blue-600 hover:underline text-sm"
                                onClick={() => handleUbahHotel(idx)}
                              >
                                <Edit className="mr-1" size={16} /> Ubah Pesanan
                              </button>
                              <button
                                className="flex items-center text-red-600 hover:underline text-sm"
                                onClick={() => handleDeleteHotel(idx)}
                              >
                                <Trash2 className="mr-1" size={16} /> Hapus
                                Pesanan
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div className="p-4">
                  <button
                    onClick={() => navigate("/loket/menuhotelwisata")}
                    className="bg-green-500 text-white px-4 py-2 rounded shadow hover:bg-green-600 flex items-center"
                  >
                    <Plus className="mr-2" size={18} /> Tambah Pesanan
                  </button>
                </div>
              </div>

              {/* Section Resto */}
              <div className="border rounded-xl shadow bg-white">
                <h3 className="bg-blue-200 text-black px-4 py-2 font-semibold rounded-t-xl">
                  Pemesanan Restoran The Ugul-ugul
                </h3>
                {pesananResto.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    Belum ada pesanan resto. Silakan tambahkan pesanan baru.
                  </div>
                ) : (
                  pesananResto.map((item, idx) => {
                    const hargaMenu = parseInt(item.hargaMenu) || 0;
                    const totalBayarItem = item.totalBayar || 0;
                    const jumlahPesan = parseInt(item.jumlahPesan) || 0;

                    // PERBAIKAN: Logika untuk menampilkan nomor meja yang lebih robust
                    const isDineIn =
                      item.jenisPesanan &&
                      (item.jenisPesanan.toLowerCase().includes("dine in") ||
                        item.jenisPesanan.toLowerCase().includes("dine-in"));

                    const displayMeja =
                      isDineIn && item.nomorMeja && item.nomorMeja !== "-"
                        ? item.nomorMeja
                        : null;

                    console.log("Debug meja untuk item", idx, ":", {
                      jenisPesanan: item.jenisPesanan,
                      nomorMeja: item.nomorMeja,
                      isDineIn: isDineIn,
                      displayMeja: displayMeja,
                    });

                    return (
                      <div key={idx} className="p-4 border-b last:border-b-0">
                        <div className="flex items-center gap-4">
                          <img
                            src={`${process.env.REACT_APP_API_URL}${item.fotoMenu}`}
                            alt={item.namaMenu}
                            className="w-20 h-20 object-cover rounded"
                          />
                          <div className="flex-1">
                            <h4 className="font-bold text-lg">
                              {item.namaMenu}
                            </h4>
                            <p className="text-sm text-gray-600">
                              {item.deskripsiMenu}
                            </p>
                            <p className="text-sm font-medium mt-1">
                              Jumlah Menu: {jumlahPesan} | Tanggal Kehadiran:{" "}
                              {item.tanggalKehadiran
                                ? new Date(
                                    item.tanggalKehadiran
                                  ).toLocaleString("id-ID", {
                                    day: "2-digit",
                                    month: "2-digit",
                                    year: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })
                                : "Belum ditentukan"}
                            </p>
                            {/* PERBAIKAN: Tampilan jenis pesanan dan meja yang lebih jelas */}
                            <div className="text-sm font-medium flex items-center gap-2">
                              <span>
                                Jenis Pesanan:{" "}
                                {item?.jenisPesanan || "Take Away"}
                              </span>
                              {displayMeja && (
                                <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-md text-xs font-semibold">
                                  Meja: {displayMeja}
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-gray-700">
                              Harga Menu: Rp.{hargaMenu.toLocaleString()} | Sub
                              Total:{" "}
                              <strong>
                                Rp.{totalBayarItem.toLocaleString()}
                              </strong>
                            </p>
                            {item.catatanPesanan && (
                              <p className="text-sm text-gray-600 mt-1">
                                Catatan: {item.catatanPesanan}
                              </p>
                            )}
                            <div className="mt-2 flex gap-4">
                              <button
                                className="flex items-center text-blue-600 hover:underline text-sm"
                                onClick={() => handleUbahResto(idx)}
                              >
                                <Edit className="mr-1" size={16} /> Ubah Pesanan
                              </button>
                              <button
                                className="flex items-center text-red-600 hover:underline text-sm"
                                onClick={() => handleDeleteResto(idx)}
                              >
                                <Trash2 className="mr-1" size={16} /> Hapus
                                Pesanan
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div className="p-4">
                  <button
                    onClick={() => navigate("/loket/menurestowisata")}
                    className="bg-green-500 text-white px-4 py-2 rounded shadow hover:bg-green-600 flex items-center"
                  >
                    <Plus className="mr-2" size={18} /> Tambah Pesanan
                  </button>
                </div>
              </div>
            </div>

            {/* Kolom Kanan */}
            <div className="col-span-3 bg-white p-6 shadow-md rounded-lg">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-gray-800">
                  {isReservation ? "PESANAN RESERVASI" : "PESANAN LOKET"}
                </h2>
              </div>
              <p className="text-sm text-gray-600">
                <strong>Tanggal Pesanan:</strong> {getTanggalPesanan()}
              </p>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nama Pelanggan:
                </label>
                {/* Gunakan tampilan statis jika sudah ada nama, atau input jika belum ada */}
                {namaPelanggan ? (
                  <div className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-sm">
                    {namaPelanggan}
                  </div>
                ) : (
                  <input
                    type="text"
                    value={namaPelanggan || ""}
                    onChange={(e) => {
                      const newName = e.target.value.trim();
                      setNamaPelanggan(newName);
                      sessionStorage.setItem("namaPelanggan", newName);
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-sky-500 focus:border-sky-500 text-sm"
                    placeholder="Masukkan nama pelanggan"
                  />
                )}
              </div>
              {idPesanan && (
                <p>
                  <strong>ID Pesanan Wisata:</strong>
                  <br /> {buatIdPesanan()}
                </p>
              )}

              {idPesananResto && (
                <p>
                  <strong>ID Pesanan Resto:</strong>
                  <br /> {buatIdPesananResto()}
                </p>
              )}

              {idBookingHotel && (
                <p>
                  <strong>ID Pesanan Hotel:</strong>
                  <br /> {buatIdBookingHotel()}
                </p>
              )}

              <hr className="my-2" />

              {pesanan.length > 0 && (
                <div>
                  <strong>Pesanan Wisata</strong>
                  <div className="flex justify-between">
                    <span>Total Bayar</span>
                    <span className="text-orange-500 font-bold">
                      {totalBayar > 0
                        ? `Rp.${totalBayar.toLocaleString()}`
                        : "-"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total Tiket</span>
                    <span className="text-orange-500 font-bold">
                      {totalTiket > 0 ? `${totalTiket} Tiket` : "-"}
                    </span>
                  </div>
                </div>
              )}

              {((pesanan.length > 0 && pesananHotel.length > 0) ||
                (pesananResto.length > 0 && pesananHotel.length > 0)) && (
                <hr className="my-2" />
              )}

              {pesananHotel.length > 0 && (
                <div>
                  <strong>Pesanan Hotel</strong>
                  <div className="flex justify-between">
                    <span>Total Bayar</span>
                    <span className="text-orange-500 font-bold">
                      {totalBayarHotel > 0
                        ? `Rp.${totalBayarHotel.toLocaleString()}`
                        : "-"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total Kamar</span>
                    <span className="text-orange-500 font-bold">
                      {totalKamar > 0 ? `${totalKamar} Kamar` : "-"}
                    </span>
                  </div>
                </div>
              )}

              {((pesananHotel.length > 0 && pesananResto.length > 0) ||
                (pesanan.length > 0 && pesananResto.length > 0)) && (
                <hr className="my-2" />
              )}

              {pesananResto.length > 0 && (
                <div>
                  <strong>Pesanan Restoran</strong>
                  <div className="flex justify-between">
                    <span>Total Bayar</span>
                    <span className="text-orange-500 font-bold">
                      {totalBayarResto > 0
                        ? `Rp.${totalBayarResto.toLocaleString()}`
                        : "-"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total Menu</span>
                    <span className="text-orange-500 font-bold">
                      {totalMenuResto > 0 ? `${totalMenuResto} Menu` : "-"}
                    </span>
                  </div>
                </div>
              )}

              <hr className="my-2" />
              <div className="flex justify-between text-lg font-bold">
                <span>Total Tagihan</span>
                <span className="text-orange-600">
                  {grandTotal > 0 ? `Rp.${grandTotal.toLocaleString()}` : "-"}
                </span>
              </div>
              <div className="flex gap-2 mt-4">
                <button
                  onClick={handleBatal}
                  className={`bg-red-500 text-white rounded px-3 py-1 w-full hover:bg-red-600 ${
                    pesanan.length === 0 &&
                    pesananResto.length === 0 &&
                    pesananHotel.length === 0
                      ? "opacity-50 cursor-not-allowed"
                      : ""
                  }`}
                  disabled={
                    pesanan.length === 0 &&
                    pesananResto.length === 0 &&
                    pesananHotel.length === 0
                  }
                >
                  BATAL
                </button>
                <button
                  onClick={handlePembayaran}
                  className={`bg-green-500 text-white rounded px-3 py-1 w-full hover:bg-green-600 ${
                    (pesanan.length === 0 &&
                      pesananResto.length === 0 &&
                      pesananHotel.length === 0) ||
                    !namaPelanggan
                      ? "opacity-50 cursor-not-allowed"
                      : ""
                  }`}
                  disabled={
                    (pesanan.length === 0 &&
                      pesananResto.length === 0 &&
                      pesananHotel.length === 0) ||
                    !namaPelanggan
                  }
                >
                  PEMBAYARAN
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Success Alert */}
      {showSuccessAlert && (
        <SuccessAlert
          onClose={() => setShowSuccessAlert(false)}
          message="Woohoo! Semua pesanan berhasil disimpan! 🎉✨ Siap-siap untuk pembayaran ya! 💰"
        />
      )}

      {/* Notifikasi Hapus */}
      {showAlert && (
        <div className="fixed bottom-4 right-4 z-50">
          <HapusBerhasil onClose={() => setShowAlert(false)} />
        </div>
      )}
    </div>
  );
};
export default RincianPesanan;
