import type { FlightInfo } from '../ui/flightInfo';
import type { Notifications } from '../ui/notifications';
import { openRecordPopup } from '../ui/recordPopup';
import type { VideoRecorder } from './videoRecorder';

/**
 * Returns the action of the record button: it asks what to show and starts the video, or stops it.
 * `show` is told whether the video is now recording.
 */
export function createVideoToggle(
  recorder: VideoRecorder,
  flightInfo: FlightInfo,
  notifications: Notifications,
): (show: (isRecording: boolean) => void) => void {
  const warn = () => notifications.showWarnings([{ key: 'warnings.videoNotSupported' }]);
  return (show) => {
    if (recorder.isRecording()) {
      recorder.stop();
      flightInfo.setRecorded(false);
      show(false);
    } else if (!recorder.isSupported()) {
      warn();
    } else {
      openRecordPopup((choices) => {
        flightInfo.setRecorded(choices.statistics);
        if (!recorder.start(choices)) {
          flightInfo.setRecorded(false);
          warn();
        }
        show(recorder.isRecording());
      });
    }
  };
}
