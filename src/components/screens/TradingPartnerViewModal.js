import React from "react";
import { fetchTradingPartnerById } from "../../utils/api";

const TradingPartnerViewModal = ({ partnerId, partnerData, onClose }) => {
  const [loading, setLoading] = React.useState(false);
  const [partner, setPartner] = React.useState(partnerData);
  const [error, setError] = React.useState(null);

  React.useEffect(() => {
    if (partnerId && !partnerData) {
      loadPartner();
    }
  }, [partnerId]);

  const loadPartner = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchTradingPartnerById(partnerId);
      setPartner(data);
    } catch (err) {
      setError(err.message || "Failed to load trading partner details");
    } finally {
      setLoading(false);
    }
  };

  if (!partner && loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4">
          <div className="text-center py-8">
            <div className="text-sm text-slate-600">Loading partner details...</div>
          </div>
        </div>
      </div>
    );
  }

  if (error && !partner) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold text-slate-900">
              Trading Partner Details
            </h2>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600"
            >
              ✕
            </button>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="text-sm text-red-700">{error}</div>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              onClick={onClose}
              className="btn-compact bg-slate-600 text-white rounded-md hover:bg-slate-700"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  const partnerInfo = partner || partnerData;
  const transactions = partnerInfo?.transactionTypes
    ? partnerInfo.transactionTypes.split(",")
    : partnerInfo?.transactions || [];
  const snipLevels = partnerInfo?.snipLevels
    ? partnerInfo.snipLevels.split(",")
    : [];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto p-4">
      <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 my-8 shadow-xl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-slate-900">
            Trading Partner Details
          </h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-2xl leading-none"
          >
            ✕
          </button>
        </div>

        <div className="space-y-6 max-h-[calc(100vh-200px)] overflow-y-auto">
          {/* Basic Information */}
          <div className="border-b border-slate-200 pb-4">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">
              Basic Information
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-slate-500">Partner Name</label>
                <div className="text-sm font-medium text-slate-900">
                  {partnerInfo?.tradingPartnerName || partnerInfo?.name || "N/A"}
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-500">Partner ID</label>
                <div className="text-sm font-medium text-slate-900 font-mono">
                  {partnerInfo?.tradingPartnerId || partnerInfo?.id || "N/A"}
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-500">Status</label>
                <div>
                  <span
                    className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                      partnerInfo?.isActive === false ||
                      partnerInfo?.status === "Inactive"
                        ? "bg-red-100 text-red-700"
                        : partnerInfo?.status === "Maintenance"
                        ? "bg-amber-100 text-amber-700"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    {partnerInfo?.isActive === false ||
                    partnerInfo?.status === "Inactive"
                      ? "Inactive"
                      : partnerInfo?.status || "Active"}
                  </span>
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-500">Communication Mode</label>
                <div className="text-sm font-medium text-slate-900">
                  {partnerInfo?.communicationMode || "N/A"}
                </div>
              </div>
            </div>
          </div>

          {/* Contact Information */}
          {(partnerInfo?.contactName ||
            partnerInfo?.primaryContactName ||
            partnerInfo?.contactEmail ||
            partnerInfo?.primaryContactEmail ||
            partnerInfo?.contactPhone ||
            partnerInfo?.primaryContactPhone) && (
            <div className="border-b border-slate-200 pb-4">
              <h3 className="text-sm font-semibold text-slate-700 mb-3">
                Contact Information
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-500">Contact Name</label>
                  <div className="text-sm font-medium text-slate-900">
                    {partnerInfo?.contactName ||
                      partnerInfo?.primaryContactName ||
                      "N/A"}
                  </div>
                </div>
                <div>
                  <label className="text-xs text-slate-500">Contact Email</label>
                  <div className="text-sm font-medium text-slate-900">
                    {partnerInfo?.contactEmail ||
                      partnerInfo?.primaryContactEmail ||
                      "N/A"}
                  </div>
                </div>
                <div>
                  <label className="text-xs text-slate-500">Contact Phone</label>
                  <div className="text-sm font-medium text-slate-900">
                    {partnerInfo?.contactPhone ||
                      partnerInfo?.primaryContactPhone ||
                      "N/A"}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Transaction Types */}
          <div className="border-b border-slate-200 pb-4">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">
              Transaction Types
            </h3>
            <div className="flex flex-wrap gap-2">
              {transactions.length > 0 ? (
                transactions.map((t) => (
                  <span
                    key={t}
                    className="px-2 py-1 bg-indigo-100 text-indigo-700 rounded text-xs font-medium"
                  >
                    {t}
                  </span>
                ))
              ) : (
                <span className="text-sm text-slate-500">No transactions configured</span>
              )}
            </div>
          </div>

          {/* SNIP Levels */}
          <div className="border-b border-slate-200 pb-4">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">
              SNIP Levels
            </h3>
            <div className="flex flex-wrap gap-2">
              {snipLevels.length > 0 ? (
                snipLevels.map((level) => (
                  <span
                    key={level}
                    className="px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs font-medium"
                  >
                    Level {level}
                  </span>
                ))
              ) : (
                <span className="text-sm text-slate-500">No SNIP levels configured</span>
              )}
            </div>
          </div>

          {/* HIPAA Edit Level */}
          {partnerInfo?.hipaaEditLevel && (
            <div className="border-b border-slate-200 pb-4">
              <h3 className="text-sm font-semibold text-slate-700 mb-3">
                HIPAA Edit Level
              </h3>
              <div>
                <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium capitalize">
                  {partnerInfo.hipaaEditLevel}
                </span>
              </div>
            </div>
          )}

          {/* Additional Information */}
          <div>
            <h3 className="text-sm font-semibold text-slate-700 mb-3">
              Additional Information
            </h3>
            <div className="grid grid-cols-2 gap-4">
              {partnerInfo?.direction && (
                <div>
                  <label className="text-xs text-slate-500">Direction</label>
                  <div className="text-sm font-medium text-slate-900">
                    {partnerInfo.direction}
                  </div>
                </div>
              )}
              {partnerInfo?.gsCode && (
                <div>
                  <label className="text-xs text-slate-500">GS Code</label>
                  <div className="text-sm font-medium text-slate-900 font-mono">
                    {partnerInfo.gsCode}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end border-t border-slate-200 pt-4">
          <button
            onClick={onClose}
            className="btn-compact bg-slate-600 text-white rounded-md hover:bg-slate-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default TradingPartnerViewModal;

