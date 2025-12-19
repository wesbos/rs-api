/**
 * Riverside API Client
 * Handles authentication, token refresh, and API requests for Riverside.fm
 */

import type {
  AuthTokens,
  AuthResponse,
  AuthStatus,
  Project,
  ProjectsResponse,
  Take,
  TakesResponse,
  RecentTakesResponse,
  ProjectTakesResponse,
  Pagination,
  RiversideClientOptions,
} from './types.ts';

export class RiversideClient {
  public baseUrl: string;
  private riversideId: string;
  private versionTag: string;
  private tokens: AuthTokens | null = null;
  private cookies: string = '';

  constructor(options: RiversideClientOptions = {}) {
    this.baseUrl = options.baseUrl ?? 'https://riverside.com';
    this.riversideId = options.riversideId ?? crypto.randomUUID();
    this.versionTag = options.versionTag ?? '6.107.177';
  }

  /**
   * Common headers for all API requests
   */
  private getHeaders(includeJson = true): Record<string, string> {
    const headers: Record<string, string> = {
      'Accept': includeJson ? 'application/json, text/plain, */*' : '*/*',
      'Cache-Control': 'no-cache',
      'Pragma': 'no-cache',
      'Riverside-ID': this.riversideId,
      'Riverside-Version-Env': 'production',
      'Riverside-Version-Tag': this.versionTag,
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
    };

    if (this.cookies) {
      headers['Cookie'] = this.cookies;
    }

    return headers;
  }

  /**
   * Parse Set-Cookie headers and update stored cookies
   */
  private updateCookiesFromResponse(response: Response): void {
    const setCookies = response.headers.getSetCookie?.() ?? [];

    // Parse existing cookies into a map
    const cookieMap = new Map<string, string>();
    if (this.cookies) {
      this.cookies.split('; ').forEach(cookie => {
        const [name, ...valueParts] = cookie.split('=');
        cookieMap.set(name, valueParts.join('='));
      });
    }

    // Update with new cookies
    for (const setCookie of setCookies) {
      const [cookiePart] = setCookie.split(';');
      const [name, ...valueParts] = cookiePart.split('=');
      cookieMap.set(name.trim(), valueParts.join('='));
    }

    // Rebuild cookie string
    this.cookies = Array.from(cookieMap.entries())
      .map(([name, value]) => `${name}=${value}`)
      .join('; ');
  }

  /**
   * Check if the access token is expired or about to expire (within 30 seconds)
   */
  private isAccessTokenExpired(): boolean {
    if (!this.tokens) return true;
    const expiration = new Date(this.tokens.accessTokenExpiration).getTime();
    const now = Date.now();
    return now >= expiration - 30000; // 30 second buffer
  }

  /**
   * Check if the refresh token is expired
   */
  private isRefreshTokenExpired(): boolean {
    if (!this.tokens) return true;
    const expiration = new Date(this.tokens.refreshTokenExpiration).getTime();
    return Date.now() >= expiration;
  }

  /**
   * Authenticate with email and password
   */
  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await fetch(`${this.baseUrl}/login-react`, {
      method: 'POST',
      headers: {
        ...this.getHeaders(),
        'Content-Type': 'application/json',
        'Origin': this.baseUrl,
        'Referer': `${this.baseUrl}/login`,
      },
      body: JSON.stringify({ email, password, redirect: null }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Login failed: ${response.status} - ${error}`);
    }

    this.updateCookiesFromResponse(response);
    const data: AuthResponse = await response.json();

    // Store tokens
    this.tokens = {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      accessTokenExpiration: data.accessTokenExpiration,
      refreshTokenExpiration: data.refreshTokenExpiration,
    };

    // Update cookies with the auth tokens
    this.setCookieValue('riverside_auth_access', data.accessToken);
    this.setCookieValue('riverside_auth_refresh', data.refreshToken);

    return data;
  }

  /**
   * Set a cookie value in the internal cookie store
   */
  private setCookieValue(name: string, value: string): void {
    const cookieMap = new Map<string, string>();
    if (this.cookies) {
      this.cookies.split('; ').forEach(cookie => {
        const [cookieName, ...valueParts] = cookie.split('=');
        cookieMap.set(cookieName, valueParts.join('='));
      });
    }
    cookieMap.set(name, value);
    this.cookies = Array.from(cookieMap.entries())
      .map(([n, v]) => `${n}=${v}`)
      .join('; ');
  }

  /**
   * Refresh the access token using the refresh token
   */
  async refreshAccessToken(): Promise<void> {
    if (this.isRefreshTokenExpired()) {
      throw new Error('Refresh token is expired. Please login again.');
    }

    const response = await fetch(`${this.baseUrl}/auth/refresh/reactive`, {
      method: 'GET',
      headers: {
        ...this.getHeaders(false),
        'Referer': `${this.baseUrl}/login`,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Token refresh failed: ${response.status} - ${error}`);
    }

    this.updateCookiesFromResponse(response);

    // The refresh endpoint returns new tokens in the response
    const data = await response.json();

    if (data.accessToken) {
      this.tokens = {
        accessToken: data.accessToken,
        refreshToken: data.refreshToken ?? this.tokens?.refreshToken ?? '',
        accessTokenExpiration: data.accessTokenExpiration,
        refreshTokenExpiration: data.refreshTokenExpiration ?? this.tokens?.refreshTokenExpiration ?? '',
      };

      this.setCookieValue('riverside_auth_access', data.accessToken);
      if (data.refreshToken) {
        this.setCookieValue('riverside_auth_refresh', data.refreshToken);
      }
    }
  }

