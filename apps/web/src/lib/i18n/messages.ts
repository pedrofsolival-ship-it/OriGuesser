import type { I18nKey } from '@origuesser/shared';

/** Chaves de tradução próprias da aplicação web (as partilhadas com a API estão em `@origuesser/shared`). */
export type AppI18nKey =
  | 'app.name'
  | 'app.not_found'
  | 'app.go_home'
  | 'nav.main'
  | 'nav.home'
  | 'nav.challenges'
  | 'nav.skip'
  | 'home.title'
  | 'home.lead'
  | 'home.play'
  | 'home.photo_alt'
  | 'home.how'
  | 'home.step1_title'
  | 'home.step1_text'
  | 'home.step2_title'
  | 'home.step2_text'
  | 'home.step3_title'
  | 'home.step3_text'
  | 'challenges.title'
  | 'challenges.open'
  | 'challenges.rounds'
  | 'challenges.empty'
  | 'challenges.load_error'
  | 'challenges.play'
  | 'game.round'
  | 'game.round_of'
  | 'game.time'
  | 'game.time_left'
  | 'game.time_up'
  | 'game.no_guess'
  | 'game.next_error'
  | 'game.leave'
  | 'game.photo'
  | 'game.expand'
  | 'game.close_photo'
  | 'game.map'
  | 'game.zoom_in'
  | 'game.zoom_out'
  | 'game.map_keys'
  | 'game.pick_keys'
  | 'game.tap'
  | 'game.move'
  | 'game.instruction'
  | 'game.confirm'
  | 'game.sending'
  | 'game.send_error'
  | 'game.load_error'
  | 'game.map_error'
  | 'game.retry'
  | 'game.loading'
  | 'game.guess'
  | 'game.target'
  | 'game.distance'
  | 'game.points'
  | 'game.very_close'
  | 'game.close'
  | 'game.far'
  | 'game.of_points'
  | 'game.next'
  | 'game.finish'
  | 'summary.title'
  | 'summary.total'
  | 'summary.average'
  | 'summary.time'
  | 'summary.again'
  | 'summary.rounds'
  | 'summary.guest';

/** Qualquer chave de tradução da aplicação web. */
export type MessageKey = I18nKey | AppI18nKey;

/** Catálogo de mensagens de uma língua. */
export type Messages = Readonly<Record<MessageKey, string>>;

/** Português europeu: língua de referência. */
export const ptPT: Messages = {
  'app.name': 'OriGuesser',
  'app.not_found': 'Página não encontrada.',
  'app.go_home': 'Voltar ao início',
  'nav.main': 'Principal',
  'nav.home': 'Jogar',
  'nav.challenges': 'Desafios',
  'nav.skip': 'Saltar para o conteúdo',
  'home.title': 'Onde foi tirada esta fotografia?',
  'home.lead': 'Treino de leitura de mapa para atletas, treinadores e clubes.',
  'home.play': 'Jogar',
  'home.photo_alt': 'Imagem de rua de uma ronda',
  'home.how': 'Como se joga',
  'home.step1_title': 'Observe a fotografia',
  'home.step1_text': 'Procure edifícios, muros, árvores e caminhos que também estejam no mapa.',
  'home.step2_title': 'Marque o local no mapa',
  'home.step2_text': 'Toque no mapa de orientação onde julga que a fotografia foi tirada.',
  'home.step3_title': 'Veja a distância',
  'home.step3_text': 'Quanto mais perto, mais pontos: 5 000 até 5 m, metade a 50 m.',
  'challenges.title': 'Desafios',
  'challenges.open': 'Ativo',
  'challenges.rounds': '{count} rondas',
  'challenges.empty': 'Ainda não há desafios para jogar.',
  'challenges.load_error': 'Não foi possível carregar os desafios.',
  'challenges.play': 'Jogar {title}',
  'game.round': 'Ronda',
  'game.round_of': 'Ronda {round} de {count}',
  'game.time': 'Tempo',
  'game.time_left': 'Tempo restante',
  'game.time_up': 'O tempo acabou sem palpite.',
  'game.no_guess': 'Sem palpite',
  'game.next_error': 'Não foi possível carregar a ronda. Tente de novo.',
  'game.leave': 'Sair da ronda',
  'game.photo': 'Fotografia da ronda {round}',
  'game.expand': 'Ampliar fotografia',
  'game.close_photo': 'Fechar fotografia',
  'game.map': 'Mapa de orientação',
  'game.zoom_in': 'Aproximar',
  'game.zoom_out': 'Afastar',
  'game.map_keys':
    'Com o teclado: setas para mover, mais e menos para ampliar, espaço para marcar no centro, Enter para confirmar.',
  'game.pick_keys':
    'Com o teclado: setas para mover, mais e menos para ampliar, espaço para marcar no centro.',
  'game.tap': 'Toque no mapa',
  'game.move': 'Toque para mover o palpite',
  'game.instruction': 'Toque no mapa onde julga que a fotografia foi tirada.',
  'game.confirm': 'Confirmar palpite',
  'game.sending': 'A enviar…',
  'game.send_error': 'Não foi possível enviar o palpite. Tente de novo.',
  'game.load_error': 'Não foi possível carregar o desafio.',
  'game.map_error': 'Não foi possível mostrar o mapa neste dispositivo.',
  'game.retry': 'Tentar de novo',
  'game.loading': 'A carregar…',
  'game.guess': 'Palpite',
  'game.target': 'Local correto',
  'game.distance': 'Distância',
  'game.points': 'Pontos',
  'game.very_close': 'Muito perto: {distance}.',
  'game.close': 'Perto: {distance}.',
  'game.far': 'Longe desta vez: {distance}.',
  'game.of_points': 'de {max} pontos possíveis',
  'game.next': 'Ronda seguinte',
  'game.finish': 'Ver resumo',
  'summary.title': 'Resumo final',
  'summary.total': 'Total',
  'summary.average': 'Distância média',
  'summary.time': 'Tempo total',
  'summary.again': 'Jogar novamente',
  'summary.rounds': 'Resultado de cada ronda',
  'summary.guest': 'Como convidado, os resultados não ficam guardados.',
  'errors.validation_error': 'Os dados enviados não são válidos.',
  'errors.unauthorized': 'É necessário iniciar sessão.',
  'errors.forbidden': 'Não tem permissão para esta ação.',
  'errors.not_found': 'O recurso pedido não foi encontrado.',
  'errors.conflict': 'O pedido entra em conflito com o estado atual.',
  'errors.rate_limited': 'Demasiados pedidos. Tente novamente dentro de instantes.',
  'errors.payload_too_large': 'O ficheiro ou os dados enviados são demasiado grandes.',
  'errors.unsupported_media_type': 'O tipo de ficheiro não é suportado.',
  'errors.internal_error': 'Ocorreu um erro inesperado.',
  'errors.service_unavailable': 'O serviço está temporariamente indisponível.',
};

