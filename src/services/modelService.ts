import ReactNativeBlobUtil from 'react-native-blob-util';
import {unzip} from 'react-native-zip-archive';

import {MODEL_CATALOG} from '../config/defaults';

const fs = ReactNativeBlobUtil.fs;

export function modelsRoot(): string {
  return `${fs.dirs.DocumentDir}/models`;
}

export function modelDir(name: string): string {
  return `${modelsRoot()}/${name}`;
}

async function removePath(path: string): Promise<void> {
  const exists = await fs.exists(path);
  if (exists) {
    await fs.unlink(path);
  }
}

/** Vosk models contain `am` or `conf` when unpacked correctly. */
async function hasVoskModelFiles(dir: string): Promise<boolean> {
  if (!(await fs.exists(dir))) {
    return false;
  }
  if (!(await fs.isDir(dir))) {
    return false;
  }
  const files = await fs.ls(dir);
  return files.includes('am') || files.includes('conf');
}

export async function isModelInstalled(name: string): Promise<boolean> {
  return hasVoskModelFiles(modelDir(name));
}

/**
 * Find the folder that contains Vosk model files under `parent`.
 * Ignores .zip files (the bug that caused "mv failed" on Android).
 */
async function findExtractedModelFolder(
  parent: string,
): Promise<string | null> {
  const entries = await fs.ls(parent);
  for (const entry of entries) {
    if (entry.endsWith('.zip') || entry.startsWith('.')) {
      continue;
    }
    const full = `${parent}/${entry}`;
    if (!(await fs.isDir(full))) {
      continue;
    }
    if (await hasVoskModelFiles(full)) {
      return entry;
    }
  }
  return null;
}

export type DownloadProgress = {
  phase: 'downloading' | 'unzipping' | 'done' | 'error';
  percent: number;
  message: string;
};

export async function downloadModel(
  name: string,
  url: string,
  onProgress: (p: DownloadProgress) => void,
): Promise<string> {
  const root = modelsRoot();
  if (!(await fs.exists(root))) {
    await fs.mkdir(root);
  }

  const zipPath = `${root}/${name}.zip`;
  const targetDir = modelDir(name);

  onProgress({phase: 'downloading', percent: 0, message: 'Downloading model…'});

  try {
    await ReactNativeBlobUtil.config({
      fileCache: true,
      path: zipPath,
    })
      .fetch('GET', url)
      .progress((received, total) => {
        const pct = total > 0 ? Math.round((received / total) * 85) : 0;
        onProgress({
          phase: 'downloading',
          percent: pct,
          message: `Downloading… ${pct}%`,
        });
      });

    onProgress({phase: 'unzipping', percent: 90, message: 'Unpacking model…'});

    await removePath(targetDir);
    await unzip(zipPath, root);
    await removePath(zipPath);

    const folder = await findExtractedModelFolder(root);
    if (!folder) {
      throw new Error('Could not find Vosk model files in the downloaded archive.');
    }

    if (folder !== name) {
      await removePath(targetDir);
      await fs.mv(`${root}/${folder}`, targetDir);
    }

    if (!(await hasVoskModelFiles(targetDir))) {
      throw new Error('Model unpacked but files are missing. Try download again.');
    }

    onProgress({phase: 'done', percent: 100, message: 'Model ready'});
    return targetDir;
  } catch (e) {
    await removePath(zipPath).catch(() => undefined);
    const message = e instanceof Error ? e.message : 'Download failed';
    onProgress({phase: 'error', percent: 0, message});
    throw e;
  }
}

export function resolveModelUrl(name: string, fallbackUrl: string): string {
  return MODEL_CATALOG[name]?.url ?? fallbackUrl;
}
