import React from "react";
import { useSelector } from "react-redux";
import MessagingView from "./MessagingView";
import EmailView from "./EmailView";
import AgentView from "./AgentView";
import BrowserView from "./BrowserView"; 
import CallView from './CallView';
import CalendarView from './CalendarView';
import LiveView from './LiveView';
import AppView from './AppView';

const componentMap = {
  sms: MessagingView,
  email: EmailView,
  agent: AgentView,
  browser: BrowserView,
  call: CallView,
  calendar: CalendarView,
  live: LiveView,
  app: AppView,
};

export default function ChannelContent() {
  const { currentChannel, channelConfig } = useSelector((state) => state.channel);
  const channelInfo = channelConfig[currentChannel] || {};
  
  // The 'live' channel should always render LiveView, overriding the type.
  // Other channels use their specified type.
  const channelType = currentChannel === 'live' ? 'live' : channelInfo.type;

  const ComponentToRender = componentMap[channelType];

  if (ComponentToRender) {
    return <ComponentToRender />;
  }

  // Fallback for an unknown channel type
  return <div className="p-4 text-center text-gray-400">Unknown Channel Type: {channelType}</div>;
}
