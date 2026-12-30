import { Request, RequestErrorEvent, RequestState, Resource } from 'cesium';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  // Node draws nothing: the provider only needs the canvas to exist when it is loaded.
  globalThis.OffscreenCanvas = class {
    getContext = () => ({});
  } as unknown as typeof OffscreenCanvas;
});
const { PhotoImageryProvider } = await import('../src/map/imageryProvider');

/** A tile of level 10 in the French Alps. */
const TILE = [528, 364, 10] as const;

/** Makes the IGN fail, and gives the addresses that are asked for. */
function breakIgn(): string[] {
  const urls: string[] = [];
  vi.stubGlobal('createImageBitmap', () => Promise.resolve('image'));
  vi.spyOn(Resource.prototype, 'fetchBlob').mockImplementation(function (this: Resource) {
    urls.push(this.url);
    return this.url.includes('geopf') ? Promise.reject(new RequestErrorEvent(503)) : Promise.resolve(new Blob());
  });
  return urls;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('the photos of France', () => {
  it('are replaced by the images of the world when the IGN fails', async () => {
    const urls = breakIgn();
    await expect(new PhotoImageryProvider().requestImage(...TILE)).resolves.toBe('image');
    expect(urls.map((url) => new URL(url).host)).toEqual(['data.geopf.fr', 'tiles.mapterhorn.com']);
  });

  it('are not replaced when CesiumJS cancels the request', async () => {
    const urls = breakIgn();
    const request = new Request();
    Object.assign(request, { state: RequestState.CANCELLED });
    await expect(new PhotoImageryProvider().requestImage(...TILE, request)).rejects.toBeDefined();
    expect(urls).toHaveLength(1);
  });
});
