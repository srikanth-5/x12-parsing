// POINT API BASE TO /api/data
const API_BASE_URL = "http://localhost:8080/api/data";

// Fetch all trading partners (this stays in your existing API)
export const fetchTradingPartners = async () => {
  const response = await fetch("http://localhost:8080/api/trading-partners");
  if (!response.ok) throw new Error("Failed to fetch trading partners");
  return response.json();
};

// Fetch a single trading partner by ID
export const fetchTradingPartnerById = async (partnerId) => {
  const response = await fetch(
    `http://localhost:8080/api/trading-partners/${partnerId}`
  );
  if (!response.ok) throw new Error("Failed to fetch trading partner");
  return response.json();
};

// Update a trading partner
export const updateTradingPartner = async (partnerId, data) => {
  const response = await fetch(
    `http://localhost:8080/api/trading-partners/${partnerId}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    }
  );
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.message || "Failed to update trading partner");
  }
  return response.json();
};

// Fetch data from a specific SQL table
export const fetchTableData = async (tableName, filters = {}) => {
  const queryParams = new URLSearchParams(filters);
  const response = await fetch(
    `${API_BASE_URL}/${tableName}?${queryParams.toString()}`
  );
  if (!response.ok) {
    throw new Error(`Failed to fetch data from ${tableName}`);
  }
  return response.json();
};

// Fetch list of SQL tables
export const fetchAvailableTables = async () => {
  const response = await fetch(`${API_BASE_URL}/tables`);
  if (!response.ok) {
    console.error("Failed to load tables; using fallback");
    return ["NO TABLES FOUND"];
  }
  return response.json();
};

// Fetch audit logs
export const fetchAuditLogs = async (filters = {}) => {
  const queryParams = new URLSearchParams(filters);
  const response = await fetch(
    `http://localhost:8080/api/audit-logs?${queryParams.toString()}`
  );
  if (!response.ok) {
    console.error("Failed to fetch audit logs");
    return [];
  }
  return response.json();
};

// Fetch validation configuration for a trading partner
export const fetchValidationConfig = async (partnerId) => {
  const response = await fetch(
    `http://localhost:8080/api/trading-partners/${partnerId}/validation-config`
  );
  if (!response.ok) {
    throw new Error("Failed to fetch validation config");
  }
  return response.json();
};

// Update validation configuration for a trading partner
export const updateValidationConfig = async (partnerId, config) => {
  const response = await fetch(
    `http://localhost:8080/api/trading-partners/${partnerId}/validation-config`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(config),
    }
  );
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.message || "Failed to update validation config");
  }
  return response.json();
};

// Fetch dashboard statistics
export const fetchDashboardStats = async () => {
  try {
    const response = await fetch("http://localhost:8080/api/dashboard/stats");
    if (!response.ok) {
      console.error("Failed to fetch dashboard stats");
      return null;
    }
    return response.json();
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    return null;
  }
};

// Fetch runtime monitoring data
export const fetchRuntimeData = async () => {
  try {
    const response = await fetch("http://localhost:8080/api/runtime/monitor");
    if (!response.ok) {
      console.error("Failed to fetch runtime data");
      return null;
    }
    return response.json();
  } catch (error) {
    console.error("Error fetching runtime data:", error);
    return null;
  }
};

// Fetch error queue data
export const fetchErrorQueue = async (filters = {}) => {
  try {
    const queryParams = new URLSearchParams(filters);
    const response = await fetch(
      `http://localhost:8080/api/errors?${queryParams.toString()}`
    );
    if (!response.ok) {
      console.error("Failed to fetch error queue");
      return [];
    }
    return response.json();
  } catch (error) {
    console.error("Error fetching error queue:", error);
    return [];
  }
};

export async function fetchFiles(partner, folder) {
  try {
    const res = await fetch(
      `http://localhost:8080/api/files/${partner}/${folder}`
    );
    if (!res.ok) throw new Error("Failed fetching files");
    return await res.json();
  } catch (err) {
    console.error("❌ fetchFiles Error:", err);
    throw err;
  }
}

// Upload file to a specific trading partner's folder
export async function uploadFile(partner, folder, file) {
  try {
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(
      `http://localhost:8080/api/files/${partner}/${folder}/upload`,
      {
        method: "POST",
        body: formData,
      }
    );

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(errorText || "Failed to upload file");
    }

    return await res.json();
  } catch (err) {
    console.error("❌ uploadFile Error:", err);
    throw err;
  }
}
// DELETE FILE
export async function deleteFile(partner, folder, fileName) {
  try {
    const res = await fetch(
      `http://localhost:8080/api/files/${partner}/${folder}/${fileName}`,
      { method: "DELETE" }
    );

    if (!res.ok) throw new Error(await res.text());
    return await res.json();
  } catch (err) {
    console.error("❌ deleteFile Error:", err);
    throw err;
  }
}

// FETCH FILE CONTENT (for viewing/downloading)
export async function fetchFileContent(partner, folder, fileName) {
  try {
    const res = await fetch(
      `http://localhost:8080/api/files/${partner}/${folder}/${fileName}/content`
    );
    if (!res.ok) {
      // Try alternative endpoint if content endpoint doesn't exist
      const altRes = await fetch(
        `http://localhost:8080/api/files/${partner}/${folder}/${fileName}?content=true`
      );
      if (!altRes.ok) throw new Error("Failed to fetch file content");
      return await altRes.text();
    }
    return await res.text();
  } catch (err) {
    console.error("❌ fetchFileContent Error:", err);
    throw err;
  }
}
