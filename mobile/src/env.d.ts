/// <reference types="expo/types" />

declare namespace NodeJS {
  interface ProcessEnv {
    /** Base URL of the Time Tracker API, inlined by Expo at build time. */
    readonly EXPO_PUBLIC_API_URL?: string;
  }
}
