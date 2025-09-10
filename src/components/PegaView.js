import React, { useRef, useState } from "react";

// Pixel-perfect Pega pane as in customer.html
export default function PegaView({ expanded, onToggle, maxWidth, devicePxWidth }) {
  const [fullscreen, setFullscreen] = useState(false);
  // Responsive width: always as wide as possible, but never overlap device
  const width = expanded ? maxWidth : 0;
  const paneRef = useRef(null);

  // Fullscreen logic
  const handleFullscreen = () => setFullscreen((f) => !f);

  // Caret position: always mid-vertical, right edge when expanded, left edge when collapsed
  const caretStyle = {
    position: "absolute",
    right: expanded ? width - 20 : 0,
    top: 'calc(50% - 32px)', // Centered vertically
    zIndex: 50,
    height: 64,
    width: 40,
    borderRadius: "12px 0 0 12px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.18)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: 'right 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)',
  };

  // Pane style
  const paneStyle = {
    position: "relative",
    width: width,
    minWidth: 0, // No min-width when collapsed
    maxWidth: '100%', // Ensure it doesn't overflow its container
    height: "100%",
    overflow: "hidden", // Always hide overflow
    boxShadow: expanded ? "0 20px 40px -10px rgba(0,0,0,0.6)" : "none",
    background: "#fff",
    transition: "width 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)",
  };

  // Fullscreen styles
  const fullscreenPaneStyle = {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100vw",
    height: "100vh",
    zIndex: 100,
  };

  const currentPaneStyle = fullscreen ? { ...paneStyle, ...fullscreenPaneStyle } : paneStyle;

  return (
    <div 
      className="flex-shrink-0 h-full" 
      style={fullscreen ? { position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: 100 } : { position: 'relative', width: width, transition: 'width 0.3s ease' }}
    >
      {/* Pane content container */}
      <div
        ref={paneRef}
        className="h-full"
        style={currentPaneStyle}
      >
        {/* Fullscreen button for Pega Pane */}
        {expanded && (
          <button
            className="bg-gray-500 bg-opacity-50 hover:bg-opacity-75 text-white p-2 rounded-full shadow-lg z-50"
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              zIndex: 110,
            }}
            onClick={handleFullscreen}
            aria-label={fullscreen ? "Exit Fullscreen Pega pane" : "Fullscreen Pega pane"}
          >
            <span className="material-icons-outlined">
              {fullscreen ? 'fullscreen_exit' : 'fullscreen'}
            </span>
          </button>
        )}
        
        {/* Pega iframe */}
        {expanded && (
          <div className="w-full h-full">
            <iframe
              src="https://boihackathon.pegademo.com/prweb/app/mortgage-reference-application"
              className="w-full h-full"
              title="Pega Environment"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              style={{ border: "none" }}
            />
          </div>
        )}
      </div>

      {/* Caret trigger, always visible */}
      <button
        className="bg-black text-white p-2 h-16 flex items-center justify-center rounded-r-lg shadow-lg"
        style={caretStyle}
        onClick={onToggle}
        aria-label={expanded ? "Collapse Pega pane" : "Expand Pega pane"}
      >
        <span className="material-icons-outlined">
          {expanded ? 'chevron_right' : 'chevron_left'}
        </span>
      </button>
    </div>
  );
}
