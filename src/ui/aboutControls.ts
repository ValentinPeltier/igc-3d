import { CAMERA_MODES, type CameraMode } from '../camera/cameraModes';
import { type MessageKey, t } from '../i18n';
import { createDescriptions } from './aboutList';
import { createElement } from './dom';
import { createIcon } from './icons';
import { createSection } from './page';
import { createSelect } from './select';

type Device = 'computer' | 'mobile';

/** How to do one thing: with the fingers, with a mouse, or in the same way with both. */
interface Control {
  action: MessageKey;
  touch?: MessageKey;
  mouse?: MessageKey;
  both?: MessageKey;
}

interface View {
  text: MessageKey;
  controls: Control[];
}

interface Group {
  title: MessageKey;
  controls: Control[];
}

const DEVICES: readonly Device[] = ['computer', 'mobile'];

/** The device chosen by the user. Until then, the one in use is detected. */
let chosenDevice: Device | null = null;
let chosenView: CameraMode = 'follow';

const VIEWS: Record<CameraMode, View> = {
  follow: {
    text: 'about.guide.followText',
    controls: [
      { action: 'about.guide.turn', touch: 'about.guide.followTurnTouch', mouse: 'about.guide.followTurnMouse' },
      { action: 'about.guide.zoom', touch: 'about.guide.zoomTouch', mouse: 'about.guide.followZoomMouse' },
      { action: 'about.guide.angle', both: 'about.guide.angleBoth' },
    ],
  },
  pilot: {
    text: 'about.guide.pilotText',
    controls: [
      { action: 'about.guide.look', touch: 'about.guide.lookTouch', mouse: 'about.guide.lookMouse' },
      { action: 'about.guide.zoom', touch: 'about.guide.zoomTouch', mouse: 'about.guide.pilotZoomMouse' },
    ],
  },
  free: {
    text: 'about.guide.freeText',
    controls: [
      { action: 'about.guide.move', touch: 'about.guide.moveTouch', mouse: 'about.guide.moveMouse' },
      { action: 'about.guide.turn', touch: 'about.guide.freeTurnTouch', mouse: 'about.guide.freeTurnMouse' },
      { action: 'about.guide.tilt', touch: 'about.guide.tiltTouch', mouse: 'about.guide.tiltMouse' },
      { action: 'about.guide.zoom', touch: 'about.guide.freeZoomTouch', mouse: 'about.guide.freeZoomMouse' },
      { action: 'about.guide.recenter', both: 'about.guide.recenterBoth' },
    ],
  },
};

const GROUPS: Group[] = [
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

/** Describes how to move the camera in the chosen view, and the other gestures and shortcuts, on one device. */
export function describeControls(): HTMLElement[] {
  let device = chosenDevice ?? detectDevice();
  const view = createElement('div', 'about-view');
  const others = createElement('div', 'about-groups');
  const write = () => {
    view.replaceChildren(...describeView(VIEWS[chosenView], device));
    others.replaceChildren(...describeGroups(device));
  };
  write();
  const picker = createDevicePicker(device, (choice) => {
    device = chosenDevice = choice;
    write();
  });
  const views = createViewSelect((mode) => {
    chosenView = mode;
    write();
  });
  const header = createElement('div', 'about-introduction');
  header.append(picker, createElement('p', 'about-text', t('about.guide.byView')), ...views);
  const chosen = createElement('section', 'page-section about-chosen');
  chosen.append(header, view);
  return [chosen, others];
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

/** List of the views, whose button shows the chosen one. */
function createViewSelect(onChange: (view: CameraMode) => void): HTMLElement[] {
  const describe = (mode: CameraMode) => t(`controls.cameraModes.${mode}`);
  const value = createElement('span', '', describe(chosenView));
  const { elements, select } = createSelect<CameraMode>(
    'control-button about-view-button',
    () => t('controls.camera'),
    CAMERA_MODES.map((mode) => [mode, () => describe(mode)]),
    (mode) => {
      value.textContent = describe(mode);
      select(mode);
      onChange(mode);
    },
  );
  select(chosenView);
  elements[0].append(value, createIcon('chevron'));
  return elements;
}

function describeView({ text, controls }: View, device: Device): HTMLElement[] {
  return [createElement('p', 'about-text', t(text)), describeRows(controls, device)];
}

function describeGroups(device: Device): HTMLElement[] {
  return GROUPS.map(({ title, controls }) => createSection(t(title), [describeRows(controls, device)]));
}

function describeRows(controls: readonly Control[], device: Device): HTMLElement {
  return createDescriptions(
    controls.map(({ action, touch, mouse, both }): [string, string[]] => {
      const way = both ?? (device === 'mobile' ? touch : mouse);
      return [t(action), way ? [t(way)] : []];
    }),
  );
}
