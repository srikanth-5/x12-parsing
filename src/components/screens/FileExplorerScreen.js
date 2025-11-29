import React, { useState, useEffect, useMemo } from "react";
import FileUpload from "../FileUpload";
import { fetchFiles, uploadFile, deleteFile } from "../../utils/api";
import { useApp } from "../../context/AppContext";
import logger from "../../utils/logger";

const FileExplorerScreen = ({
  files,
  setFiles,
  activeFileTab,
  setActiveFileTab,
  onFileUpload,
  loading,
  showFileDetails,
  getFilteredFiles,
  formatTimeAgo,
  tradingPartners = [],
}) => {
  const { selectedPartner, updatePartner } = useApp();
  const [searchTerm, setSearchTerm] = useState("");
  const [inbound, setInbound] = useState([]);
  const [outbound, setOutbound] = useState([]);
  const [errors, setErrors] = useState([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState(new Set());
  const [deleting, setDeleting] = useState(false);

  // Convert ID → Name
  const partnerName = useMemo(() => {
    if (!selectedPartner || !tradingPartners || tradingPartners.length === 0) {
      return null;
    }
    const p = tradingPartners.find(
      (x) =>
        x.id === selectedPartner ||
        x.tradingPartnerId === selectedPartner ||
        x.partner_id === selectedPartner
    );
    return p?.tradingPartnerName || p?.trading_partner_name || p?.name || null;
  }, [selectedPartner, tradingPartners]);

  // Auto-select first partner if none selected
  useEffect(() => {
    if (!selectedPartner && tradingPartners && tradingPartners.length > 0) {
      const firstPartner = tradingPartners[0];
      const firstPartnerId =
        firstPartner.id ||
        firstPartner.tradingPartnerId ||
        firstPartner.partner_id;
      if (firstPartnerId) {
        updatePartner(firstPartnerId);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tradingPartners, selectedPartner]);

  const formatFileSize = (bytes) => {
    if (!bytes || bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  const fetchAllFiles = async () => {
    if (!selectedPartner || !partnerName) {
      setInbound([]);
      setOutbound([]);
      setErrors([]);
      if (setFiles) {
        setFiles([]);
      }
      setSelectedFiles(new Set());
      return;
    }

    setLoadingFiles(true);
    try {
      const [inboundData, outboundData, errorData] = await Promise.all([
        fetchFiles(partnerName, "inbound").catch(() => []),
        fetchFiles(partnerName, "outbound").catch(() => []),
        fetchFiles(partnerName, "error").catch(() => []),
      ]);

      setInbound(Array.isArray(inboundData) ? inboundData : []);
      setOutbound(Array.isArray(outboundData) ? outboundData : []);
      setErrors(Array.isArray(errorData) ? errorData : []);

      const currentTabFiles =
        activeFileTab === "inbound"
          ? inboundData
          : activeFileTab === "outbound"
          ? outboundData
          : errorData;

      if (setFiles) {
        setFiles(Array.isArray(currentTabFiles) ? currentTabFiles : []);
      }
      setSelectedFiles(new Set());
    } catch (e) {
      console.error("Failed to load files", e);
      setInbound([]);
      setOutbound([]);
      setErrors([]);
      if (setFiles) {
        setFiles([]);
      }
      setSelectedFiles(new Set());
    } finally {
      setLoadingFiles(false);
    }
  };

  useEffect(() => {
    if (partnerName) {
      logger.logPartnerSelected(partnerName);
      fetchAllFiles();
    }

    const interval = setInterval(() => {
      if (partnerName) {
        logger.logFilesRefreshed(
          partnerName,
          activeFileTab,
          activeFileTab === "inbound"
            ? inbound.length
            : activeFileTab === "outbound"
            ? outbound.length
            : errors.length
        );
        fetchAllFiles();
      }
    }, 30000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPartner, partnerName]);

  useEffect(() => {
    if (!selectedPartner || !partnerName) return;

    const currentTabFiles =
      activeFileTab === "inbound"
        ? inbound
        : activeFileTab === "outbound"
        ? outbound
        : errors;

    if (setFiles) {
      setFiles(Array.isArray(currentTabFiles) ? currentTabFiles : []);
    }
    setSelectedFiles(new Set());
  }, [
    activeFileTab,
    inbound,
    outbound,
    errors,
    selectedPartner,
    partnerName,
    setFiles,
  ]);

  const handleFileUpload = async (file) => {
    if (!selectedPartner || !partnerName) {
      alert("Please select a trading partner first");
      return;
    }

    setUploading(true);
    try {
      const response = await uploadFile(partnerName, "inbound", file);
      console.log("File uploaded successfully:", response);
      logger.logFileUpload(file.name, partnerName, "inbound");

      await new Promise((resolve) => setTimeout(resolve, 500));

      await fetchAllFiles();
    } catch (error) {
      console.error("Failed to upload file:", error);
      alert(
        `Failed to upload file to ${partnerName}'s inbound folder: ${
          error.message || "Unknown error"
        }`
      );
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = (fileId, isSelected) => {
    setSelectedFiles((prev) => {
      const newSelection = new Set(prev);
      if (isSelected) {
        newSelection.add(fileId);
      } else {
        newSelection.delete(fileId);
      }
      return newSelection;
    });
  };

  const handleSelectAll = () => {
    const allFileIds = new Set(
      filteredFiles.map(
        (file) => file.id || file.fileId || file.fileName || file.name
      )
    );
    if (selectedFiles.size === allFileIds.size && allFileIds.size > 0) {
      setSelectedFiles(new Set());
    } else {
      setSelectedFiles(allFileIds);
    }
  };

  const handleDeleteFiles = async () => {
    if (selectedFiles.size === 0) return;

    if (
      !window.confirm(
        `Are you sure you want to delete ${selectedFiles.size} selected files?`
      )
    ) {
      return;
    }

    setDeleting(true);
    try {
      const folder = activeFileTab === "outbound" ? "outbound" : "error";
      const currentTabFiles = activeFileTab === "outbound" ? outbound : errors;

      const deletePromises = Array.from(selectedFiles).map(async (fileId) => {
        const file = currentTabFiles.find(
          (f) =>
            f.id === fileId ||
            f.fileId === fileId ||
            f.fileName === fileId ||
            f.name === fileId
        );
        if (file && partnerName) {
          const fileName = file.fileName || file.name;
          try {
            await deleteFile(partnerName, folder, fileName);
            logger.logUserAction(
              "Delete",
              `File: ${fileName}`,
              `Deleted file "${fileName}" from ${partnerName}'s ${folder} folder`
            );
          } catch (error) {
            console.error(`Failed to delete file ${fileName}:`, error);
            alert(
              `Failed to delete file ${fileName}: ${
                error.message || "Unknown error"
              }`
            );
          }
        }
      });

      await Promise.all(deletePromises);
      alert("Selected files deleted successfully.");
      setSelectedFiles(new Set());
      await fetchAllFiles();
    } catch (error) {
      console.error("Error during bulk deletion:", error);
      alert(`Error during bulk deletion: ${error.message || "Unknown error"}`);
    } finally {
      setDeleting(false);
    }
  };

  const inboundCount = inbound.length;
  const outboundCount = outbound.length;
  const errorCount = errors.length;

  const currentTabFiles =
    activeFileTab === "inbound"
      ? inbound
      : activeFileTab === "outbound"
      ? outbound
      : errors;

  const displayFiles = selectedPartner ? currentTabFiles : files || [];

  const filteredFiles = displayFiles
    .map((file) => {
      const filePartnerId =
        file.partner || file.partnerId || file.tradingPartnerId || "";

      let resolvedPartnerName = partnerName || "";

      if (filePartnerId && tradingPartners && tradingPartners.length > 0) {
        const partner = tradingPartners.find(
          (p) =>
            (
              p.tradingPartnerName ||
              p.trading_partner_name ||
              p.name ||
              ""
            ).toLowerCase() === filePartnerId.toLowerCase() ||
            (p.id || p.tradingPartnerId || p.partner_id || "").toString() ===
              filePartnerId.toString()
        );

        if (partner) {
          resolvedPartnerName =
            partner.tradingPartnerName ||
            partner.trading_partner_name ||
            partner.name ||
            filePartnerId;
        }
      }

      const finalPartnerName = resolvedPartnerName || partnerName || "";

      return {
        ...file,
        partner: finalPartnerName,
      };
    })
    .filter((file) => {
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        const fileName = file.fileName || file.name || "";
        const partnerName = file.partner || "";
        const fileType = file.transactionType || file.type || "";
        return (
          fileName.toLowerCase().includes(searchLower) ||
          partnerName.toLowerCase().includes(searchLower) ||
          fileType.toLowerCase().includes(searchLower)
        );
      }
      return true;
    });

  return (
    <div className="card-compact bg-white rounded-lg border border-slate-200 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-1 text-xs border-b border-slate-200">
          <button
            className={`file-tab px-3 py-2 font-medium ${
              activeFileTab === "inbound"
                ? "text-indigo-600 border-b-2 border-indigo-600"
                : "text-slate-600 hover:text-slate-900"
            }`}
            onClick={() => setActiveFileTab("inbound")}
          >
            Inbound ({inboundCount})
          </button>
          <button
            className={`file-tab px-3 py-2 font-medium ${
              activeFileTab === "outbound"
                ? "text-indigo-600 border-b-2 border-indigo-600"
                : "text-slate-600 hover:text-slate-900"
            }`}
            onClick={() => setActiveFileTab("outbound")}
          >
            Outbound ({outboundCount})
          </button>
          <button
            className={`file-tab px-3 py-2 font-medium ${
              activeFileTab === "errors"
                ? "text-indigo-600 border-b-2 border-indigo-600"
                : "text-slate-600 hover:text-slate-900"
            }`}
            onClick={() => setActiveFileTab("errors")}
          >
            Errors ({errorCount})
          </button>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={async () => {
              if (partnerName) {
                logger.logFilesRefreshed(
                  partnerName,
                  activeFileTab,
                  activeFileTab === "inbound"
                    ? inbound.length
                    : activeFileTab === "outbound"
                    ? outbound.length
                    : errors.length
                );
              }
              await fetchAllFiles();
            }}
            disabled={loadingFiles || !selectedPartner}
            className="btn-compact bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loadingFiles ? "Refreshing..." : "Refresh"}
          </button>
          {(activeFileTab === "outbound" || activeFileTab === "errors") &&
            selectedFiles.size > 0 && (
              <button
                onClick={handleDeleteFiles}
                disabled={deleting || !selectedPartner}
                className="btn-compact bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {deleting ? "Deleting..." : `Remove (${selectedFiles.size})`}
              </button>
            )}
          <button className="btn-compact bg-slate-600 text-white rounded-md hover:bg-slate-700">
            Export
          </button>
        </div>
      </div>

      {/* Trading Partner Selection and Search */}
      <div className="flex items-center space-x-2 mb-3">
        <select
          value={selectedPartner || ""}
          onChange={(e) => updatePartner(e.target.value)}
          className="text-xs border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Trading Partners</option>
          {tradingPartners.map((partner) => {
            const partnerId =
              partner.id || partner.tradingPartnerId || partner.partner_id;
            const pName =
              partner.tradingPartnerName ||
              partner.trading_partner_name ||
              partner.name;
            return (
              <option key={partnerId} value={partnerId}>
                {pName}
              </option>
            );
          })}
        </select>
        <input
          type="text"
          placeholder="Search files..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {/* File Upload for Inbound tab only */}
      {activeFileTab === "inbound" && selectedPartner && partnerName && (
        <div className="mb-4">
          <FileUpload
            onFileUpload={handleFileUpload}
            loading={uploading || loading}
          />
        </div>
      )}

      {/* Loading indicator */}
      {loadingFiles && selectedPartner && (
        <div className="text-center py-4 text-xs text-slate-500">
          Loading files from {partnerName}...
        </div>
      )}

      {/* File Table */}
      <div className="overflow-x-auto scrollbar-thin">
        <table className="table-compact w-full">
          <thead className="bg-slate-50 border-y border-slate-200">
            <tr className="text-left">
              {(activeFileTab === "outbound" || activeFileTab === "errors") && (
                <th className="w-12">
                  <input
                    type="checkbox"
                    className="form-checkbox h-4 w-4 text-indigo-600 rounded"
                    onChange={handleSelectAll}
                    checked={
                      filteredFiles.length > 0 &&
                      filteredFiles.every((file) =>
                        selectedFiles.has(
                          file.id || file.fileId || file.fileName || file.name
                        )
                      )
                    }
                  />
                </th>
              )}
              <th className="font-semibold text-slate-700">File Name</th>
              <th className="font-semibold text-slate-700">Partner</th>
              <th className="font-semibold text-slate-700">Type</th>
              <th className="font-semibold text-slate-700">Records</th>
              <th className="font-semibold text-slate-700">Size</th>
              <th className="font-semibold text-slate-700">Received</th>
              <th className="font-semibold text-slate-700">Status</th>
              <th className="font-semibold text-slate-700">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredFiles.length === 0 ? (
              <tr>
                <td
                  colSpan={
                    activeFileTab === "outbound" || activeFileTab === "errors"
                      ? 9
                      : 8
                  }
                  className="text-center py-12 text-slate-500"
                >
                  <div className="text-4xl mb-2">📁</div>
                  <div className="text-sm">
                    {selectedPartner
                      ? `No files found for ${
                          partnerName || "selected partner"
                        }`
                      : "No files found. Select a trading partner."}
                  </div>
                </td>
              </tr>
            ) : (
              filteredFiles.map((file, index) => {
                const fileName =
                  file.fileName || file.name || `File ${index + 1}`;
                const filePartnerName = file.partner || partnerName || "";
                const fileSize = file.fileSize || file.size || 0;
                const receivedDate =
                  file.receivedDate ||
                  file.received ||
                  (file.receivedAt ? new Date(file.receivedAt) : new Date());

                const fileId =
                  file.id || file.fileId || file.fileName || file.name;
                const isSelected = selectedFiles.has(fileId);

                return (
                  <tr
                    key={fileId}
                    className={`hover:bg-slate-50 ${
                      isSelected ? "bg-indigo-50" : ""
                    }`}
                  >
                    {(activeFileTab === "outbound" ||
                      activeFileTab === "errors") && (
                      <td className="w-12">
                        <input
                          type="checkbox"
                          className="form-checkbox h-4 w-4 text-indigo-600 rounded"
                          checked={isSelected}
                          onChange={() => handleFileSelect(fileId, !isSelected)}
                        />
                      </td>
                    )}
                    <td className="font-mono text-xs text-slate-900">
                      {fileName}
                    </td>
                    <td className="text-slate-600">{filePartnerName}</td>
                    <td>
                      <span className="px-1.5 py-0.5 bg-indigo-100 text-indigo-700 rounded text-xs font-medium">
                        {file.transactionType || file.type || "EDI"}
                      </span>
                    </td>
                    <td className="text-slate-900 font-semibold">
                      {file.recordCount || file.records || 0}
                    </td>
                    <td className="text-slate-600">
                      {formatFileSize(fileSize)}
                    </td>
                    <td className="text-slate-600">
                      {receivedDate && formatTimeAgo
                        ? formatTimeAgo(
                            receivedDate instanceof Date
                              ? receivedDate.getTime()
                              : new Date(receivedDate).getTime()
                          )
                        : "N/A"}
                    </td>
                    <td>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          file.status === "processed"
                            ? "bg-green-100 text-green-700"
                            : file.status === "failed"
                            ? "bg-red-100 text-red-700"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {file.status === "processed"
                          ? "Processed"
                          : file.status === "failed"
                          ? "Failed"
                          : "Processing"}
                      </span>
                    </td>
                    <td>
                      <div className="flex space-x-1">
                        <button
                          onClick={() =>
                            showFileDetails && showFileDetails(file)
                          }
                          className="btn-compact bg-slate-600 text-white rounded hover:bg-slate-700"
                        >
                          View
                        </button>
                        <a
                          href={
                            file.downloadUrl ||
                            (file.content
                              ? URL.createObjectURL(
                                  new Blob([file.content], {
                                    type: "text/plain",
                                  })
                                )
                              : "#")
                          }
                          download={fileName}
                          className="btn-compact bg-indigo-600 text-white rounded hover:bg-indigo-700 inline-block text-center"
                        >
                          Download
                        </a>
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
  );
};

export default FileExplorerScreen;
