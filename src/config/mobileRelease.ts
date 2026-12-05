export interface ConfigAppMovil {
  readonly nombre: string
  readonly paqueteAndroid: string
  readonly version: string
  readonly androidMinimo: string
  readonly imagenQrOficial: string
  readonly urlRepoGithub: string
  readonly urlReleaseApk: string
  readonly modulos: ReadonlyArray<string>
}

const BASE_URL = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`

export const CONFIG_APP_MOVIL: ConfigAppMovil = {
  nombre: 'SISGESST Móvil',
  paqueteAndroid: 'co.sisgesst.mobile',
  version: 'v1.0.0',
  androidMinimo: 'Android 6.0+ (API 23)',
  imagenQrOficial: `${BASE_URL}assets/aistudio/QR-SISGESST_0418049d.png`,
  urlRepoGithub: 'https://github.com/yormancardona10-bot/prototipo-app',
  urlReleaseApk: 'https://github.com/yormancardona10-bot/prototipo-app/releases/latest',
  modulos: [
    'Centro de Control 0312',
    'Inspección GTC-45',
    'Bienestar Laboral',
    'Neutralizador Táctico (Juego)',
  ],
}

export const CLAVE_URL_QR_CUSTOM = 'sisgesst:qr_movil_url'
