import React, { useEffect, useState, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { fetchVideos, uploadVideo } from '../features/videoSlice';

export default function VideoLibrary() {
  const dispatch = useDispatch();
  const { videos, status, error } = useSelector((state) => state.videos);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (status === 'idle') {
      dispatch(fetchVideos());
    }
  }, [status, dispatch]);

  const handleUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    setUploading(true);

    try {
      await dispatch(uploadVideo(formData)).unwrap();
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      setUploading(false);
      // Reset file input
      if(fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-800">Video Library</h3>
        <label className="bg-blue-500 hover:bg-blue-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors cursor-pointer">
          <span>{uploading ? 'Uploading...' : 'Upload New Video'}</span>
          <input
            type="file"
            accept="video/*"
            onChange={handleUpload}
            ref={fileInputRef}
            className="hidden"
          />
        </label>
      </div>

      {/* Status and Error Messages */}
      {status === 'loading' && <p>Loading videos...</p>}
      {error && <p className="text-red-500">Error: {error}</p>}

      {/* Video List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {videos.map((video) => (
          <div key={video.filename} className="border rounded-lg overflow-hidden shadow-sm flex flex-col">
            <video controls src={video.url} className="w-full h-32 object-cover bg-gray-200"></video>
            <div className="p-2 text-center">
              <p className="text-sm font-medium text-gray-700">{video.filename}</p>
            </div>
            <div className="border-t p-2 flex justify-around">
                <button
                  onClick={() => navigator.clipboard.writeText(video.url)}
                  className="text-xs text-blue-500 hover:underline"
                >
                  Copy URL
                </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
