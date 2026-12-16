import { describe, expect, it } from 'vitest';
import * as shared from './index';

describe('@origuesser/shared', () => {
  it('exports its package name constant', () => {
    expect(shared.SHARED_PACKAGE_NAME).toBe('@origuesser/shared');
  });

  it('exposes the public runtime API from the package root', () => {
    expect(Object.keys(shared).sort()).toEqual(
      [
        'API_ERROR_CODES',
        'API_ERROR_HTTP_STATUS',
        'ApiErrorBodySchema',
        'ApiErrorCodeSchema',
        'ChallengeIdSchema',
        'ControlPointIdSchema',
        'ControlPointSchema',
        'EARTH_MEAN_RADIUS_METERS',
        'GameIdSchema',
        'GameRoundIdSchema',
        'GuessIdSchema',
        'I18N_KEYS',
        'I18N_NAMESPACES',
        'I18nKeySchema',
        'LatLngSchema',
        'MAX_LATITUDE',
        'MAX_LONGITUDE',
        'MIN_LATITUDE',
        'MIN_LONGITUDE',
        'MapIdSchema',
        'OrganizationIdSchema',
        'PhotoIdSchema',
        'PixelPointSchema',
        'SHARED_PACKAGE_NAME',
        'ScoringConfigIdSchema',
        'USER_ROLES',
        'UserIdSchema',
        'UserRoleSchema',
        'ValidationErrorDetailsSchema',
        'ValidationIssueSchema',
        'createApiError',
        'createIdSchema',
        'createValidationError',
        'errorI18nKey',
        'haversineMeters',
        'isApiErrorBody',
        'isI18nKey',
        'isUserRole',
      ].sort(),
    );
  });
});
