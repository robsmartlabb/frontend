import React, { useRef, useState } from "react";
import { useSelector } from "react-redux";

export default function EmployeeView({ expanded, onToggle, maxWidth }) {
  const [fullscreen, setFullscreen] = useState(false);
  const width = expanded ? maxWidth : 0;
  const paneRef = useRef(null);

  // Get employee pane config from top-level config
  const employeePaneSrc = useSelector((state) => state.channel.employeePaneSrc);

  const handleFullscreen = () => setFullscreen((f) => !f);

  const caretStyle = {
    position: "absolute",
    left: expanded ? width - 20 : 0,
    top: 'calc(50% - 32px)',
    zIndex: 50,
    height: 64,
    width: 40,
    borderRadius: "0 12px 12px 0",
    boxShadow: "0 2px 8px rgba(0,0,0,0.18)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: 'left 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)',
    background: '#000',
    color: '#fff',
  };

  const paneStyle = {
    position: "relative",
    width: width,
    minWidth: 0,
    maxWidth: '100%',
    height: "100%",
    overflow: "hidden",
    boxShadow: expanded ? "0 20px 40px -10px rgba(0,0,0,0.6)" : "none",
    background: "#fff",
    transition: "width 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)",
    marginLeft: expanded ? '0px' : 0, // remove left gap
    marginRight: expanded ? '50px' : 0, // add 50px gap to right (between pane and phone)
  };

  const fullscreenPaneStyle = {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100vw",
    height: "100vh",
    zIndex: 100,
  };

  const currentPaneStyle = fullscreen ? { ...paneStyle, ...fullscreenPaneStyle } : paneStyle;

  // Conditionally render the iframe based on expanded and employeePaneSrc
  const renderIframe = expanded && employeePaneSrc;

  return (
    <div 
      className="flex-shrink-0 h-full" 
      style={fullscreen ? { position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: 100 } : { position: 'relative', width: width, transition: 'width 0.3s ease' }}
    >
      <div
        ref={paneRef}
        className="h-full"
        style={currentPaneStyle}
      >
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
            aria-label={fullscreen ? "Exit Fullscreen" : "Fullscreen"}
          >
            <span className="material-icons-outlined">
              {fullscreen ? 'fullscreen_exit' : 'fullscreen'}
            </span>
          </button>
        )}
        
        {expanded && renderIframe && (
          <div className="w-full h-full">
            <iframe
              src={employeePaneSrc}
              className="w-full h-full"
              title="Employee View"
              sandbox="allow-scripts allow-forms allow-popups"
              style={{ border: "none" }}
            />
          </div>
        )}
      </div>

      <button
        className="employee-caret"
        style={caretStyle}
        onClick={onToggle}
        aria-label={expanded ? "Collapse" : "Expand"}
      >
        <span className="material-icons-outlined">
          {expanded ? 'chevron_left' : 'chevron_right'}
        </span>
      </button>
    </div>
  );
}
