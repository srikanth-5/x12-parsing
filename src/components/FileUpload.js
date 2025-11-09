import React, { useRef } from "react";
import "./FileUpload.css";

const FileUpload = ({ onFileUpload, loading }) => {
  const fileInputRef = useRef(null);
  const dragCounter = useRef(0);

  const handleFileSelect = (file) => {
    if (
      file &&
      (file.type === "text/plain" ||
        file.name.endsWith(".txt") ||
        file.name.endsWith(".edi") ||
        file.name.endsWith(".x12"))
    ) {
      onFileUpload(file);
    } else {
      alert("Please select a valid EDI file (.txt, .edi, or .x12)");
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current++;
    e.currentTarget.classList.add("drag-over");
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current--;
    if (dragCounter.current === 0) {
      e.currentTarget.classList.remove("drag-over");
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.classList.remove("drag-over");
    dragCounter.current = 0;

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleFileInputChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  return (
    <div className="file-upload-container">
      <div
        className="file-upload-area"
        onDragOver={handleDragOver}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !loading && fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.edi,.x12,text/plain"
          onChange={handleFileInputChange}
          style={{ display: "none" }}
          disabled={loading}
        />

        <div className="upload-content">
          <div className="upload-icon">
            {loading ? (
              <div className="spinner"></div>
            ) : (
              <svg
                width="64"
                height="64"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="17 8 12 3 7 8"></polyline>
                <line x1="12" y1="3" x2="12" y2="15"></line>
              </svg>
            )}
          </div>
          <h3>{loading ? "Processing..." : "Upload EDI File"}</h3>
          <p>Drag and drop your EDI file here, or click to browse</p>
          <p className="file-formats">Supports: .txt, .edi, .x12 files</p>
        </div>
      </div>
    </div>
  );
};

export default FileUpload;
