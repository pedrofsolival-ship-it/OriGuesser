import { describe, expect, it } from 'vitest';
import { z } from 'zod';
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
        'CurrentUserResponseSchema',
        'CurrentUserSchema',
        'DISPLAY_NAME_MAX_LENGTH',
        'DisplayNameSchema',
        'EmailSchema',
        'EmailTokenSchema',
        'PasswordResetConfirmSchema',
        'PasswordResetRequestSchema',
        'PasswordResetResponseSchema',
        'VerifyEmailRequestSchema',
        'LoginRequestSchema',
        'NewPasswordSchema',
        'PASSWORD_MAX_LENGTH',
        'PASSWORD_MIN_DISTINCT_CHARACTERS',
        'PASSWORD_MIN_LENGTH',
        'RegisterRequestSchema',
        'RegisterResponseSchema',
        'EARTH_MEAN_RADIUS_METERS',
        'ErrorI18nKeySchema',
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
        'computeRoundScore',
        'DEFAULT_SCORING_CONFIG',
        'SCORING_STRATEGIES',
        'ScoringConfigSchema',
        'ChallengeListResponseSchema',
        'ChallengeSchema',
        'GameMapSchema',
        'GameParamsSchema',
        'GameSchema',
        'GuessRequestSchema',
        'MAX_ROUNDS',
        'RoundNumberSchema',
        'RoundParamsSchema',
        'RoundResultSchema',
        'RoundSchema',
        'StartGameRequestSchema',
        'fitAffine',
        'GeoreferencingError',
        'imageCorners',
        'MIN_CONTROL_POINTS',
        'BlurRegionSchema',
        'BlurRegionsSchema',
        'MAX_BLUR_REGIONS',
        'ContentDraftSchema',
        'ContentFileSchema',
        'ContentFolderSchema',
        'ContentSchema',
        'MAP_STANDARDS',
        'MAX_RESIDUAL_METERS',
        'ReadMapRequestSchema',
        'ReadMapResponseSchema',
        'haversineMeters',
        'isApiErrorBody',
        'isI18nKey',
        'isUserRole',
      ].sort(),
    );
  });

  it('keeps every exported schema representable in JSON Schema (OpenAPI generation)', () => {
    const schemaNames = Object.keys(shared).filter(
      (name) => name.endsWith('Schema') && name !== 'createIdSchema',
    );
    const checked: string[] = [];
    for (const [name, value] of Object.entries(shared)) {
      if (value instanceof z.ZodType) {
        expect(() => z.toJSONSchema(value), name).not.toThrow();
        checked.push(name);
      }
    }
    expect(checked.sort()).toEqual(schemaNames.sort());
  });
});