  /**
   * Ensure we have a valid access token, refreshing if necessary
   */
  private async ensureValidToken(): Promise<void> {
    if (!this.tokens) {
      throw new Error('Not authenticated. Please login first.');
    }

    if (this.isAccessTokenExpired()) {
      await this.refreshAccessToken();
    }
  }

  /**
   * Make an authenticated API request
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    await this.ensureValidToken();

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        ...this.getHeaders(),
        ...(options.headers as Record<string, string> ?? {}),
      },
    });

    this.updateCookiesFromResponse(response);

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`API request failed: ${response.status} - ${error}`);
    }

    return response.json();
  }

  /**
   * Get projects for a studio
   */
  async getProjects(
    studioSlug: string,
    options: {
      offset?: number;
      limit?: number;
      sortBy?: string;
      orderBy?: 'asc' | 'desc';
    } = {}
  ): Promise<ProjectsResponse> {
    const params = new URLSearchParams({
      offset: String(options.offset ?? 0),
      limit: String(options.limit ?? 20),
      sortBy: options.sortBy ?? 'createdAt',
      orderBy: options.orderBy ?? 'desc',
    });

    return this.request<ProjectsResponse>(
      `/api/v4/projects/studio/${studioSlug}?${params}`
    );
  }

  /**
   * Get all projects for a studio (handles pagination)
   */
  async getAllProjects(studioSlug: string): Promise<Project[]> {
    const allProjects: Project[] = [];
    let offset = 0;
    const limit = 100;

    while (true) {
      const response = await this.getProjects(studioSlug, { offset, limit });
      allProjects.push(...response.projects);

      if (allProjects.length >= response.total) {
        break;
      }
      offset += limit;
    }

    return allProjects;
  }

  /**
   * Get a single take/clip by ID
   */
  async getTake(takeId: string): Promise<Take> {
    return this.request<Take>(`/api/v4/clip/${takeId}`);
  }

  /**
   * Get recent takes for a production
   */
  async getRecentTakes(productionId: string): Promise<RecentTakesResponse> {
    const params = new URLSearchParams({ productionId });
    return this.request<RecentTakesResponse>(`/api/v4/take/recents?${params}`);
  }

  /**
   * Get takes for a project (with full recording details)
   */
  async getProjectTakes(
    projectId: string,
    options: {
      offset?: number;
      limit?: number;
    } = {}
  ): Promise<ProjectTakesResponse> {
    const params = new URLSearchParams({
      offset: String(options.offset ?? 0),
      limit: String(options.limit ?? 20),
    });

    return this.request<ProjectTakesResponse>(
      `/api/v4/projects/${projectId}/takes?${params}`
    );
  }

  /**
   * Fetch an asset (video, audio, etc.) with authentication
   * Returns the raw Response object for streaming or blob access
   */
  async fetchAsset(urlOrPath: string): Promise<Response> {
    await this.ensureValidToken();

    // Handle both full URLs and paths
    const url = urlOrPath.startsWith('http')
      ? urlOrPath
      : `${this.baseUrl}${urlOrPath}`;

    const response = await fetch(url, {
      headers: this.getHeaders(false),
    });

    this.updateCookiesFromResponse(response);

    if (!response.ok) {
      throw new Error(`Asset fetch failed: ${response.status} - ${response.statusText}`);
    }

    return response;
  }

  /**
   * Download an asset and return as a Buffer (Node.js) or ArrayBuffer
   */
  async downloadAsset(urlOrPath: string): Promise<ArrayBuffer> {
    const response = await this.fetchAsset(urlOrPath);
    return response.arrayBuffer();
  }

  /**
   * Get current authentication status
   */
  getAuthStatus(): AuthStatus {
    return {
      isAuthenticated: this.tokens !== null,
      accessTokenExpired: this.isAccessTokenExpired(),
      refreshTokenExpired: this.isRefreshTokenExpired(),
      accessTokenExpiration: this.tokens?.accessTokenExpiration ?? null,
      refreshTokenExpiration: this.tokens?.refreshTokenExpiration ?? null,
    };
  }

  /**
   * Manually set tokens (useful for restoring a session)
   */
  setTokens(tokens: AuthTokens): void {
    this.tokens = tokens;
    this.setCookieValue('riverside_auth_access', tokens.accessToken);
    this.setCookieValue('riverside_auth_refresh', tokens.refreshToken);
  }

  /**
   * Get current tokens (useful for persisting a session)
   */
  getTokens(): AuthTokens | null {
    return this.tokens ? { ...this.tokens } : null;
  }

  /**
   * Clear authentication state
   */
  logout(): void {
    this.tokens = null;
    this.cookies = '';
  }
}

// Export a default instance for convenience
export const riverside = new RiversideClient();

// Re-export types for convenience
export type {
  AuthTokens,
  AuthResponse,
  AuthStatus,
  Project,
  ProjectsResponse,
  Take,
  TakesResponse,
  RecentTake,
  RecentTakesResponse,
  ProjectTake,
  ProjectTakesResponse,
  Recording,
  RecordingFile,
  Pagination,
  RiversideClientOptions,
} from './types.ts';

