/**
 * API pública de `@origuesser/shared`: contratos (esquemas zod e tipos
 * inferidos), formato de erro da API, distância geodésica, tipos de
 * georreferenciação e chaves de tradução tipadas, partilhados pela aplicação
 * web e pela API. Convenções: `docs/adr/0002-convencoes-dos-contratos.md`.
 */

/** Nome do pacote; prova que `@origuesser/shared` pode ser importado em todo o *workspace*. */
export const SHARED_PACKAGE_NAME = '@origuesser/shared';

// Contratos base: coordenadas, papéis e identificadores.
export {
  ChallengeIdSchema,
  ControlPointIdSchema,
  createIdSchema,
  GameIdSchema,
  GameRoundIdSchema,
  GuessIdSchema,
  isUserRole,
  LatLngSchema,
  MapIdSchema,
  MAX_LATITUDE,
  MAX_LONGITUDE,
  MIN_LATITUDE,
  MIN_LONGITUDE,
  OrganizationIdSchema,
  PhotoIdSchema,
  PixelPointSchema,
  ScoringConfigIdSchema,
  USER_ROLES,
  UserIdSchema,
  UserRoleSchema,
} from './contracts';
export type {
  ChallengeId,
  ControlPointId,
  GameId,
  GameRoundId,
  GuessId,
  LatLng,
  MapId,
  OrganizationId,
  PhotoId,
  PixelPoint,
  ScoringConfigId,
  UserId,
  UserRole,
} from './contracts';

// Autenticação: pedidos, respostas e política de palavras-passe.
export {
  CurrentUserResponseSchema,
  CurrentUserSchema,
  DISPLAY_NAME_MAX_LENGTH,
  DisplayNameSchema,
  EmailSchema,
  EmailTokenSchema,
  PasswordResetConfirmSchema,
  PasswordResetRequestSchema,
  PasswordResetResponseSchema,
  VerifyEmailRequestSchema,
  LoginRequestSchema,
  NewPasswordSchema,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_DISTINCT_CHARACTERS,
  PASSWORD_MIN_LENGTH,
  RegisterRequestSchema,
  RegisterResponseSchema,
} from './contracts';
export type {
  CurrentUser,
  CurrentUserResponse,
  LoginRequest,
  PasswordResetConfirm,
  PasswordResetRequest,
  PasswordResetResponse,
  VerifyEmailRequest,
  RegisterRequest,
  RegisterResponse,
} from './contracts';

// Desafios e partidas.
export {
  ChallengeListResponseSchema,
  ChallengeSchema,
  GameMapSchema,
  GameParamsSchema,
  GameSchema,
  GuessRequestSchema,
  MAX_ROUNDS,
  RoundNumberSchema,
  RoundParamsSchema,
  RoundResultSchema,
  RoundSchema,
  StartGameRequestSchema,
} from './contracts';
export type {
  Challenge,
  ChallengeListResponse,
  Game,
  GameMap,
  GuessRequest,
  Round,
  RoundResult,
  StartGameRequest,
} from './contracts';

// Fotografias.
export { BlurRegionSchema, BlurRegionsSchema, MAX_BLUR_REGIONS } from './contracts';
export type { BlurRegion } from './contracts';

// Preparação e carregamento de conteúdo.
export {
  ContentDraftSchema,
  ContentFileSchema,
  ContentFolderSchema,
  ContentSchema,
  MAP_STANDARDS,
  MAX_RESIDUAL_METERS,
  ReadMapRequestSchema,
  ReadMapResponseSchema,
} from './contracts';
export type {
  Content,
  ContentDraft,
  ContentFile,
  ContentFolder,
  ReadMapRequest,
  ReadMapResponse,
} from './contracts';

// Formato de erro da API.
export {
  API_ERROR_CODES,
  API_ERROR_HTTP_STATUS,
  ApiErrorBodySchema,
  ApiErrorCodeSchema,
  createApiError,
  createValidationError,
  isApiErrorBody,
  ValidationErrorDetailsSchema,
  ValidationIssueSchema,
} from './errors';
export type { ApiErrorBody, ApiErrorCode, ValidationErrorDetails, ValidationIssue } from './errors';

// Distância geodésica.
export { EARTH_MEAN_RADIUS_METERS, haversineMeters } from './geo';

// Georreferenciação.
export {
  ControlPointSchema,
  fitAffine,
  GeoreferencingError,
  imageCorners,
  MIN_CONTROL_POINTS,
} from './georef';
export type { ControlPoint, GeoTransform, ImageCorners } from './georef';

// Chaves de tradução tipadas.
export {
  ErrorI18nKeySchema,
  errorI18nKey,
  I18N_KEYS,
  I18N_NAMESPACES,
  I18nKeySchema,
  isI18nKey,
} from './i18n-keys';
export type { ErrorI18nKey, I18nKey, I18nNamespace } from './i18n-keys';

// Pontuação.
export {
  computeRoundScore,
  DEFAULT_SCORING_CONFIG,
  SCORING_STRATEGIES,
  ScoringConfigSchema,
} from './scoring';
export type { RoundResultInput, RoundScore, ScoringConfig, ScoringStrategy } from './scoring';
