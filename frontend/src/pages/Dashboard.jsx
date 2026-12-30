
import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";

import {
  BrainCircuit,
  LayoutDashboard,
  FolderOpen,
  CloudUpload,
  Sparkles,
  Cloud,
  FileText,
  LogOut,
  Menu,
  X,
  Search,
  Download,
  Trash2,
  Eye,
  LoaderCircle,
  RefreshCw,
  CheckCircle2,
  AlertTriangle
} from "lucide-react";

import toast from "react-hot-toast";
import api from "../services/api";

import AIAssistant from "../components/AIAssistant";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

function formatBytes(bytes) {
  if (!bytes) return "0 MB";

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function Dashboard() {

  // USER AND NAVIGATION STATES

  const [user, setUser] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(
    window.innerWidth > 850
  );
  const [activeTab, setActiveTab] = useState("Overview");
  const [error, setError] = useState("");

  // DOCUMENT STATES

  const [documents, setDocuments] = useState([]);
  const [documentStats, setDocumentStats] = useState(null);
  const [loadingDocuments, setLoadingDocuments] = useState(true);
  const [documentError, setDocumentError] = useState("");
  const [search, setSearch] = useState("");

  // UPLOAD STATES

  const [selectedFile, setSelectedFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // DOCUMENT ACTION STATES

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [preview, setPreview] = useState(null);

  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  // HANDLE API ERRORS

  const handleError = (err, fallback) => {

    if ([401, 403].includes(err.response?.status)) {
      sessionStorage.removeItem("token");
      navigate("/login");
      return;
    }

    const detail = err.response?.data?.detail;

    toast.error(
      typeof detail === "string" ? detail : fallback
    );
  };

  // LOAD DOCUMENTS AND STATISTICS

  const fetchDocuments = async () => {

    setLoadingDocuments(true);
    setDocumentError("");

    try {

      const [docsResponse, statsResponse] = await Promise.all([
        api.get("/documents/"),
        api.get("/documents/stats")
      ]);

      setDocuments(docsResponse.data);
      setDocumentStats(statsResponse.data);

    } catch (err) {

      setDocumentError("Unable to load documents.");
      handleError(err, "Unable to load documents.");

    } finally {

      setLoadingDocuments(false);

    }
  };

  // LOAD USER PROFILE

  useEffect(() => {

    api.get("/auth/me")
      .then((response) => {
        setUser(response.data);
        fetchDocuments();
      })
      .catch((err) => {

        if ([401, 403].includes(err.response?.status)) {
          sessionStorage.removeItem("token");
          navigate("/login");
        } else {
          setError("Unable to load your profile.");
        }

      });

  }, [navigate]);

  // LOGOUT

  const logout = () => {
    sessionStorage.removeItem("token");
    toast.success("Logged out successfully");
    navigate("/login");
  };

  // VALIDATE SELECTED FILE

  const selectFile = (file) => {

    if (!file || uploading) return;

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Only PDF files are allowed.");
      return;
    }

    if (file.size === 0) {
      toast.error("The selected file is empty.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      toast.error("Maximum file size is 10 MB.");
      return;
    }

    setSelectedFile(file);
    setUploadProgress(0);
  };

  // DRAG AND DROP

  const handleDrop = (event) => {

    event.preventDefault();
    setDragging(false);

    if (uploading) return;

    if (event.dataTransfer.files.length > 1) {
      toast.error("Please upload one PDF at a time.");
      return;
    }

    selectFile(event.dataTransfer.files[0]);
  };

  // UPLOAD DOCUMENT

  const uploadDocument = async () => {

    if (!selectedFile || uploading) return;

    const formData = new FormData();
    formData.append("file", selectedFile);

    setUploading(true);
    setUploadProgress(0);

    try {

      await api.post("/documents/upload", formData, {

        onUploadProgress: (event) => {

          if (event.total) {

            const progress = Math.round(
              (event.loaded * 100) / event.total
            );

            setUploadProgress(Math.min(progress, 99));

          }
        }
      });

      setUploadProgress(100);

      toast.success("Document uploaded successfully!");

      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      await fetchDocuments();

      setActiveTab("Documents");

    } catch (err) {

      handleError(err, "Document upload failed.");

    } finally {

      setUploading(false);

    }
  };

  // PREVIEW DOCUMENT

  const previewDocument = async (document) => {

    try {

      const response = await api.get(
        `/documents/${document.id}/download`
      );

      setPreview({
        filename: document.filename,
        url: response.data.download_url
      });

    } catch (err) {

      handleError(err, "Unable to preview document.");

    }
  };

  // DOWNLOAD DOCUMENT

  const downloadDocument = async (document) => {

    try {

      const response = await api.get(
        `/documents/${document.id}/download`
      );

      const link = window.document.createElement("a");

      link.href = response.data.download_url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.download = document.filename;

      window.document.body.appendChild(link);
      link.click();
      link.remove();

    } catch (err) {

      handleError(err, "Unable to open download link.");

    }
  };

  // DELETE DOCUMENT

  const deleteDocument = async () => {

    if (!deleteTarget || deleting) return;

    setDeleting(true);

    try {

      await api.delete(
        `/documents/${deleteTarget.id}`
      );

      toast.success("Document deleted successfully.");

      setDeleteTarget(null);

      await fetchDocuments();

    } catch (err) {

      handleError(err, "Unable to delete document.");

    } finally {

      setDeleting(false);

    }
  };

  // SIDEBAR MENU

  const menuItems = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Documents", icon: FolderOpen },
    { name: "Upload", icon: CloudUpload },
    { name: "AI Assistant", icon: Sparkles }
  ];

  // LIVE STATISTICS

  const stats = [
    {
      title: "Total Documents",
      value: documentStats?.total_documents ?? "—",
      icon: FileText,
      color: "pink"
    },
    {
      title: "AI Queries",
      value: "0",
      icon: Sparkles,
      color: "purple"
    },
    {
      title: "Cloud Storage",
      value: documentStats
        ? formatBytes(documentStats.total_storage_bytes)
        : "—",
      icon: Cloud,
      color: "peach"
    }
  ];

  // SEARCH DOCUMENTS

  const filteredDocuments = documents.filter((doc) =>
    doc.filename.toLowerCase().includes(
      search.toLowerCase().trim()
    )
  );

  // REUSABLE DOCUMENT LIST

  const renderDocuments = (items, title) => (

    <section className="documents-panel">

      <div className="documents-heading">

        <div>
          <h2>{title}</h2>
          <p>Manage your personal document library.</p>
        </div>

        <button
          className="icon-btn"
          onClick={fetchDocuments}
          aria-label="Refresh documents"
          title="Refresh documents"
          disabled={loadingDocuments}
        >
          <RefreshCw
            size={20}
            className={loadingDocuments ? "spinner" : ""}
          />
        </button>

      </div>

      {loadingDocuments ? (

        <div className="document-loading">
          <LoaderCircle className="spinner" size={32} />
          <p>Loading documents...</p>
        </div>

      ) : documentError ? (

        <div className="empty-state">
          <AlertTriangle size={38} />
          <h3>{documentError}</h3>
          <button
            className="small-primary-btn"
            onClick={fetchDocuments}
          >
            Try again
          </button>
        </div>

      ) : items.length === 0 ? (

        <div className="empty-state">

          <FolderOpen size={48} />

          <h3>
            {search && activeTab === "Documents"
              ? "No matching documents"
              : "No documents yet"}
          </h3>

          <p>
            {search && activeTab === "Documents"
              ? "Try searching with a different filename."
              : "Upload a PDF to start building your library."}
          </p>

          <button
            className="small-primary-btn"
            onClick={() => setActiveTab("Upload")}
          >
            <CloudUpload size={18} />
            Upload document
          </button>

        </div>

      ) : (

        <div className="document-list">

          {items.map((doc, index) => (

            <motion.div
              key={doc.id}
              className="document-row"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(index * 0.04, 0.3) }}
              whileHover={{ y: -2 }}
            >

              <div className="document-file-icon">
                <FileText size={26} />
              </div>

              <div className="document-info">

                <h4 title={doc.filename}>
                  {doc.filename}
                </h4>

                <p>
                  {formatBytes(doc.file_size)}
                  {" · "}
                  {new Date(doc.created_at).toLocaleDateString()}
                </p>

              </div>

              <span className="pdf-tag">PDF</span>

              <div className="document-actions">

                <button
                  className="document-action"
                  title="Preview PDF"
                  aria-label={`Preview ${doc.filename}`}
                  onClick={() => previewDocument(doc)}
                >
                  <Eye size={20} />
                </button>

                <button
                  className="document-action"
                  title="Download PDF"
                  aria-label={`Download ${doc.filename}`}
                  onClick={() => downloadDocument(doc)}
                >
                  <Download size={20} />
                </button>

                <button
                  className="document-action danger"
                  title="Delete PDF"
                  aria-label={`Delete ${doc.filename}`}
                  onClick={() => setDeleteTarget(doc)}
                >
                  <Trash2 size={20} />
                </button>

              </div>

            </motion.div>

          ))}

        </div>

      )}

    </section>
  );

  if (error) {
    return <div className="loading-page">{error}</div>;
  }

  if (!user) {
    return (
      <div className="loading-page">
        Loading your workspace...
      </div>
    );
  }

  return (

    <div className="dashboard-layout">

      {sidebarOpen && (

        <motion.aside
          className="sidebar"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >

          <div className="brand">
            <BrainCircuit size={30} />
            <span>Askit</span>
          </div>

          <p className="menu-label">WORKSPACE</p>

          <nav>

            {menuItems.map((item) => {

              const Icon = item.icon;

              return (

                <button
                  key={item.name}
                  className={`nav-item ${
                    activeTab === item.name ? "active" : ""
                  }`}
                  onClick={() => {
                    setActiveTab(item.name);

                    if (window.innerWidth <= 850) {
                      setSidebarOpen(false);
                    }
                  }}
                >
                  <Icon size={21} />
                  {item.name}
                </button>

              );
            })}

          </nav>

          <button className="logout-btn" onClick={logout}>
            <LogOut size={20} />
            Logout
          </button>

        </motion.aside>

      )}

      <main className="main-content">

        <header className="topbar">

          <button
            className="icon-btn"
            aria-label="Toggle sidebar"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X /> : <Menu />}
          </button>

          <h3>{activeTab}</h3>

          <div className="profile">

            <div className="avatar">
              {user.name.charAt(0).toUpperCase()}
            </div>

            <div>
              <strong>{user.name}</strong>
              <small>{user.email}</small>
            </div>

          </div>

        </header>

        {/* OVERVIEW PAGE */}

        {activeTab === "Overview" && (

          <>

            <motion.section
              className="welcome-banner"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >

              <div>

                <span>YOUR INTELLIGENT WORKSPACE</span>

                <h1>Hello, {user.name}! ✨</h1>

                <p>
                  Your knowledge, organized and ready to explore.
                </p>

                <button
                  className="banner-btn"
                  onClick={() => setActiveTab("Upload")}
                >
                  <CloudUpload size={20} />
                  Upload document
                </button>

              </div>

              <BrainCircuit
                className="banner-icon"
                size={145}
                strokeWidth={1}
              />

            </motion.section>

            <div className="stats-grid">

              {stats.map((stat, index) => {

                const Icon = stat.icon;

                return (

                  <motion.div
                    key={stat.title}
                    className={`stat-card ${stat.color}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.12 }}
                    whileHover={{ y: -6 }}
                  >
                    <Icon size={28} />
                    <h2>{stat.value}</h2>
                    <p>{stat.title}</p>
                  </motion.div>

                );
              })}

            </div>

            <h2 className="section-title">Quick actions</h2>

            <div className="quick-grid">

              <motion.button
                className="quick-card"
                whileHover={{ y: -5 }}
                onClick={() => setActiveTab("Upload")}
              >
                <CloudUpload size={38} />
                <h3>Upload documents</h3>
                <p>Add files to your workspace</p>
              </motion.button>

              <motion.button
                className="quick-card"
                whileHover={{ y: -5 }}
                onClick={() => setActiveTab("AI Assistant")}
              >
                <Sparkles size={38} />
                <h3>Ask AI</h3>
                <p>Explore your documents with AI</p>
              </motion.button>

            </div>

            {renderDocuments(
              documents.slice(0, 5),
              "Recent documents"
            )}

          </>

        )}

        {/* DOCUMENTS PAGE */}

        {activeTab === "Documents" && (

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
          >

            <div className="page-intro">

              <div>
                <span className="eyebrow">YOUR LIBRARY</span>
                <h1>My documents</h1>
                <p>
                  All your knowledge, in one organized space.
                </p>
              </div>

              <button
                className="small-primary-btn"
                onClick={() => setActiveTab("Upload")}
              >
                <CloudUpload size={20} />
                Upload PDF
              </button>

            </div>

            <div className="document-search">

              <Search size={21} />

              <input
                type="text"
                placeholder="Search documents by filename..."
                aria-label="Search documents"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
              />

              {search && (
                <button
                  className="document-action"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                >
                  <X size={18} />
                </button>
              )}

            </div>

            {renderDocuments(
              filteredDocuments,
              "All documents"
            )}

          </motion.div>

        )}

        {/* UPLOAD PAGE */}

        {activeTab === "Upload" && (

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
          >

            <div className="page-intro">
              <div>
                <span className="eyebrow">GROW YOUR KNOWLEDGE</span>
                <h1>Upload documents</h1>
                <p>
                  Add PDFs to your personal knowledge workspace.
                </p>
              </div>
            </div>

            <div
              className={`upload-zone ${
                dragging ? "dragging" : ""
              }`}
              onDragOver={(event) => {
                event.preventDefault();
                if (!uploading) setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
            >

              <motion.div
                className="upload-illustration"
                animate={{ y: dragging ? -8 : 0 }}
              >
                <CloudUpload size={62} strokeWidth={1.5} />
              </motion.div>

              <h2>Drag and drop your PDF here</h2>

              <p>or browse files from your device</p>

              <input
                type="file"
                accept=".pdf,application/pdf"
                ref={fileInputRef}
                hidden
                disabled={uploading}
                onChange={(event) => {
                  selectFile(event.target.files[0]);
                  event.target.value = "";
                }}
              />

              <button
                className="small-primary-btn"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                <FolderOpen size={20} />
                Browse files
              </button>

              <span className="upload-hint">
                Supported format: PDF · Maximum size: 10 MB
              </span>

            </div>

            {selectedFile && (

              <motion.div
                className="selected-file-card"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >

                <div className="selected-file-info">

                  <div className="document-file-icon">
                    <FileText size={28} />
                  </div>

                  <div className="document-info">
                    <h4>{selectedFile.name}</h4>
                    <p>{formatBytes(selectedFile.size)}</p>
                  </div>

                  {!uploading && (
                    <button
                      className="document-action danger"
                      aria-label="Remove selected file"
                      onClick={() => setSelectedFile(null)}
                    >
                      <X size={22} />
                    </button>
                  )}

                </div>

                {uploading && (

                  <div className="upload-progress">

                    <div className="progress-label">
                      <span>
                        {uploadProgress >= 99
                          ? "Saving document..."
                          : "Uploading document..."}
                      </span>
                      <strong>{uploadProgress}%</strong>
                    </div>

                    <div
                      className="progress-track"
                      role="progressbar"
                      aria-label="Upload progress"
                      aria-valuenow={uploadProgress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <motion.div
                        className="progress-fill"
                        animate={{
                          width: `${uploadProgress}%`
                        }}
                      />
                    </div>

                  </div>

                )}

                <button
                  className="primary-btn"
                  disabled={uploading}
                  onClick={uploadDocument}
                >

                  {uploading ? (
                    <LoaderCircle className="spinner" size={20} />
                  ) : (
                    <CloudUpload size={20} />
                  )}

                  {uploading ? "Uploading..." : "Upload document"}

                </button>

              </motion.div>

            )}

            <div className="storage-note">

              <CheckCircle2 size={23} />

              <div>
                <strong>Your personal workspace</strong>
                <p>
                  Documents are stored in our S3-compatible
                  storage and protected through account-based
                  authorization.
                </p>
              </div>

            </div>

          </motion.div>

        )}

        {activeTab === "AI Assistant" && (
  <AIAssistant />
)}


      </main>

      {/* DELETE CONFIRMATION MODAL */}

      {deleteTarget && (

        <div
          className="modal-overlay"
          onClick={() => {
            if (!deleting) setDeleteTarget(null);
          }}
        >

          <motion.div
            className="delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={(event) => event.stopPropagation()}
          >

            <div className="delete-modal-icon">
              <Trash2 size={32} />
            </div>

            <h2 id="delete-title">Delete document?</h2>

            <p>
              Are you sure you want to delete
              <strong> {deleteTarget.filename}</strong>?
              This action cannot be undone.
            </p>

            <div className="modal-buttons">

              <button
                className="cancel-btn"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>

              <button
                className="confirm-delete-btn"
                disabled={deleting}
                onClick={deleteDocument}
              >
                {deleting ? "Deleting..." : "Delete document"}
              </button>

            </div>

          </motion.div>

        </div>

      )}

      {/* PDF PREVIEW MODAL */}

      {preview && (

        <div
          className="modal-overlay"
          onClick={() => setPreview(null)}
        >

          <motion.div
            className="preview-modal"
            role="dialog"
            aria-modal="true"
            aria-label="PDF preview"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={(event) => event.stopPropagation()}
          >

            <div className="preview-header">

              <FileText size={24} />

              <h3>{preview.filename}</h3>

              <a
                href={preview.url}
                target="_blank"
                rel="noopener noreferrer"
                className="document-action"
                title="Open PDF in new tab"
              >
                <Download size={21} />
              </a>

              <button
                className="document-action"
                aria-label="Close preview"
                onClick={() => setPreview(null)}
              >
                <X size={24} />
              </button>

            </div>

            <iframe
              src={preview.url}
              title={preview.filename}
              referrerPolicy="no-referrer"
              className="pdf-preview-frame"
            />

          </motion.div>

        </div>

      )}

    </div>
  );
}
