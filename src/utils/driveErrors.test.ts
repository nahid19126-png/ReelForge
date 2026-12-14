import assert from 'node:assert/strict';
import test from 'node:test';
import { parseDriveErrorPayload } from './driveErrors';

test('parseDriveErrorPayload classifies insufficientPermissions 403', () => {
  const payload = JSON.stringify({
    error: {
      code: 403,
      message: 'Request had insufficient authentication scopes.',
      status: 'PERMISSION_DENIED',
      errors: [{ reason: 'insufficientPermissions', message: 'Insufficient Permission' }],
    },
  });
  const parsed = parseDriveErrorPayload(403, payload, 'Create Drive folder');
  assert.equal(parsed.kind, 'insufficient_scope');
  assert.match(parsed.userMessage, /Reconnect & Grant Drive Access/i);
});

test('parseDriveErrorPayload classifies accessNotConfigured 403', () => {
  const payload = JSON.stringify({
    error: {
      code: 403,
      message:
        'Google Drive API has not been used in project 290203202301 before or it is disabled.',
      errors: [{ reason: 'accessNotConfigured' }],
    },
  });
  const parsed = parseDriveErrorPayload(
    403,
    payload,
    'Create Drive folder',
    'gen-lang-client-0612711976'
  );
  assert.equal(parsed.kind, 'api_disabled');
  assert.match(parsed.userMessage, /drive\.googleapis\.com/i);
});

test('parseDriveErrorPayload classifies 401 unauthorized cleanly', () => {
  const parsed = parseDriveErrorPayload(401, '', 'List folders');
  assert.equal(parsed.kind, 'unauthorized');
});
