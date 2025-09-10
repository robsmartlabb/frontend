const PEGA_API_BASE_URL = 'https://boihackathon.pegademo.com/prweb/api/application/v2';

const getAccessToken = async (authConfig) => {
  if (!authConfig || !authConfig.flowType) {
    // No auth configured
    return null;
  }

  // TODO: Implement other OAuth flows
  if (authConfig.flowType === 'client_credentials') {
    const { tokenURL, clientID, clientSecret } = authConfig;
    const response = await fetch(tokenURL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: clientID,
        client_secret: clientSecret,
      }),
    });

    if (!response.ok) {
      console.error('Failed to get access token', await response.text());
      throw new Error('Failed to get access token');
    }

    const data = await response.json();
    return data.access_token;
  }
  return null;
};

export const startConversation = async (agentID, contextID, authConfig) => {
  const accessToken = await getAccessToken(authConfig);
  const interactionID = crypto.randomUUID();

  const response = await fetch(`${PEGA_API_BASE_URL}/ai-agents/${agentID}/conversations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ contextID, interactionID }),
  });

  if (!response.ok) {
    throw new Error('Failed to start conversation');
  }

  return response.json();
};

export const sendMessage = async (agentID, conversationID, message, authConfig) => {
  const accessToken = await getAccessToken(authConfig);

  const response = await fetch(`${PEGA_API_BASE_URL}/ai-agents/${agentID}/conversations/${conversationID}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ Request: message }),
  });

  if (!response.ok) {
    throw new Error('Failed to send message');
  }

  return response.json();
};

export const closeConversation = async (agentID, conversationID, authConfig) => {
  const accessToken = await getAccessToken(authConfig);

  const response = await fetch(`${PEGA_API_BASE_URL}/ai-agents/${agentID}/conversations/${conversationID}/close`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to close conversation');
  }

  return true;
};