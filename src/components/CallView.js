import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setCallInProgress, setActiveCallContact, setVibrating } from '../features/channelSlice';
import { Phone, Mic, MicOff, Video, UserPlus, Users, Speaker, Grip } from 'lucide-react';
import { getColorForLetter } from '../utils/colorUtils';

const KeypadButton = ({ number, letters, onClick }) => (
    <button onClick={() => onClick(number)} className="flex flex-col items-center justify-center w-20 h-20 rounded-full bg-gray-700/80 focus:outline-none active:bg-gray-600">
        <span className="text-4xl font-light">{number}</span>
        {letters && <span className="text-xs tracking-widest uppercase">{letters}</span>}
    </button>
);

// Component for the screen when a call is active
const InCallView = () => {
    const dispatch = useDispatch();
    const { activeCallContact, callInfo } = useSelector((state) => state.channel);
    const [callStatus, setCallStatus] = useState('calling...');
    const [callDuration, setCallDuration] = useState(0);
    const [isMuted, setIsMuted] = useState(false);
    const [showKeypad, setShowKeypad] = useState(false);
    const [dialedNumber, setDialedNumber] = useState('');

    useEffect(() => {
        dispatch(setVibrating(true));
        const callingTimer = setTimeout(() => {
            setCallStatus('connected');
            dispatch(setVibrating(false));
            setShowKeypad(true); // Show keypad when call connects
        }, 3000); // Increased calling time

        return () => {
            clearTimeout(callingTimer);
            dispatch(setVibrating(false));
        };
    }, [dispatch]);

    useEffect(() => {
        let interval;
        if (callStatus === 'connected') {
            interval = setInterval(() => {
                setCallDuration(prevDuration => prevDuration + 1);
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [callStatus]);

    const handleEndCall = () => {
        dispatch(setCallInProgress(false));
    };

    const handleKeypadPress = (number) => {
        setDialedNumber(prev => prev + number);
    };

    const formatDuration = (totalSeconds) => {
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    };

    const InCallButton = ({ icon, label, active, onClick }) => (
        <button onClick={onClick} className="flex flex-col items-center space-y-2 focus:outline-none">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors ${active ? 'bg-white text-black' : 'bg-gray-700/80 text-white'}`}>
                {icon}
            </div>
            <span className="text-xs font-semibold">{label}</span>
        </button>
    );

    const keypadLayout = [
        { number: '1', letters: '' }, { number: '2', letters: 'ABC' }, { number: '3', letters: 'DEF' },
        { number: '4', letters: 'GHI' }, { number: '5', letters: 'JKL' }, { number: '6', letters: 'MNO' },
        { number: '7', letters: 'PQRS' }, { number: '8', letters: 'TUV' }, { number: '9', letters: 'WXYZ' },
        { number: '*', letters: '' }, { number: '0', letters: '+' }, { number: '#', letters: '' },
    ];

    const contactToDisplay = activeCallContact || callInfo;

    return (
        <div className="bg-gray-900 text-white h-full flex flex-col items-center justify-between p-6 overflow-hidden">
            {/* Contact Info */}
            <div className="text-center pt-8">
                <h1 className="text-4xl font-light">{contactToDisplay?.name || contactToDisplay?.callerName || 'Unknown Caller'}</h1>
                <p className="text-gray-400 mt-1">
                    {callStatus === 'calling...' ? 'calling...' : formatDuration(callDuration)}
                </p>
            </div>

            {/* Middle Controls Area */}
            <div className="w-full max-w-xs">
                {showKeypad ? (
                    <div className="flex flex-col items-center">
                        <div className="h-10 flex items-center mb-2">
                            <p className="text-3xl font-thin tracking-wider">{dialedNumber}</p>
                        </div>
                        <div className="grid grid-cols-3 gap-x-4 gap-y-2 w-full mb-4">
                            {keypadLayout.map(key => <KeypadButton key={key.number} {...key} onClick={handleKeypadPress} />)}
                        </div>
                    </div>
                ) : (
                    // This space is now intentionally left blank to show only the end call button
                    // when the keypad is not visible.
                    <div className="h-[280px]"></div> // Placeholder to maintain layout
                )}
            </div>

            {/* Bottom End Call Button */}
            <div className="w-full max-w-xs pb-4">
                <button 
                    onClick={handleEndCall}
                    className="w-16 h-16 flex items-center justify-center bg-red-500 rounded-full mx-auto"
                >
                    <Phone size={28} className="transform rotate-[135deg]" />
                </button>
            </div>
        </div>
    );
};

// Component for the contact list when no call is active
const ContactListView = () => {
    const dispatch = useDispatch();
    const { channelConfig, currentChannel } = useSelector((state) => state.channel);
    const contacts = channelConfig[currentChannel]?.contacts || [];
    const contactListRef = useRef(null);

    const handleInitiateCall = (contact) => {
        dispatch(setActiveCallContact(contact));
        dispatch(setCallInProgress(true));
    };

    // Drag-to-scroll logic
    const isDragging = useRef(false);
    const startY = useRef(0);
    const scrollTop = useRef(0);

    const handleMouseDown = (e) => {
        if (contactListRef.current && contactListRef.current.scrollTop > 0) {
            e.preventDefault();
        }
        isDragging.current = true;
        const y = e.touches ? e.touches[0].clientY : e.clientY;
        startY.current = y;
        scrollTop.current = contactListRef.current.scrollTop;
        if (contactListRef.current) {
            contactListRef.current.style.cursor = 'grabbing';
            contactListRef.current.style.userSelect = 'none';
        }
    };

    const handleMouseMove = (e) => {
        if (!isDragging.current || !contactListRef.current) return;
        e.preventDefault();
        const y = e.touches ? e.touches[0].clientY : e.clientY;
        const walk = y - startY.current;
        contactListRef.current.scrollTop = scrollTop.current - walk;
    };

    const handleMouseUp = () => {
        isDragging.current = false;
        if (contactListRef.current) {
            contactListRef.current.style.cursor = 'grab';
            contactListRef.current.style.userSelect = 'auto';
        }
    };

    useEffect(() => {
        const scrollable = contactListRef.current;
        if (scrollable) {
            scrollable.addEventListener('mousedown', handleMouseDown);
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
            scrollable.addEventListener('touchstart', handleMouseDown, { passive: true });
            window.addEventListener('touchmove', handleMouseMove);
            window.addEventListener('touchend', handleMouseUp);
        }

        return () => {
            if (scrollable) {
                scrollable.removeEventListener('mousedown', handleMouseDown);
            }
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
            window.removeEventListener('touchmove', handleMouseMove);
            window.removeEventListener('touchend', handleMouseUp);
        };
    }, []);


    return (
        <div className="bg-white h-full flex flex-col font-inter">
            <div className="flex items-center justify-center p-4 border-b relative">
                <h1 className="font-semibold text-lg">Contacts</h1>
            </div>
            <div 
                ref={contactListRef}
                className="flex-1 overflow-y-auto no-scrollbar"
                style={{
                    cursor: 'grab',
                    userSelect: 'auto',
                    scrollbarWidth: 'none', /* For Firefox */
                }}
            >
                <ul>
                    {contacts.map((contact, index) => (
                        <li 
                            key={index} 
                            className="flex items-center justify-between px-4 py-3 border-b"
                        >
                            <div className="flex items-center min-w-0">
                                <div 
                                    className="w-10 h-10 rounded-full mr-4 flex items-center justify-center text-lg font-bold text-white flex-shrink-0"
                                    style={{ backgroundColor: getColorForLetter(contact.name.charAt(0)) }}
                                >
                                    {contact.name.charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                    <p className="font-semibold text-gray-900 truncate text-base">{contact.name}</p>
                                    <p className="text-sm text-gray-500 truncate">{contact.number}</p>
                                </div>
                            </div>
                            <div className="flex space-x-4 pl-4">
                                <Phone 
                                    className="w-6 h-6 text-blue-500 cursor-pointer" 
                                    onClick={() => handleInitiateCall(contact)} 
                                />
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
};


// Main component that decides which view to show
export default function CallView() {
    const { isCallInProgress, callInfo } = useSelector((state) => state.channel);
    const dispatch = useDispatch();

    // Effect to automatically set call in progress if callInfo is received
    useEffect(() => {
        if (callInfo) {
            dispatch(setCallInProgress(true));
        }
    }, [callInfo, dispatch]);

    return isCallInProgress ? <InCallView /> : <ContactListView />;
};
