# Smart Study Companion Codebase Overview

## Summary

Smart Study Companion is a static frontend application. It has no backend, no build step, no package manager, and no formal test setup. All data is stored in the browser using `localStorage`.

The app is built with:

- HTML5
- CSS3
- Vanilla JavaScript
- Chart.js loaded from CDN
- Google Fonts loaded from CDN
- Browser `localStorage` for persistence

## Project Structure

```text
.
├── index.html
├── login.html
├── timer.html
├── focus-tracker.html
├── progress.html
├── todo.html
├── developers.html
├── css/
│   └── style.css
├── js/
│   ├── app.js
│   ├── auth.js
│   ├── timer.js
│   ├── focus.js
│   ├── progress.js
│   └── todo.js
└── assets/
    ├── siam.jpeg
    ├── rafid.jpeg
    └── hasan.jpeg
```

## How The App Works

The app uses separate HTML pages instead of a JavaScript router. Each page loads the shared script `js/app.js`, then loads a page-specific script if needed.

`js/app.js` creates a global `window.SSC` object. Other scripts use this object for shared functionality such as saving/loading data, showing toast messages, formatting dates and durations, updating navigation, and logging out.

## Shared System

### `js/app.js`

This is the shared utility layer. It provides:

- `saveData(key, data)` for saving JSON to `localStorage`
- `loadData(key, defaultValue)` for reading JSON from `localStorage`
- `deleteData(key)` for removing localStorage keys
- `showToast(message, type, duration)` for toast notifications
- `formatDuration(minutes)` for formatting minutes as readable time
- `formatTime(seconds)` for timer display formatting
- `getToday()` for getting today as `YYYY-MM-DD`
- `getLast7Days()` and `getLast30Days()` for chart ranges
- `dayLabel()` and `monthLabel()` for chart labels
- `logout()` for clearing the current user
- `requireLogin()` for checking if a user is logged in

Important note: `requireLogin()` exists, but the protected pages do not currently call it.

### `css/style.css`

This is the single stylesheet for the whole app. It contains:

- CSS variables for colors, fonts, shadows, spacing, and radii
- Global reset and layout helpers
- Navigation styling
- Buttons, cards, badges, forms, toasts, and modals
- Page-specific styling for landing, login, timer, focus tracker, progress, todo, and developers pages
- Responsive media queries for tablet and mobile screens

## Pages

### `index.html`

This is the public landing page. It introduces the Smart Study Companion app and links to the main tools:

- Timer
- Focus Tracker
- Progress
- Tasks
- Developers
- Login / Sign Up

It only uses `js/app.js`.

### `login.html`

This page handles login, signup, and demo account login.

It loads:

- `js/app.js`
- `js/auth.js`

Users are stored in:

```text
ssc_users
```

The currently logged-in user is stored in:

```text
ssc_current_user
```

Signup creates a local user object with name, email, password, and creation date. Login checks the entered email and password against the users saved in `localStorage`.

The demo login creates a demo user and seeds sample focus sessions.

Important note: this is frontend-only authentication. Passwords are stored directly in `localStorage`, so this is not secure for a real production app.

### `timer.html`

This page contains three independent timers:

- Stopwatch
- Pomodoro timer
- Custom countdown timer

It loads:

- `js/app.js`
- `js/timer.js`

The timers run in memory using `setInterval`. Timer state is not persisted to `localStorage`.

The countdown timer plays a short browser-generated sound when it finishes.

### `focus-tracker.html`

This page lets users manually log study sessions by subject, topic, and duration.

It loads:

- Chart.js from CDN
- `js/app.js`
- `js/focus.js`

Focus sessions are stored in:

```text
ssc_focus_sessions
```

Each session contains:

- `id`
- `subject`
- `topic`
- `minutes`
- `date`
- `createdAt`

The page calculates and displays:

- Total hours
- Total sessions
- Average duration
- Top subject
- Recent sessions
- Subject breakdown chart
- Time distribution chart

