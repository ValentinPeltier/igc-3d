import { type MessageKey, t } from '../i18n';
import { createDescriptions } from './aboutList';
import { createElement } from './dom';
import { createSection } from './page';

type Device = 'computer' | 'mobile';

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

const DEVICES: readonly Device[] = ['computer', 'mobile'];

/** The device chosen by the user. Until then, the one in use is detected. */
let chosenDevice: Device | null = null;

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
      { action: 'about.guide.play', touch: 'about.guide.playButton', mouse: 'about.guide.playKey' },
      { action: 'about.guide.leaveFullscreen', touch: 'about.guide.leaveTouch', mouse: 'about.guide.leaveMouse' },
    ],
  },
];

/** Describes how to move the camera in each view, and the other gestures and shortcuts, on one device. */
export function describeControls(): HTMLElement[] {
  const groups = createElement('div', 'about-groups');
  const write = (device: Device) => groups.replaceChildren(...describeGroups(device));
  const device = chosenDevice ?? detectDevice();
  write(device);
  const picker = createDevicePicker(device, (choice) => {
    chosenDevice = choice;
    write(choice);
  });
  const header = createElement('div', 'about-introduction');
  header.append(picker, createElement('p', 'about-text', t('about.guide.byView')));
  return [header, groups];
}

const detectDevice = (): Device => (matchMedia('(pointer: coarse)').matches ? 'mobile' : 'computer');

function createDevicePicker(selected: Device, onChange: (device: Device) => void): HTMLElement {
  const picker = createElement('div', 'settings-choices about-devices');
  picker.setAttribute('role', 'radiogroup');
  picker.setAttribute('aria-label', t('about.guide.device'));
  for (const device of DEVICES) {
    const choice = createElement('label', 'settings-choice');
    const radio = createElement('input', 'settings-radio');
    radio.type = 'radio';
    radio.name = 'device';
    // Without this, Firefox restores the previous choice when the user loads the page again.
    radio.autocomplete = 'off';
    radio.checked = device === selected;
    radio.addEventListener('change', () => onChange(device));
    choice.append(radio, createElement('span', '', t(`about.guide.${device}`)));
    picker.append(choice);
  }
  return picker;
}

function describeGroups(device: Device): HTMLElement[] {
  return GROUPS.map(({ title, text, controls }) => {
    const rows = controls.map(({ action, touch, mouse, both }): [string, string[]] => {
      const way = both ?? (device === 'mobile' ? touch : mouse);
      return [t(action), way ? [t(way)] : []];
    });
    const list = createDescriptions(rows);
    const content = text ? [createElement('p', 'about-text', t(text)), list] : [list];
    return createSection(t(title), content);
  });
}
