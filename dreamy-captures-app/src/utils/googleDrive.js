/**
 * Google Drive API Utility — uses direct REST API calls (no GAPI dependency)
 */

const DRIVE_API = 'https://www.googleapis.com/drive/v3';

/**
 * Lists files/folders in the specified folder ID using REST API.
 * @param {string} folderId - ID of the folder (default 'root')
 * @param {string} accessToken - Google OAuth access token
 */
export const listDriveFiles = async (folderId = 'root', accessToken) => {
  if (!accessToken) {
    throw new Error('No access token provided. Please connect Google Drive first.');
  }

  const query = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
  const fields = encodeURIComponent('files(id, name, mimeType, thumbnailLink, webContentLink, size)');
  
  const response = await fetch(
    `${DRIVE_API}/files?q=${query}&fields=${fields}&pageSize=100`,
    {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${String(accessToken).trim()}`,
        'authorization': `Bearer ${String(accessToken).trim()}`,
        'Accept': 'application/json'
      }
    }
  );

  if (!response.ok) {
    const errorBody = await response.text().catch(() => 'No response body');
    console.error('Drive API error:', response.status, errorBody);
    
    let message = `Server Error (${response.status})`;
    try {
      const parsed = JSON.parse(errorBody);
      message = parsed.error?.message || message;
    } catch (e) {
      message = errorBody || message;
    }
    
    throw new Error(message);
  }

  const data = await response.json();
  
  return (data.files || []).map(file => ({
    id: file.id,
    name: file.name,
    type: file.mimeType === 'application/vnd.google-apps.folder' ? 'folder' : 'file',
    thumbnail: file.thumbnailLink ? file.thumbnailLink.replace(/=s\d+/, '=s400') : null,
    url: file.thumbnailLink ? file.thumbnailLink.replace(/=s\d+/, '=s0') : file.webContentLink,
    size: file.size
  }));
};

/**
 * Fetches user info using the current token.
 */
export const getUserInfo = async (token) => {
  const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!response.ok) {
    throw new Error('Failed to fetch user info');
  }
  return response.json();
};