### `todo.html`

This page manages study tasks.

It loads:

- `js/app.js`
- `js/todo.js`

Tasks are stored in:

```text
ssc_tasks
```

Each task contains:

- `id`
- `title`
- `subject`
- `estTime`
- `actualTime`
- `completed`
- `completedDate`
- `createdAt`

Users can:

- Add tasks
- Edit pending tasks
- Delete tasks
- Mark tasks as completed
- Enter actual time spent when completing a task
- Undo task completion

When a task is completed with actual time, `todo.js` also adds that time as a focus session in `ssc_focus_sessions`.

### `progress.html`

This page shows weekly or monthly progress charts.

It loads:

- Chart.js from CDN
- `js/app.js`
- `js/progress.js`

The page reads data from:

```text
ssc_focus_sessions
ssc_tasks
```

It aggregates daily study minutes and displays:

- Total hours
- Active days
- Daily average
- Current streak
- Productivity trend line chart
- Daily breakdown bar chart

The user can toggle between:

- Weekly view, using the last 7 days
- Monthly view, using the last 30 days

### `developers.html`

This is a static team/project page. It shows developer cards and project information.

It uses images from:

```text
assets/
```

It only loads `js/app.js`.

## Data Flow

The main data flow is:

1. Login/signup stores user data in `localStorage`.
2. Focus Tracker stores manual study sessions in `ssc_focus_sessions`.
3. Tasks stores task data in `ssc_tasks`.
4. Completing a task also creates a focus session.
5. Progress reads both focus sessions and tasks to build charts.

## LocalStorage Keys

| Key | Purpose |
| --- | --- |
| `ssc_users` | All locally registered users |
| `ssc_current_user` | The active logged-in user |
| `ssc_focus_sessions` | Manually logged focus sessions and task-generated focus sessions |
| `ssc_tasks` | Study tasks |

## Notable Issues

### 1. Progress Time Can Be Double-Counted

When a task is completed, `todo.js` saves the task's `actualTime` on the task and also creates a new focus session with the same time.

Then `progress.js` counts both:

- Focus session minutes
- Completed task `actualTime`

That means task time can appear twice in progress charts.

### 2. Undoing Or Deleting Completed Tasks Leaves Old Focus Sessions

If a completed task created a focus session, undoing completion or deleting the task does not remove that generated focus session.

This can leave outdated study time in the Focus Tracker and Progress pages.

### 3. Login Guard Is Not Enforced

`requireLogin()` exists in `js/app.js`, but the protected pages do not call it.

As a result, users can open these pages directly without logging in:

- `timer.html`
- `focus-tracker.html`
- `progress.html`
- `todo.html`

### 4. Authentication Is Demo-Only

Authentication is handled entirely in the browser. User passwords are stored directly in `localStorage`.

This is fine for a course/demo project, but it is not secure for real use.

### 5. External CDN Dependencies

The app depends on internet access for:

- Chart.js
- Google Fonts

If the user is offline or the CDN is blocked, charts or fonts may not load correctly.

### 6. No Formal Test Or Build Setup

There is no `package.json`, test runner, linter, bundler, or build command.

The project is meant to be opened directly in a browser as static files.

## Suggested Fixes

Recommended next improvements:

1. Fix progress double-counting by choosing one source of truth for completed task time.
2. Link generated focus sessions to task IDs so they can be removed or updated when tasks change.
3. Call `SSC.requireLogin()` on protected pages.
4. Improve authentication if the project ever needs real users.
5. Add a small README with setup/run instructions.
6. Consider adding basic linting or simple browser tests.

## Overall Assessment

The codebase is clean and easy to understand for a vanilla JavaScript course project. The architecture is simple: each page owns its own behavior, while `app.js` provides shared helpers and `style.css` provides the design system.

The biggest functional concern is the duplicated task/focus time accounting. The biggest security concern is that authentication is simulated using `localStorage`.
