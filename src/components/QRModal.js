import React from 'react';
import { QRCodeSVG } from 'qrcode.react';

export default function QRModal({ show, onClose }) {
  if (!show) {
    return null;
  }

  const url = `${window.location.origin}${window.location.pathname}?followMode=true&fullscreen=true`;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50">
      <div className="bg-white p-8 rounded-lg shadow-2xl text-center max-w-sm w-full relative">
        <button
          onClick={onClose}
          className="absolute top-2 right-2 text-gray-500 hover:text-gray-800 text-2xl"
        >
          &times;
        </button>
        <h2 className="text-2xl font-bold mb-4 text-gray-800">Follow</h2>
        <p className="mb-6 text-gray-600">
          Scan this QR code with your phone to open this demo in fullscreen and follow along.
        </p>
        <div className="flex justify-center">
          <QRCodeSVG value={url} size={256} includeMargin={true} />
        </div>
      </div>
    </div>
  );
};
