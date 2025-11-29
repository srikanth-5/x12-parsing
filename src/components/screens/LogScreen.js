import React, { useState, useEffect, useMemo } from "react";
import { fetchAuditLogs } from "../../utils/api";
import logger from "../../utils/logger";

const LogScreen = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [actionFilter, setActionFilter] = useState("All Actions");
  const [categoryFilter, setCategoryFilter] = useState("All Categories");
  const [partnerFilter, setPartnerFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [timeRangeFilter, setTimeRangeFilter] = useState("All Time");

  const loadLogs = async () => {
    setLoading(true);
    try {
      // Try to fetch from backend first
      const filters = {};
      if (actionFilter !== "All Actions") {
        filters.action = actionFilter;
      }
      if (dateFilter) {
        filters.date = dateFilter;
      }

      try {
        const apiLogs = await fetchAuditLogs(filters);
        if (Array.isArray(apiLogs) && apiLogs.length > 0) {
          setLogs(apiLogs);
        } else {
          // Fallback to local logger
          const localLogs = logger.getLogs({ 
            action: actionFilter !== "All Actions" ? actionFilter : undefined, 
            date: dateFilter, 
            search: searchTerm 
          });
          setLogs(localLogs);
        }
      } catch (error) {
        // Use local logger if API fails
        const localLogs = logger.getLogs({ 
          action: actionFilter !== "All Actions" ? actionFilter : undefined, 
          date: dateFilter, 
          search: searchTerm 
        });
        setLogs(localLogs);
      }
    } catch (error) {
      console.error("Failed to load logs:", error);
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
    // Refresh every 10 seconds for real-time updates
    const interval = setInterval(loadLogs, 10000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionFilter, dateFilter, timeRangeFilter]);

  // Get all logs and apply filters
  const allLogs = useMemo(() => {
    return logger.getLogs();
  }, []);

  // Extract unique partners from logs
  const uniquePartners = useMemo(() => {
    const partners = new Set();
    allLogs.forEach((log) => {
      if (log.metadata?.partner) {
        partners.add(log.metadata.partner);
      }
      // Also check details for partner name
      const partnerMatch = log.details?.match(/([A-Za-z\s]+)'s/);
      if (partnerMatch) {
        partners.add(partnerMatch[1].trim());
      }
    });
    return Array.from(partners).sort();
  }, [allLogs]);

  // Apply all filters
  const filteredLogs = useMemo(() => {
    let filtered = [...allLogs];

    // Filter by action type
    if (actionFilter !== "All Actions") {
      filtered = filtered.filter((log) => log.type === actionFilter || log.action === actionFilter);
    }

    // Filter by category
    if (categoryFilter !== "All Categories") {
      filtered = filtered.filter((log) => {
        const logType = log.type || log.action || "";
        switch (categoryFilter) {
          case "File Operations":
            return ["File Upload", "File Processed", "File Downloaded"].includes(logType);
          case "Folder Operations":
            return ["Folder Populated", "Folder Synced", "Files Refreshed"].includes(logType);
          case "User Operations":
            return ["User Login", "User Action", "Partner Selected"].includes(logType);
          case "System Operations":
            return ["System Update"].includes(logType);
          default:
            return true;
        }
      });
    }

    // Filter by partner
    if (partnerFilter) {
      filtered = filtered.filter((log) => {
        const partner = log.metadata?.partner || "";
        const details = log.details || "";
        return partner.toLowerCase().includes(partnerFilter.toLowerCase()) ||
               details.toLowerCase().includes(partnerFilter.toLowerCase());
      });
    }

    // Filter by date
    if (dateFilter) {
      const filterDate = new Date(dateFilter).toDateString();
      filtered = filtered.filter((log) => {
        const logDate = new Date(log.timestamp).toDateString();
        return logDate === filterDate;
      });
    }

    // Filter by time range
    if (timeRangeFilter !== "All Time") {
      const now = Date.now();
      let timeThreshold = 0;
      switch (timeRangeFilter) {
        case "Last Hour":
          timeThreshold = now - 3600000;
          break;
        case "Today":
          timeThreshold = new Date().setHours(0, 0, 0, 0);
          break;
        case "Last 7 Days":
          timeThreshold = now - 7 * 24 * 3600000;
          break;
        case "Last 30 Days":
          timeThreshold = now - 30 * 24 * 3600000;
          break;
        default:
          timeThreshold = 0;
      }
      filtered = filtered.filter((log) => {
        const logTime = new Date(log.timestamp).getTime();
        return logTime >= timeThreshold;
      });
    }

    // Filter by search term
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter((log) =>
        log.user?.toLowerCase().includes(searchLower) ||
        log.type?.toLowerCase().includes(searchLower) ||
        log.action?.toLowerCase().includes(searchLower) ||
        log.resource?.toLowerCase().includes(searchLower) ||
        log.details?.toLowerCase().includes(searchLower)
      );
    }

    return filtered;
  }, [allLogs, actionFilter, categoryFilter, partnerFilter, dateFilter, timeRangeFilter, searchTerm]);

  const actionColors = {
    "File Upload": "bg-green-100 text-green-700",
    "File Processed": "bg-blue-100 text-blue-700",
    "File Downloaded": "bg-indigo-100 text-indigo-700",
    "Files Refreshed": "bg-purple-100 text-purple-700",
    "Folder Populated": "bg-amber-100 text-amber-700",
    "Folder Synced": "bg-cyan-100 text-cyan-700",
    "Partner Selected": "bg-pink-100 text-pink-700",
    "User Login": "bg-green-100 text-green-700",
    "User Action": "bg-slate-100 text-slate-700",
    "System Update": "bg-orange-100 text-orange-700",
    View: "bg-blue-100 text-blue-700",
    Update: "bg-amber-100 text-amber-700",
    Reprocess: "bg-green-100 text-green-700",
    Login: "bg-green-100 text-green-700",
    Download: "bg-blue-100 text-blue-700",
  };

  // Action types organized by category
  const actionTypes = [
    "All Actions",
    "File Upload", // Files Inserted
    "File Processed",
    "File Downloaded",
    "Files Refreshed",
    "Folder Populated", // Files Populated
    "Folder Synced",
    "Partner Selected",
    "User Login",
    "User Action",
    "System Update",
  ];

  const categories = [
    "All Categories",
    "File Operations",
    "Folder Operations",
    "User Operations",
    "System Operations",
  ];

  const timeRanges = [
    "All Time",
    "Last Hour",
    "Today",
    "Last 7 Days",
    "Last 30 Days",
  ];

  // Quick filter buttons
  const quickFilters = [
    { label: "Files Inserted", action: "File Upload", category: "File Operations" },
    { label: "Files Populated", action: "Folder Populated", category: "Folder Operations" },
    { label: "Today", timeRange: "Today" },
    { label: "Last 7 Days", timeRange: "Last 7 Days" },
  ];

  const applyQuickFilter = (filter) => {
    if (filter.action) {
      setActionFilter(filter.action);
      setCategoryFilter(filter.category || "All Categories");
    }
    if (filter.timeRange) {
      setTimeRangeFilter(filter.timeRange);
    }
  };

  // Export logs to CSV
  const exportLogs = () => {
    const headers = ["Timestamp", "User", "Action", "Resource", "Details", "IP Address"];
    const csvContent = [
      headers.join(","),
      ...filteredLogs.map((log) =>
        [
          log.timestamp || "",
          log.user || "System",
          log.type || log.action || "",
          log.resource || "",
          `"${(log.details || "").replace(/"/g, '""')}"`,
          log.ip || log.ipAddress || "N/A",
        ].join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `operation-logs-${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="card-compact bg-white rounded-lg border border-slate-200">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-bold text-slate-900">Operation Log</h2>
        <button
          onClick={exportLogs}
          className="btn-compact bg-slate-600 text-white rounded-md hover:bg-slate-700"
        >
          Export Log
        </button>
      </div>

      {/* Quick Filter Buttons */}
      <div className="flex flex-wrap gap-2 mb-3">
        {quickFilters.map((filter, idx) => (
          <button
            key={idx}
            onClick={() => applyQuickFilter(filter)}
            className="px-3 py-1 text-xs bg-indigo-50 text-indigo-700 rounded-md hover:bg-indigo-100 border border-indigo-200"
          >
            {filter.label}
          </button>
        ))}
        <button
          onClick={() => {
            setActionFilter("All Actions");
            setCategoryFilter("All Categories");
            setPartnerFilter("");
            setDateFilter("");
            setTimeRangeFilter("All Time");
            setSearchTerm("");
          }}
          className="px-3 py-1 text-xs bg-slate-100 text-slate-700 rounded-md hover:bg-slate-200 border border-slate-300"
        >
          Clear Filters
        </button>
      </div>

      {/* Advanced Filters */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 mb-3">
        <input
          type="text"
          placeholder="Search log entries..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="col-span-2 px-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="text-xs border border-slate-300 rounded-md px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {actionTypes.map((action) => (
            <option key={action} value={action}>
              {action}
            </option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="text-xs border border-slate-300 rounded-md px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        <select
          value={partnerFilter}
          onChange={(e) => setPartnerFilter(e.target.value)}
          className="text-xs border border-slate-300 rounded-md px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Partners</option>
          {uniquePartners.map((partner) => (
            <option key={partner} value={partner}>
              {partner}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <select
            value={timeRangeFilter}
            onChange={(e) => setTimeRangeFilter(e.target.value)}
            className="flex-1 text-xs border border-slate-300 rounded-md px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {timeRanges.map((range) => (
              <option key={range} value={range}>
                {range}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="flex-1 text-xs border border-slate-300 rounded-md px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="Specific Date"
          />
        </div>
      </div>

      {/* Stats Bar */}
      <div className="flex items-center justify-between mb-3 px-3 py-2 bg-slate-50 rounded-md text-xs">
        <div>
          <span className="font-semibold text-slate-700">Total Logs: </span>
          <span className="text-slate-900">{filteredLogs.length}</span>
        </div>
        <div className="flex gap-4">
          <div>
            <span className="text-slate-600">File Operations: </span>
            <span className="font-semibold text-slate-900">
              {filteredLogs.filter((l) => ["File Upload", "File Processed", "File Downloaded"].includes(l.type || l.action)).length}
            </span>
          </div>
          <div>
            <span className="text-slate-600">Folder Operations: </span>
            <span className="font-semibold text-slate-900">
              {filteredLogs.filter((l) => ["Folder Populated", "Folder Synced", "Files Refreshed"].includes(l.type || l.action)).length}
            </span>
          </div>
        </div>
        <button
          onClick={loadLogs}
          disabled={loading}
          className="px-3 py-1 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50 text-xs"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <div className="overflow-x-auto scrollbar-thin">
        <table className="table-compact w-full">
          <thead className="bg-slate-50 border-y border-slate-200">
            <tr className="text-left">
              <th className="font-semibold text-slate-700">Timestamp</th>
              <th className="font-semibold text-slate-700">User</th>
              <th className="font-semibold text-slate-700">Action</th>
              <th className="font-semibold text-slate-700">Resource</th>
              <th className="font-semibold text-slate-700">Details</th>
              <th className="font-semibold text-slate-700">IP Address</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && filteredLogs.length === 0 ? (
              <tr>
                <td colSpan="6" className="text-center py-8 text-slate-500 text-xs">
                  Loading logs...
                </td>
              </tr>
            ) : filteredLogs.length === 0 ? (
              <tr>
                <td colSpan="6" className="text-center py-8 text-slate-500 text-xs">
                  <div className="text-4xl mb-2">📋</div>
                  <div>No log entries found</div>
                  <div className="text-xs text-slate-400 mt-2">
                    Try adjusting your filters or check back later
                  </div>
                </td>
              </tr>
            ) : (
              filteredLogs.map((log, idx) => (
              <tr key={log.id || idx} className="hover:bg-slate-50">
                <td className="text-slate-600 font-mono text-xs">
                  {log.timestamp}
                </td>
                <td className="text-slate-900">{log.user || "System"}</td>
                <td>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                      actionColors[log.type || log.action] || "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {log.type || log.action}
                  </span>
                </td>
                <td className="text-slate-600">{log.resource || "N/A"}</td>
                <td className="text-slate-600 max-w-md truncate" title={log.details || "N/A"}>
                  {log.details || "N/A"}
                </td>
                <td className="text-slate-600 font-mono text-xs">{log.ip || log.ipAddress || "N/A"}</td>
              </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default LogScreen;
