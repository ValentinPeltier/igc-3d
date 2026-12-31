export interface StoredKey {
  name: string;
  /** Seconds since 1970. */
  expiration?: number;
  metadata?: { size: number };
}

/** The Workers KV namespace bound to the project under the name `FLIGHTS`, reduced to what is used. */
export interface FlightStore {
  put(
    key: string,
    value: ArrayBuffer | string,
    options: { expirationTtl: number; metadata?: { size: number } },
  ): Promise<void>;
  get(key: string, type: 'arrayBuffer'): Promise<ArrayBuffer | null>;
  get(key: string, type: 'text'): Promise<string | null>;
  list(options: { cursor?: string }): Promise<{ keys: StoredKey[]; list_complete: boolean; cursor?: string }>;
}

export interface Env {
  FLIGHTS?: FlightStore;
}
