"""Old top-level module names from before the Bear rename -> current names."""

# The Bear rename: top-level names that carried "hermes". Kept out of ``moves.MOVES``, whose keys path guards and
# lint baselines read, because every in-tree file now uses the new names; this table only keeps plugins
# written for Hermes (catalog plugins import ``hermes_cli.*`` and ``hermes_constants``) importing.
RENAMED_ROOTS: dict[str, str] = {
    "hermes_agent": "bear_agent",
    "hermes_bootstrap": "bear_bootstrap",
    "hermes_cli": "bear_cli",
    "hermes_constants": "bear_constants",
    "hermes_dir_acl": "bear_dir_acl",
    "hermes_logging": "bear_logging",
    "hermes_platform": "bear_platform",
    "hermes_scope": "bear_scope",
    "hermes_startup_watchdog": "bear_startup_watchdog",
    "hermes_state": "bear_state",
    "hermes_state_common": "bear_state_common",
    "hermes_state_loop_guard": "bear_state_loop_guard",
    "hermes_state_registry": "bear_state_registry",
    "hermes_time": "bear_time",
    "hermes_yaml": "bear_yaml",
}
