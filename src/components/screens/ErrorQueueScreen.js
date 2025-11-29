import React, { useState, useEffect } from "react";
import { fetchErrorQueue, fetchFiles } from "../../utils/api";
import { useApp } from "../../context/AppContext";

const ErrorQueueScreen = ({ files, showFileDetails, formatTimeAgo, userPermissions, tradingPartners = [] }) => {
  const { selectedPartner } = useApp();
  const [errorFiles, setErrorFiles] = useState([]);
  const [errorStats, setErrorStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const loadErrors = async () => {
    setLoading(true);
    try {
      const filters = {};
      if (statusFilter !== "all") {
        filters.status = statusFilter;
      }
      
      // First try API
      let errorList = [];
      try {
        const apiErrors = await fetchErrorQueue(filters);
        errorList = Array.isArray(apiErrors) ? apiErrors : [];
      } catch (apiError) {
        console.error("API error fetch failed, trying file-based:", apiError);
      }
      
      // If API returns empty or fails, fetch error files from all partners
      if (errorList.length === 0 && tradingPartners && tradingPartners.length > 0) {
        try {
          const errorFilesPromises = tradingPartners.slice(0, 10).map(async (partner) => {
            const partnerName = partner.tradingPartnerName || partner.trading_partner_name || partner.name;
            if (partnerName) {
              try {
                const errorFiles = await fetchFiles(partnerName, "error");
                return Array.isArray(errorFiles) 
                  ? errorFiles.map(f => ({
                      ...f,
                      partner: partnerName,
                      errorType: "Processing Error",
                      errorMessage: f.errorMessage || "File processing failed",
                      timestamp: f.received || f.receivedDate || f.receivedAt || f.createdAt || Date.now(),
                      status: "pending",
                      resolved: false,
                    }))
                  : [];
              } catch {
                return [];
              }
            }
            return [];
          });
          
          const allErrorFiles = await Promise.all(errorFilesPromises);
          errorList = allErrorFiles.flat();
        } catch (fileError) {
          console.error("Failed to fetch error files:", fileError);
        }
      }
      
      // Final fallback to files prop
      if (errorList.length === 0) {
        const localFiles = Array.isArray(files) ? files : [];
        const fallbackErrors = localFiles.filter((f) => f.status === "failed" || f.status === "error");
        errorList = fallbackErrors.map(f => ({
          id: f.id,
          fileName: f.name || f.fileName,
          partner: f.partner || selectedPartner || "",
          errorType: "Parsing Error",
          errorMessage: f.errorMessage || "Failed to parse EDI file",
          timestamp: f.received || f.receivedDate || f.receivedAt || Date.now(),
          status: "pending",
          resolved: false,
        }));
      }
      
      // Maintain state during refresh - only update if we have data or it's first load
      setErrorFiles((prev) => {
        if (errorList.length === 0 && prev.length > 0) {
          return prev; // Keep previous data during refresh
        }
        return errorList;
      });
      
      // Calculate stats from errors
      const totalToday = errorList.filter((e) => {
        try {
          const errorDate = new Date(e.timestamp || e.received || e.createdAt || Date.now());
          return errorDate.toDateString() === new Date().toDateString();
        } catch {
          return false;
        }
      }).length;
      
      const pending = errorList.filter((e) => e.status === "pending" || !e.resolved).length;
      const autoResolved = errorList.filter((e) => e.autoResolved).length;
      const manuallyFixed = errorList.filter((e) => e.status === "fixed" && !e.autoResolved).length;
      
      // Maintain stats during refresh
      setErrorStats((prev) => {
        if (errorList.length === 0 && prev && prev.totalToday > 0) {
          return prev; // Keep previous stats during refresh
        }
        return {
          totalToday,
          pending,
          autoResolved,
          manuallyFixed,
        };
      });
    } catch (error) {
      console.error("Failed to load errors:", error);
      // Don't clear existing state on error - keep last known state
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadErrors();
    // Refresh every 15 seconds for real-time sync
    const interval = setInterval(loadErrors, 15000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, tradingPartners]);

  const filteredErrors = errorFiles.filter((error) => {
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      return (
        (error.fileName || error.name || "").toLowerCase().includes(searchLower) ||
        (error.partner || "").toLowerCase().includes(searchLower) ||
        (error.errorType || "").toLowerCase().includes(searchLower) ||
        (error.errorMessage || "").toLowerCase().includes(searchLower)
      );
    }
    return true;
  });

  return (
    <>
      <div className="grid grid-cols-4 gap-3 mb-4">
        <div className="stat-compact bg-white rounded-lg border border-red-200">
          <div className="text-xs text-slate-600 mb-1">Total Errors Today</div>
          <div className="text-2xl font-bold text-red-600">
            {errorStats?.totalToday ?? filteredErrors.length}
          </div>
          <div className="text-xs text-red-600">↑ 23 from yesterday</div>
        </div>
        <div className="stat-compact bg-white rounded-lg border border-amber-200">
          <div className="text-xs text-slate-600 mb-1">Pending Review</div>
          <div className="text-2xl font-bold text-amber-600">
            {errorStats?.pending ?? filteredErrors.filter(e => e.status === "pending" || !e.resolved).length}
          </div>
          <div className="text-xs text-slate-600">Requires attention</div>
        </div>
        <div className="stat-compact bg-white rounded-lg border border-green-200">
          <div className="text-xs text-slate-600 mb-1">Auto-Resolved</div>
          <div className="text-2xl font-bold text-green-600">
            {errorStats?.autoResolved ?? filteredErrors.filter(e => e.autoResolved).length}
          </div>
          <div className="text-xs text-green-600">
            {errorStats?.totalToday ? `${Math.round((errorStats.autoResolved / errorStats.totalToday) * 100)}% resolution` : "0% resolution"}
          </div>
        </div>
        <div className="stat-compact bg-white rounded-lg border border-slate-200">
          <div className="text-xs text-slate-600 mb-1">Manually Fixed</div>
          <div className="text-2xl font-bold text-slate-900">
            {errorStats?.manuallyFixed ?? filteredErrors.filter(e => e.status === "fixed" && !e.autoResolved).length}
          </div>
          <div className="text-xs text-slate-600">Awaiting reprocess</div>
        </div>
      </div>

      <div className="card-compact bg-white rounded-lg border border-slate-200">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-slate-900">Error Queue</h2>
          <div className="flex space-x-2">
            <button
              onClick={loadErrors}
              disabled={loading}
              className="btn-compact bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
            <button className="btn-compact bg-slate-600 text-white rounded-md hover:bg-slate-700">
              Export
            </button>
            {userPermissions?.reprocessFiles && (
              <button className="btn-compact bg-green-600 text-white rounded-md hover:bg-green-700">
                Bulk Reprocess
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center space-x-2 mb-3">
          <input
            type="text"
            placeholder="Search errors..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="resolved">Resolved</option>
            <option value="fixed">Fixed</option>
          </select>
        </div>

        <div className="overflow-x-auto scrollbar-thin">
          <table className="table-compact w-full">
            <thead className="bg-slate-50 border-y border-slate-200">
              <tr className="text-left">
                <th className="font-semibold text-slate-700">File Name</th>
                <th className="font-semibold text-slate-700">Partner</th>
                <th className="font-semibold text-slate-700">Error Type</th>
                <th className="font-semibold text-slate-700">Error Message</th>
                <th className="font-semibold text-slate-700">Time</th>
                <th className="font-semibold text-slate-700">Status & Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center py-12 text-slate-500">
                    <div className="text-sm">Loading errors...</div>
                  </td>
                </tr>
              ) : filteredErrors.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-12 text-slate-500">
                    <div className="text-4xl mb-2">✅</div>
                    <div className="text-sm">No errors found</div>
                  </td>
                </tr>
              ) : (
                filteredErrors.map((error) => {
                  const errorFile = {
                    id: error.id || error.fileId,
                    name: error.fileName || error.name,
                    fileName: error.fileName || error.name,
                    partner: error.partner,
                    received: error.timestamp || error.receivedDate || error.createdAt,
                    status: error.status || "failed",
                    errorMessage: error.errorMessage || error.error || "Failed to process EDI file",
                    errorType: error.errorType || "Processing Error",
                    errorDetails: error.errorDetails,
                    size: error.size || error.fileSize,
                    type: error.transactionType || error.type,
                    records: error.records || error.recordCount || 0,
                  };
                  
                  return (
                    <tr key={error.id || error.fileId} className="hover:bg-slate-50">
                      <td className="font-mono text-xs text-slate-900">
                        {error.fileName || error.name || "Unknown"}
                      </td>
                      <td className="text-slate-600">{error.partner || "Unknown"}</td>
                      <td>
                        <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded text-xs font-medium">
                          {error.errorType || "Parsing Error"}
                        </span>
                      </td>
                      <td className="text-slate-700 max-w-md truncate" title={error.errorMessage || "Failed to parse EDI file"}>
                        {error.errorMessage || "Failed to parse EDI file"}
                      </td>
                      <td className="text-slate-600">
                        {error.timestamp || error.receivedDate || error.createdAt
                          ? formatTimeAgo(new Date(error.timestamp || error.receivedDate || error.createdAt).getTime())
                          : "N/A"}
                      </td>
                      <td>
                        <div className="flex items-center space-x-1">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                              error.status === "pending" || !error.resolved
                                ? "bg-amber-100 text-amber-700"
                                : error.status === "fixed"
                                ? "bg-green-100 text-green-700"
                                : "bg-blue-100 text-blue-700"
                            }`}
                          >
                            {error.status === "pending" || !error.resolved
                              ? "Pending"
                              : error.status === "fixed"
                              ? "Fixed"
                              : "Resolved"}
                          </span>
                          <button
                            onClick={() => showFileDetails && showFileDetails(errorFile)}
                            className="btn-compact bg-slate-600 text-white rounded hover:bg-slate-700"
                            title="View Error Details"
                          >
                            View
                          </button>
                          {userPermissions?.reprocessFiles && (
                            <button
                              className="btn-compact bg-indigo-600 text-white rounded hover:bg-indigo-700"
                              title="Reprocess File"
                            >
                              Fix
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default ErrorQueueScreen;

