import { useEffect } from "react";
import { X } from "lucide-react";

interface AboutDialogProps {
  open: boolean;
  onClose: () => void;
}

export function AboutDialog({ open, onClose }: AboutDialogProps) {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-dialog-title"
      >
        <div className="modal-header">
          <h2 id="about-dialog-title" className="modal-title">
            About GAIA
          </h2>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close about dialog"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-body">
          <p>
            <strong>GAIA (General AI Image Analysis)</strong> is a school
            project demo that turns any uploaded photo or camera snapshot into a
            clear, structured description.
          </p>
          <ul className="about-list">
            <li>
              Images are resized and compressed in your browser before analysis.
            </li>
            <li>
              Uploaded photos are processed on demand and are never stored.
            </li>
            <li>
              Inappropriate content is filtered automatically for safe school
              use.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
