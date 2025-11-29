import React, { useState, useEffect } from "react";
import { EDIParser } from "../utils/ediParser";
import "./Dashboard.css";
import { ROLE_PERMISSIONS } from "./screens/constants";
import DashboardScreen from "./screens/DashboardScreen";
import TradingPartnersScreen from "./screens/TradingPartnersScreen";
import FileExplorerScreen from "./screens/FileExplorerScreen";
import RuntimeMonitorScreen from "./screens/RuntimeMonitorScreen";
import ErrorQueueScreen from "./screens/ErrorQueueScreen";
import UserManagementScreen from "./screens/UserManagementScreen";
import LogScreen from "./screens/LogScreen";
import ViewDataScreen from "./screens/ViewDataScreen";
import FileDetailsModal from "./screens/FileDetailsModal";
import EDIViewerScreen from "./screens/EDIViewerScreen";
import { fetchTradingPartners, fetchFileContent } from "../utils/api";

const colorClasses = {
  indigo: "bg-indigo-600",
  green: "bg-green-600",
  orange: "bg-orange-600",
  purple: "bg-purple-600",
  blue: "bg-blue-600",
  red: "bg-red-600",
  amber: "bg-amber-600",
  pink: "bg-pink-600",
};

const Dashboard = ({ onLogout, user: initialUser }) => {
  const [activeScreen, setActiveScreen] = useState("dashboard");
  const [fileContent, setFileContent] = useState("");
  const [parsedData, setParsedData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [validationLevel, setValidationLevel] = useState(5);
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileDetailsModalOpen, setFileDetailsModalOpen] = useState(false);
  const [activeFileTab, setActiveFileTab] = useState("inbound");
  const [lastSync, setLastSync] = useState(Date.now());
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  // Trading Partners State - fetched from API
  const [tradingPartners, setTradingPartners] = useState([]);
  const [loadingPartners, setLoadingPartners] = useState(false);

  // Users State with RBAC
  const [users, setUsers] = useState([
    {
      id: 1,
      name: "Srikanth",
      email: "srikanth@edigateway.com",
      role: "EDI Admin",
      lastLogin: Date.now(),
      status: "Active",
      initials: "SK",
      color: "indigo",
    },
    {
      id: 2,
      name: "Sarah Kim",
      email: "sarah.kim@edigateway.com",
      role: "Business User",
      lastLogin: Date.now() - 7200000,
      status: "Active",
      initials: "SK",
      color: "green",
    },
    {
      id: 3,
      name: "Michael Patel",
      email: "michael.patel@edigateway.com",
      role: "Support / Ops",
      lastLogin: Date.now() - 18000000,
      status: "Active",
      initials: "MP",
      color: "orange",
    },
  ]);

  // Current user - use initialUser from login, or find in users array, or default to first admin
  const [currentUser, setCurrentUser] = useState(() => {
    if (initialUser) {
      // Check if user exists in users array by email
      const existingUser = users.find((u) => u.email === initialUser.email);
      if (existingUser) {
        return existingUser;
      }
      // If logged in user is not in users array, add them
      return initialUser;
    }
    // Fallback to first admin or first user
    return users.find((u) => u.role === "EDI Admin") || users[0];
  });

  // Update current user when initialUser changes (e.g., on login)
  useEffect(() => {
    if (initialUser) {
      // Check if user exists in users array by email
      const existingUser = users.find(
        (u) => u.email.toLowerCase() === initialUser.email.toLowerCase()
      );
      if (existingUser) {
        setCurrentUser(existingUser);
      } else {
        // If logged in user is not in users array, add them and set as current user
        setUsers((prev) => {
          const userExists = prev.find(
            (u) => u.email.toLowerCase() === initialUser.email.toLowerCase()
          );
          if (!userExists) {
            return [...prev, initialUser];
          }
          return prev;
        });
        setCurrentUser(initialUser);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUser]);

  // Get current user permissions - use custom permissions if available, otherwise use role defaults
  const userPermissions =
    currentUser?.customPermissions &&
    Object.keys(currentUser.customPermissions).length > 0
      ? currentUser.customPermissions
      : ROLE_PERMISSIONS[currentUser?.role] ||
        ROLE_PERMISSIONS["Business User"];

  // Check if user has permission for a screen
  const canAccessScreen = (screen) => {
    const permissionMap = {
      dashboard: "viewDashboard",
      "trading-partners": "manageTradingPartners",
      "file-explorer": "viewFiles",
      "edi-viewer": "viewFiles",
      "runtime-monitor": "viewRuntimeMonitor",
      "error-queue": "viewErrorQueue",
      "user-management": "manageUsers",
      "log": "viewLog",
      "view-data": "viewData",
    };
    return userPermissions[permissionMap[screen]] !== false;
  };

  // Fetch trading partners from API
  useEffect(() => {
    const loadTradingPartners = async () => {
      setLoadingPartners(true);
      try {
        const partners = await fetchTradingPartners();
        // Transform API data to match expected format
        const formattedPartners = Array.isArray(partners)
          ? partners.map((partner) => ({
              id: partner.id || partner.partner_id || partner.tradingPartnerId || `TP-${partner.id}`,
              name: partner.name || partner.trading_partner_name || partner.tradingPartnerName || "Unknown",
              tradingPartnerName: partner.tradingPartnerName || partner.trading_partner_name || partner.name,
              tradingPartnerId: partner.tradingPartnerId || partner.id || partner.partner_id,
              isaId: partner.isa_id || partner.isaId || "",
              gsCode: partner.gs_code || partner.gsCode || "",
              transactions: Array.isArray(partner.transactions)
                ? partner.transactions
                : partner.transaction_types
                ? partner.transaction_types.split(",")
                : [],
              direction: partner.direction || "Both",
              snip: partner.snip_level || partner.snip || "L1",
              status: partner.status || "Active",
              filesCount: partner.files_count || 0,
              successRate: partner.success_rate || 0,
              avgTime: partner.avg_time || "0s",
              lastFile: partner.last_file || "N/A",
            }))
          : [];
        setTradingPartners(formattedPartners);
      } catch (error) {
        console.error("Failed to fetch trading partners:", error);
        // Keep empty array on error, or use fallback data
      } finally {
        setLoadingPartners(false);
      }
    };

    loadTradingPartners();
    // Refresh every 30 seconds
    const interval = setInterval(loadTradingPartners, 30000);
    return () => clearInterval(interval);
  }, []);

  // Update last sync time every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setLastSync(Date.now());
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const formatTimeAgo = (timestamp) => {
    const seconds = Math.floor((Date.now() - timestamp) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const formatLastSync = () => {
    const seconds = Math.floor((Date.now() - lastSync) / 1000);
    return `${seconds}s ago`;
  };

  const handleFileUpload = (file) => {
    setLoading(true);

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target.result;
      setFileContent(content);

      // Add file to files list
      const newFile = {
        id: Date.now().toString(),
        name: file.name,
        content: content,
        partner: "Unknown",
        type: detectTransactionType(content),
        records: 0,
        size: file.size,
        received: new Date(),
        status: "processing",
        parsedData: null,
      };

      try {
        const parser = new EDIParser(content);
        const result = parser.parse();

        if (result.success) {
          setParsedData(result);
          newFile.parsedData = result;
          newFile.records = result.summary.totalTransactions || 0;
          newFile.status = "processed";
          newFile.partner = extractPartnerName(result);
        } else {
          newFile.status = "failed";
        }
      } catch (err) {
        newFile.status = "failed";
      } finally {
        setLoading(false);
      }

      setFiles((prev) => [newFile, ...prev]);
    };

    reader.onerror = () => {
      setLoading(false);
    };

    reader.readAsText(file);
  };

  const detectTransactionType = (content) => {
    const stMatch = content.match(/ST\*(\d{3})/);
    if (stMatch) {
      const type = stMatch[1];
      if (type === "837") {
        const subtypeMatch = content.match(/ST\*837([IPD])/);
        return subtypeMatch ? `837${subtypeMatch[1]}` : "837";
      }
      return type;
    }
    return "Unknown";
  };

  const extractPartnerName = (parsedData) => {
    try {
      if (parsedData?.data?.interchange?.receiverId) {
        const receiverId = parsedData.data.interchange.receiverId;
        // Map common IDs to partner names
        const partnerMap = {
          87726: "UnitedHealthcare",
          BCBS001: "Blue Cross Blue Shield",
          60054: "Aetna",
          62308: "Cigna",
          61101: "Humana",
        };
        return partnerMap[receiverId] || receiverId;
      }
    } catch (e) {
      // Ignore errors
    }
    return "Unknown";
  };

  const showFileDetails = async (file) => {
    setSelectedFile(file);
    setLoading(true);
    
    let content = file.content;
    let parsed = file.parsedData;
    
    // If file doesn't have content, try to fetch it from API based on file info
    if (!content) {
      const fileName = file.fileName || file.name;
      const partnerName = file.partner;
      const folder = file.status === "failed" || file.errorMessage ? "error" : "inbound";
      
      if (fileName && partnerName) {
        try {
          // Try fetching from the appropriate folder
          content = await fetchFileContent(partnerName, folder, fileName);
        } catch (error) {
          console.error("Failed to fetch file content:", error);
          // If error folder fails, try inbound folder as fallback
          if (folder === "error") {
            try {
              content = await fetchFileContent(partnerName, "inbound", fileName);
            } catch (e) {
              console.error("Failed to fetch from inbound folder:", e);
            }
          }
        }
      }
    }
    
    if (content) {
      setFileContent(content);
      if (parsed) {
        setParsedData(parsed);
      } else {
        // Try to parse the content
        try {
          const parser = new EDIParser(content);
          const result = parser.parse();
          if (result.success) {
            setParsedData(result);
          } else {
            // Even if parsing fails, store the error result
            setParsedData(result);
          }
        } catch (e) {
          // Store error info for display
          setParsedData({
            success: false,
            error: e.message || "Failed to parse EDI file",
            errorDetails: e.toString(),
          });
        }
      }
    } else {
      // If no content available, still keep error info if it's an error file
      if (file.errorMessage || file.status === "failed") {
        // Store error info in parsedData for display
        setParsedData({
          success: false,
          error: file.errorMessage || "Failed to process EDI file",
          errorMessage: file.errorMessage,
          errorType: file.errorType,
          errorDetails: file.errorDetails,
        });
      }
      setFileContent("");
    }
    
    setLoading(false);
    setFileDetailsModalOpen(true);
  };

  const getScreenTitle = () => {
    const titles = {
      dashboard: "Dashboard",
      "trading-partners": "Trading Partners",
      "file-explorer": "File Explorer",
      "edi-viewer": "EDI Viewer",
      "runtime-monitor": "Runtime Monitor",
      "error-queue": "Error Queue",
      "user-management": "User Management",
      "log": "Log",
    };
    return titles[activeScreen] || "Dashboard";
  };

  const inboundCount = files.filter((f) => f.folder === "inbound").length;
  const outboundCount = files.filter((f) => f.folder === "outbound").length;
  const errorCount = files.filter((f) => f.folder === "error").length;

  const getFilteredFiles = () => {
    if (activeFileTab === "inbound") {
      return files.filter(
        (f) => f.status === "processed" || f.status === "processing"
      );
    } else if (activeFileTab === "outbound") {
      return files.filter((f) => f.status === "outbound");
    } else if (activeFileTab === "errors") {
      return files.filter((f) => f.status === "failed");
    }
    return [];
  };

  return (
    <div className="bg-slate-50 text-slate-900 min-h-screen">
      {/* Sidebar */}
      <aside className="sidebar-compact fixed left-0 top-0 h-full bg-slate-900 text-white overflow-y-auto scrollbar-thin z-50">
        <div className="p-4 border-b border-slate-700">
          <button
            onClick={() => {
              if (canAccessScreen("dashboard")) {
                setActiveScreen("dashboard");
              }
            }}
            className="flex items-center space-x-2 w-full text-left hover:opacity-80 transition-opacity cursor-pointer"
          >
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-sm font-bold">
              EDI
            </div>
            <div className="nav-text">
              <div className="font-bold text-sm">EDI Gateway</div>
              <div className="text-xs text-slate-400">v2.1.4</div>
            </div>
          </button>
        </div>
        <nav className="p-2 space-y-4">
          {/* Management Section */}
          <div>
            <div className="px-3 py-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Management
            </div>
            <div className="mt-1 space-y-1">
              {[
                { id: "dashboard", icon: "📊", label: "Dashboard" },
                { id: "trading-partners", icon: "🤝", label: "Partners" },
                { id: "file-explorer", icon: "📁", label: "Files" },
                { id: "edi-viewer", icon: "👁️", label: "Viewer" },
                { id: "runtime-monitor", icon: "⚡", label: "Runtime" },
                { id: "error-queue", icon: "⚠️", label: "Errors" },
                { id: "user-management", icon: "👥", label: "Users" },
                { id: "log", icon: "📋", label: "Log" },
              ]
                .filter((item) => canAccessScreen(item.id))
                .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`nav-item flex items-center space-x-3 px-3 py-2 rounded-lg text-sm hover:bg-slate-800 transition-colors w-full text-left ${
                      activeScreen === item.id ? "bg-indigo-600" : ""
                    }`}
                    onClick={() => {
                      if (canAccessScreen(item.id)) {
                        setActiveScreen(item.id);
                      }
                    }}
                  >
                    <span className="text-lg">{item.icon}</span>
                    <span className="nav-text">{item.label}</span>
                  </button>
                ))}
            </div>
          </div>

          {/* View Data Section */}
          <div>
            <div className="px-3 py-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wider">
              View Data
            </div>
            <div className="mt-1 space-y-1">
              {[{ id: "view-data", icon: "📊", label: "Database Tables" }]
                .filter((item) => canAccessScreen(item.id))
                .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`nav-item flex items-center space-x-3 px-3 py-2 rounded-lg text-sm hover:bg-slate-800 transition-colors w-full text-left ${
                      activeScreen === item.id ? "bg-indigo-600" : ""
                    }`}
                    onClick={() => {
                      if (canAccessScreen(item.id)) {
                        setActiveScreen(item.id);
                      }
                    }}
                  >
                    <span className="text-lg">{item.icon}</span>
                    <span className="nav-text">{item.label}</span>
                  </button>
                ))}
            </div>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="main-compact">
        {/* Top Bar */}
        <header className="bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between sticky top-0 z-40">
          <div className="flex items-center space-x-4">
            <h1 className="text-lg font-bold text-slate-900">
              {getScreenTitle()}
            </h1>
            <div className="flex items-center space-x-2 text-xs">
              <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full font-medium">
                ● Live
              </span>
              <span className="text-slate-500">
                Last sync: {formatLastSync()}
              </span>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <button className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors">
              <svg
                className="w-5 h-5 text-slate-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                ></path>
              </svg>
            </button>
            <div className="flex items-center space-x-2 pl-3 border-l border-slate-200 relative">
              <div className="text-right">
                <div className="text-xs font-medium text-slate-900">
                  {currentUser?.name || "User"}
                </div>
                <div className="text-xs text-slate-500">
                  {currentUser?.role || "User"}
                </div>
              </div>
              <button
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                className={`w-8 h-8 ${
                  colorClasses[currentUser?.color] || colorClasses.indigo
                } rounded-lg flex items-center justify-center text-white text-xs font-bold hover:opacity-80 transition-opacity cursor-pointer relative`}
              >
                {currentUser?.initials || "U"}
              </button>
              {showUserDropdown && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowUserDropdown(false)}
                  ></div>
                  <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-lg shadow-lg border border-slate-200 z-20 py-1">
                    <div className="px-4 py-2 border-b border-slate-200">
                      <div className="text-xs font-semibold text-slate-900">
                        {currentUser?.name || "User"}
                      </div>
                      <div className="text-xs text-slate-500">
                        {currentUser?.email || ""}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        if (canAccessScreen("dashboard")) {
                          setActiveScreen("dashboard");
                        }
                        setShowUserDropdown(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 transition-colors flex items-center space-x-2"
                    >
                      <span>🏠</span>
                      <span>Dashboard</span>
                    </button>
                    {canAccessScreen("user-management") && (
                      <button
                        onClick={() => {
                          setActiveScreen("user-management");
                          setShowUserDropdown(false);
                        }}
                        className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 transition-colors flex items-center space-x-2"
                      >
                        <span>👤</span>
                        <span>Profile</span>
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setShowUserDropdown(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 transition-colors flex items-center space-x-2"
                    >
                      <span>⚙️</span>
                      <span>Settings</span>
                    </button>
                    <div className="border-t border-slate-200 my-1"></div>
                    <button
                      onClick={() => {
                        setShowUserDropdown(false);
                        onLogout();
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-red-600 hover:bg-red-50 transition-colors flex items-center space-x-2"
                    >
                      <span>🚪</span>
                      <span>Logout</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <div className="p-4">
          {/* Dashboard Screen */}
          {activeScreen === "dashboard" && canAccessScreen("dashboard") && (
            <DashboardScreen
              files={files}
              formatTimeAgo={formatTimeAgo}
              tradingPartners={tradingPartners}
              onPartnerClick={(partner) => {
                if (canAccessScreen("trading-partners")) {
                  setActiveScreen("trading-partners");
                }
              }}
            />
          )}

          {/* Trading Partners Screen */}
          {activeScreen === "trading-partners" &&
            canAccessScreen("trading-partners") && (
              <TradingPartnersScreen
                tradingPartners={tradingPartners}
                setTradingPartners={setTradingPartners}
                userPermissions={userPermissions}
                onPartnerAdded={async () => {
                  // Refresh trading partners from API after adding a new one
                  try {
                    const partners = await fetchTradingPartners();
                    const formattedPartners = Array.isArray(partners)
                      ? partners.map((partner) => ({
                          id:
                            partner.id ||
                            partner.partner_id ||
                            `TP-${partner.id}`,
                          name:
                            partner.name ||
                            partner.trading_partner_name ||
                            "Unknown",
                          isaId: partner.isa_id || partner.isaId || "",
                          gsCode: partner.gs_code || partner.gsCode || "",
                          transactions: Array.isArray(partner.transactions)
                            ? partner.transactions
                            : partner.transaction_types
                            ? partner.transaction_types.split(",")
                            : [],
                          direction: partner.direction || "Both",
                          snip: partner.snip_level || partner.snip || "L1",
                          status: partner.status || "Active",
                          filesCount: partner.files_count || 0,
                          successRate: partner.success_rate || 0,
                          avgTime: partner.avg_time || "0s",
                          lastFile: partner.last_file || "N/A",
                        }))
                      : [];
                    setTradingPartners(formattedPartners);
                  } catch (error) {
                    console.error("Failed to refresh trading partners:", error);
                  }
                }}
              />
            )}

          {/* File Explorer Screen */}
          {activeScreen === "file-explorer" &&
            canAccessScreen("file-explorer") && (
              <FileExplorerScreen
                files={files}
                setFiles={setFiles}
                activeFileTab={activeFileTab}
                setActiveFileTab={setActiveFileTab}
                onFileUpload={
                  userPermissions.uploadFiles ? handleFileUpload : null
                }
                loading={loading}
                showFileDetails={showFileDetails}
                getFilteredFiles={getFilteredFiles}
                formatTimeAgo={formatTimeAgo}
                tradingPartners={tradingPartners}
              />
            )}

          {/* EDI Viewer Screen */}
          {activeScreen === "edi-viewer" &&
            canAccessScreen("edi-viewer") && (
              <EDIViewerScreen
                tradingPartners={tradingPartners}
                validationLevel={validationLevel}
              />
            )}

          {/* Runtime Monitor Screen */}
          {activeScreen === "runtime-monitor" &&
            canAccessScreen("runtime-monitor") && (
              <RuntimeMonitorScreen
                files={files}
                formatTimeAgo={formatTimeAgo}
                tradingPartners={tradingPartners}
              />
            )}

          {/* Error Queue Screen */}
          {activeScreen === "error-queue" && canAccessScreen("error-queue") && (
              <ErrorQueueScreen
                files={files}
                showFileDetails={showFileDetails}
                formatTimeAgo={formatTimeAgo}
                userPermissions={userPermissions}
                tradingPartners={tradingPartners}
              />
          )}


          {/* User Management Screen */}
          {activeScreen === "user-management" &&
            canAccessScreen("user-management") && (
              <UserManagementScreen
                users={users}
                setUsers={setUsers}
                currentUser={currentUser}
                setCurrentUser={setCurrentUser}
                ROLE_PERMISSIONS={ROLE_PERMISSIONS}
              />
            )}

          {/* Log Screen */}
          {activeScreen === "log" && canAccessScreen("log") && (
            <LogScreen />
          )}

          {/* View Data Screen */}
          {activeScreen === "view-data" && canAccessScreen("view-data") && (
            <ViewDataScreen />
          )}

          {/* Access Denied Message */}
          {!canAccessScreen(activeScreen) && (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div className="text-4xl mb-2">🔒</div>
                <div className="text-lg font-bold text-slate-900 mb-2">
                  Access Denied
                </div>
                <div className="text-sm text-slate-600">
                  You don't have permission to access this screen.
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* File Details Modal */}
      {fileDetailsModalOpen && selectedFile && (
        <FileDetailsModal
          file={selectedFile}
          fileContent={fileContent}
          parsedData={parsedData}
          onClose={() => {
            setFileDetailsModalOpen(false);
            setSelectedFile(null);
          }}
          validationLevel={validationLevel}
        />
      )}
    </div>
  );
};

export default Dashboard;

