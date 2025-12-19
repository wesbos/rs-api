/**
 * Riverside API Types
 */

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiration: string;
  refreshTokenExpiration: string;
}

export interface AuthResponse {
  user: {
    _id: string;
    email: string;
    name: string;
    productions: string[];
    [key: string]: unknown;
  };
  account: {
    _id: string;
    name: string;
    [key: string]: unknown;
  };
  authenticated: boolean;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiration: string;
  refreshTokenExpiration: string;
}

export interface Project {
  _id: string;
  title: string;
  studio: string;
  createdByUser: string;
  createdBy: string | null;
  preReleaseScheduling: boolean;
  deletedWithStudio: boolean;
  lastViewed: Record<string, unknown>;
  deleted: boolean;
  scheduledEvents: unknown[];
  createdAt: string;
  updatedAt: string;
  __v: number;
  magicEpisode: Record<string, unknown>;
  autoGenerateStatus: Record<string, unknown>;
  magicClips: unknown[];
  takesCount: number;
  clipsCount: number;
  magicClipsCount: number;
  thumbnails: unknown[];
  takeDurations: number[];
  takeStatuses: string[];
  recentClipsThumbnails: unknown[];
  recentClipsDurations: number[];
  [key: string]: unknown;
}

export interface ProjectsResponse {
  projects: Project[];
  total: number;
}

export interface Take {
  _id: string;
  projectId: string;
  name: string;
  duration: number;
  [key: string]: unknown;
}

export interface RiversideClientOptions {
  /** Base URL for the Riverside API (default: https://riverside.com) */
  baseUrl?: string;
  /** Riverside-ID header value */
  riversideId?: string;
  /** Version tag for API requests */
  versionTag?: string;
}

export interface AuthStatus {
  isAuthenticated: boolean;
  accessTokenExpired: boolean;
  refreshTokenExpired: boolean;
  accessTokenExpiration: string | null;
  refreshTokenExpiration: string | null;
}

export interface TakesResponse {
  data: Take[];
  total: number;
}

export interface RecentTake {
  id: string;
  name: string;
  type: string;
  project: {
    id: string;
    title: string;
  };
  sessionId: string;
  updatedAt: string;
  createdAt: string;
  thumbnails: {
    archiveId: string;
    url: string;
  }[];
  duration: number;
  status: string;
  clientStatus: string;
  studioSlug: string;
  transcriptionStatus: string;
  isAudioOnly: boolean;
}

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface RecentTakesResponse {
  takes: RecentTake[];
  pagination: Pagination;
}

/** Recording file information */
export interface RecordingFile {
  _id: string;
  archiveId: string;
  type: 'video' | 'videoCFR' | 'losslessAudio' | 'audioBackup' | string;
  s3Object: {
    bucket: string;
    key: string;
  };
  downloadUrl: string;
  deleted: boolean;
  createdAt: string;
  updatedAt: string;
  [key: string]: unknown;
}

/** Individual recording (participant track) */
export interface Recording {
  _id: string;
  type: string;
  speakerName: string;
  deviceName: string;
  archiveId: string;
  status: string;
  clientStatus: string;
  resolution: string;
  frameRate: number;
  duration: number;
  sessionId: string;
  audioDeviceLabel: string;
  videoDeviceLabel: string;
  files: RecordingFile[];
  hlsStatus: string;
  transcribed: boolean;
  kind: 'participant' | 'screenshare' | string;
  state: string;
  createdAt: string;
  updatedAt: string;
  [key: string]: unknown;
}

/** Detailed take with all recordings */
export interface ProjectTake {
  _id: string;
  name: string;
  recordings: Recording[];
  internetRecording: Recording | null;
  sessionId: string;
  masterClip: string;
  slug: string;
  studio: string;
  timestamp: string;
  status: string;
  duration: number;
  calculatedDuration: number;
  transcriptionStatus: string;
  transcriptionSnippet: string;
  hasClips: boolean;
  author: string;
  type: string;
  project: string;
  projectId: string;
  thumbnails: {
    archiveId: string;
    url: string;
  }[];
  showNotes: {
    showNotes: {
      items: { title: string; text: string }[];
      chapters: { timestamp: number; title: string }[];
      soundBites: { timestamp: number; quote: string }[];
    };
    status: string;
  };
  createdAt?: string;
  startedAt: string;
  stoppedAt: string;
  [key: string]: unknown;
}

export interface ProjectTakesResponse {
  takes: ProjectTake[];
  total: number;
}

