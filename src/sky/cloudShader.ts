import { CLOUD_NOISE_PERIOD_M, CLOUD_REACH_M, CLOUD_STEPS, HIGH_CLOUDS_M } from '../config';
import { NOISE_SIZE } from './cloudNoise';

const toGlsl = (value: number) => value.toFixed(1);

/**
 * Draws the clouds along the line of sight of each pixel of the sky.
 *
 * The low clouds are heaps on a flat base: the noise gives their height at each place, and the line of
 * sight is followed in steps until it enters one. The middle and high clouds are flat and need one
 * reading each. The curve of the Earth brings all of them down to the horizon.
 */
export const CLOUD_SHADER = `


const float PERIOD = ${toGlsl(CLOUD_NOISE_PERIOD_M)};
const float REACH = ${toGlsl(CLOUD_REACH_M)};
const float HIGH_REACH = 3.0 * REACH;
const float EARTH_DIAMETER = 12742000.0;
// Nothing is drawn closer, so that a camera inside the layer still sees around it.
const float NEAREST = 1200.0;
// The heaps turn into a flat layer between these distances: farther, the steps along the line of sight
// are so long that they draw walls and stripes above the horizon.
const float HEAPS_FADE_START = 14000.0;
const float HEAPS_FADE_END = 30000.0;
const float PIXEL_ANGLE = 0.0012;

// Blurs the noise where a pixel, or a step, covers this many metres: it would flicker otherwise.
vec3 readNoise(vec2 position, float scale, float metres)
{
    float blur = clamp(log2(metres * scale * ${toGlsl(NOISE_SIZE)} / PERIOD), 0.0, 5.0);
    // A phone did not repeat the texture by itself, and stretched its edges over the whole sky.
    return textureLod(noise, fract(position * scale / PERIOD), blur).rgb;
}

// Distance along the line of sight to a height above the camera.
float findDistance(float height, float upwards)
{
    float bend = (1.0 - upwards * upwards) / EARTH_DIAMETER;
    return 2.0 * height / (upwards + sqrt(upwards * upwards + 4.0 * bend * height));
}

// Shows a color through the ones that are already in front.
void addBehind(inout vec4 sum, vec3 color, float alpha)
{
    sum += vec4(color * alpha, alpha) * (1.0 - sum.a);
}

void addFlatLayer(inout vec4 sum, vec3 view, float height, float cover, vec2 stretch, float opacity)
{
    if (cover < 0.02 || height < 0.0) {
        return;
    }
    float distance = findDistance(height, view.z);
    if (distance > HIGH_REACH) {
        return;
    }
    vec2 position = origin + view.xy * distance;
    float metres = distance * PIXEL_ANGLE / max(view.z, 0.02);
    float shape = readNoise(position * stretch, 1.0, metres * 2.0).b;
    shape += 0.22 * (readNoise(position * stretch.yx, 5.0, metres * 2.0).g - 0.5);
    // An overcast layer leaves no hole: its threshold goes below the lowest value of the noise.
    float overcast = smoothstep(0.7, 1.0, cover);
    float threshold = 1.0 - cover - 0.4 * overcast;
    float alpha = mix(opacity, 1.0, overcast * opacity) * smoothstep(threshold - 0.2, threshold + 0.2, shape);
    float far = distance / HIGH_REACH;
    // Without holes, only darker and lighter patches show its shape.
    float shading = clamp(0.25 * cover + 0.6 * overcast * (shape - 0.5), 0.0, 1.0);
    vec3 color = mix(mix(lightColor, shadeColor, shading), hazeColor, far);
    addBehind(sum, color, alpha * (1.0 - smoothstep(0.45, 1.0, far)));
}

// The same clouds seen from far away: one reading each, so nothing but their shapes can show.
void addFarHeaps(inout vec4 sum, vec3 view)
{
    float height = lowBase + 0.3 * lowDepth - altitude;
    if (lowCover < 0.02 || height < 0.0) {
        return;
    }
    float distance = findDistance(height, view.z);
    if (distance < HEAPS_FADE_START || distance > REACH) {
        return;
    }
    float metres = distance * PIXEL_ANGLE / max(view.z, 0.02);
    float shape = readNoise(origin + view.xy * distance, 1.0, metres).r;
    float threshold = 1.0 - lowCover - 0.35 * smoothstep(0.7, 1.0, lowCover);
    float alpha = smoothstep(threshold, threshold + 0.25, shape);
    float far = distance / REACH;
    vec3 color = mix(mix(shadeColor, lightColor, 0.5), hazeColor, 1.0 - exp(-2.2 * far));
    float fade = smoothstep(HEAPS_FADE_START, HEAPS_FADE_END, distance) * (1.0 - smoothstep(0.5, 1.0, far));
    addBehind(sum, color, alpha * fade);
}

// How deep a point is inside a cloud: from 1 in the middle of its base to 0 on its surface.
float findDepth(vec3 view, float distance, float bend, float threshold, float metres)
{
    float shape = readNoise(origin + view.xy * distance, 1.0, metres).r - threshold;
    float height = altitude + distance * (view.z + distance * bend) - lowBase;
    return shape > 0.0 ? sqrt(min(shape / 0.4, 1.0)) - max(height / lowDepth, 0.0) : shape;
}

// Adds a cloud that the line of sight enters at a distance. Its small details only change its edge and
// its light: following them in steps would need many more of these.
void addHeap(inout vec4 sum, vec3 view, float distance, float bend, float threshold, float deepest)
{
    vec2 position = origin + view.xy * distance;
    float metres = distance * PIXEL_ANGLE;
    float relative = (altitude + distance * (view.z + distance * bend) - lowBase) / lowDepth;
    // Seen from below, the base is flat: a pixel covers more of it.
    metres *= mix(1.0 / clamp(view.z, 0.02, 1.0), 1.0, smoothstep(0.0, 0.4, relative));
    vec2 surface = position + relative * vec2(900.0, 500.0);
    float detail = readNoise(surface, 8.0, metres * 1.5).g - 0.5;
    detail += 0.5 * (readNoise(surface.yx, 37.0, metres * 1.5).g - 0.5);
    float alpha = smoothstep(0.02, 0.3, deepest + 0.28 * detail);
    float shape = readNoise(position, 1.0, 125.0).r;
    // The cloud is lower on the side of the sun when nothing hides the light.
    float towardsSun = readNoise(position + sunDirection.xy * 400.0, 1.0, 125.0).r;
    float lit = 0.22 + 0.9 * relative + 1.5 * (shape - towardsSun) + 0.5 * detail;
    vec3 color = mix(shadeColor, lightColor, clamp(lit, 0.0, 1.0));
    float far = distance / REACH;
    color = mix(color, hazeColor, 1.0 - exp(-2.2 * far));
    addBehind(sum, color, alpha * (1.0 - smoothstep(HEAPS_FADE_START, HEAPS_FADE_END, distance)));
}

void addHeaps(inout vec4 sum, vec3 view)
{
    float top = lowBase + lowDepth;
    if (lowCover < 0.02 || altitude > top) {
        return;
    }
    float start = altitude < lowBase ? findDistance(lowBase - altitude, view.z) : 0.0;
    start = max(start, NEAREST);
    float end = min(findDistance(top - altitude, view.z), HEAPS_FADE_END);
    if (start >= end) {
        return;
    }
    float threshold = 1.0 - lowCover - 0.35 * smoothstep(0.7, 1.0, lowCover);
    float bend = (1.0 - view.z * view.z) / EARTH_DIAMETER;
    // Each step is longer than the previous one: distant clouds need less detail.
    float ratio = pow(end / start, 1.0 / float(${CLOUD_STEPS}));
    float distance = start;
    float entry = 0.0;
    float deepest = 0.0;
    for (int i = 0; i <= ${CLOUD_STEPS}; i++) {
        float metres = distance * (ratio - 1.0) * 0.7;
        float depth = findDepth(view, distance, bend, threshold, metres);
        if (depth > 0.0) {
            if (deepest == 0.0) {
                entry = distance;
                // The surface is between the previous step and this one.
                float outside = i == 0 ? distance : distance / ratio;
                for (int j = 0; j < 3 && i > 0; j++) {
                    float middle = 0.5 * (outside + entry);
                    if (findDepth(view, middle, bend, threshold, metres) > 0.0) {
                        entry = middle;
                    } else {
                        outside = middle;
                    }
                }
            }
            deepest = max(deepest, depth);
        }
        // Deep inside, the cloud is opaque: going further would change nothing.
        if (deepest > 0.0 && (depth <= 0.0 || deepest > 0.45 || i == ${CLOUD_STEPS})) {
            addHeap(sum, view, entry, bend, threshold, deepest);
            deepest = 0.0;
            if (sum.a > 0.97) {
                return;
            }
        }
        distance *= ratio;
    }
}

// Direction of the line of sight of the pixel. It is not interpolated between the corners of the dome:
// the graphics card of a phone loses too much precision on triangles this large, which draws edges and
// stripes across the sky.
vec3 findLineOfSight()
{
    vec2 screen = 2.0 * (gl_FragCoord.xy - czm_viewport.xy) / czm_viewport.zw - 1.0;
    vec2 slope = (screen + czm_projection[2].xy) / vec2(czm_projection[0][0], czm_projection[1][1]);
    return czm_inverseViewRotation * normalize(vec3(slope, -1.0));
}

czm_material czm_getMaterial(czm_materialInput materialInput)
{
    vec3 direction = findLineOfSight();
    vec3 view = vec3(dot(direction, east), dot(direction, north), dot(direction, up));
    // Below, there is only ground. Seen from high above the valleys, it starts a bit under the horizontal.
    if (view.z < -0.06) {
        discard;
    }
    vec4 sum = vec4(0.0);
    addHeaps(sum, view);
    if (sum.a < 0.97) {
        addFarHeaps(sum, view);
    }
    if (sum.a < 0.97) {
        addFlatLayer(sum, view, middleHeight - altitude, middleCover, vec2(2.0, 3.0), 0.85);
        addFlatLayer(sum, view, ${toGlsl(HIGH_CLOUDS_M)} - altitude, highCover, vec2(1.0, 3.0), 0.55);
    }
    // A covered sky reaches the horizon, farther than the clouds that are drawn.
    float covered = max(smoothstep(0.5, 1.0, lowCover), 0.8 * smoothstep(0.5, 1.0, middleCover));
    addBehind(sum, hazeColor, covered * (1.0 - smoothstep(0.0, 0.12, view.z)));
    float alpha = sum.a * visibility;
    if (alpha < 0.004) {
        discard;
    }
    czm_material material = czm_getDefaultMaterial(materialInput);
    material.diffuse = sum.rgb / sum.a;
    material.alpha = alpha;
    return material;
}
`;
