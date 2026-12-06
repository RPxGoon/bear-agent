// data-paths.mjs — the pure path-resolution core, shared by the desktop app
// (via data-paths.ts, a typed re-export) and the CI smoke driver (which runs
// under Node's type-stripping and therefore cannot import the app's
// extensionless TypeScript directly). No Electron imports here; only node:path.
//
// data-paths.ts re-exports these names and adds the TypeScript-facing
// `HermesHomeOptions` interface. Keep the two in lockstep: every behavior in
// this file is exercised by data-paths.test.ts through the re-export.

import path from 'node:path'

/** A HERMES_HOME rooted inside a `profiles/` directory names the profile's
 * parent (the home), not the profile directory itself. */
function normalizeHermesHomeRoot(hermesHome, pathModule) {
  if (!hermesHome) {
    return hermesHome
  }
  const resolved = pathModule.resolve(String(hermesHome))
  const parent = pathModule.dirname(resolved)
  if (pathModule.basename(parent).toLowerCase() === 'profiles') {
    return pathModule.dirname(parent)
  }
  return resolved
}

/** Bear Agent's settings are spelled BEAR_*; the app and its backend read them as HERMES_*. Move each
 * BEAR_X onto HERMES_X unless that is set too, and drop the BEAR_X copy so a setting the app removes for
 * a child stays removed (mirrors hermes_bootstrap.apply_bear_env_aliases; the Python backend hands
 * BEAR_* copies to the scripts it runs). */
export function applyBearEnvAliases(env = process.env) {
  for (const [key, value] of Object.entries(env)) {
    if (!key.startsWith('BEAR_') || key.length <= 'BEAR_'.length) {
      continue
    }
    const name = `HERMES_${key.slice('BEAR_'.length)}`
    if (value !== undefined && env[name] === undefined) {
      env[name] = value
    }
    delete env[key]
  }
}

/** The data folder: ~/.bear (%LOCALAPPDATA%\bear on Windows). A pre-rename `bear` folder that the
 * backend has not moved yet (hermes_constants.migrate_legacy_home) stays the default while it is the only
 * one, when the caller can probe directories. */
export function platformDefaultHermesHome(home, env = process.env, platform = process.platform, directoryExists = () => false) {
  const suffix = env.HERMES_DATA_DIR_SUFFIX || ''
  const [paths, base, dot] = platform === 'win32'
    ? [path.win32, (env.LOCALAPPDATA || '').trim() || path.win32.join(home, 'AppData', 'Local'), '']
    : [path.posix, home, '.']
  const current = paths.join(base, `${dot}bear`) + suffix
  const legacy = paths.join(base, `${dot}hermes`) + suffix
  return !directoryExists(current) && directoryExists(legacy) ? legacy : current
}

export function resolveDesktopUserData(defaultPath, env = process.env) {
  return env.HERMES_DESKTOP_USER_DATA_DIR
    ? path.resolve(env.HERMES_DESKTOP_USER_DATA_DIR)
    : defaultPath + (env.HERMES_DATA_DIR_SUFFIX || '')
}

export function resolveDesktopHermesHome({ home, env = process.env, platform = process.platform, directoryExists = () => false, readWindowsHome = () => null }) {
  const paths = platform === 'win32' ? path.win32 : path.posix
  if (env.HERMES_HOME) {
    return normalizeHermesHomeRoot(env.HERMES_HOME, paths)
  }
  // Fresh-install rehearsals must not touch the real Bear home.
  if (env.HERMES_DESKTOP_USER_DATA_DIR) {
    return paths.join(paths.resolve(env.HERMES_DESKTOP_USER_DATA_DIR), 'hermes-home')
  }
  if (platform === 'win32' && env.HERMES_HOME === undefined) {
    // Explorer can miss setx changes. An explicit empty value opts out of that fallback.
    const registryHome = readWindowsHome()
    if (registryHome) {
      return normalizeHermesHomeRoot(registryHome, paths)
    }
  }
  const defaultHome = platformDefaultHermesHome(home, env, platform, directoryExists)
  // Keep the legacy migration for ordinary installs, not isolated suffix runs.
  if (platform === 'win32' && !env.HERMES_DATA_DIR_SUFFIX) {
    const legacy = paths.join(home, '.hermes')
    if (!directoryExists(defaultHome) && directoryExists(legacy)) {
      return legacy
    }
  }
  return defaultHome
}
