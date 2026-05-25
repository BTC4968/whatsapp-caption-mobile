/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('../src/services/playbackCapture', () => ({
  isPlaybackCaptureSupported: () => false,
  isPlaybackCaptureAvailable: jest.fn().mockResolvedValue(false),
  requestPlaybackProjection: jest.fn(),
  startPlaybackListening: jest.fn(),
  stopPlaybackListening: jest.fn(),
  releasePlaybackCapture: jest.fn(),
}));

jest.mock('react-native-vosk', () => ({
  loadModel: jest.fn().mockResolvedValue(undefined),
  start: jest.fn().mockResolvedValue(undefined),
  stop: jest.fn(),
  unload: jest.fn().mockResolvedValue(undefined),
  onPartialResult: jest.fn(() => ({remove: jest.fn()})),
  onResult: jest.fn(() => ({remove: jest.fn()})),
  onError: jest.fn(() => ({remove: jest.fn()})),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
  removeItem: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('react-native-blob-util', () => ({
  __esModule: true,
  default: {
    config: () => ({
      fetch: () => ({
        progress: () => ({path: () => Promise.resolve()}),
      }),
    }),
    fs: {
      dirs: {DocumentDir: '/tmp'},
      exists: jest.fn().mockResolvedValue(false),
      mkdir: jest.fn().mockResolvedValue(undefined),
      ls: jest.fn().mockResolvedValue([]),
      isDir: jest.fn().mockResolvedValue(false),
      unlink: jest.fn().mockResolvedValue(undefined),
      mv: jest.fn().mockResolvedValue(undefined),
    },
  },
}));

jest.mock('react-native-zip-archive', () => ({
  unzip: jest.fn().mockResolvedValue('/tmp'),
}));

test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});
