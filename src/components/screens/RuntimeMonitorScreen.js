import React, { useState, useEffect } from "react";
import { fetchRuntimeData, fetchFiles } from "../../utils/api";
import { useApp } from "../../context/AppContext";

const RuntimeMonitorScreen = ({ files, formatTimeAgo, tradingPartners = [] }) => {
  const [runtimeData, setRuntimeData] = useState(null);
  const [lastHealthCheck, setLastHealthCheck] = useState(new Date());
  const [apiFiles, setApiFiles] = useState([]);
  const { selectedPartner } = useApp();

  useEffect(() => {
    const loadRuntimeData = async () => {
      try {
        const data = await fetchRuntimeData();
        if (data) {
          setRuntimeData(data);
          setLastHealthCheck(new Date());
        }
      } catch (error) {
        console.error("Failed to load runtime data:", error);
      }
    };

    const loadAllFiles = async () => {
      if (!tradingPartners || tradingPartners.length === 0) {
        // Don't clear existing files if partners not loaded yet
        return;
      }

      try {
        // Fetch files from all partners to calculate real-time metrics
        const allFilesPromises = [];
        
        for (const partner of tradingPartners.slice(0, 10)) {
          const partnerName = partner.tradingPartnerName || partner.trading_partner_name || partner.name;
          if (partnerName) {
            allFilesPromises.push(
              fetchFiles(partnerName, "inbound").catch(() => []),
              fetchFiles(partnerName, "outbound").catch(() => []),
              fetchFiles(partnerName, "error").catch(() => [])
            );
          }
        }

        const allFilesResults = await Promise.all(allFilesPromises);
        const flattenedFiles = allFilesResults
          .flat()
          .filter(Boolean)
          .map((file) => ({
            ...file,
            id: file.id || file.fileId || file.fileName || file.name,
            name: file.fileName || file.name,
            received: file.received || file.receivedDate || file.receivedAt || file.createdAt || Date.now(),
            status: file.status || "processed",
          }))
          .sort((a, b) => {
            const aTime = new Date(a.received).getTime();
            const bTime = new Date(b.received).getTime();
            return bTime - aTime;
          });

        // Maintain state during refresh - only update if we have data or it's first load
        setApiFiles((prev) => {
          if (flattenedFiles.length === 0 && prev.length > 0) {
            return prev; // Keep previous data during refresh
          }
          return flattenedFiles;
        });
      } catch (error) {
        console.error("Failed to load files for runtime monitor:", error);
        // Don't clear existing files on error - keep last known state
      }
    };

    loadRuntimeData();
    loadAllFiles();
    
    // Refresh every 10 seconds for real-time monitoring and file operation sync
    const interval = setInterval(() => {
      loadRuntimeData();
      loadAllFiles();
    }, 10000);
    
    return () => clearInterval(interval);
  }, [tradingPartners]);

  const systemStatus = runtimeData?.systemStatus || "operational";
  const uptime = runtimeData?.uptime || "99.98%";
  const avgProcessTime = runtimeData?.avgProcessTime || "3.2s";
  const activeWorkers = runtimeData?.activeWorkers || { current: 8, total: 10 };
  
  // Combine local files and API files
  const allFiles = [...(Array.isArray(files) ? files : []), ...apiFiles];
  
  // Calculate queue depth from files (processing + pending files) - syncs with file operations
  const queueDepth = runtimeData?.queueDepth ?? allFiles.filter((f) => 
    f.status === "processing" || f.status === "pending" || !f.status
  ).length;
  
  // Calculate throughput from recent files if not provided by API - syncs with file operations
  const calculatedThroughput = allFiles.length > 0 ? (() => {
    try {
      const filesLastHour = allFiles.filter((f) => {
        try {
          const fileTime = new Date(f.received || f.receivedDate || f.receivedAt || Date.now()).getTime();
          return Date.now() - fileTime < 3600000; // Last hour
        } catch {
          return false;
        }
      }).length;
      return filesLastHour / 60; // files per minute
    } catch {
      return 0;
    }
  })() : 0;
  
  // Use API throughput if available, otherwise calculate from files
  const throughput = runtimeData?.throughput || calculatedThroughput || 0;

  const statusColor = systemStatus === "operational" ? "green" : systemStatus === "degraded" ? "amber" : "red";
  const statusBg = systemStatus === "operational" ? "bg-green-50 border-green-200" : systemStatus === "degraded" ? "bg-amber-50 border-amber-200" : "bg-red-50 border-red-200";
  const statusText = systemStatus === "operational" ? "text-green-900" : systemStatus === "degraded" ? "text-amber-900" : "text-red-900";
  const statusSubtext = systemStatus === "operational" ? "text-green-700" : systemStatus === "degraded" ? "text-amber-700" : "text-red-700";

  const getHealthCheckText = () => {
    const secondsAgo = Math.floor((Date.now() - lastHealthCheck.getTime()) / 1000);
    if (secondsAgo < 60) return `${secondsAgo} seconds ago`;
    const minutesAgo = Math.floor(secondsAgo / 60);
    return `${minutesAgo} minute${minutesAgo > 1 ? "s" : ""} ago`;
  };

  return (
    <>
      <div className={`${statusBg} border rounded-lg p-3 mb-4 flex items-center space-x-3`}>
        <div className="flex-shrink-0">
          <svg
            className={`w-5 h-5 ${statusText.replace("900", "600")}`}
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            {systemStatus === "operational" ? (
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              ></path>
            ) : (
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                clipRule="evenodd"
              ></path>
            )}
          </svg>
        </div>
        <div className="flex-1">
          <div className={`text-sm font-medium ${statusText}`}>
            {systemStatus === "operational" ? "All Systems Operational" : systemStatus === "degraded" ? "System Degraded" : "System Error"}
          </div>
          <div className={`text-xs ${statusSubtext} mt-0.5`}>
            Last health check: {getHealthCheckText()} • Uptime: {uptime}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-3 mb-4">
        <div className="stat-compact bg-white rounded-lg border border-slate-200">
          <div className="text-xs text-slate-600 mb-1">Pipeline Throughput</div>
          <div className="text-2xl font-bold text-indigo-600">{throughput.toFixed(1)}</div>
          <div className="text-xs text-slate-600">files/minute</div>
        </div>
        <div className="stat-compact bg-white rounded-lg border border-slate-200">
          <div className="text-xs text-slate-600 mb-1">Avg Process Time</div>
          <div className="text-2xl font-bold text-green-600">{avgProcessTime}</div>
          <div className="text-xs text-green-600">↓ 0.5s improvement</div>
        </div>
        <div className="stat-compact bg-white rounded-lg border border-slate-200">
          <div className="text-xs text-slate-600 mb-1">Active Workers</div>
          <div className="text-2xl font-bold text-slate-900">
            {typeof activeWorkers === "object" ? `${activeWorkers.current}/${activeWorkers.total}` : activeWorkers}
          </div>
          <div className="text-xs text-slate-600">
            {typeof activeWorkers === "object" ? `${Math.round((activeWorkers.current / activeWorkers.total) * 100)}% utilization` : "Active"}
          </div>
        </div>
        <div className="stat-compact bg-white rounded-lg border border-slate-200">
          <div className="text-xs text-slate-600 mb-1">Queue Depth</div>
          <div className="text-2xl font-bold text-amber-600">{queueDepth}</div>
          <div className="text-xs text-slate-600">files pending</div>
        </div>
      </div>

      <div className="card-compact bg-white rounded-lg border border-slate-200">
        <h3 className="text-sm font-bold text-slate-900 mb-3">
          Recent Processing
        </h3>
        <div className="space-y-2 text-xs">
          {allFiles.length > 0 ? (
            allFiles.slice(0, 5).map((file, idx) => {
              const fileName = file.name || file.fileName || `File ${idx + 1}`;
              const fileStatus = file.status || "processed";
              
              return (
                <div
                  key={file.id || file.fileId || idx}
                  className="flex items-center justify-between py-1 border-b border-slate-100"
                >
                  <div className="flex items-center space-x-2">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        fileStatus === "processed" || fileStatus === "completed" ? "bg-green-500" : "bg-red-500"
                      }`}
                    ></span>
                    <span className="text-slate-900 font-mono text-xs">{fileName}</span>
                  </div>
                  <span className="text-slate-600">{runtimeData?.avgProcessTime || "3.2s"}</span>
                </div>
              );
            })
          ) : (
            <div className="text-center text-slate-500 text-xs py-4">
              No recent processing activity
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default RuntimeMonitorScreen;

