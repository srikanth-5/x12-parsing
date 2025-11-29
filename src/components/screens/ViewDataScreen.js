import React, { useState, useEffect } from "react";
import { fetchTableData, fetchAvailableTables } from "../../utils/api";

const ViewDataScreen = () => {
  const [tables, setTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState(null);
  const [tableData, setTableData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(50);

  useEffect(() => {
    loadTables();
  }, []);

  useEffect(() => {
    if (selectedTable) {
      loadTableData(selectedTable);
    }
  }, [selectedTable]);

  const loadTables = async () => {
    try {
      const tableList = await fetchAvailableTables();
      setTables(tableList);
      if (tableList.length > 0 && !selectedTable) {
        setSelectedTable(tableList[0]);
      }
    } catch (err) {
      setError("Failed to load tables");
      // Fallback to default tables
      const defaultTables = [
        "claim_services",
        "claims",
        "edi_parse_log",
        "edi_parse_summary",
        "edi_raw_storage",
        "inbound_file_log",
        "member",
        "payment_claims",
        "payments",
        "providers",
        "trading_partner",
      ];
      setTables(defaultTables);
      if (defaultTables.length > 0 && !selectedTable) {
        setSelectedTable(defaultTables[0]);
      }
    }
  };

  const loadTableData = async (tableName) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchTableData(tableName);
      setTableData(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(`Failed to load data from ${tableName}`);
      setTableData([]);
    } finally {
      setLoading(false);
    }
  };

  const formatValue = (value) => {
    if (value === null || value === undefined) {
      return <span className="text-slate-400">null</span>;
    }
    if (typeof value === "object") {
      return (
        <span className="font-mono text-xs">
          {JSON.stringify(value).slice(0, 100)}
        </span>
      );
    }
    return String(value);
  };

  const filteredData = tableData.filter((row) => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    return Object.values(row).some((value) =>
      String(value).toLowerCase().includes(searchLower)
    );
  });

  const paginatedData = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

  const getTableColumns = () => {
    if (tableData.length === 0) return [];
    return Object.keys(tableData[0]);
  };

  return (
    <div className="card-compact bg-white rounded-lg border border-slate-200 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-bold text-slate-900">View Data</h2>
        <div className="flex items-center space-x-2">
          <select
            value={selectedTable || ""}
            onChange={(e) => setSelectedTable(e.target.value)}
            className="text-xs border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Select Table</option>
            {tables.map((table) => (
              <option key={table} value={table}>
                {table}
              </option>
            ))}
          </select>
          <button
            onClick={() => selectedTable && loadTableData(selectedTable)}
            className="btn-compact bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
            disabled={loading || !selectedTable}
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
          <div className="text-xs text-red-700">{error}</div>
        </div>
      )}

      {selectedTable && (
        <>
          <div className="flex items-center space-x-2 mb-3">
            <input
              type="text"
              placeholder="Search data..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <span className="text-xs text-slate-600">
              {filteredData.length} records
            </span>
          </div>

          {loading ? (
            <div className="text-center py-12 text-slate-500">
              <div className="text-sm">Loading data...</div>
            </div>
          ) : paginatedData.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <div className="text-4xl mb-2">📊</div>
              <div className="text-sm">No data found</div>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto scrollbar-thin mb-3">
                <table className="table-compact w-full">
                  <thead className="bg-slate-50 border-y border-slate-200">
                    <tr className="text-left">
                      {getTableColumns().map((column) => (
                        <th
                          key={column}
                          className="font-semibold text-slate-700 px-2 py-2 text-xs"
                        >
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedData.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        {getTableColumns().map((column) => (
                          <td
                            key={column}
                            className="text-slate-600 px-2 py-2 text-xs"
                          >
                            {formatValue(row[column])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                  <div className="text-xs text-slate-600">
                    Page {currentPage} of {totalPages}
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="btn-compact bg-slate-600 text-white rounded-md hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() =>
                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                      }
                      disabled={currentPage === totalPages}
                      className="btn-compact bg-slate-600 text-white rounded-md hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}

      {!selectedTable && (
        <div className="text-center py-12 text-slate-500">
          <div className="text-4xl mb-2">📊</div>
          <div className="text-sm">Select a table to view data</div>
        </div>
      )}
    </div>
  );
};

export default ViewDataScreen;

