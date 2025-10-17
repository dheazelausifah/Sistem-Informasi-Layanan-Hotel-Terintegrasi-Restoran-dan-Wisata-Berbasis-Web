import React, { useEffect, useState } from "react";
import { Table, Tooltip, Tag, Badge, Button, Select, Input } from "antd";
import {
  MessageOutlined,
  FilterOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import axios from "axios";
import "antd/dist/reset.css";

const { Option } = Select;

const OrderListPesananResto = () => {
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [expandedRowKey, setExpandedRowKey] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [searchText, setSearchText] = useState("");

  useEffect(() => {
    setLoading(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/pesananlistresto`)
      .then((response) => {
        const dataWithKeys = (response.data.data || []).map((item, index) => {
          return {
            ...item,
            key: item.id || `order-${index}`,
          };
        });
        setOrders(dataWithKeys);
        setFilteredOrders(dataWithKeys);
        setLoading(false);
      })
      .catch((error) => {
        console.error("Error fetching orders:", error);
        setLoading(false);
      });
  }, []);

  // Apply filters and search
  const applyFiltersAndSearch = () => {
    let filtered = orders;

    // Apply filter by order type
    if (selectedFilter !== "all") {
      filtered = filtered.filter(
        (order) =>
          order.jenisPesanan.toLowerCase() === selectedFilter.toLowerCase()
      );
    }

    // Apply search by customer name
    if (searchText.trim()) {
      filtered = filtered.filter((order) =>
        order.namaPelanggan
          .toLowerCase()
          .includes(searchText.toLowerCase().trim())
      );
    }

    setFilteredOrders(filtered);
  };

  // Effect to apply filters and search when dependencies change
  useEffect(() => {
    applyFiltersAndSearch();
  }, [selectedFilter, searchText, orders]);

  // Filter function
  const handleFilterChange = (value) => {
    setSelectedFilter(value);
  };

  // Search function
  const handleSearchChange = (e) => {
    setSearchText(e.target.value);
  };

  // Clear all filters and search
  const clearAllFilters = () => {
    setSelectedFilter("all");
    setSearchText("");
  };

  // Get unique order types for filter options
  const getOrderTypes = () => {
    const types = [...new Set(orders.map((order) => order.jenisPesanan))];
    return types.sort();
  };

  const handleWhatsAppContact = (phoneNumber, customerName, record) => {
    // Format phone number (remove non-digits and add +62 if needed)
    let formattedPhone = phoneNumber.replace(/\D/g, "");
    if (formattedPhone.startsWith("0")) {
      formattedPhone = "62" + formattedPhone.substring(1);
    } else if (!formattedPhone.startsWith("62")) {
      formattedPhone = "62" + formattedPhone;
    }

    // Format tanggal kehadiran
    const attendanceDate = new Date(record.tanggalKehadiran);
    const formattedDate = attendanceDate.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    // Format menu items dengan line break yang benar
    const menuItems = record.menu
      .map(
        (item, index) =>
          `${index + 1}. ${item.namaMenu} - ${item.jumlahItemPesan} porsi`
      )
      .join("\n");

    // Format total bayar
    const totalBayar = record.totalBayar.toLocaleString("id-ID");
    const formattedUangMuka = (record.uangMuka || 0).toLocaleString("id-ID");
    const formattedSisa = (record.sisaBayar || 0).toLocaleString("id-ID");

    // Metode pembayaran dan tanggal pembayaran
    const metodePembayaran = record.metodePembayaran || "Belum ditentukan";

    // Build payment info dengan benar
    let paymentInfo = `• Total Pembayaran: *Rp ${totalBayar}*\n• Uang Muka (DP): *Rp ${formattedUangMuka}*\n• Sisa Pembayaran: *Rp ${formattedSisa}*`;

    if (record.tanggalPembayaran) {
      paymentInfo += `\n• Tanggal Pembayaran: ${record.tanggalPembayaran}`;
    }
    paymentInfo += `\n• Metode Pembayaran: ${metodePembayaran}`;

    // Catatan pesanan
    const catatanSection = record.catatanPesanan
      ? `\n\n🗒️ *Catatan Pesanan:*\n${record.catatanPesanan}`
      : "";

    // Build complete message dengan template literal yang bersih
    const message = `*Halo, ${customerName}!* 👋

Kami ingin mengingatkan kembali mengenai pesanan *prasmanan* Anda.

📝 *Detail Menu Pesanan:*
${menuItems}${catatanSection}

💰 *Detail Pembayaran:*
${paymentInfo}

📅 *Jadwal Kehadiran:* ${formattedDate}

Kami tunggu kehadirannya. Terima kasih atas kepercayaan Anda menggunakan layanan kami.

*SALAM RESTORAN UGUL-UGUL* 🙏`;

    // Encode ONLY the final message
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${formattedPhone}?text=${encodedMessage}`;
    window.open(whatsappUrl, "_blank");
  };

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case "belum mendekati hari h":
        return "default";
      case "sudah mendekati hari h":
        return "warning";
      case "acara sudah selesai":
        return "error";
      case "acara hari h":
        return "processing";
      default:
        return "default";
    }
  };

  const getPaymentStatus = (status) => {
    if (!status) return { color: "default", text: "Tidak Diketahui" };

    switch (status.toLowerCase()) {
      case "selesai":
        return { color: "green", text: "Lunas" };
      case "menunggu":
        return { color: "orange", text: "Belum Lunas" };
      case "dibatalkan":
        return { color: "red", text: "Gagal" };
      case "menunggu pembayaran":
        return { color: "blue", text: "Menunggu Pembayaran" };
      default:
        return { color: "black", text: status };
    }
  };

  const getOrderStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case "menunggu konfirmasi":
        return "orange";
      case "dijadwalkan":
        return "blue";
      case "menunggu":
        return "yellow";
      case "sedang dibuat":
        return "processing";
      case "komplit":
        return "green";
      case "diantar":
        return "cyan";
      default:
        return "default";
    }
  };

  // Logic for determining attendance status
  const getAttendanceStatus = (attendanceDate, orderType) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const attendance = new Date(attendanceDate);
    attendance.setHours(0, 0, 0, 0);

    const timeDiff = attendance - today;
    const daysDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

    // For prasmanan and dine in orders
    if (
      orderType.toLowerCase() === "Prasmanan" ||
      orderType.toLowerCase() === "dine in"
    ) {
      if (daysDiff < 0) {
        return "Acara Sudah Selesai";
      } else if (daysDiff === 0) {
        return "Acara Hari H";
      } else if (daysDiff >= 1 && daysDiff <= 3) {
        return "Sudah Mendekati Hari H";
      } else {
        return "Belum Mendekati Hari H";
      }
    }

    // For take away orders
    if (
      orderType.toLowerCase().includes("take away") ||
      orderType.toLowerCase().includes("room service")
    ) {
      if (daysDiff < 0) {
        return "Acara Sudah Selesai";
      } else if (daysDiff === 0) {
        return "Acara Hari H";
      } else if (daysDiff === 1) {
        return "Sudah Mendekati Hari H";
      } else {
        return "Belum Mendekati Hari H";
      }
    }

    // For other order types
    if (daysDiff < 0) {
      return "Acara Sudah Selesai";
    } else if (daysDiff === 0) {
      return "Acara Hari H";
    } else if (daysDiff >= 1 && daysDiff <= 2) {
      return "Sudah Mendekati Hari H";
    } else {
      return "Belum Mendekati Hari H";
    }
  };

  const columns = [
    {
      title: "Tanggal Kehadiran",
      dataIndex: "tanggalKehadiran",
      key: "tanggalKehadiran",
      width: 130,
      ellipsis: {
        showTitle: false,
      },
      render: (text) => {
        const date = new Date(text);
        const formattedDate = date.toLocaleDateString("id-ID", {
          day: "numeric",
          month: "short",
          year: "numeric",
        });
        return (
          <Tooltip placement="topLeft" title={formattedDate}>
            <span className="font-medium">{formattedDate}</span>
          </Tooltip>
        );
      },
    },
    {
      title: "Nama Pelanggan",
      dataIndex: "namaPelanggan",
      key: "namaPelanggan",
      width: 150,
      ellipsis: {
        showTitle: false,
      },
      render: (text) => (
        <Tooltip placement="topLeft" title={text}>
          <span className="text-blue-600 hover:text-blue-800 font-medium">
            {text}
          </span>
        </Tooltip>
      ),
    },
    {
      title: "Jenis Pesanan",
      dataIndex: "jenisPesanan",
      key: "jenisPesanan",
      width: 140,
      align: "center",
      render: (text) => {
        let color = "blue";
        if (text.toLowerCase() === "Prasmanan") color = "purple";
        else if (text.toLowerCase() === "dine in") color = "green";
        else if (text.toLowerCase().includes("take away")) color = "orange";
        else if (text.toLowerCase().includes("room service")) color = "cyan";

        return (
          <Tag color={color} className="px-3 py-1">
            {text}
          </Tag>
        );
      },
    },
    {
      title: "Total Bayar",
      dataIndex: "totalBayar",
      key: "totalBayar",
      width: 130,
      align: "right",
      render: (total) => (
        <span className="font-semibold text-emerald-600">
          Rp {total.toLocaleString("id-ID")}
        </span>
      ),
    },
    {
      title: "Status Kehadiran",
      dataIndex: "statusKehadiran",
      key: "statusKehadiran",
      width: 180,
      render: (status, record) => {
        // Use the fixed logic
        const statusText = getAttendanceStatus(
          record.tanggalKehadiran,
          record.jenisPesanan
        );

        return (
          <Tooltip placement="topLeft" title={statusText}>
            <Badge status={getStatusColor(statusText)} text={statusText} />
          </Tooltip>
        );
      },
    },
    {
      title: "WhatsApp",
      key: "whatsapp",
      width: 100,
      align: "center",
      render: (_, record) => {
        if (record.jenisPesanan === "Prasmanan" && record.nomorTelepon) {
          return (
            <Button
              type="primary"
              size="small"
              icon={<MessageOutlined />}
              style={{ backgroundColor: "#25D366", borderColor: "#25D366" }}
              onClick={() =>
                handleWhatsAppContact(
                  record.nomorTelepon,
                  record.namaPelanggan,
                  record
                )
              }
              className="hover:bg-green-600 hover:border-green-600"
            >
              WA
            </Button>
          );
        }
        return null;
      },
    },
  ];

  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-100 overflow-hidden">
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-800">
            Order List Pesanan Restoran
          </h2>
          <div className="text-sm text-gray-500">
            {!loading &&
              `Total ${filteredOrders.length} dari ${orders.length} Pesanan`}
          </div>
        </div>

        {/* Filter and Search Section */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          {/* Filter Section */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <FilterOutlined className="text-gray-500" />
              <span className="text-sm font-medium text-gray-600">
                Filter Jenis Pesanan:
              </span>
            </div>
            <Select
              value={selectedFilter}
              onChange={handleFilterChange}
              style={{ width: 200 }}
              placeholder="Pilih jenis pesanan"
              allowClear={false}
            >
              <Option value="all">
                <Tag color="default" size="small">
                  Semua
                </Tag>
              </Option>
              {getOrderTypes().map((type) => {
                let color = "blue";
                if (type.toLowerCase() === "prasmanan") color = "purple";
                else if (type.toLowerCase() === "dine in") color = "green";
                else if (type.toLowerCase().includes("take away"))
                  color = "orange";
                else if (type.toLowerCase().includes("room service"))
                  color = "cyan";

                return (
                  <Option key={type} value={type}>
                    <Tag color={color} size="small">
                      {type}
                    </Tag>
                  </Option>
                );
              })}
            </Select>

            {(selectedFilter !== "all" || searchText.trim()) && (
              <Button
                size="small"
                onClick={clearAllFilters}
                className="text-gray-500 hover:text-gray-700"
              >
                Reset Semua Filter
              </Button>
            )}
          </div>

          {/* Search Bar */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <SearchOutlined className="text-gray-500" />
              <span className="text-sm font-medium text-gray-600">
                Cari Nama:
              </span>
            </div>
            <Input
              placeholder="Masukkan nama pelanggan..."
              value={searchText}
              onChange={handleSearchChange}
              style={{ width: 250 }}
              allowClear
              className="rounded-md"
            />
          </div>
        </div>
      </div>

      <div className="p-0">
        <Table
          loading={loading}
          columns={columns}
          dataSource={filteredOrders}
          rowKey={(record) => record.key || record.id}
          pagination={{
            pageSize: 5,
            showSizeChanger: true,
            pageSizeOptions: ["5", "10", "20"],
            showTotal: (total, range) =>
              `${range[0]}-${range[1]} dari ${total} pesanan`,
            className: "p-4",
          }}
          size="middle"
          rowClassName={(record, index) =>
            index % 2 === 0
              ? "bg-white hover:bg-blue-50"
              : "bg-gray-50 hover:bg-blue-50"
          }
          className="ant-table-striped"
          scroll={{ x: "max-content" }}
          expandable={{
            expandedRowRender: (record) => (
              <div className="bg-blue-50 p-4 rounded-lg m-4 border border-blue-100">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="mb-3">
                      <span className="text-gray-600 font-medium">
                        Tanggal Pesan:
                      </span>
                      <div className="text-gray-800 mt-1">
                        {new Date(record.tanggalPesanResto).toLocaleDateString(
                          "id-ID",
                          {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          }
                        )}
                      </div>
                    </div>
                    {record.nomorTelepon &&
                      record.jenisPesanan === "Prasmanan" && (
                        <div className="mb-3">
                          <span className="text-gray-600 font-medium">
                            Nomor Telepon:
                          </span>
                          <div className="text-gray-800 mt-1">
                            {record.nomorTelepon}
                          </div>
                        </div>
                      )}
                    <div className="mb-3">
                      <span className="text-gray-600 font-medium">
                        Status Pesanan:
                      </span>
                      <div className="mt-1">
                        <Tag
                          color={getOrderStatusColor(record.statusPesananResto)}
                          className="font-semibold"
                        >
                          {record.statusPesananResto}
                        </Tag>
                      </div>
                    </div>
                    <div className="mb-3">
                      <span className="text-gray-600 font-medium">
                        Status Pembayaran:
                      </span>
                      <div className="mt-1">
                        <Tag
                          color={
                            getPaymentStatus(record.statusPembayaran).color
                          }
                          className={
                            record.statusPembayaran?.toLowerCase() ===
                            "menunggu pembayaran"
                              ? "animate-pulse font-semibold"
                              : "font-semibold"
                          }
                        >
                          {getPaymentStatus(record.statusPembayaran).text}
                        </Tag>
                      </div>
                    </div>
                    {/* Payment Details */}
                    <div className="mb-3">
                      <span className="text-gray-600 font-medium">
                        Detail Pembayaran:
                      </span>
                      <div className="mt-1 space-y-1">
                        <div className="text-sm">
                          <span className="text-gray-600">
                            Uang Muka (DP):{" "}
                          </span>
                          <span className="font-semibold text-green-600">
                            Rp {(record.uangMuka || 0).toLocaleString("id-ID")}
                          </span>
                        </div>
                        <div className="text-sm">
                          <span className="text-gray-600">
                            Sisa Pembayaran:{" "}
                          </span>
                          <span className="font-semibold text-red-600">
                            Rp {(record.sisaBayar || 0).toLocaleString("id-ID")}
                          </span>
                        </div>
                        {record.tanggalPembayaran && (
                          <div className="text-sm">
                            <span className="text-gray-600">
                              Tanggal Pembayaran:{" "}
                            </span>
                            <span className="font-semibold text-blue-600">
                              {record.tanggalPembayaran}
                            </span>
                          </div>
                        )}
                        <div className="text-sm">
                          <span className="text-gray-600">
                            Metode Pembayaran:{" "}
                          </span>
                          <span className="font-semibold text-purple-600">
                            {record.metodePembayaran || "Belum ditentukan"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-600 font-medium">
                      Detail Menu Pesanan:
                    </span>
                    <div className="mt-2">
                      {record.menu &&
                        record.menu.map((item, index) => (
                          <div
                            key={`menu-${record.key || record.id}-${index}`}
                            className="flex items-center justify-between p-2 my-1 border-b border-blue-100 last:border-0"
                          >
                            <span className="text-gray-800 font-medium">
                              {item.namaMenu}
                            </span>
                            <Tag color="blue" className="ml-2">
                              {item.jumlahItemPesan} item
                            </Tag>
                          </div>
                        ))}
                    </div>
                    {record.catatanPesanan && (
                      <div className="mt-4">
                        <span className="text-gray-600 font-medium">
                          Catatan Pesanan:
                        </span>
                        <div className="mt-1 p-2 bg-yellow-50 border border-yellow-200 rounded text-sm">
                          {record.catatanPesanan}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ),
            rowExpandable: (record) => record.menu && record.menu.length > 0,
            expandedRowKeys: expandedRowKey ? [expandedRowKey] : [],
            onExpand: (expanded, record) => {
              setExpandedRowKey(expanded ? record.key || record.id : null);
            },
            expandIcon: ({ expanded, onExpand, record }) =>
              expanded ? (
                <button
                  onClick={(e) => onExpand(record, e)}
                  className="text-blue-500 hover:text-blue-700 focus:outline-none"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M5 10a1 1 0 011-1h8a1 1 0 110 2H6a1 1 0 01-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              ) : (
                <button
                  onClick={(e) => onExpand(record, e)}
                  className="text-blue-500 hover:text-blue-700 focus:outline-none"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              ),
          }}
        />
      </div>
    </div>
  );
};

export default OrderListPesananResto;
