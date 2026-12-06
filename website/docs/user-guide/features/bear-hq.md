---
sidebar_position: 13
title: "Bear HQ (Your Crew, Live)"
description: "A live building in the dashboard where every Bear profile is a worker you can watch, talk to and hand tasks"
---

# Bear HQ

Bear HQ is a tab in the web dashboard (`bear dashboard` → **Bear HQ**) that shows your agents as a crew
working in a building. Every Bear profile is a worker. Where a worker stands, and what it is doing, comes
straight from the [Kanban board](./kanban.md), so what you see is what your agents are really doing.

It is built in and on by default; there is nothing to install.

## The building

| Room | Who is there |
|---|---|
| **Workfloor** | Workers with a running task, at their own desk. Their monitor scrolls while they work, and now and then they get up for a coffee or a look at the servers. |
| **Task board** | The queue: every task waiting to be picked up is a sticky note on the cork board. Workers with work assigned but not yet started wait here. Click the board to add a task. |
| **Help desk** | Workers who are stuck and need an answer from you. |
| **Review room** | Workers who finished something that needs your OK. |
| **Lounge** | Workers with nothing to do: sofa, coffee, pool, arcade, books. |
| **Your office** | Your inbox. When a worker leaves you a note it walks over and drops it in your pigeonholes. Click the office to open the inbox. |
| **Server room** | Live numbers: active runs, the queue, work done today, and whether a dispatcher is handing out tasks. |

A worker that finishes a task celebrates at its desk before heading to the lounge. A new profile walks in
through the entrance.

The **crew manifest** beside the building lists everyone with their status, current task, time on it and last
heartbeat. The ticker below it narrates the board as things happen.

Drag to look around, use **+** / **−** to zoom and **⤢** to see the whole building again. Selecting a worker
makes the camera follow it.

## Talking to a worker

Click a worker (in the building or the manifest) to open its panel:

- **Now**: what it is doing and for how long. From here you can stop a run, answer a stuck worker and
  unblock it, approve finished work or send it back with feedback, and hand it a new task.
- **Chat**: the conversation on one of its tasks. A message you send to a worker that is **running** reaches
  it mid-run within a few seconds, and it takes it into account straight away. Otherwise it reads your note
  the next time it works on that task. A worker with no tasks turns your first message into its first task.
- **History**: what it has finished, how long each took, and its handoff summaries.
- **Log**: the worker's live output for the selected task.

Messages are Kanban comments, so they also show in the Kanban tab, `bear kanban show`, and to every other
worker on that task.

## Your inbox

**📬 Inbox** collects what needs you: stuck workers, work waiting for review, notes your crew left you on their
tasks, and everything finished in the last day. The badge counts what is waiting and the notes you haven't seen.

## Adding workers

Each profile is a worker. To grow the crew, create profiles with a description of what they are good at, so
tasks can be routed to them:

```bash
bear profile create researcher --description "Finds and compares sources, writes short briefs"
bear profile create coder --description "Implements and tests code changes"
```

## Nobody picking up work?

Tasks are handed to workers by the Kanban dispatcher, which runs inside the gateway. When no gateway is
running, Bear HQ shows a banner and the server room reads **DISPATCHER OFF**; tasks wait on the board until you
start one:

```bash
bear gateway start
```

## Turning it off

To just hide the tab, use **Hide from sidebar** on the dashboard's **Plugins** page. To turn it off, add `hq`
to `plugins.disabled` in `config.yaml`. Bear HQ reads the Kanban plugin's API, so with Kanban turned off it
shows a note saying so instead of the building.
