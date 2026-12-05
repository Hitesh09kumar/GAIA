import { useRef, useState, type ChangeEvent, type DragEvent, type RefObject } from "react";
import {
  Camera,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { SelectedImage } from "../types/analysis";

interface ImageUploaderProps {
  image: SelectedImage | null;
  isPreparing: boolean;
  isAnalyzing: boolean;
  inputError: string | null;
  cameraOpen: boolean;
  isStartingCamera: boolean;
  cameraError: string | null;
  videoRef: RefObject<HTMLVideoElement | null>;
  onSelectFile: (file: File) => void;
  onOpenCamera: () => void;
  onCloseCamera: () => void;
  onCapturePhoto: () => void;
  onClearImage: () => void;
  onAnalyze: () => void;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function ImageUploader({
  image,
  isPreparing,
  isAnalyzing,
  inputError,
  cameraOpen,
  isStartingCamera,
  cameraError,
  videoRef,
  onSelectFile,
  onOpenCamera,
  onCloseCamera,
  onCapturePhoto,
  onClearImage,
  onAnalyze,
}: ImageUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const openFilePicker = () => {
    if (isPreparing || isAnalyzing) return;
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) {
      onSelectFile(file);
    }
  };

  const handleClearClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    onClearImage();
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isPreparing && !isAnalyzing) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (isPreparing || isAnalyzing) return;
    const file = event.dataTransfer.files?.[0];
    if (file) {
      onSelectFile(file);
    }
  };

  const combinedError = inputError || cameraError;

  return (
    <section className="panel" aria-label="Image input">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={handleFileChange}
      />

      {cameraOpen ? (
        <div className="camera-box">
          <div className="camera-stage">
            <video
              ref={videoRef}
              className="camera-video"
              autoPlay
              playsInline
              muted
            />
          </div>
          <div className="action-row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={onCapturePhoto}
              disabled={isPreparing}
            >
              <Camera size={16} aria-hidden="true" />
              <span>{isPreparing ? "Capturing..." : "Take Photo"}</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onCloseCamera}
              disabled={isPreparing}
            >
              <X size={16} aria-hidden="true" />
              <span>Cancel</span>
            </button>
          </div>
        </div>
      ) : image ? (
        <div className="preview-box">
          <div className="preview-frame">
            <img
              src={image.previewUrl}
              alt="Selected image preview"
              className="preview-image"
            />
          </div>

          <div className="preview-meta">
            <span className="meta-filename" title={image.fileName}>
              {image.fileName}
            </span>
            <span className="meta-details">
              {image.width} × {image.height} px ·{" "}
              {formatSize(image.processedSizeBytes)}
            </span>
          </div>

          <div className="preview-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={onAnalyze}
              disabled={isAnalyzing || isPreparing}
            >
              {isAnalyzing ? (
                <>
                  <Loader2 size={16} className="spin" aria-hidden="true" />
                  <span>Analyzing image...</span>
                </>
              ) : (
                <span>Analyze Image</span>
              )}
            </button>

            <div className="secondary-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={openFilePicker}
                disabled={isAnalyzing || isPreparing}
              >
                <RefreshCw size={15} aria-hidden="true" />
                <span>Replace</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleClearClick}
                disabled={isAnalyzing || isPreparing}
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>Remove</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          className={`dropzone${isDragging ? " dropzone-active" : ""}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div
            className="dropzone-trigger"
            role="button"
            tabIndex={0}
            onClick={openFilePicker}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openFilePicker();
              }
            }}
          >
            <div className="dropzone-icon">
              {isPreparing ? (
                <Loader2 size={22} className="spin" aria-hidden="true" />
              ) : (
                <Upload size={22} aria-hidden="true" />
              )}
            </div>
            <p className="dropzone-title">
              {isPreparing
                ? "Preparing image..."
                : "Click to upload or drag and drop an image"}
            </p>
            <p className="dropzone-hint">
              JPG, PNG, WEBP, GIF, BMP, AVIF · Auto-converted &amp; resized
            </p>
          </div>

          <div className="dropzone-divider">
            <span>or</span>
          </div>

          <div className="dropzone-buttons">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={openFilePicker}
              disabled={isPreparing || isStartingCamera}
            >
              <Upload size={15} aria-hidden="true" />
              <span>Choose File</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onOpenCamera}
              disabled={isPreparing || isStartingCamera}
            >
              <Camera size={15} aria-hidden="true" />
              <span>
                {isStartingCamera ? "Starting camera..." : "Use Camera"}
              </span>
            </button>
          </div>
        </div>
      )}

      {combinedError && (
        <p className="status-message status-error" role="alert">
          {combinedError}
        </p>
      )}
    </section>
  );
}
