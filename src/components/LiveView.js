import React, { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';

export default function LiveView() {
    const { channelConfig, currentChannel } = useSelector((state) => state.channel);
    const { videoInfo } = useSelector((state) => state.live);
    const config = channelConfig[currentChannel] || {};

    const {
        defaultVideo = 'https://storage.googleapis.com/labblive/videos/boi/Server_Room_Cloud_Processing_Video.mp4',
        brandingColour = 'rgb(0,0,245)',
        fontFamily = '"Open Sans", Tahoma, Helvetica, sans-serif'
    } = config;

    const [overlayInfo, setOverlayInfo] = useState({
        channel: 'Pega',
        program: 'Idle',
        description: 'Awaiting new processes and actions to be sent through Pega',
    });

    const video1Ref = useRef(null);
    const video2Ref = useRef(null);
    const [activeVideo, setActiveVideo] = useState('video1');
    const queuedVideo = useRef(null);

    const changeVideo = ({
        file,
        channel,
        program,
        description,
        loop = true,
        loopAfter = '',
        immediate = true
    }) => {
        const activeVideoElement = activeVideo === 'video1' ? video1Ref.current : video2Ref.current;
        const nextVideoElement = activeVideo === 'video1' ? video2Ref.current : video1Ref.current;

        if (!activeVideoElement || !nextVideoElement) return;

        console.log(`Switching from ${activeVideo} to ${activeVideo === 'video1' ? 'video2' : 'video1'}`);

        if (file) {
            console.log(`Loading video: ${file}`);

            const playNextVideo = () => {
                nextVideoElement.src = file;
                nextVideoElement.play().then(() => {
                    // Crossfade
                    activeVideoElement.classList.remove('opacity-100');
                    activeVideoElement.classList.add('opacity-0');
                    nextVideoElement.classList.remove('opacity-0');
                    nextVideoElement.classList.add('opacity-100');
                    setActiveVideo(activeVideo === 'video1' ? 'video2' : 'video1');

                    if (!loop && loopAfter) {
                        console.log(`Setting up loop for video: ${loopAfter} after ${file}`);
                        nextVideoElement.loop = false;
                        nextVideoElement.onended = () => {
                            changeVideo({ file: loopAfter, channel, program, description, loop: true });
                        };
                    } else {
                        nextVideoElement.loop = true;
                        nextVideoElement.onended = null;
                    }
                }).catch(error => console.error('Error playing video:', error));
            };

            if (immediate || activeVideoElement.paused || activeVideoElement.ended) {
                playNextVideo();
            } else {
                queuedVideo.current = { file, channel, program, description, loop, loopAfter, immediate };
                console.log(`Video queued: ${file}`);
                activeVideoElement.loop = false;
                activeVideoElement.onended = () => {
                    if (queuedVideo.current) {
                        console.log(`Playing queued video: ${queuedVideo.current.file}`);
                        changeVideo(queuedVideo.current);
                        queuedVideo.current = null;
                    }
                };
            }
        }

        // Update overlay info only if new info is provided
        if (channel || program || description) {
            setOverlayInfo({
                channel: channel || overlayInfo.channel,
                program: program || overlayInfo.program,
                description: description || overlayInfo.description,
            });
        }
    };

    useEffect(() => {
        if (videoInfo) {
            changeVideo(videoInfo);
        }
    }, [videoInfo]);


    useEffect(() => {
        // Set initial video
        if (video1Ref.current && !videoInfo) {
            video1Ref.current.src = defaultVideo;
        }
    }, [defaultVideo, videoInfo]);

    const overlayStyle = {
        backgroundColor: 'rgba(26, 26, 26, 0.7)', // Dark, semi-transparent background from original CSS
    };

    return (
        <div className="h-full w-full bg-black overflow-hidden relative" style={{ fontFamily }}>
            {/* Video Player */}
            <div className="absolute top-0 left-0 w-full h-full">
                <video
                    ref={video1Ref}
                    className="absolute top-0 left-0 w-full h-full object-cover transition-opacity duration-1000 opacity-100"
                    autoPlay
                    muted
                    loop
                ></video>
                <video
                    ref={video2Ref}
                    className="absolute top-0 left-0 w-full h-full object-cover transition-opacity duration-1000 opacity-0"
                    autoPlay
                    muted
                    loop
                ></video>
            </div>

            {/* Overlay */}
            <div
                className="absolute bottom-5 left-5 right-5 text-white p-4 rounded-lg shadow-lg z-10"
                style={overlayStyle}
            >
                <div className="flex justify-between items-center">
                    <div>
                        <div className="font-bold text-xl w-64">{overlayInfo.channel}</div>
                        <div>
                            <span className="text-lg text-gray-300">{overlayInfo.program}</span>
                            <br />
                            <span className="text-xs text-gray-400">{overlayInfo.description}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
