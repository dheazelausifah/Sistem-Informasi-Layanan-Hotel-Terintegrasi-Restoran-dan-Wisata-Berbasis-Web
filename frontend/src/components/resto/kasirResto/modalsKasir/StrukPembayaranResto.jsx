import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { FaPrint, FaTimes } from "react-icons/fa";
import logoUgul from "../../../../assets/img/logo_ugul.png";

const ModalStrukPembayaran = ({
  isOpen,
  onClose,
  idPesanan,
  orderDetails,
  onPrintComplete,
}) => {
  const [orderData, setOrderData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // Tambahkan state untuk data pembayaran dari localStorage
  const [dataPembayaran, setDataPembayaran] = useState(null);
  const printRef = useRef();

  // Fungsi untuk mengambil data pembayaran dari localStorage
  const getDataPembayaranFromStorage = (idPesanan) => {
    const savedData = localStorage.getItem(`pembayaran_${idPesanan}`);
    if (savedData) {
      try {
        return JSON.parse(savedData);
      } catch (error) {
        console.error("Error parsing payment data:", error);
        return null;
      }
    }
    return null;
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const response = await axios.get(
          `${process.env.REACT_APP_API_URL}/resto/struk/${idPesanan}`
        );
        setOrderData(response.data);
        setLoading(false);
      } catch (err) {
        console.error("Error fetching receipt data:", err);
        setError("Gagal memuat data struk");
        setLoading(false);
      }
    };

    if (isOpen && idPesanan) {
      fetchData();

      // Ambil data pembayaran dari localStorage
      const savedPaymentData = getDataPembayaranFromStorage(idPesanan);
      setDataPembayaran(savedPaymentData);
    }
  }, [idPesanan, isOpen]);

  // Generate print content function
  const generatePrintContent = (orderData, paymentData) => {
    if (!orderData) return "";

    return `
      <html>
        <head>
          <title>Struk Pembayaran</title>
          <style>
            body {
              font-family: 'Courier New', monospace;
              padding: 20px;
              max-width: 300px;
              margin: 0 auto;
              font-size: 12px;
            }
            .logo-container {
              text-align: center;
              margin-bottom: 10px;
            }
            .logo {
              width: 50px;
              height: 50px;
              margin: 0 auto;
              display: block;
              margin-bottom: 5px;
            }
            .logo-text {
              text-align: center;
              font-size: 16px;
              font-weight: bold;
              margin-bottom: 5px;
            }
            .resto-name {
              text-align: center;
              font-size: 14px;
              font-weight: bold;
              margin-bottom: 2px;
            }
            .address {
              text-align: center;
              font-size: 11px;
              margin-bottom: 2px;
            }
            .divider {
              border-top: 1px dashed #000;
              margin: 8px 0;
            }
            .receipt-details {
              margin-bottom: 8px;
            }
            .receipt-item {
              display: flex;
              justify-content: space-between;
              margin-bottom: 2px;
            }
            .item-details {
              margin-left: 10px;
              font-size: 11px;
            }
            .total-section {
              margin-top: 5px;
            }
            .footer {
              text-align: center;
              margin-top: 15px;
              font-size: 11px;
            }
            @media print {
              @page {
                size: 80mm 297mm;
                margin: 0;
              }
            }
          </style>
        </head>
        <body>
          <div class="logo-container">
            <img src="${logoUgul}" class="logo" alt="Logo Resto" />
          </div>
          <div class="logo-text">RESTO</div>
          <div class="logo-text">The Ugul-Ugul Kepurun</div>
          <div class="address">Jl. Pasar Butuh, Baturan,</div>
          <div class="address">Kepurun, Manisrenggo</div>
          <div class="address">Klaten, Jawa Tengah</div>
          
          <div class="divider"></div>
          
          <div class="receipt-details">
            <div class="receipt-item">
              <span>No. Pesanan:</span>
              <span>${orderData.idPesanan}</span>
            </div>
            <div class="receipt-item">
              <span>Tanggal:</span>
              <span>${formatDate(
                orderData.tanggalPembayaran || orderData.tanggal
              )}</span>
            </div>
            <div class="receipt-item">
              <span>Pelanggan:</span>
              <span>${orderData.namaPelanggan}</span>
            </div>
            <div class="receipt-item">
              <span>Jenis:</span>
              <span>${orderData.jenisPesanan}</span>
            </div>
            ${
              orderData.jenisPesanan === "Dine in"
                ? `<div class="receipt-item">
                <span>Meja:</span>
                <span>${orderData.nomorMeja}</span>
              </div>`
                : ""
            }
            <div class="receipt-item">
              <span>Pelayan:</span>
              <span>${orderData.namaKasir || "Admin"}</span>
            </div>
            <div class="receipt-item">
              <span>Metode:</span>
              <span>${
                paymentData?.metodePembayaran ||
                orderData.metodePembayaran ||
                "Cash"
              }</span>
            </div>
          </div>
          
          <div class="divider"></div>
          
          <div class="items-section">
            ${orderData.detailMenu
              .map(
                (item, index) => `
              <div class="receipt-item">
                <span>${index + 1}. ${item.namaMenu}</span>
                <span>${formatRupiah(
                  item.hargaPermenu * item.jumlahItemPesan
                ).replace("Rp ", "")}</span>
              </div>
              <div class="item-details">
                (${item.jumlahItemPesan}x ${formatRupiah(
                  item.hargaPermenu
                ).replace("Rp ", "")})
              </div>
            `
              )
              .join("")}
          </div>
          
          <div class="divider"></div>
          
          <div class="total-section">
            <div class="receipt-item">
              <span><strong>Qty:</strong></span>
              <span><strong>${
                orderData.jumlahPesan || "tidak ada"
              }</strong></span>
            </div>
            <div class="receipt-item">
              <span><strong>Total:</strong></span>
              <span><strong>${formatRupiah(orderData.totalBayar).replace(
                "Rp ",
                ""
              )}</strong></span>
            </div>
            ${
              paymentData && paymentData.metodePembayaran === "Cash"
                ? `<div class="receipt-item">
                <span>Uang Diterima:</span>
                <span>${formatRupiah(paymentData.uangDimasukkan).replace(
                  "Rp ",
                  ""
                )}</span>
              </div>
              ${
                paymentData.kembalian > 0
                  ? `<div class="receipt-item">
                  <span><strong>Kembalian:</strong></span>
                  <span><strong>${formatRupiah(paymentData.kembalian).replace(
                    "Rp ",
                    ""
                  )}</strong></span>
                </div>`
                  : ""
              }`
                : `<div class="receipt-item">
                <span>Bayar:</span>
                <span>${formatRupiah(orderDetails?.uangDimasukkan || 0).replace(
                  "Rp ",
                  ""
                )}</span>
              </div>
              <div class="receipt-item">
                <span>Kembalian:</span>
                <span>${formatRupiah(orderDetails?.kembalian || 0).replace(
                  "Rp ",
                  ""
                )}</span>
              </div>`
            }
          </div>
          
          <div class="divider"></div>
          
          <div class="footer">
            <p>Terima Kasih Atas Kunjungan</p>
            <p>Anda</p>
            <p>Silahkan Datang Kembali</p>
          </div>
        </body>
      </html>
    `;
  };

  // Fungsi untuk handle print - diperbaharui dengan tab baru
  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Pop-up diblokir. Silakan izinkan pop-up untuk mencetak.");
      return;
    }

    // Generate print content dengan data pembayaran yang benar
    const printContent = generatePrintContent(orderData, dataPembayaran);

    printWindow.document.write(printContent);
    printWindow.document.close();

    printWindow.onload = () => {
      printWindow.print();
      printWindow.onafterprint = () => {
        // Hapus data pembayaran dari localStorage setelah print
        localStorage.removeItem(`pembayaran_${idPesanan}`);
        setDataPembayaran(null);

        // Callback untuk memberitahu parent component
        if (onPrintComplete) {
          onPrintComplete();
        }

        console.log(
          `Data pembayaran untuk pesanan ${idPesanan} telah dihapus dari localStorage`
        );
        printWindow.close();
      };
    };
  };

  // Fungsi untuk format rupiah - diperbaharui
  const formatRupiah = (value) => {
    return `Rp ${Number(value || 0)
      .toFixed(0)
      .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return `${date.getDate()}/${
      date.getMonth() + 1
    }/${date.getFullYear()} ${date.getHours()}:${String(
      date.getMinutes()
    ).padStart(2, "0")}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        {/* Modal Header */}
        <div className="flex justify-between items-center p-4 border-b border-gray-200 bg-blue-50">
          <h3 className="text-lg font-semibold text-gray-800">
            Struk Pembayaran
          </h3>
          <div className="flex gap-2">
            <button
              onClick={handlePrint}
              className="bg-blue-600 text-white px-3 py-1 rounded flex items-center text-sm hover:bg-blue-700"
            >
              <FaPrint className="mr-1" /> Cetak
            </button>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
            >
              <FaTimes size={20} />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 max-h-[80vh] overflow-y-auto">
          {loading ? (
            <div className="flex justify-center items-center h-60">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
            </div>
          ) : error ? (
            <div className="text-center text-red-500 p-4">{error}</div>
          ) : orderData ? (
            <div ref={printRef} className="bg-white text-sm">
              {/* Logo */}
              <div className="flex justify-center mb-2">
                <img
                  src={logoUgul}
                  alt="Logo Resto"
                  className="w-16 h-16 object-cover rounded-full mx-auto"
                />
              </div>
              <div className="text-center font-bold text-xl mb-1">RESTO </div>
              <div className="text-center font-bold text-xl mb-2">
                The Ugul-Ugul Kepurun
              </div>
              <div className="text-center text-sm mb-1">
                Jl. Pasar Butuh, Baturan, Kepurun, Manisrenggo{" "}
              </div>
              <div className="text-center text-sm mb-3">
                Klaten, Jawa Tengah
              </div>

              <div className="divider border-t-2 border-dashed border-gray-400 my-3"></div>

              <div className="mb-2 bg-gray-50 p-3 rounded">
                <div className="flex justify-between">
                  <span className="font-medium">No. Pesanan:</span>
                  <span>{orderData.idPesanan}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">Tanggal:</span>
                  <span>
                    {formatDate(
                      orderData.tanggalPembayaran || orderData.tanggal
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">Pelanggan:</span>
                  <span>
                    {orderData.namaPelanggan?.charAt(0).toUpperCase() +
                      orderData.namaPelanggan?.slice(1).toLowerCase()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">Jenis:</span>
                  <span>{orderData.jenisPesanan}</span>
                </div>
                {orderData.jenisPesanan === "Dine in" && (
                  <div className="flex justify-between">
                    <span className="font-medium">Meja:</span>
                    <span>{orderData.nomorMeja}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="font-medium">Pelayan:</span>
                  <span>
                    {orderData.namaKasir?.charAt(0).toUpperCase() +
                      orderData.namaKasir?.slice(1).toLowerCase() || "Admin"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">Metode:</span>
                  <span>
                    {dataPembayaran?.metodePembayaran ||
                      orderData.metodePembayaran ||
                      "Tidak ada"}
                  </span>
                </div>
              </div>

              <div className="divider border-t-2 border-dashed border-gray-400 my-3"></div>

              <div className="text-sm p-4">
                {orderData.detailMenu.map((item, index) => (
                  <div key={index} className="mb-1">
                    <div className="flex justify-between">
                      <span>
                        {index + 1}. {item.namaMenu}
                      </span>
                      <span className="font-semibold">
                        {formatRupiah(item.hargaPermenu * item.jumlahItemPesan)}
                      </span>
                    </div>
                    <div className="text-gray-600 text-xs ml-4">
                      ({item.jumlahItemPesan}x {formatRupiah(item.hargaPermenu)}
                      )
                    </div>
                  </div>
                ))}
              </div>

              <div className="divider border-t-2 border-dashed border-gray-400 my-3"></div>

              <div className="bg-gray-100 p-3 rounded">
                <div className="flex justify-between font-semibold">
                  <span>Qty:</span>
                  <span>{orderData.jumlahPesan || "Tidak ada"} item</span>
                </div>

                <div className="flex justify-between font-semibold">
                  <span>Total:</span>
                  <span>{formatRupiah(orderData.totalBayar)}</span>
                </div>

                {/* Section untuk menampilkan data pembayaran dari localStorage */}
                {dataPembayaran &&
                  dataPembayaran.metodePembayaran === "Cash" && (
                    <>
                      <div className="flex justify-between py-2 border-b border-dashed">
                        <span>Uang Diterima:</span>
                        <span>
                          {formatRupiah(dataPembayaran.uangDimasukkan)}
                        </span>
                      </div>
                      {dataPembayaran.kembalian > 0 && (
                        <div className="flex justify-between py-2 border-b border-dashed font-bold">
                          <span>Kembalian:</span>
                          <span>{formatRupiah(dataPembayaran.kembalian)}</span>
                        </div>
                      )}
                    </>
                  )}

                {/* Fallback untuk data dari orderDetails jika tidak ada di localStorage */}
                {!dataPembayaran && (
                  <>
                    <div className="flex justify-between">
                      <span className="font-semibold">Bayar:</span>
                      <span>
                        {formatRupiah(orderDetails?.uangDimasukkan || 0)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-semibold">Kembalian:</span>
                      <span>{formatRupiah(orderDetails?.kembalian || 0)}</span>
                    </div>
                  </>
                )}
              </div>

              <div className="divider border-t-2 border-dashed border-gray-400 my-3"></div>

              <div className="text-center text-sm mt-4 bg-gray-50 p-3 rounded">
                <p className="font-medium">Terima Kasih Atas Kunjungan Anda</p>
                <p className="mt-1">Silahkan Datang Kembali</p>
              </div>
            </div>
          ) : (
            <div className="text-center text-gray-500 p-4">Tidak ada data</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ModalStrukPembayaran;
