import React, { useState } from "react";

const PilihMejaModal = ({ table, mejaTerpakai = [], onClose, onSelect }) => {
  const [selectedTable, setSelectedTable] = useState(null);

  const toggleTable = (table) => {
    if (selectedTable && selectedTable.idMeja === table.idMeja) {
      setSelectedTable(null);
    } else {
      setSelectedTable(table);
    }
  };

  const handleSubmit = () => {
    if (!selectedTable) {
      alert("Pilih satu meja!");
      return;
    }
    onSelect(selectedTable);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg w-full max-w-md mx-4">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold">Pilih Meja</h2>
        </div>
        <div className="p-4 max-h-96 overflow-y-auto">
          <div className="grid grid-cols-3 gap-2">
            {table
              .filter((table) => table.statusMeja !== "Nonaktif")
              .map((table) => {
                const isTerpakai = mejaTerpakai.includes(table.idMeja);
                return (
                  <button
                    key={table.idMeja}
                    className={`p-3 rounded-lg border transition-colors ${
                      selectedTable?.idMeja === table.idMeja
                        ? "bg-blue-100 border-blue-500"
                        : table.statusMeja === "tersedia" && !isTerpakai
                        ? "bg-gray-50 border-gray-200 hover:bg-gray-200"
                        : "bg-red-50 border-red-200 text-red-500 cursor-not-allowed"
                    }`}
                    onClick={() =>
                      table.statusMeja === "tersedia" &&
                      !isTerpakai &&
                      toggleTable(table)
                    }
                    disabled={table.statusMeja !== "tersedia" || isTerpakai}
                  >
                    <p className="font-medium text-center">
                      {table.nomorMeja}
                    </p>
                    <p className="text-xs text-center mt-1">
                      {isTerpakai ? "terpakai" : table.statusMeja}
                    </p>
                  </button>
                );
              })}
          </div>

          {table.filter((table) => table.statusMeja !== "nonaktif").length ===
            0 && (
            <div className="text-center py-4 text-gray-500">
              Tidak ada meja tersedia
            </div>
          )}
        </div>
        <div className="p-4 border-t border-gray-200 flex space-x-3">
          <button
            className="flex-1 p-2 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors"
            onClick={onClose}
          >
            Batal
          </button>
          <button
            className="flex-1 p-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition-colors"
            onClick={handleSubmit}
          >
            Pilih {selectedTable ? "(1)" : ""}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PilihMejaModal;
