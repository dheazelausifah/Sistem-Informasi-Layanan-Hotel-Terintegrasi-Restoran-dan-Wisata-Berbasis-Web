import { useEffect, useState } from "react";
import axios from "axios";
import moment from "moment";
import "moment/locale/id";

const KalenderPengingatResto = () => {
  const [tanggalDipilih, setTanggalDipilih] = useState(moment());
  const [pesananPerHari, setPesananPerHari] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchPesanan = async () => {
      setLoading(true);
      const tahun = tanggalDipilih.format("YYYY");
      const bulan = tanggalDipilih.format("MM");

      try {
        const response = await axios.get(
          `${process.env.REACT_APP_API_URL}/kalender/pesanan/${tahun}/${bulan}`
        );
        setPesananPerHari(response.data.pesanan_per_hari || {});
      } catch (error) {
        console.error("Gagal mengambil data pesanan:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPesanan();
  }, [tanggalDipilih]);

  // Fungsi untuk mengecek apakah besok ada jadwal kehadiran
  const cekJadwalBesok = (tanggalSekarang) => {
    const besok = moment(tanggalSekarang).add(1, "day");
    const hariBesok = besok.date();
    return pesananPerHari[hariBesok] !== undefined;
  };

  // Fungsi untuk mendapatkan detail jadwal besok
  const getJadwalBesok = (tanggalSekarang) => {
    const besok = moment(tanggalSekarang).add(1, "day");
    const hariBesok = besok.date();
    return {
      tanggal: besok.format("DD MMMM YYYY"),
      pesanan: pesananPerHari[hariBesok] || [],
    };
  };

  const generateCalendar = () => {
    const startOfMonth = tanggalDipilih.clone().startOf("month");
    const endOfMonth = tanggalDipilih.clone().endOf("month");
    const startDay = startOfMonth.day();
    const daysInMonth = endOfMonth.date();

    let days = [];
    for (let i = 0; i < startDay; i++) {
      days.push(<div key={`empty-${i}`} className="h-8"></div>);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const currentDate = moment(tanggalDipilih).date(day);
      const hasPesanan = pesananPerHari[day] !== undefined;
      const hasJadwalBesok = cekJadwalBesok(currentDate);
      const isToday = moment().isSame(currentDate, "day");
      const isSelected = tanggalDipilih.date() === day;

      days.push(
        <div
          key={day}
          className={`h-8 w-full flex items-center justify-center cursor-pointer rounded text-xs relative transition-colors
            ${
              hasPesanan
                ? " bg-orange-400 text-white hover:bg-orange-500 font-medium"
                : hasJadwalBesok
                ? "bg-yellow-200 text-yellow-800 hover:bg-yellow-300 border border-yellow-400 font-medium"
                : isToday
                ? "border-2 border-green-500 hover:bg-gray-100 font-semibold text-green-600"
                : isSelected
                ? "bg-gray-200 hover:bg-gray-300 font-medium"
                : "hover:bg-gray-100"
            }`}
          onClick={() => setTanggalDipilih(moment(tanggalDipilih).date(day))}
        >
          {day}
          {hasJadwalBesok && !hasPesanan && (
            <div className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-red-500 rounded-full"></div>
          )}
        </div>
      );
    }

    return days;
  };

  // Render konten untuk tanggal yang dipilih
  const renderSelectedDateContent = () => {
    const selectedDay = tanggalDipilih.date();
    const currentDate = moment(tanggalDipilih);
    const hasPesananHariIni = pesananPerHari[selectedDay] !== undefined;
    const hasJadwalBesok = cekJadwalBesok(currentDate);
    const jadwalBesok = getJadwalBesok(currentDate);

    if (loading) {
      return <p className="text-center w-full text-gray-500">Memuat data...</p>;
    }

    return (
      <div className="w-full space-y-3">
        {/* Pesanan Hari Ini */}
        {hasPesananHariIni && (
          <div>
            <h3 className="text-sm font-semibold mb-2 text-orange-600 flex items-center">
              <span className="mr-2">📅</span>
              Pesanan pada {tanggalDipilih.format("DD MMMM YYYY")}:
            </h3>
            {/* Scrollable list untuk pesanan hari ini */}
            <div className="max-h-20 overflow-y-auto pr-2">
              <ul className="list-disc pl-4 space-y-1">
                {pesananPerHari[selectedDay].map((item, index) => (
                  <li key={index} className="text-xs text-gray-700">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Peringatan H-1 */}
        {hasJadwalBesok && (
          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-2 rounded">
            <div className="flex items-center mb-1">
              <span className="text-yellow-600 mr-2">⚠️</span>
              <h3 className="text-sm font-semibold text-yellow-800">
                Pengingat H-1
              </h3>
            </div>
            <p className="text-xs text-yellow-700 mb-2">
              Besok ({jadwalBesok.tanggal}) ada jadwal kehadiran:
            </p>
            {/* Scrollable list untuk peringatan H-1 */}
            <div className="max-h-20 overflow-y-auto pr-2">
              <ul className="list-disc pl-4 space-y-1">
                {jadwalBesok.pesanan.map((item, index) => (
                  <li key={index} className="text-xs text-yellow-700">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Tidak ada pesanan dan tidak ada jadwal besok */}
        {!hasPesananHariIni && !hasJadwalBesok && (
          <p className="text-gray-500 w-full text-center text-sm">
            Tidak ada pesanan atau jadwal mendatang
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="bg-white shadow-md rounded-lg p-4 flex-1">
      <h2 className="text-lg font-semibold mb-4">Kalender Pengingat</h2>

      {/* Header Kalender */}
      <div className="flex justify-between items-center mb-3">
        <button
          className="px-3 py-1 border rounded hover:bg-gray-100 transition-colors text-sm"
          onClick={() =>
            setTanggalDipilih(tanggalDipilih.clone().subtract(1, "month"))
          }
        >
          ‹
        </button>
        <h3 className="text-base font-semibold">
          {tanggalDipilih.format("MMMM YYYY")}
        </h3>
        <button
          className="px-3 py-1 border rounded hover:bg-gray-100 transition-colors text-sm"
          onClick={() =>
            setTanggalDipilih(tanggalDipilih.clone().add(1, "month"))
          }
        >
          ›
        </button>
      </div>

      {/* Header Hari */}
      <div className="grid grid-cols-7 text-center text-xs font-semibold mb-2 text-gray-600">
        <div className="py-1">Min</div>
        <div className="py-1">Sen</div>
        <div className="py-1">Sel</div>
        <div className="py-1">Rab</div>
        <div className="py-1">Kam</div>
        <div className="py-1">Jum</div>
        <div className="py-1">Sab</div>
      </div>

      {/* Grid Kalender */}
      <div className="grid grid-cols-7 gap-1 mb-4">{generateCalendar()}</div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-xs mb-3">
        <div className="flex items-center">
          <div className="w-3 h-3 bg-orange-400 rounded mr-1"></div>
          <span>Ada Pesanan</span>
        </div>
        <div className="flex items-center">
          <div className="w-3 h-3 bg-yellow-200 border border-yellow-400 rounded mr-1"></div>
          <span>Pengingat H-1</span>
        </div>
        <div className="flex items-center">
          <div className="w-3 h-3 border-2 border-green-500 rounded mr-1"></div>
          <span>Hari Ini</span>
        </div>
      </div>

      {/* Card Pesanan dengan Peringatan H-1 */}
      <div className="mt-3 p-3 border rounded-lg bg-gray-50 min-h-[120px]">
        {renderSelectedDateContent()}
      </div>
    </div>
  );
};

export default KalenderPengingatResto;
