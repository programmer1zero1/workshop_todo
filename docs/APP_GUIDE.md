# Todo App — User Guide & Functionality

**Building the app step by step?** See **[STUDENT_DEMO_STEP_BY_STEP.md](./STUDENT_DEMO_STEP_BY_STEP.md)** for a chunk-by-chunk guide with copy-paste code from start to end.

---

## Overview

A Todo list app with **real-time sync** via Firebase Firestore. Todos are stored in the cloud and stay in sync across sessions. The app supports single-item actions (complete, delete) and **bulk actions** (complete all, delete all, or complete/delete only selected items).


---

## Functionalities (Summary)

| Feature | How it works |
|--------|----------------|
| **Add todo** | Enter text in the input and submit; new todo is created in Firestore and appears in the list. |
| **Complete todo** | Tap the row (or the checkbox in normal view); completion state is updated in Firestore and reflected in the UI. |
| **Delete todo** | Tap ✕ on the row; confirm in the dialog; document is removed from Firestore and from the list. |
| **Pull to refresh** | Pull down on the list; subscription is already real-time; this gives visual feedback and can clear error state. |
| **Selection mode** | Long-press any row to show circles on all rows; tap rows/circles to select or deselect. |
| **Complete all** | Marks all todos complete; in selection mode with selections, marks only selected todos complete. |
| **Delete all** | Deletes all todos after confirmation; in selection mode with selections, deletes only selected todos. |
| **Done** | Exits selection mode, hides circles, restores normal view, and clears selection. |


---

## How to Use the App

### Getting started
- Open the app to see **My Todos** and the input at the top.
- Type a task in the input and submit to **add a new todo**.
- The list updates immediately; changes are saved to Firestore and sync in real time.

### Normal view (default)
- **Tap a row** → Mark that todo as complete or incomplete (checkbox and strikethrough update).
- **Tap the ✕ button** on a row → Delete that todo (with a confirmation dialog).
- **Pull down** on the list → Refresh and clear any load error.
- **Tap outside** the list or input → Dismiss the keyboard.

### Selection mode (bulk actions)
- **Long-press any todo row** (about half a second) → Selection mode turns on.
  - Checkboxes and delete buttons disappear on all rows.
  - A **selection circle** appears on the left of every row.
- **Tap a row or its circle** → Select or deselect that todo (circle fills and a blue border appears when selected).
- **Complete all** → Marks every todo as complete.
- **Delete all** → Deletes every todo (after confirmation).
- If **at least one todo is selected**:
  - Buttons change to **Complete selected (n)** and **Delete selected (n)**.
  - Those buttons act only on the selected items.
- **Tap Done** → Exit selection mode: circles disappear, checkboxes and delete buttons return, selection is cleared.


## How the Features Work (Technical Summary)

- **Real-time sync**  
  The app subscribes to the Firestore `todos` collection. Any add, update, or delete (from this app or elsewhere) is pushed to the client, so the list stays up to date without manual refresh.

- **Normal vs selection mode**  
  The UI has two modes. In normal mode, each row shows checkbox, text, and delete; in selection mode it shows circle and text. Long-press switches to selection mode; **Done** switches back and clears selection.

- **Bulk actions**  
  "Complete all" and "Delete all" use the current list (or the current selection when in selection mode). The labels switch to "Complete selected (n)" and "Delete selected (n)" when at least one item is selected; pressing them then affects only the selected items.

- **Persistence and errors**  
  All changes are written to Firestore. If the app is offline or Firestore rejects a request, an error can appear; pull to refresh is suggested and may clear the error when the connection is restored.

---

## Quick Reference

1. **Add** → Type and submit in the input.
2. **Complete one** → Tap the row (or checkbox).
3. **Delete one** → Tap ✕ and confirm.
4. **Bulk select** → Long-press any row → tap rows/circles to select → use **Complete selected** or **Delete selected**.
5. **Bulk all** → Use **Complete all** or **Delete all** (with confirmation for delete).
6. **Back to normal** → Tap **Done** when circles are visible.
