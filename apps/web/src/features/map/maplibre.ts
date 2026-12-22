import { setWorkerUrl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

// O MapLibre precisa do endereço do seu *worker* antes de se criar o primeiro mapa.
setWorkerUrl(workerUrl);

export * from 'maplibre-gl';
