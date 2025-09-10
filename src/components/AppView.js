import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';

export default function AppView() {
    const url = useSelector((state) => state.channel.appUrl);
    const appConfig = useSelector((state) => state.channel.channelConfig.app);
    const [isLoading, setIsLoading] = useState(true);

    // When the URL changes, show the splash screen, then load the iframe.
    useEffect(() => {
        if (url) {
            setIsLoading(true);
            const timer = setTimeout(() => {
                setIsLoading(false);
            }, 2000); // Show splash for 2 seconds

            return () => clearTimeout(timer);
        }
    }, [url]);

    if (!url) {
        // If there is a default URL in config, we can use it.
        // Otherwise, show 'No URL loaded'.
        const defaultUrl = appConfig?.url;
        if (defaultUrl) {
            return (
                <div className="w-full h-full">
                    <iframe
                        src={defaultUrl}
                        title="App View"
                        className="w-full h-full border-0"
                    />
                </div>
            );
        }

        return (
            <div className="flex items-center justify-center h-full bg-gray-100">
                <p className="text-gray-500">No URL loaded.</p>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gray-800 text-white">
                {appConfig?.splashScreenImage && (
                    <img src={appConfig.splashScreenImage} alt="Splash Screen" style={{ margin: '20px' }} />
                )}
                {appConfig?.splashScreenText && (
                    <p className="text-xl">{appConfig.splashScreenText}</p>
                )}
                {!appConfig?.splashScreenImage && !appConfig?.splashScreenText && (
                    <p className="text-xl">Loading Application...</p>
                )}
            </div>
        );
    }

    return (
        <div className="w-full h-full">
            <iframe
                src={url}
                title="App View"
                className="w-full h-full border-0"
            />
        </div>
    );
}