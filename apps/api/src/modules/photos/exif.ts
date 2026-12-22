import type { LatLng } from '@origuesser/shared';
import { LatLngSchema } from '@origuesser/shared';
import exifr from 'exifr';
import { z } from 'zod';

/** Dados úteis dos metadados de uma fotografia; `null` quando faltam ou não são válidos. */
export interface PhotoMetadata {
  readonly position: LatLng | null;
  /** Direção da câmara em relação ao norte geográfico, em graus. */
  readonly headingDegrees: number | null;
  readonly takenAt: Date | null;
}

const EMPTY: PhotoMetadata = { position: null, headingDegrees: null, takenAt: null };

const ExifSchema = z.object({
  latitude: z.number().optional().catch(undefined),
  longitude: z.number().optional().catch(undefined),
  GPSImgDirection: z.number().min(0).max(360).optional().catch(undefined),
  GPSImgDirectionRef: z.string().optional().catch(undefined),
  DateTimeOriginal: z.string().optional().catch(undefined),
  OffsetTimeOriginal: z.string().optional().catch(undefined),
});

/** Data com fuso horário. Sem fuso, a hora é ambígua e não se guarda. */
function parseDate(date: string | undefined, offset: string | undefined): Date | null {
  const match = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}:\d{2}:\d{2})$/.exec(date ?? '');
  if (match === null || !/^[+-]\d{2}:\d{2}$/.test(offset ?? '')) return null;
  const [, year = '', month = '', day = '', time = ''] = match;
  const parsed = new Date(`${year}-${month}-${day}T${time}${offset ?? ''}`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Lê a posição, a direção e a data dos metadados EXIF (FOT-02). Metadados estragados contam como inexistentes. */
export async function readPhotoMetadata(file: Uint8Array): Promise<PhotoMetadata> {
  let raw: unknown;
  try {
    raw = await exifr.parse(file, { gps: true, reviveValues: false });
  } catch {
    return EMPTY;
  }
  const parsed = ExifSchema.safeParse(raw);
  if (!parsed.success) return EMPTY;
  const exif = parsed.data;
  const position = LatLngSchema.safeParse({ lat: exif.latitude, lng: exif.longitude });
  // Muitos equipamentos gravam (0, 0) quando não têm sinal.
  const hasPosition = position.success && (position.data.lat !== 0 || position.data.lng !== 0);
  return {
    position: hasPosition ? position.data : null,
    // `M` é o norte magnético, que difere do geográfico alguns graus.
    headingDegrees: exif.GPSImgDirectionRef === 'M' ? null : (exif.GPSImgDirection ?? null),
    takenAt: parseDate(exif.DateTimeOriginal, exif.OffsetTimeOriginal),
  };
}
