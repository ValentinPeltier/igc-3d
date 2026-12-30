import { type MessageKey, t } from '../i18n';
import { createDescriptions } from './aboutList';
import { createElement } from './dom';
import { createSection } from './page';

/** How to do one thing: with the fingers, with a mouse, or in the same way with both. */
interface Control {
  action: MessageKey;
  touch?: MessageKey;
  mouse?: MessageKey;
  both?: MessageKey;
}

interface Group {
  title: MessageKey;
  text?: MessageKey;
  controls: Control[];
}

const INPUT_NAMES = { touch: 'about.guide.touch', mouse: 'about.guide.mouse' } as const;

const GROUPS: Group[] = [
  {
    title: 'controls.cameraModes.follow',
    text: 'about.guide.followText',
    controls: [
      { action: 'about.guide.turn', touch: 'about.guide.followTurnTouch', mouse: 'about.guide.followTurnMouse' },
      { action: 'about.guide.zoom', touch: 'about.guide.zoomTouch', mouse: 'about.guide.followZoomMouse' },
      { action: 'about.guide.angle', both: 'about.guide.angleBoth' },
    ],
  },
  {
    title: 'controls.cameraModes.pilot',
    text: 'about.guide.pilotText',
    controls: [
      { action: 'about.guide.look', touch: 'about.guide.lookTouch', mouse: 'about.guide.lookMouse' },
      { action: 'about.guide.zoom', touch: 'about.guide.zoomTouch', mouse: 'about.guide.pilotZoomMouse' },
    ],
  },
  {
    title: 'controls.cameraModes.free',
    text: 'about.guide.freeText',
    controls: [
      { action: 'about.guide.move', touch: 'about.guide.moveTouch', mouse: 'about.guide.moveMouse' },
      { action: 'about.guide.turn', touch: 'about.guide.freeTurnTouch', mouse: 'about.guide.freeTurnMouse' },
      { action: 'about.guide.tilt', touch: 'about.guide.tiltTouch', mouse: 'about.guide.tiltMouse' },
      { action: 'about.guide.zoom', touch: 'about.guide.freeZoomTouch', mouse: 'about.guide.freeZoomMouse' },
      { action: 'about.guide.recenter', both: 'about.guide.recenterBoth' },
    ],
  },
  {
    title: 'about.guide.profile',
    controls: [
      { action: 'about.guide.seek', touch: 'about.guide.seekTouch', mouse: 'about.guide.seekMouse' },
      { action: 'about.guide.zoom', touch: 'about.guide.profileZoomTouch', mouse: 'about.guide.profileZoomMouse' },
      { action: 'about.guide.scroll', touch: 'about.guide.scrollTouch', mouse: 'about.guide.scrollMouse' },
      { action: 'about.guide.wholeFlight', touch: 'about.guide.doubleTap', mouse: 'about.guide.doubleClick' },
    ],
  },
  {
    title: 'about.guide.screen',
    controls: [
      { action: 'about.guide.play', mouse: 'about.guide.playKey' },
      { action: 'about.guide.leaveFullscreen', touch: 'about.guide.leaveTouch', mouse: 'about.guide.leaveMouse' },
    ],
  },
];

/** Describes how to move the camera in each view, and the other gestures and shortcuts. */
export function describeControls(): HTMLElement[] {
  return GROUPS.map(({ title, text, controls }) => {
    const list = createDescriptions(controls.map((control) => [t(control.action), describeWays(control)]));
    const content = text ? [createElement('p', 'about-text', t(text)), list] : [list];
    return createSection(t(title), content);
  });
}

function describeWays({ touch, mouse, both }: Control): (Node | string)[] {
  const ways = Object.entries({ touch, mouse }).flatMap(([input, key]) => {
    if (!key) {
      return [];
    }
    const line = createElement('span', 'about-input');
    const name = t(INPUT_NAMES[input as keyof typeof INPUT_NAMES]);
    line.append(createElement('span', 'about-input-name', `${name} `), t(key));
    return [line];
  });
  return both ? [t(both)] : ways;
}
