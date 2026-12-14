export type DriveErrorKind =
  | 'insufficient_scope'
  | 'api_disabled'
  | 'unauthorized'
  | 'forbidden'
  | 'unknown';

export interface ParsedDriveError {
  kind: DriveErrorKind;
  status: number;
  reason: string;
  userMessage: string;
  rawMessage: string;
}

interface GoogleApiErrorBody {
  error?: {
    code?: number;
    message?: string;
    status?: string;
    errors?: Array<{
      reason?: string;
      message?: string;
      domain?: string;
    }>;
  };
}

export function parseDriveErrorPayload(
  status: number,
  bodyText: string,
  action: string,
  projectId?: string
): ParsedDriveError {
  let rawMessage = bodyText.trim();
  let reason = '';

  if (bodyText) {
    try {
      const parsed = JSON.parse(bodyText) as GoogleApiErrorBody;
      const errObj = parsed.error;
      if (errObj) {
        rawMessage = errObj.message || rawMessage;
        reason = errObj.errors?.[0]?.reason || errObj.status || '';
      }
    } catch {
      // Non-JSON response body
    }
  }

  const combined = `${reason} ${rawMessage}`.toLowerCase();

  if (status === 401) {
    return {
      kind: 'unauthorized',
      status,
      reason: reason || 'authError',
      rawMessage,
      userMessage: 'Google Drive session expired. Please sign in with Google again.',
    };
  }

  if (
    status === 403 &&
    (/accessnotconfigured|servicedisabled/.test(combined) ||
      combined.includes('has not been used in project') ||
      combined.includes('is disabled'))
  ) {
    const projectNote = projectId ? ` on project "${projectId}"` : '';
    return {
      kind: 'api_disabled',
      status,
      reason: reason || 'accessNotConfigured',
      rawMessage,
      userMessage: `Google Drive API is not enabled${projectNote}. Enable Google Drive API (drive.googleapis.com) in Google Cloud Console, then retry.`,
    };
  }

  if (
    status === 403 &&
    (/insufficient|scope|permission_denied/.test(combined) ||
      combined.includes('insufficient authentication scopes'))
  ) {
    return {
      kind: 'insufficient_scope',
      status,
      reason: reason || 'insufficientPermissions',
      rawMessage,
      userMessage:
        'Google Drive permission was not granted. Click "Reconnect & Grant Drive Access" and check the Google Drive permission box on the consent screen.',
    };
  }

  if (status === 403) {
    return {
      kind: 'forbidden',
      status,
      reason: reason || 'forbidden',
      rawMessage,
      userMessage: rawMessage
        ? `${action} blocked by Google Drive (403): ${rawMessage}`
        : `${action} blocked by Google Drive (403). Verify Drive API is enabled and drive.file permission is granted.`,
    };
  }

  return {
    kind: 'unknown',
    status,
    reason,
    rawMessage,
    userMessage: rawMessage
      ? `${action} failed (${status}): ${rawMessage}`
      : `${action} failed (${status}).`,
  };
}
