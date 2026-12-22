/** Anbindung an die Android-App (android/…/MainActivity.kt). Im Browser ist nichts davon vorhanden. */
interface AndroidBridge {
  setTheme(dark: boolean): void;
}

declare global {
  interface Window {
    RechenwerkAndroid?: AndroidBridge;
    /** Zurück-Taste: true, wenn dadurch etwas geschlossen wurde */
    rechenwerkBack?: () => boolean;
  }
}

export const isNativeApp = (): boolean => !!window.RechenwerkAndroid;

/** Statusleiste der App an das Design anpassen. */
export function nativeTheme(dark: boolean): void {
  window.RechenwerkAndroid?.setTheme(dark);
}
