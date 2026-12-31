/** The Workers KV namespace bound to the project under the name `FLIGHTS`, reduced to what is used. */
export interface FlightStore {
  put(key: string, value: ArrayBuffer, options: { expirationTtl: number }): Promise<void>;
  get(key: string, type: 'arrayBuffer'): Promise<ArrayBuffer | null>;
}

export interface Env {
  FLIGHTS?: FlightStore;
}
