import { mountChrome } from './ui.js';
import { mountSchedulePanel } from './schedule-widget.js';

mountChrome({ active: 'schedule.html' });
mountSchedulePanel(document.getElementById('schedule-panel'), { compact: false });
