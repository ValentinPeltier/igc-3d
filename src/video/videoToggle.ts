import type { FlightInfo } from '../ui/flightInfo';
import type { Notifications } from '../ui/notifications';
import { openRecordPopup } from '../ui/recordPopup';
import { showVideoSaved } from '../ui/videoSaved';
import { openVideoTutorial } from '../ui/videoTutorial';
import type { VideoChoices } from './videoChoices';
import type { VideoFraming } from './videoFraming';
import type { VideoRecorder } from './videoRecorder';

/**
 * Returns the action of the record button: it explains the video and asks what to show, or stops it.
 * `show` is told whether the video is now recording.
 */
export function createVideoToggle(
  recorder: VideoRecorder,
  framing: VideoFraming,
  flightInfo: FlightInfo,
  notifications: Notifications,
): (show: (isRecording: boolean) => void) => void {
  // Loading the encoder and finishing the file take a moment, when the button must do nothing.
  let isBusy = false;
  let recordsStatistics = false;
  const run = async (action: () => Promise<void>, show: (isRecording: boolean) => void) => {
    isBusy = true;
    try {
      await action();
    } catch (error) {
      console.warn(error);
      notifications.showWarnings([{ key: 'warnings.videoFailed' }]);
    } finally {
      isBusy = false;
      flightInfo.setRecorded(recorder.isRecording() && recordsStatistics);
      if (!recorder.isRecording()) {
        framing.set('screen');
      }
      show(recorder.isRecording());
    }
  };
  const start = (choices: VideoChoices) => {
    recordsStatistics = choices.statistics;
    // Before the first frame, which must already have them.
    flightInfo.setRecorded(recordsStatistics);
    return recorder.start(choices);
  };
  const ask = (show: (isRecording: boolean) => void) => {
    // The preview reads the panel of the statistics, even if the user has hidden it.
    flightInfo.setRecorded(true);
    openRecordPopup({
      createPreview: (choices) => {
        framing.set(choices.format);
        const preview = recorder.preview(choices);
        const refresh = () => {
          framing.set(choices.format);
          preview.refresh();
        };
        return { ...preview, refresh };
      },
      start: (choices) => void run(() => start(choices), show),
      cancel: () => {
        flightInfo.setRecorded(false);
        framing.set('screen');
      },
    });
  };
  return (show) => {
    if (isBusy) {
      return;
    }
    if (recorder.isRecording()) {
      void run(() => recorder.stop().then(showVideoSaved), show);
    } else {
      openVideoTutorial(() => ask(show));
    }
  };
}
