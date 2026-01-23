import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri, useAuthRequest, ResponseType } from 'expo-auth-session';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Complete auth session for web
WebBrowser.maybeCompleteAuthSession();

// Google OAuth configuration
// Note: These are placeholder values. Users need to configure their own Google Cloud Console credentials.
const GOOGLE_CLIENT_ID_WEB = 'YOUR_WEB_CLIENT_ID.apps.googleusercontent.com';
const GOOGLE_CLIENT_ID_IOS = 'YOUR_IOS_CLIENT_ID.apps.googleusercontent.com';
const GOOGLE_CLIENT_ID_ANDROID = 'YOUR_ANDROID_CLIENT_ID.apps.googleusercontent.com';

// Discovery document for Google OAuth
export const discovery = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
};

// Get the appropriate client ID based on platform
export function getGoogleClientId(): string {
  if (Platform.OS === 'ios') {
    return GOOGLE_CLIENT_ID_IOS;
  } else if (Platform.OS === 'android') {
    return GOOGLE_CLIENT_ID_ANDROID;
  }
  return GOOGLE_CLIENT_ID_WEB;
}

// Create redirect URI
export function getRedirectUri(): string {
  const scheme = Constants.expoConfig?.scheme;
  const schemeStr = Array.isArray(scheme) ? scheme[0] : (scheme || 'dispatch-manager');
  
  return makeRedirectUri({
    scheme: schemeStr,
    path: 'oauth/callback',
  });
}

// Google OAuth scopes for calendar access
export const GOOGLE_SCOPES = [
  'openid',
  'profile',
  'email',
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/calendar.events',
];

// Auth request configuration
export function getAuthRequestConfig() {
  return {
    responseType: ResponseType.Code,
    clientId: getGoogleClientId(),
    scopes: GOOGLE_SCOPES,
    redirectUri: getRedirectUri(),
    usePKCE: true,
  };
}

// Parse user info from Google token
export interface GoogleUserInfo {
  id: string;
  email: string;
  name?: string;
  picture?: string;
}

export async function fetchGoogleUserInfo(accessToken: string): Promise<GoogleUserInfo | null> {
  try {
    const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch user info');
    }
    
    const data = await response.json();
    return {
      id: data.id,
      email: data.email,
      name: data.name,
      picture: data.picture,
    };
  } catch (error) {
    console.error('Error fetching Google user info:', error);
    return null;
  }
}

// Exchange authorization code for tokens
export async function exchangeCodeForTokens(
  code: string,
  codeVerifier: string,
  redirectUri: string
): Promise<{ accessToken: string; refreshToken?: string } | null> {
  try {
    const response = await fetch(discovery.tokenEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: getGoogleClientId(),
        code,
        code_verifier: codeVerifier,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
      }).toString(),
    });
    
    if (!response.ok) {
      throw new Error('Failed to exchange code for tokens');
    }
    
    const data = await response.json();
    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
    };
  } catch (error) {
    console.error('Error exchanging code for tokens:', error);
    return null;
  }
}

// Refresh access token
export async function refreshAccessToken(refreshToken: string): Promise<string | null> {
  try {
    const response = await fetch(discovery.tokenEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: getGoogleClientId(),
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }).toString(),
    });
    
    if (!response.ok) {
      throw new Error('Failed to refresh token');
    }
    
    const data = await response.json();
    return data.access_token;
  } catch (error) {
    console.error('Error refreshing access token:', error);
    return null;
  }
}

// Revoke token (logout)
export async function revokeToken(token: string): Promise<boolean> {
  try {
    const response = await fetch(`${discovery.revocationEndpoint}?token=${token}`, {
      method: 'POST',
    });
    return response.ok;
  } catch (error) {
    console.error('Error revoking token:', error);
    return false;
  }
}
