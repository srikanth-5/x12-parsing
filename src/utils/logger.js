// Centralized logging utility for tracking all operations in real-time

// Log levels
const LOG_LEVELS = {
  INFO: "info",
  SUCCESS: "success",
  WARNING: "warning",
  ERROR: "error",
};

// Log types/actions
const LOG_TYPES = {
  FILE_UPLOAD: "File Upload",
  FILE_PROCESSED: "File Processed",
  FILE_DOWNLOADED: "File Downloaded",
  FILE_REFRESHED: "Files Refreshed",
  FOLDER_POPULATED: "Folder Populated",
  FOLDER_SYNCED: "Folder Synced",
  USER_LOGIN: "User Login",
  USER_ACTION: "User Action",
  SYSTEM_UPDATE: "System Update",
  PARTNER_SELECTED: "Partner Selected",
  FILES_REFRESHED: "Files Refreshed",
};

// In-memory log store (in production, this would be sent to backend)
let logStore = [];

// Get logs from localStorage if available
const loadLogsFromStorage = () => {
  try {
    const stored = localStorage.getItem("operationLogs");
    if (stored) {
      logStore = JSON.parse(stored);
    }
  } catch (e) {
    console.error("Failed to load logs from storage:", e);
  }
};

// Save logs to localStorage
const saveLogsToStorage = () => {
  try {
    // Keep only last 1000 logs to avoid storage issues
    const logsToStore = logStore.slice(-1000);
    localStorage.setItem("operationLogs", JSON.stringify(logsToStore));
  } catch (e) {
    console.error("Failed to save logs to storage:", e);
  }
};

// Initialize logs from storage
loadLogsFromStorage();

// Create a log entry
const createLog = (type, details, level = LOG_LEVELS.INFO, metadata = {}) => {
  const log = {
    id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
    timestamp: new Date().toISOString().replace("T", " ").substring(0, 19),
    type,
    details,
    level,
    user: metadata.user || "System",
    resource: metadata.resource || "Application",
    ip: metadata.ip || "N/A",
    metadata: {
      ...metadata,
      timestamp: Date.now(),
    },
  };

  // Add to store
  logStore.unshift(log); // Add to beginning

  // Keep only last 1000 logs in memory
  if (logStore.length > 1000) {
    logStore = logStore.slice(0, 1000);
  }

  // Save to localStorage
  saveLogsToStorage();

  // Send to backend API (if available)
  sendLogToBackend(log).catch((err) => {
    console.error("Failed to send log to backend:", err);
  });

  return log;
};

// Send log to backend API
const sendLogToBackend = async (log) => {
  try {
    await fetch("http://localhost:8080/api/logs", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(log),
    });
  } catch (error) {
    // Silently fail - logs are stored locally anyway
  }
};

// Logger utility object
export const logger = {
  // Log file upload
  logFileUpload: (fileName, partner, folder = "inbound") => {
    return createLog(
      LOG_TYPES.FILE_UPLOAD,
      `Uploaded file "${fileName}" to ${partner}'s ${folder} folder`,
      LOG_LEVELS.SUCCESS,
      {
        resource: `File: ${fileName}`,
        action: "Upload",
        partner,
        folder,
        fileName,
      }
    );
  },

  // Log file processed
  logFileProcessed: (fileName, partner, status, records = 0) => {
    return createLog(
      LOG_TYPES.FILE_PROCESSED,
      `File "${fileName}" ${status} - ${records} records processed`,
      status === "processed" ? LOG_LEVELS.SUCCESS : LOG_LEVELS.ERROR,
      {
        resource: `File: ${fileName}`,
        action: "Process",
        partner,
        fileName,
        status,
        records,
      }
    );
  },

  // Log file downloaded
  logFileDownloaded: (fileName, partner) => {
    return createLog(
      LOG_TYPES.FILE_DOWNLOADED,
      `Downloaded file "${fileName}" from ${partner}`,
      LOG_LEVELS.INFO,
      {
        resource: `File: ${fileName}`,
        action: "Download",
        partner,
        fileName,
      }
    );
  },

  // Log folder populated
  logFolderPopulated: (partner, folder, fileCount) => {
    return createLog(
      LOG_TYPES.FOLDER_POPULATED,
      `${partner}'s ${folder} folder populated with ${fileCount} file(s)`,
      LOG_LEVELS.INFO,
      {
        resource: `Folder: ${folder}`,
        action: "Populate",
        partner,
        folder,
        fileCount,
      }
    );
  },

  // Log files refreshed
  logFilesRefreshed: (partner, folder, fileCount) => {
    return createLog(
      LOG_TYPES.FILES_REFRESHED,
      `Refreshed ${partner}'s ${folder} folder - ${fileCount} file(s) found`,
      LOG_LEVELS.INFO,
      {
        resource: `Folder: ${folder}`,
        action: "Refresh",
        partner,
        folder,
        fileCount,
      }
    );
  },

  // Log partner selected
  logPartnerSelected: (partnerName) => {
    return createLog(
      LOG_TYPES.PARTNER_SELECTED,
      `Selected trading partner: ${partnerName}`,
      LOG_LEVELS.INFO,
      {
        resource: "Trading Partner",
        action: "Select",
        partner: partnerName,
      }
    );
  },

  // Log user action
  logUserAction: (action, resource, details) => {
    return createLog(
      LOG_TYPES.USER_ACTION,
      details || `${action} on ${resource}`,
      LOG_LEVELS.INFO,
      {
        resource,
        action,
        details,
      }
    );
  },

  // Log system update
  logSystemUpdate: (details, level = LOG_LEVELS.INFO) => {
    return createLog(LOG_TYPES.SYSTEM_UPDATE, details, level, {
      resource: "System",
      action: "Update",
    });
  },

  // Generic log
  log: (type, details, level = LOG_LEVELS.INFO, metadata = {}) => {
    return createLog(type, details, level, metadata);
  },

  // Get all logs
  getLogs: (filters = {}) => {
    let filtered = [...logStore];

    // Filter by type/action
    if (filters.action && filters.action !== "All Actions") {
      filtered = filtered.filter((log) => log.type === filters.action);
    }

    // Filter by date
    if (filters.date) {
      const filterDate = new Date(filters.date).toDateString();
      filtered = filtered.filter((log) => {
        const logDate = new Date(log.timestamp).toDateString();
        return logDate === filterDate;
      });
    }

    // Filter by search term
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(
        (log) =>
          log.details?.toLowerCase().includes(searchLower) ||
          log.type?.toLowerCase().includes(searchLower) ||
          log.user?.toLowerCase().includes(searchLower) ||
          log.resource?.toLowerCase().includes(searchLower)
      );
    }

    return filtered;
  },

  // Clear logs (optional)
  clearLogs: () => {
    logStore = [];
    localStorage.removeItem("operationLogs");
  },
};

export default logger;

