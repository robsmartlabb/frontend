import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { toggleConfigModal, updateConfig, updateChannelConfig, updateDefaultContent, revertToDefaults, setEmployeePaneSrc } from '../features/channelSlice';
import VideoLibrary from './VideoLibrary';

export default function ConfigModal() {
    const dispatch = useDispatch();
    const isOpen = useSelector((state) => state.channel.isConfigModalOpen);
    const configStatus = useSelector((state) => state.channel.status);
    const currentConfig = useSelector((state) => state.channel);

    const [activeTab, setActiveTab] = useState('general');
    const [formState, setFormState] = useState(null);

    // Create a sorted list of channel tabs
    const sortedChannelTabs = React.useMemo(() => {
        if (!currentConfig.channels || !currentConfig.channelConfig) {
            return [];
        }
        const channelTabs = currentConfig.channels.map(id => ({
            id,
            label: currentConfig.channelConfig[id]?.title || id,
        }));
        
        return channelTabs.sort((a, b) => a.label.localeCompare(b.label));
    }, [currentConfig.channels, currentConfig.channelConfig]);

    const configTabs = [
        { id: 'general', label: 'General' },
        ...sortedChannelTabs,
        { id: 'employee', label: 'Side Panel (Employee)' },
        { id: 'videoLibrary', label: 'Video Library' },
    ];

    useEffect(() => {
        // Initialize or update form state when the modal is open and config is successfully loaded.
        if (isOpen && configStatus === 'succeeded') {
            const newChannelConfig = JSON.parse(JSON.stringify(currentConfig.channelConfig));
            // Ensure every channel has a 'visible' property, defaulting to true.
            // Also ensure the channel object exists if it's a new channel not yet in config.
            for (const channelId in currentConfig.channels) { // Iterate over all channels, not just those in newChannelConfig
                if (!newChannelConfig[channelId]) {
                    newChannelConfig[channelId] = {}; // Initialize if undefined
                }
                if (typeof newChannelConfig[channelId].visible === 'undefined') {
                    newChannelConfig[channelId].visible = true;
                }
            }

            

            setFormState({
                hostServer: currentConfig.hostServer,
                applicationAlias: currentConfig.applicationAlias,
                persona: currentConfig.persona || '',
                pegaInfinityVersion: currentConfig.pegaInfinityVersion || '25.1.0',
                backgroundColor: currentConfig.backgroundColor || '#f0f4f8',
                logoSrc: currentConfig.logoSrc || '',
                channelConfig: newChannelConfig,
                defaultMessages: JSON.parse(JSON.stringify(currentConfig.defaultMessages)),
                defaultEmails: JSON.parse(JSON.stringify(currentConfig.defaultEmails)),
                employeePaneSrc: currentConfig.employeePaneSrc || '', // Add this line
            });
        }
    }, [isOpen, configStatus, currentConfig]);

    const handleClose = () => {
        dispatch(toggleConfigModal());
        setFormState(null); // Clear state on close
    };

    const handleRevert = () => {
        if (window.confirm('Are you sure you want to revert all settings to their defaults? This action cannot be undone.')) {
            dispatch(revertToDefaults());
            handleClose();
        }
    };

    const handleSave = () => {
        const { hostServer, applicationAlias, persona, channelConfig, defaultMessages, defaultEmails, pegaInfinityVersion, backgroundColor, logoSrc, employeePaneSrc } = formState; // Add employeePaneSrc

        // Dispatch updates for general settings, channel overrides, and default content
        dispatch(updateConfig({ hostServer, applicationAlias, persona, pegaInfinityVersion, backgroundColor, logoSrc }));
        dispatch(updateDefaultContent({ defaultMessages, defaultEmails }));
        dispatch(setEmployeePaneSrc(employeePaneSrc)); // Dispatch the new action

        const originalChannelConfig = currentConfig.channelConfig;
        const overrides = {};
        for (const channelId in channelConfig) {
            if (JSON.stringify(originalChannelConfig[channelId]) !== JSON.stringify(channelConfig[channelId])) {
                overrides[channelId] = channelConfig[channelId];
            }
        }
        if (Object.keys(overrides).length > 0) {
            dispatch(updateChannelConfig(overrides));
        }

        handleClose();
    };

    const handleInputChange = (e, section, field, index) => {
        const { value, type, checked } = e.target;
        const val = type === 'checkbox' ? checked : value;

        setFormState(prev => {
            const newState = JSON.parse(JSON.stringify(prev)); // Deep copy
            if (section === 'general') {
                newState[field] = val;
            } else if (section === 'defaultMessages') {
                newState.defaultMessages[index][field] = val;
            } else if (section === 'defaultEmails') {
                if (field === 'senderName') {
                    // Ensure sender object exists before assigning name
                    if (!newState.defaultEmails[index].sender) {
                        newState.defaultEmails[index].sender = { name: '' };
                    }
                    newState.defaultEmails[index].sender.name = val;
                } else {
                    newState.defaultEmails[index][field] = val;
                }
            } else if (section === 'callContacts') {
                newState.channelConfig.call.contacts[index][field] = val;
            } else {
                if (!newState.channelConfig[section]) {
                    newState.channelConfig[section] = {};
                }
                const fields = field.split('.');
                if (fields.length > 1) {
                    let current = newState.channelConfig[section];
                    for (let i = 0; i < fields.length - 1; i++) {
                        if (!current[fields[i]]) {
                            current[fields[i]] = {};
                        }
                        current = current[fields[i]];
                    }
                    current[fields[fields.length - 1]] = val;
                } else {
                    newState.channelConfig[section][field] = val;
                }
            }
            return newState;
        });
    };
    
    const handleAddItem = (type) => {
        setFormState(prev => {
            const newState = { ...prev };
            if (type === 'defaultMessages') {
                newState.defaultMessages.push({ sender: 'me', text: '' });
            } else if (type === 'defaultEmails') {
                newState.defaultEmails.push({ id: `email-${Date.now()}`, sender: { name: '' }, subject: '', timestamp: new Date().toISOString(), body: '', attachments: [] });
            } else if (type === 'callContacts') {
                if (!newState.channelConfig.call.contacts) {
                    newState.channelConfig.call.contacts = [];
                }
                newState.channelConfig.call.contacts.push({ name: '', number: '' });
            }
            return newState;
        });
    };

    const handleRemoveItem = (type, index) => {
        setFormState(prev => {
            const newState = { ...prev };
            if (type === 'defaultMessages') {
                newState.defaultMessages.splice(index, 1);
            } else if (type === 'defaultEmails') {
                newState.defaultEmails.splice(index, 1);
            } else if (type === 'callContacts') {
                newState.channelConfig.call.contacts.splice(index, 1);
            }
            return newState;
        });
    };

    if (!isOpen) return null;

    // Display a loading state for the whole modal until config is ready.
    if (configStatus !== 'succeeded' || !formState) {
        return (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[100]">
                <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl h-[70vh] flex items-center justify-center">
                    <p className="text-center text-gray-500 text-lg">Loading Configuration...</p>
                </div>
            </div>
        );
    }

    const renderAgentConfig = () => {
        const agentConfig = formState.channelConfig.agent || {};
        const authConfig = agentConfig.auth || {};

        return (
            <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Agent Settings</h3>
                <div className="space-y-4">
                    {/* Standard Channel Config Fields */}
                    <div className="grid grid-cols-2 gap-4 mb-4">
                        <div>
                            <label className='block text-sm font-medium text-gray-700'>Title</label>
                            <input type='text' value={agentConfig.title || ''} onChange={(e) => handleInputChange(e, 'agent', 'title')} className='mt-1 input-class' />
                        </div>
                        <div>
                            <label className='block text-sm font-medium text-gray-700'>Subtitle</label>
                            <input type='text' value={agentConfig.subtitle || ''} onChange={(e) => handleInputChange(e, 'agent', 'subtitle')} className='mt-1 input-class' />
                        </div>
                        <div>
                            <label className='block text-sm font-medium text-gray-700'>Color</label>
                            <input type='text' value={agentConfig.color || ''} onChange={(e) => handleInputChange(e, 'agent', 'color')} className='mt-1 input-class' />
                        </div>
                        <div>
                            <label className='block text-sm font-medium text-gray-700'>Icon</label>
                            <input type='text' value={agentConfig.icon || ''} onChange={(e) => handleInputChange(e, 'agent', 'icon')} className='mt-1 input-class' />
                        </div>
                    </div>
                    {/* Agent-specific fields */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Agent ID</label>
                        <input
                            type="text"
                            value={agentConfig.agentID || ''}
                            onChange={(e) => handleInputChange(e, 'agent', 'agentID')}
                            className="mt-1 input-class"
                        />
                    </div>

                    <h4 className="text-md font-semibold text-gray-800 pt-4 border-t">Authentication</h4>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">OAuth Flow Type</label>
                        <select
                            value={authConfig.flowType || ''}
                            onChange={(e) => handleInputChange(e, 'agent', 'auth.flowType')}
                            className="mt-1 input-class"
                        >
                            <option value="">Select Flow Type</option>
                            <option value="password">Password</option>
                            <option value="client_credentials">Client Credentials</option>
                            <option value="authorization_code">Authorization Code</option>
                        </select>
                    </div>
                    {authConfig.flowType && (
                        <div className="space-y-4 p-4 border rounded-md">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Token URL</label>
                                <input
                                    type="text"
                                    value={authConfig.tokenURL || ''}
                                    onChange={(e) => handleInputChange(e, 'agent', 'auth.tokenURL')}
                                    className="mt-1 input-class"
                                />
                            </div>
                            {(authConfig.flowType === 'authorization_code') && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Authorization URL</label>
                                    <input
                                        type="text"
                                        value={authConfig.authorizationURL || ''}
                                        onChange={(e) => handleInputChange(e, 'agent', 'auth.authorizationURL')}
                                        className="mt-1 input-class"
                                    />
                                </div>
                            )}
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Refresh URL</label>
                                <input
                                    type="text"
                                    value={authConfig.refreshURL || ''}
                                    onChange={(e) => handleInputChange(e, 'agent', 'auth.refreshURL')}
                                    className="mt-1 input-class"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Client ID</label>
                                <input
                                    type="text"
                                    value={authConfig.clientID || ''}
                                    onChange={(e) => handleInputChange(e, 'agent', 'auth.clientID')}
                                    className="mt-1 input-class"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Client Secret</label>
                                <input
                                    type="password"
                                    value={authConfig.clientSecret || ''}
                                    onChange={(e) => handleInputChange(e, 'agent', 'auth.clientSecret')}
                                    className="mt-1 input-class"
                                />
                            </div>
                            {(authConfig.flowType === 'password') && (
                                <>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Username</label>
                                        <input
                                            type="text"
                                            value={authConfig.username || ''}
                                            onChange={(e) => handleInputChange(e, 'agent', 'auth.username')}
                                            className="mt-1 input-class"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Password</label>
                                        <input
                                            type="password"
                                            value={authConfig.password || ''}
                                            onChange={(e) => handleInputChange(e, 'agent', 'auth.password')}
                                            className="mt-1 input-class"
                                        />
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>
        );
    }

    const renderTabContent = () => {
        const channel = formState.channelConfig[activeTab];

        const renderChannelFields = () => (
            <>
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold text-gray-800">Channel Settings</h3>
                    <div className="flex items-center">
                        <label htmlFor={`visible-toggle-${activeTab}`} className="mr-2 text-sm font-medium text-gray-700">Visible</label>
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input
                                type="checkbox"
                                id={`visible-toggle-${activeTab}`}
                                className="sr-only peer"
                                checked={channel.visible}
                                onChange={(e) => handleInputChange(e, activeTab, 'visible')}
                            />
                            <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-[rgb(62,186,249)] peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[rgb(62,186,249)]"></div>
                        </label>
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className='block text-sm font-medium text-gray-700'>Title</label>
                        <input type='text' value={channel.title || ''} onChange={(e) => handleInputChange(e, activeTab, 'title')} className='mt-1 input-class' />
                    </div>
                    <div>
                        <label className='block text-sm font-medium text-gray-700'>Subtitle</label>
                        <input type='text' value={channel.subtitle || ''} onChange={(e) => handleInputChange(e, activeTab, 'subtitle')} className='mt-1 input-class' />
                    </div>
                    <div>
                        <label className='block text-sm font-medium text-gray-700'>Color</label>
                        <input type='text' value={channel.color || ''} onChange={(e) => handleInputChange(e, activeTab, 'color')} className='mt-1 input-class' />
                    </div>
                    <div>
                        <label className='block text-sm font-medium text-gray-700'>Icon</label>
                        <input type='text' value={channel.icon || ''} onChange={(e) => handleInputChange(e, activeTab, 'icon')} className='mt-1 input-class' />
                    </div>
                </div>
                {(activeTab === 'sms' || activeTab === 'email') && (
                    <div className="mt-4">
                        <label className='block text-sm font-medium text-gray-700'>Notification Icon URL</label>
                        <input type='text' value={channel.notificationIcon || ''} onChange={(e) => handleInputChange(e, activeTab, 'notificationIcon')} className='mt-1 input-class' />
                    </div>
                )}
                {channel.type === 'browser' && (
                    <div className="mt-4 grid grid-cols-1 gap-4">
                        <div>
                            <label className='block text-sm font-medium text-gray-700'>URL</label>
                            <input type='text' value={channel.url || ''} onChange={(e) => handleInputChange(e, activeTab, 'url')} className='mt-1 input-class' />
                        </div>
                    </div>
                )}
                {channel.type === 'app' && (
                    <div className="mt-4 grid grid-cols-1 gap-4">
                        <div>
                            <label className='block text-sm font-medium text-gray-700'>URL</label>
                            <input type='text' value={channel.url || ''} onChange={(e) => handleInputChange(e, activeTab, 'url')} className='mt-1 input-class' />
                        </div>
                        <div>
                            <label className='block text-sm font-medium text-gray-700'>Splash Screen Image</label>
                            <input type='text' value={channel.splashScreenImage || ''} onChange={(e) => handleInputChange(e, activeTab, 'splashScreenImage')} className='mt-1 input-class' />
                        </div>
                        <div>
                            <label className='block text-sm font-medium text-gray-700'>Splash Screen Text</label>
                            <input type='text' value={channel.splashScreenText || ''} onChange={(e) => handleInputChange(e, activeTab, 'splashScreenText')} className='mt-1 input-class' />
                        </div>
                    </div>
                )}
            </>
        );

        switch (activeTab) {
            case 'general':
                return (
                    <div>
                        <h3 className="text-lg font-semibold text-gray-800 mb-4">General Settings</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Host Server</label>
                                <input type="text" value={formState.hostServer || ''} onChange={(e) => handleInputChange(e, 'general', 'hostServer')} className="mt-1 input-class" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Application Alias</label>
                                <input type="text" value={formState.applicationAlias || ''} onChange={(e) => handleInputChange(e, 'general', 'applicationAlias')} className="mt-1 input-class" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Persona</label>
                                <input type="text" value={formState.persona || ''} onChange={(e) => handleInputChange(e, 'general', 'persona')} className="mt-1 input-class" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Pega Infinity Version</label>
                                <select 
                                    value={formState.pegaInfinityVersion || '25.1.0'} 
                                    onChange={(e) => handleInputChange(e, 'general', 'pegaInfinityVersion')} 
                                    className="mt-1 input-class"
                                >
                                    <option value="25.1.0">25.1.0</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Background Color</label>
                                <input type="text" value={formState.backgroundColor || ''} onChange={(e) => handleInputChange(e, 'general', 'backgroundColor')} className="mt-1 input-class" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Logo Source URL</label>
                                <input type="text" value={formState.logoSrc || ''} onChange={(e) => handleInputChange(e, 'general', 'logoSrc')} className="mt-1 input-class" />
                            </div>
                        </div>
                    </div>
                );
            case 'videoLibrary':
                return <VideoLibrary />;
            case 'sms':
                return (
                    <div>
                        {renderChannelFields()}
                        <div className="mt-6">
                            <h3 className="text-lg font-semibold text-gray-800 mb-2">Default Messages</h3>
                            {formState.defaultMessages.map((msg, index) => (
                                <div key={index} className="flex items-center space-x-2 mb-2 p-2 border rounded-md">
                                    <select 
                                        value={msg.sender} 
                                        onChange={(e) => handleInputChange(e, 'defaultMessages', 'sender', index)} 
                                        className="input-class w-1/4"
                                    >
                                        <option value="me">Me</option>
                                        <option value="other">Other</option>
                                    </select>
                                    <input type="text" value={msg.text} onChange={(e) => handleInputChange(e, 'defaultMessages', 'text', index)} placeholder="Message Text" className="input-class flex-1" />
                                    <button onClick={() => handleRemoveItem('defaultMessages', index)} className="text-red-500 hover:text-red-700">&times;</button>
                                </div>
                            ))}
                            <button onClick={() => handleAddItem('defaultMessages')} className="mt-2 btn-secondary">Add Message</button>
                        </div>
                    </div>
                );
            case 'email':
                return (
                    <div>
                        {renderChannelFields()}
                        <div className="mt-6">
                            <h3 className="text-lg font-semibold text-gray-800 mb-2">Default Emails</h3>
                            {formState.defaultEmails.map((email, index) => (
                                <div key={index} className="space-y-2 mb-4 p-3 border rounded-md">
                                    <div className="grid grid-cols-2 gap-2">
                                        <input 
                                            type="text" 
                                            value={email.sender?.name || ''} 
                                            onChange={(e) => handleInputChange(e, 'defaultEmails', 'senderName', index)} 
                                            placeholder="Sender Name" 
                                            className="input-class" 
                                        />
                                        <input type="text" value={email.subject} onChange={(e) => handleInputChange(e, 'defaultEmails', 'subject', index)} placeholder="Subject" className="input-class" />
                                    </div>
                                    <textarea value={email.body} onChange={(e) => handleInputChange(e, 'defaultEmails', 'body', index)} placeholder="Email Body" className="input-class w-full h-24"></textarea>
                                    <button onClick={() => handleRemoveItem('defaultEmails', index)} className="text-red-500 hover:text-red-700">Remove Email</button>
                                </div>
                            ))}
                            <button onClick={() => handleAddItem('defaultEmails')} className="mt-2 btn-secondary">Add Email</button>
                        </div>
                    </div>
                );
            case 'call':
                return (
                    <div>
                        {renderChannelFields()}
                        <div className="mt-6">
                            <h3 className="text-lg font-semibold text-gray-800 mb-2">Contacts</h3>
                            {formState.channelConfig.call.contacts.map((contact, index) => (
                                <div key={index} className="flex items-center space-x-2 mb-2 p-2 border rounded-md">
                                    <input type="text" value={contact.name} onChange={(e) => handleInputChange(e, 'callContacts', 'name', index)} placeholder="Contact Name" className="input-class flex-1" />
                                    <input type="text" value={contact.number} onChange={(e) => handleInputChange(e, 'callContacts', 'number', index)} placeholder="Phone Number" className="input-class flex-1" />
                                    <button onClick={() => handleRemoveItem('callContacts', index)} className="text-red-500 hover:text-red-700">&times;</button>
                                </div>
                            ))}
                            <button onClick={() => handleAddItem('callContacts')} className="mt-2 btn-secondary">Add Contact</button>
                        </div>
                    </div>
                );
            case 'agent':
                return renderAgentConfig();
            case 'employee':
                return (
                    <div>
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-semibold text-gray-800">Side Panel (Employee)</h3>
                            <div className="flex items-center">
                                <label htmlFor={`employee-visible-toggle`} className="mr-2 text-sm font-medium text-gray-700">Visible</label>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        id={`employee-visible-toggle`}
                                        className="sr-only peer"
                                        checked={formState.channelConfig.employee?.visible || false}
                                        onChange={(e) => handleInputChange(e, 'employee', 'visible')}
                                    />
                                    <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-4 peer-focus:ring-blue-300 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                                </label>
                            </div>
                        </div>
                        <div className="mt-4 grid grid-cols-1 gap-4">
                            <div>
                                <label className='block text-sm font-medium text-gray-700'>iFrame URL</label>
                                <input type='text' value={formState.employeePaneSrc || ''} onChange={(e) => handleInputChange(e, 'general', 'employeePaneSrc')} className='mt-1 input-class' />
                            </div>
                        </div>
                    </div>
                );
            default:
                if (channel) {
                    return renderChannelFields();
                }
                return <p>Select a channel to configure.</p>;
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-[100]">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl h-[70vh] flex flex-col overflow-hidden">
                <div className="flex justify-between items-center p-4 border-b border-gray-200">
                    <h2 className="text-xl font-bold text-gray-800">Configuration</h2>
                    <button onClick={handleClose} className="text-gray-500 hover:text-gray-800 text-2xl">&times;</button>
                </div>
                <div className="flex flex-1 overflow-hidden">
                    <div className="w-1/4 border-r border-gray-200 overflow-y-auto p-4 space-y-1">
                        {configTabs.map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === tab.id ? 'text-white' : 'text-gray-600 hover:bg-gray-100'}`}
                                style={activeTab === tab.id ? { backgroundColor: 'rgb(62, 186, 249)' } : {}}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                    <div className="w-3/4 p-6 overflow-y-auto">
                        {renderTabContent()}
                    </div>
                </div>
                <div className="p-4 border-t border-gray-200 flex justify-between items-center">
                    <div className="flex items-center space-x-2">
                        <button 
                            onClick={handleRevert} 
                            className="bg-red-500 hover:bg-red-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                        >
                            Revert to Defaults
                        </button>
                        <button
                            onClick={() => window.open('/docs', '_blank')}
                            className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-2 px-4 rounded-lg transition-colors"
                        >
                            APIs
                        </button>
                    </div>
                    <div className="space-x-3">
                        <button onClick={handleClose} className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-2 px-4 rounded-lg transition-colors">Cancel</button>
                        <button onClick={handleSave} className="text-white font-semibold py-2 px-4 rounded-lg transition-colors" style={{ backgroundColor: 'rgb(62, 186, 249)', hover: { backgroundColor: 'rgb(50, 150, 200)' } }}>Save Changes</button>
                    </div>
                </div>
            </div>
        </div>
    );
};
