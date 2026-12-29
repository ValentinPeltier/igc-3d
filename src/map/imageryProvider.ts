import {
  Credit,
  Event,
  type ImageryProvider,
  type ImageryTypes,
  Math as CesiumMath,
  type Proxy,
  type Request,
  RequestErrorEvent,
  Resource,
  type TileDiscardPolicy,
  WebMercatorTilingScheme,
} from 'cesium';
import {
  IGN_CREDIT,
  IGN_URL,
  IMAGERY_MAX_LEVEL,
  WORLD_IMAGERY_CREDIT,
  WORLD_IMAGERY_URL,
} from '../config';
import { findQuarter, isInFrance } from './imageryTiles';

const TILE_SIZE = 256;
const NOT_FOUND = 404;

/**
 * Aerial photos of the IGN in France, and images of Mapterhorn everywhere else.
 *
 * Two layers would not do: where the IGN has no photo, CesiumJS would stretch a blurry one over the
 * layer below.
 */
export class PhotoImageryProvider implements ImageryProvider {
  readonly tileWidth = TILE_SIZE;
  readonly tileHeight = TILE_SIZE;
  readonly minimumLevel = 0;
  readonly maximumLevel = IMAGERY_MAX_LEVEL;
  readonly tilingScheme = new WebMercatorTilingScheme();
  readonly rectangle = this.tilingScheme.rectangle;
  readonly errorEvent = new Event();
  /** Called when an image fails for another reason than not existing. */
  readonly loadFailed = new Event();
  readonly credit = new Credit(`${IGN_CREDIT} ${WORLD_IMAGERY_CREDIT}`, true);
  readonly hasAlphaChannel = false;
  readonly tileDiscardPolicy = undefined as unknown as TileDiscardPolicy;
  readonly proxy = undefined as unknown as Proxy;

  /** Returns undefined when too many images are being loaded: CesiumJS then asks again later. */
  requestImage(
    x: number,
    y: number,
    level: number,
    request?: Request,
  ): Promise<ImageryTypes> | undefined {
    if (!isInFrance(this.findBounds(x, y, level), level)) {
      return this.watch(requestWorldImage(x, y, level, request));
    }
    const photo = requestBlob(fillUrl(IGN_URL, x, y, level), request);
    const image = photo?.then(toBitmap).catch((error: unknown) => {
      if (isNotFound(error)) {
        return requestWorldImage(x, y, level)!;
      }
      throw error;
    });
    return this.watch(image);
  }

  getTileCredits(): Credit[] {
    return [];
  }

  pickFeatures(): undefined {
    return undefined;
  }

  private findBounds(x: number, y: number, level: number) {
    const { west, south, east, north } = this.tilingScheme.tileXYToRectangle(x, y, level);
    return {
      west: CesiumMath.toDegrees(west),
      south: CesiumMath.toDegrees(south),
      east: CesiumMath.toDegrees(east),
      north: CesiumMath.toDegrees(north),
    };
  }

  private watch(image: Promise<ImageryTypes> | undefined): Promise<ImageryTypes> | undefined {
    image?.catch((error: unknown) => {
      if (!isNotFound(error)) {
        this.loadFailed.raiseEvent(error);
      }
    });
    return image;
  }
}

function requestWorldImage(
  x: number,
  y: number,
  level: number,
  request?: Request,
): Promise<ImageBitmap> | undefined {
  if (level === 0) {
    return requestBlob(fillUrl(WORLD_IMAGERY_URL, 0, 0, 0), request)?.then((blob) =>
      createImageBitmap(blob, {
        ...BITMAP_OPTIONS,
        resizeWidth: TILE_SIZE,
        resizeHeight: TILE_SIZE,
      }),
    );
  }
  const quarter = findQuarter(x, y, level);
  const url = fillUrl(WORLD_IMAGERY_URL, quarter.x, quarter.y, quarter.level);
  return requestBlob(url, request)?.then((blob) =>
    createImageBitmap(blob, quarter.left, quarter.top, TILE_SIZE, TILE_SIZE, BITMAP_OPTIONS),
  );
}

// CesiumJS expects its images upside down.
const BITMAP_OPTIONS: ImageBitmapOptions = { imageOrientation: 'flipY', premultiplyAlpha: 'none' };

function toBitmap(blob: Blob): Promise<ImageBitmap> {
  return createImageBitmap(blob, BITMAP_OPTIONS);
}

/** Without a request from CesiumJS, the image is always requested at once. */
function requestBlob(url: string, request?: Request): Promise<Blob> | undefined {
  return new Resource({ url, request }).fetchBlob();
}

function fillUrl(template: string, x: number, y: number, level: number): string {
  return template
    .replace('{z}', String(level))
    .replace('{x}', String(x))
    .replace('{y}', String(y));
}

function isNotFound(error: unknown): boolean {
  return error instanceof RequestErrorEvent && error.statusCode === NOT_FOUND;
}
