import {
  Credit,
  Event,
  type ImageryProvider,
  type ImageryTypes,
  Math as CesiumMath,
  type Proxy,
  type Request,
  RequestState,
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
import { findBlankCells, findQuarter, isInFrance } from './imageryTiles';
import { findSourceArea } from './terrarium';

const TILE_SIZE = 256;
const NOT_FOUND = 404;
/** Side of the small copy of an image where the blank parts are looked for. */
const CHECK_SIZE = 32;

/**
 * Aerial photos of the IGN in France, and images of Mapterhorn everywhere else, or when the IGN fails.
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
    const image = photo
      ?.then((blob) => completePhoto(blob, x, y, level))
      // Whether the IGN has no photo there or is down. A cancelled request is left to CesiumJS.
      .catch((error: unknown) => {
        if (request?.state === RequestState.CANCELLED) {
          throw error;
        }
        return requestWorldImage(x, y, level)!;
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

const checkContext = new OffscreenCanvas(CHECK_SIZE, CHECK_SIZE).getContext('2d', {
  willReadFrequently: true,
})!;

/** Replaces the blank parts of a photo, which are outside France, with the images of the world. */
async function completePhoto(
  blob: Blob,
  x: number,
  y: number,
  level: number,
): Promise<ImageBitmap> {
  // Decoded once: most photos have no blank part, and are used as they are.
  const flipped = await createImageBitmap(blob, BITMAP_OPTIONS);
  // Turns it back to read it.
  checkContext.setTransform(1, 0, 0, -1, 0, CHECK_SIZE);
  checkContext.drawImage(flipped, 0, 0, CHECK_SIZE, CHECK_SIZE);
  const { data } = checkContext.getImageData(0, 0, CHECK_SIZE, CHECK_SIZE);
  const blankCells = findBlankCells(data, CHECK_SIZE);
  if (blankCells.length === 0) {
    return flipped;
  }
  flipped.close();
  const photo = await createImageBitmap(blob);
  const canvas = new OffscreenCanvas(TILE_SIZE, TILE_SIZE);
  const context = canvas.getContext('2d')!;
  context.drawImage(photo, 0, 0);
  photo.close();
  const cellSize = TILE_SIZE / CHECK_SIZE;
  for (const cell of blankCells) {
    const [column, row] = [cell % CHECK_SIZE, Math.floor(cell / CHECK_SIZE)];
    context.clearRect(column * cellSize, row * cellSize, cellSize, cellSize);
  }
  const { image, area } = await loadBestWorldImage(x, y, level);
  context.globalCompositeOperation = 'destination-over';
  context.drawImage(image, area.left, area.top, area.step, area.step, 0, 0, TILE_SIZE, TILE_SIZE);
  image.close();
  return createImageBitmap(canvas, BITMAP_OPTIONS);
}

/** Loads the most detailed image of the world that covers a tile, and finds the tile in it. */
async function loadBestWorldImage(x: number, y: number, level: number) {
  for (let sourceLevel = level - 1; ; sourceLevel -= 1) {
    const area = findSourceArea(x, y, level, sourceLevel, 1);
    try {
      const blob = await requestBlob(fillUrl(WORLD_IMAGERY_URL, area.x, area.y, sourceLevel))!;
      return { image: await createImageBitmap(blob), area };
    } catch (error) {
      if (!isNotFound(error) || sourceLevel === 0) {
        throw error;
      }
    }
  }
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