/** Inglês. */
export const en: Messages = {
  'app.name': 'OriGuesser',
  'app.not_found': 'Page not found.',
  'app.go_home': 'Back to start',
  'nav.main': 'Main',
  'nav.home': 'Play',
  'nav.challenges': 'Challenges',
  'nav.skip': 'Skip to content',
  'home.title': 'Where was this photo taken?',
  'home.lead': 'Map-reading training for athletes, coaches and clubs.',
  'home.play': 'Play',
  'home.photo_alt': 'Street view from a round',
  'home.how': 'How to play',
  'home.step1_title': 'Look at the photo',
  'home.step1_text': 'Look for buildings, walls, trees and paths that are also on the map.',
  'home.step2_title': 'Mark the place on the map',
  'home.step2_text': 'Tap the orienteering map where you think the photo was taken.',
  'home.step3_title': 'See the distance',
  'home.step3_text': 'The closer you are, the more points: 5,000 within 5 m, half at 50 m.',
  'challenges.title': 'Challenges',
  'challenges.open': 'Active',
  'challenges.rounds': '{count} rounds',
  'challenges.empty': 'There are no challenges to play yet.',
  'challenges.load_error': "We couldn't load the challenges.",
  'challenges.play': 'Play {title}',
  'game.round': 'Round',
  'game.round_of': 'Round {round} of {count}',
  'game.time': 'Time',
  'game.time_left': 'Time left',
  'game.time_up': 'Time ran out without a guess.',
  'game.no_guess': 'No guess',
  'game.next_error': "We couldn't load the round. Please try again.",
  'game.leave': 'Leave round',
  'game.photo': 'Photo for round {round}',
  'game.expand': 'Enlarge photo',
  'game.close_photo': 'Close photo',
  'game.map': 'Orienteering map',
  'game.zoom_in': 'Zoom in',
  'game.zoom_out': 'Zoom out',
  'game.map_keys':
    'Keyboard: arrows to move, plus and minus to zoom, space to mark the centre, Enter to confirm.',
  'game.pick_keys': 'Keyboard: arrows to move, plus and minus to zoom, space to mark the centre.',
  'game.tap': 'Tap the map',
  'game.move': 'Tap to move your guess',
  'game.instruction': 'Tap the map where you think the photo was taken.',
  'game.confirm': 'Confirm guess',
  'game.sending': 'Sending…',
  'game.send_error': "We couldn't send your guess. Please try again.",
  'game.load_error': "We couldn't load the challenge.",
  'game.map_error': "We couldn't show the map on this device.",
  'game.retry': 'Try again',
  'game.loading': 'Loading…',
  'game.guess': 'Guess',
  'game.target': 'Correct place',
  'game.distance': 'Distance',
  'game.points': 'Points',
  'game.very_close': 'Very close: {distance}.',
  'game.close': 'Close: {distance}.',
  'game.far': 'Far this time: {distance}.',
  'game.of_points': 'of {max} possible points',
  'game.next': 'Next round',
  'game.finish': 'See summary',
  'summary.title': 'Final summary',
  'summary.total': 'Total',
  'summary.average': 'Average distance',
  'summary.time': 'Total time',
  'summary.again': 'Play again',
  'summary.rounds': 'Result of each round',
  'summary.guest': "As a guest, your results aren't saved.",
  'errors.validation_error': 'The submitted data is not valid.',
  'errors.unauthorized': 'You need to sign in.',
  'errors.forbidden': 'You do not have permission for this action.',
  'errors.not_found': 'The requested resource was not found.',
  'errors.conflict': 'The request conflicts with the current state.',
  'errors.rate_limited': 'Too many requests. Please try again shortly.',
  'errors.payload_too_large': 'The uploaded file or data is too large.',
  'errors.unsupported_media_type': 'The file type is not supported.',
  'errors.internal_error': 'An unexpected error occurred.',
  'errors.service_unavailable': 'The service is temporarily unavailable.',
};

/** Línguas suportadas. */
export const LOCALES = ['pt-PT', 'en'] as const;
/** Língua suportada. */
export type Locale = (typeof LOCALES)[number];
/** Língua por omissão. */
export const DEFAULT_LOCALE: Locale = 'pt-PT';

/** Catálogos de mensagens por língua. */
export const catalogues: Readonly<Record<Locale, Messages>> = { 'pt-PT': ptPT, en };
