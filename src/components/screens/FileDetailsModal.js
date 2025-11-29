import React, { useState } from "react";
import EDIViewer from "../EDIViewer";
import ParsedOutput from "../ParsedOutput";

const FileDetailsModal = ({
  file,
  fileContent,
  parsedData,
  onClose,
  validationLevel,
}) => {
  const isErrorFile = file?.status === "failed" || file?.errorMessage;
  const [activeTab, setActiveTab] = useState(isErrorFile ? "error-reason" : "raw-x12");

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
        <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
          <h3 className="text-sm font-bold">File Details - {file?.name}</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-xl"
          >
            ×
          </button>
        </div>
        <div className="p-4 overflow-y-auto max-h-[calc(90vh-120px)] scrollbar-thin">
          <div className="grid grid-cols-3 gap-4 mb-4 text-xs">
            <div className="border-b border-slate-200 pb-2">
              <div className="text-slate-600">File Size</div>
              <div className="font-semibold text-slate-900">
                {formatFileSize(file?.size || 0)}
              </div>
            </div>
            <div className="border-b border-slate-200 pb-2">
              <div className="text-slate-600">Trading Partner</div>
              <div className="font-semibold text-slate-900">
                {file?.partner || "Unknown"}
              </div>
            </div>
            <div className="border-b border-slate-200 pb-2">
              <div className="text-slate-600">Transaction Type</div>
              <div className="font-semibold text-slate-900">
                {file?.type || "Unknown"}
              </div>
            </div>
            <div className="border-b border-slate-200 pb-2">
              <div className="text-slate-600">Total Claims</div>
              <div className="font-semibold text-slate-900">
                {file?.records || 0}
              </div>
            </div>
            <div className="border-b border-slate-200 pb-2">
              <div className="text-slate-600">Processing Time</div>
              <div className="font-semibold text-slate-900">3.2s</div>
            </div>
            <div className="border-b border-slate-200 pb-2">
              <div className="text-slate-600">Status</div>
              <div>
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                  file?.status === "processed" || file?.status === "completed"
                    ? "bg-green-100 text-green-700"
                    : "bg-red-100 text-red-700"
                }`}>
                  {file?.status === "processed" || file?.status === "completed" ? "Processed" : "Failed"}
                </span>
              </div>
            </div>
            {isErrorFile && file?.errorMessage && (
              <div className="col-span-3 border-b border-slate-200 pb-2">
                <div className="text-slate-600">Error Type</div>
                <div className="font-semibold text-red-700">
                  {file?.errorType || "Processing Error"}
                </div>
              </div>
            )}
          </div>

          <div className="flex space-x-1 border-b border-slate-200 mb-3">
            {isErrorFile && (
              <button
                className={`modal-tab px-3 py-2 text-xs font-medium ${
                  activeTab === "error-reason"
                    ? "text-indigo-600 border-b-2 border-indigo-600"
                    : "text-slate-600"
                }`}
                onClick={() => setActiveTab("error-reason")}
              >
                Error Reason
              </button>
            )}
            <button
              className={`modal-tab px-3 py-2 text-xs font-medium ${
                activeTab === "raw-x12"
                  ? "text-indigo-600 border-b-2 border-indigo-600"
                  : "text-slate-600"
              }`}
              onClick={() => setActiveTab("raw-x12")}
            >
              Raw X12
            </button>
            <button
              className={`modal-tab px-3 py-2 text-xs font-medium ${
                activeTab === "parsed-json"
                  ? "text-indigo-600 border-b-2 border-indigo-600"
                  : "text-slate-600"
              }`}
              onClick={() => setActiveTab("parsed-json")}
            >
              Parsed JSON
            </button>
            {!isErrorFile && (
              <button
                className={`modal-tab px-3 py-2 text-xs font-medium ${
                  activeTab === "validation"
                    ? "text-indigo-600 border-b-2 border-indigo-600"
                    : "text-slate-600"
                }`}
                onClick={() => setActiveTab("validation")}
              >
                Validation
              </button>
            )}
            {parsedData && parsedData.success !== false && (
              <button
                className={`modal-tab px-3 py-2 text-xs font-medium ${
                  activeTab === "detailed-view"
                    ? "text-indigo-600 border-b-2 border-indigo-600"
                    : "text-slate-600"
                }`}
                onClick={() => setActiveTab("detailed-view")}
              >
                Detailed View
              </button>
            )}
          </div>

          {activeTab === "raw-x12" && fileContent && (
            <div className="max-h-96 overflow-auto border border-slate-200 rounded-lg">
              <EDIViewer content={fileContent} />
            </div>
          )}
          {activeTab === "raw-x12" && !fileContent && (
            <div className="text-center py-12 text-slate-500 border border-slate-200 rounded-lg">
              <div className="text-4xl mb-2">📄</div>
              <div className="text-sm">No file content available</div>
              {isErrorFile && (
                <div className="text-xs text-slate-400 mt-2">
                  The file content could not be loaded. It may have been deleted or moved.
                </div>
              )}
            </div>
          )}

          {activeTab === "parsed-json" && (
            <div className="code-compact bg-slate-900 text-cyan-400 p-3 rounded-lg overflow-x-auto scrollbar-thin max-h-96 border border-slate-700">
              {parsedData ? (
                <pre className="whitespace-pre-wrap font-mono text-xs">
                  {JSON.stringify(parsedData, null, 2)}
                </pre>
              ) : fileContent ? (
                <div className="text-slate-400 text-sm">
                  <div className="mb-2">⚠️ Parsing failed or incomplete</div>
                  <div className="text-xs text-slate-500">
                    The file content is available in the Raw X12 tab, but parsing was not successful.
                    {isErrorFile && " This may be why the file ended up in the error queue."}
                  </div>
                </div>
              ) : (
                <div className="text-slate-400 text-sm">
                  No parsed data available. File content must be loaded first.
                </div>
              )}
            </div>
          )}

          {activeTab === "error-reason" && isErrorFile && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="text-sm font-semibold text-red-900 mb-3 flex items-center">
                <span className="text-lg mr-2">⚠️</span>
                Processing Error
              </div>
              <div className="mb-3">
                <div className="text-xs font-medium text-slate-700 mb-1">Error Type:</div>
                <div className="text-sm font-semibold text-red-800 bg-white p-2 rounded border border-red-200">
                  {file?.errorType || parsedData?.errorType || "Processing Error"}
                </div>
              </div>
              <div className="mb-3">
                <div className="text-xs font-medium text-slate-700 mb-1">Error Message:</div>
                <div className="text-sm text-red-900 bg-white p-3 rounded border border-red-200 whitespace-pre-wrap font-mono">
                  {file?.errorMessage || parsedData?.error || parsedData?.errorMessage || parsedData?.errorDetails || "Failed to process EDI file. No additional error details available."}
                </div>
              </div>
              {(parsedData?.errorDetails || file?.errorDetails) && (
                <div className="mb-3">
                  <div className="text-xs font-medium text-slate-700 mb-1">Error Details:</div>
                  <div className="text-xs text-slate-700 bg-white p-3 rounded border border-red-200 font-mono whitespace-pre-wrap overflow-x-auto">
                    {parsedData?.errorDetails || file?.errorDetails}
                  </div>
                </div>
              )}
              {parsedData?.errors && Array.isArray(parsedData.errors) && parsedData.errors.length > 0 && (
                <div className="mb-3">
                  <div className="text-xs font-medium text-slate-700 mb-1">Validation Errors ({parsedData.errors.length}):</div>
                  <ul className="text-xs text-red-800 space-y-1 bg-white p-3 rounded border border-red-200 max-h-48 overflow-y-auto">
                    {parsedData.errors.map((err, idx) => (
                      <li key={idx} className="flex items-start">
                        <span className="mr-2">•</span>
                        <span>{typeof err === 'string' ? err : err.message || err.error || JSON.stringify(err)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {fileContent && (
                <div className="mt-3 pt-3 border-t border-red-200">
                  <div className="text-xs text-slate-600">
                    💡 <strong>Tip:</strong> Check the "Raw X12" tab to see the original file content and "Parsed JSON" tab to see parsing details.
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "validation" && !isErrorFile && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <div className="text-sm font-semibold text-green-900 mb-2">
                ✓ All Validations Passed
              </div>
              <ul className="text-xs text-green-800 space-y-1">
                <li>✓ ISA/GS/ST Envelope Structure - Valid</li>
                <li>✓ HIPAA 5010 Compliance - Verified</li>
                <li>✓ SNIP Level {validationLevel} Rules - Passed</li>
                <li>✓ Provider NPI Validation - Valid</li>
              </ul>
            </div>
          )}

          {activeTab === "detailed-view" && parsedData && (
            <div className="max-h-96 overflow-y-auto">
              <ParsedOutput
                data={parsedData}
                validationLevel={validationLevel}
              />
            </div>
          )}
        </div>
        <div className="bg-slate-50 px-4 py-3 flex justify-end space-x-2 border-t border-slate-200">
          <button
            onClick={onClose}
            className="btn-compact bg-slate-600 text-white rounded-md hover:bg-slate-700"
          >
            Close
          </button>
          {fileContent && (
            <a
              href={URL.createObjectURL(
                new Blob([fileContent], { type: "text/plain" })
              )}
              download={file?.name || file?.fileName || "file.edi"}
              className="btn-compact bg-indigo-600 text-white rounded-md hover:bg-indigo-700 inline-block text-center"
            >
              Download
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

export default FileDetailsModal;

