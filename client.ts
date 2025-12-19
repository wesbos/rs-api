/**
 * Pre-configured Riverside API client with automatic authentication
 */

import { RiversideClient, type AuthTokens } from './riverside.ts';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const TOKENS_FILE = '.riverside-tokens.json';

/**
 * Load saved tokens from disk
 */
function loadSavedTokens(): AuthTokens | null {
  try {
    if (existsSync(TOKENS_FILE)) {
      const data = readFileSync(TOKENS_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch {
    // Ignore errors, will re-authenticate
  }
  return null;
}

/**
 * Save tokens to disk for reuse
 */
function saveTokens(tokens: AuthTokens): void {
  writeFileSync(TOKENS_FILE, JSON.stringify(tokens, null, 2));
}

/**
 * Get an authenticated Riverside client
 * - Restores previous session if available
 * - Logs in with env credentials if needed
 * - Saves tokens for future sessions
 */
export async function getClient(): Promise<RiversideClient> {
  const client = new RiversideClient();

  // Try to restore previous session
  const savedTokens = loadSavedTokens();
  if (savedTokens) {
    console.log('🔑 Restoring previous session...');
    client.setTokens(savedTokens);

    const status = client.getAuthStatus();
    if (status.refreshTokenExpired) {
      console.log('⚠️  Refresh token expired, need to login again');
    } else {
      console.log('✅ Session restored');
      return client;
    }
  }

  // Check if we need to login
  const status = client.getAuthStatus();
  if (!status.isAuthenticated || status.refreshTokenExpired) {
    const email = process.env.RIVERSIDE_EMAIL;
    const password = process.env.RIVERSIDE_PASSWORD;

    if (!email || !password) {
      throw new Error('Please set RIVERSIDE_EMAIL and RIVERSIDE_PASSWORD environment variables');
    }

    console.log('🔐 Logging in...');
    const authResponse = await client.login(email, password);
    console.log(`✅ Logged in as ${authResponse.user.name} (${authResponse.user.email})`);

    // Save tokens for next time
    const tokens = client.getTokens();
    if (tokens) {
      saveTokens(tokens);
      console.log('💾 Tokens saved for next session');
    }
  }

  return client;
}

// Re-export everything from riverside for convenience
export * from './riverside.ts';

