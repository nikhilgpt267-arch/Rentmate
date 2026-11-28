import { useEffect } from "react";

export default function ImageViewerModal({
  images,
  currentIndex,
  onClose,
  onPrev,
  onNext,
}) {
  const isOpen = Array.isArray(images) && images.length > 0;

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") onPrev();
      if (event.key === "ArrowRight") onNext();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, onPrev, onNext]);

  if (!isOpen) return null;

  return (
    <div
      className="image-viewer active"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <button
        type="button"
        className="image-viewer-close"
        onClick={onClose}
        aria-label="Close image viewer"
      >
        &times;
      </button>

      {images.length > 1 && (
        <button
          type="button"
          className="image-viewer-nav image-viewer-prev"
          onClick={(e) => {
            e.stopPropagation();
            onPrev();
          }}
          aria-label="Previous image"
        >
          &#10094;
        </button>
      )}

      <img
        src={images[currentIndex]}
        alt={`Property photograph ${currentIndex + 1}`}
      />

      {images.length > 1 && (
        <button
          type="button"
          className="image-viewer-nav image-viewer-next"
          onClick={(e) => {
            e.stopPropagation();
            onNext();
          }}
          aria-label="Next image"
        >
          &#10095;
        </button>
      )}
    </div>
  );
}
