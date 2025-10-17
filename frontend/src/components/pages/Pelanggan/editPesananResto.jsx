import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { X, Minus, Plus, ArrowLeft } from "lucide-react";
import SidebarPelanggan, {
  MobileMenuButton,
} from "../SidebarPelanggan/SidebarPelanggan";
import TambahBerhasil from "../../resto/alert/TambahBerhasil";

const EditPesananResto = () => {
  const { index } = useParams(); // Get index of the item in cart
  const navigate = useNavigate();

  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [item, setItem] = useState(null);
  const [jumlahPesan, setJumlahPesan] = useState(1);
  const [catatanPesanan, setCatatanPesanan] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [userName, setUserName] = useState("");

  // Add state variables for order type and table selection
  const [jenisPesanan, setJenisPesanan] = useState("");
  const [nomorMeja, setNomorMeja] = useState("");
  const [mejaList, setMejaList] = useState([]);
  const [tersediaMeja, setTersediaMeja] = useState([]);

  // Calculate total based on menu price and quantity
  const totalBayar =
    item && jumlahPesan > 0 ? parseInt(item.hargaMenu) * jumlahPesan : 0;

  // Toggle sidebar
  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  // Fetch meja data
  useEffect(() => {
    const fetchMejaData = async () => {
      try {
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/allmeja`
        );
        const data = await response.json();
        setMejaList(data);
        // Filter meja yang tersedia
        const availableMeja = data.filter(
          (meja) => meja.statusMeja === "tersedia"
        );
        setTersediaMeja(availableMeja);
      } catch (err) {
        console.error("Gagal mengambil data meja:", err);
      }
    };

    fetchMejaData();
  }, []);

  // Check authentication and load existing cart item
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginpelanggan");
      return;
    }

    // Get user data from sessionStorage
    const userData = JSON.parse(sessionStorage.getItem("userData") || "{}");
    setUserName(userData.namaPelanggan || "Pelanggan");

    // Get the resto item to edit
    const restoItems = JSON.parse(
      sessionStorage.getItem("rincianPesananResto") || "[]"
    );

    if (restoItems.length > 0 && index !== undefined) {
      const itemIndex = parseInt(index);
      if (itemIndex >= 0 && itemIndex < restoItems.length) {
        const loadedItem = restoItems[itemIndex];
        console.log("Loaded item from cart:", loadedItem);
        setItem(loadedItem);
        setJumlahPesan(loadedItem.jumlahPesan || loadedItem.jumlah || 1);
        setCatatanPesanan(
          loadedItem.catatanPesanan || loadedItem.catatan || ""
        );

        // Set order type and table number from the loaded item
        setJenisPesanan(loadedItem.jenisPesanan || "");
        setNomorMeja(loadedItem.nomorMeja || "");

        setIsLoading(false);
      } else {
        console.error("Invalid index for resto item:", itemIndex);
        navigate("/keranjangPelanggan");
      }
    } else {
      console.error("No resto items in cart or missing index");
      navigate("/keranjangPelanggan");
    }
  }, [navigate, index]);

  // Handle quantity changes
  const handleJumlahPesanChange = (value) => {
    const jumlah = parseInt(value);
    if (jumlah < 1) {
      setErrorMessage("Jumlah pesanan minimal 1");
      setJumlahPesan(1);
    } else {
      setErrorMessage("");
      setJumlahPesan(jumlah);
    }
  };

  // Handle jenis pesanan change
  const handleJenisPesananChange = (e) => {
    const value = e.target.value;
    setJenisPesanan(value);
    // Reset nomor meja jika tidak mengandung "Dine in"
    if (!value.includes("Dine in")) {
      setNomorMeja("");
    }
  };

  // Handle save button click
  const handleSaveChanges = async () => {
    try {
      if (jumlahPesan < 1) {
        setErrorMessage("Jumlah pesanan minimal 1");
        return;
      }

      // Validasi: kalau jenisPesanan mengandung "Dine in" tapi nomorMeja belum diisi
      if (jenisPesanan.includes("Dine in") && !nomorMeja) {
        setErrorMessage("Silakan pilih nomor meja untuk layanan Dine in");
        return;
      }

      // Get current cart items
      const restoItems = JSON.parse(
        sessionStorage.getItem("rincianPesananResto") || "[]"
      );
      const itemIndex = parseInt(index);

      if (itemIndex >= 0 && itemIndex < restoItems.length) {
        // Update the item in the cart
        const updatedItem = {
          ...restoItems[itemIndex],
          jumlahPesan: jumlahPesan,
          jumlah: jumlahPesan, // Update both for compatibility
          catatanPesanan: catatanPesanan,
          catatan: catatanPesanan, // Update both for compatibility
          totalBayar: parseInt(item.hargaMenu) * jumlahPesan,
          jenisPesanan: jenisPesanan,
          nomorMeja: jenisPesanan.includes("Dine in") ? nomorMeja : "-",
        };

        console.log("Updated item in cart:", updatedItem);

        // Replace the item in the array
        restoItems[itemIndex] = updatedItem;

        // Save back to sessionStorage using both keys for consistency
        sessionStorage.setItem(
          "rincianPesananResto",
          JSON.stringify(restoItems)
        );
        sessionStorage.setItem("cartItems", JSON.stringify(restoItems));

        // Prepare data for backend update
        const updateData = {
          idPesananResto:
            updatedItem.idPesananResto || `pesanan-resto-${Date.now()}`,
          tanggalPesanan: new Date().toISOString().split("T")[0],
          totalBayar: updatedItem.totalBayar,
          statusPesanan: updatedItem.statusPesanan || "pending",
          detailPesanan: [
            {
              idDetailPesanan:
                updatedItem.idDetailPesanan || `detail-resto-${Date.now()}`,
              idPesananResto:
                updatedItem.idPesananResto || `pesanan-resto-${Date.now()}`,
              idMenu: updatedItem.idMenu || updatedItem._id,
              namaMenu: updatedItem.namaMenu,
              hargaPermenu: parseInt(updatedItem.hargaMenu),
              jumlahItemPesan: jumlahPesan,
              subtotalBayar: updatedItem.totalBayar,
              statusMakanan: updatedItem.statusMakanan || "menunggu",
              catatanPesanan: catatanPesanan,
              jenisPesanan: jenisPesanan,
              nomorMeja: jenisPesanan.includes("Dine in") ? nomorMeja : "-",
            },
          ],
        };

        // Attempt backend update if we have an existing order
        // if (updatedItem.idPesananResto) {
        //   try {
        //     const response = await fetch('${process.env.REACT_APP_API_URL}/updatePesananResto`', {
        //       method: 'PUT',
        //       headers: {
        //         'Content-Type': 'application/json',
        //         'Authorization': `Bearer ${localStorage.getItem("accessToken")}`
        //       },
        //       body: JSON.stringify(updateData)
        //     });

        //     if (!response.ok) {
        //       const errorData = await response.json();
        //       console.error("Server update failed:", errorData);
        //       // Optionally set an error message, but still continue with local update
        //       setErrorMessage("Gagal memperbarui pesanan di server");
        //     } else {
        //       const responseData = await response.json();
        //       console.log("Server update successful:", responseData);
        //     }
        //   } catch (serverError) {
        //     console.error("Network error updating order:", serverError);
        //     setErrorMessage("Gagal terhubung ke server");
        //   }
        // }

        // Show success modal
        setIsSuccessModalOpen(true);
      } else {
        setErrorMessage("Terjadi kesalahan saat menyimpan perubahan");
      }
    } catch (error) {
      console.error("Error saving changes:", error);
      setErrorMessage(`Error: ${error.message}`);
    }
  };

  const handleBatal = () => {
    navigate("/keranjangPelanggan");
  };

  if (isLoading || !item) {
    return (
      <div className="flex h-screen bg-gray-100">
        {/* Desktop Sidebar */}
        <div className="hidden md:block">
          <SidebarPelanggan userName={userName} />
        </div>

        {/* Mobile Sidebar */}
        <div className="md:hidden">
          <SidebarPelanggan
            userName={userName}
            isVisible={sidebarVisible}
            onToggleSidebar={toggleSidebar}
          />
        </div>

        <div className="flex-1 flex flex-col min-w-0">
          <header className="bg-white shadow-sm p-4 flex items-center flex-shrink-0">
            <div className="md:hidden">
              <MobileMenuButton onClick={toggleSidebar} />
            </div>
            <h1 className="ml-2">Memuat data pesanan...</h1>
          </header>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Desktop Sidebar */}
      <div className="hidden md:block flex-shrink-0">
        <SidebarPelanggan userName={userName} />
      </div>

      {/* Mobile Sidebar */}
      <div className="md:hidden">
        <SidebarPelanggan
          userName={userName}
          isVisible={sidebarVisible}
          onToggleSidebar={toggleSidebar}
        />
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="bg-white shadow-sm flex-shrink-0">
          <div className="p-4 flex items-center">
            <div className="md:hidden mr-2">
              <MobileMenuButton onClick={toggleSidebar} />
            </div>
            <button onClick={handleBatal} className="mr-4">
              <ArrowLeft size={24} />
            </button>
            <h1 className="text-xl font-bold">Edit Pesanan Menu</h1>
          </div>
        </header>

        {/* Scrollable main content */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-4">
            <div className="max-w-md mx-auto bg-white rounded-lg shadow-md overflow-hidden">
              {/* Image */}
              <div className="w-full h-48">
                <img
                  src={
                    item.fotoMenu
                      ? item.fotoMenu.startsWith("/uploads")
                        ? `${process.env.REACT_APP_API_URL}${item.fotoMenu}`
                        : item.fotoMenu
                      : "/placeholder.jpg"
                  }
                  alt={item.namaMenu}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.src = "/placeholder.jpg";
                  }}
                />
              </div>

              {/* Content */}
              <div className="p-4 space-y-4">
                <div>
                  <h2 className="text-xl font-bold">{item.namaMenu}</h2>
                  <p className="text-sm text-gray-600 mt-1">
                    {item.deskripsiMenu || "Deskripsi menu tidak tersedia"}
                  </p>
                </div>

                <div className="flex justify-between items-center py-2 border-t border-b border-gray-200">
                  <span className="text-gray-700">Harga</span>
                  <span className="text-blue-600 font-bold">
                    Rp {parseInt(item.hargaMenu).toLocaleString()}
                  </span>
                </div>

                {/* Jenis Pesanan - Added */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Jenis Pesanan
                  </label>
                  <select
                    className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300 text-gray-600"
                    value={jenisPesanan}
                    onChange={handleJenisPesananChange}
                  >
                    <option value="">-----Pilih Jenis Pesanan-----</option>
                    <option value="Dine in">Dine in</option>
                    <option value="Take away">Take away</option>
                  </select>
                </div>

                {/* Nomor meja - Only shown when Dine in is selected */}
                {jenisPesanan && jenisPesanan.includes("Dine in") && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nomor Meja
                    </label>

                    {tersediaMeja.length > 0 ? (
                      <div className="grid grid-cols-4 gap-2 mt-1">
                        {mejaList.map((meja) => (
                          <div
                            key={meja.idMeja}
                            onClick={() => {
                              if (meja.statusMeja === "tersedia") {
                                setNomorMeja(meja.idMeja);
                                console.log(
                                  "Meja terpilih:",
                                  meja.idMeja,
                                  meja.nomorMeja
                                );
                              }
                            }}
                            className={`
                              py-2 px-3 rounded-md text-center font-medium cursor-pointer transition-all
                              ${
                                meja.statusMeja === "tersedia"
                                  ? nomorMeja === meja.idMeja
                                    ? "bg-blue-500 text-white border-2 border-blue-600"
                                    : "bg-green-100 text-green-800 border border-green-300 hover:bg-green-200"
                                  : "bg-red-100 text-red-500 border border-red-300 opacity-70 cursor-not-allowed"
                              }
                            `}
                          >
                            {meja.nomorMeja}
                            <div className="text-xs mt-1">
                              {meja.statusMeja === "tersedia"
                                ? "Tersedia"
                                : "Terpakai"}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="w-full border rounded-md px-3 py-2 bg-red-50 text-red-600">
                        Maaf, semua meja sedang terpakai
                      </div>
                    )}
                  </div>
                )}

                {/* Quantity */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Jumlah Pesan
                  </label>
                  <div className="flex items-center border rounded-lg overflow-hidden">
                    <button
                      onClick={() => handleJumlahPesanChange(jumlahPesan - 1)}
                      className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600"
                      disabled={jumlahPesan <= 1}
                    >
                      <Minus size={18} />
                    </button>
                    <div className="flex-1 px-4 py-2 text-center font-medium">
                      {jumlahPesan}
                    </div>
                    <button
                      onClick={() => handleJumlahPesanChange(jumlahPesan + 1)}
                      className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600"
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Catatan Pesanan
                  </label>
                  <textarea
                    value={catatanPesanan}
                    onChange={(e) => setCatatanPesanan(e.target.value)}
                    placeholder="Contoh: Tidak pedas, tanpa bawang, dll."
                    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-300 focus:border-blue-300"
                    rows="2"
                  />
                </div>

                {/* Total */}
                <div className="flex justify-between items-center py-3 bg-blue-50 rounded-lg px-4">
                  <span className="text-gray-700 font-medium">Total</span>
                  <span className="text-blue-600 font-bold text-lg">
                    Rp {totalBayar.toLocaleString()}
                  </span>
                </div>

                {/* Error Message */}
                {errorMessage && (
                  <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg">
                    {errorMessage}
                  </div>
                )}

                {/* Buttons */}
                <div className="flex space-x-3 pt-2">
                  <button
                    onClick={handleBatal}
                    className="flex-1 py-3 bg-gray-300 hover:bg-gray-400 text-gray-800 font-medium rounded-lg"
                  >
                    Batal
                  </button>
                  <button
                    onClick={handleSaveChanges}
                    className="flex-1 py-3 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-lg"
                    disabled={
                      jumlahPesan < 1 ||
                      !jenisPesanan ||
                      (jenisPesanan.includes("Dine in") && !nomorMeja)
                    }
                  >
                    Simpan Perubahan
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Success Modal */}
      {isSuccessModalOpen && (
        <TambahBerhasil
          title="Perubahan Berhasil"
          message="Pesanan menu berhasil diperbarui"
          onClose={() => navigate("/keranjangPelanggan")}
        />
      )}
    </div>
  );
};

export default EditPesananResto;
