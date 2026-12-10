/**
 * The five Own Your Stack modules. One source for the course pages and the landing page —
 * do not duplicate this copy in a component.
 *
 * The audience is a builder user who may never have used GitHub, a branch or a terminal.
 * Every technical term on first use carries a plain-language gloss.
 */
export type CourseStage = 1 | 2

export interface CourseModule {
  n: number
  slug: string
  stage: CourseStage
  name: string
  goal: string
  youDo: string
  why: string
  proves: string
  /** What the coach says to verify the step, in plain words. */
  checkpoint: string
  /** link = a URL; note = a written artefact; checklist = the scaffold inventory's six answers. */
  artefactKind: 'link' | 'note' | 'checklist'
  /** For `checklist`: the standard questions and the answer field each one saves to. */
  checklist?: { field: string; label: string }[]
  /**
   * The guided steps. A non-technical founder does not "install Claude Code" — she is told, one
   * step at a time, exactly what to open and what to paste. Morgan hands these out individually;
   * the page is the reference she can re-read. `command` is copyable.
   */
  steps?: { title: string; detail: string; command?: string }[]
}

export const COURSE_MODULES: CourseModule[] = [
  {
    n: 1,
    slug: 'inventory-the-scaffold',
    stage: 1,
    name: 'What the platform was doing for you',
    artefactKind: 'checklist',
    checklist: [
      { field: 'scaffold_sign_in', label: 'Sign-in' },
      { field: 'scaffold_database', label: 'Database' },
      { field: 'scaffold_storage', label: 'File storage' },
      { field: 'scaffold_env', label: 'Environment variables' },
      { field: 'scaffold_deploy', label: 'Deploy' },
      { field: 'scaffold_domain', label: 'Domain' },
    ],
    goal:
      'Name the pieces the builder supplied — and which of them you would lose by leaving — before you touch anything.',
    youDo:
      'Tick, for each of the six, whether the builder set it up or you did: sign-in, database, file storage, environment variables, deploy and domain. Morgan sees your answers and carries them into the next sessions.',
    why:
      'You cannot protect what you cannot name. The platform was doing this quietly; leaving without knowing it is how Stage 2 turns into a rebuild.',
    proves:
      'You can point at each of the six and say who owns it. Anything the builder owns is Stage 2 work.',
    checkpoint:
      'Tell me, for each of the six: did you set it up, or did the builder? Anything you did not set up is something we have to replace.',
  },
  {
    n: 2,
    slug: 'connect-the-repo',
    stage: 1,
    name: 'Connect the repo',
    artefactKind: 'link',
    goal:
      'A true copy of your source in a GitHub repo you own, with a main that installs and builds — before anything else touches it.',
    youDo:
      'Open your builder GitHub connection. If it has one, connect it. If it does not, export the zip, unzip it, run git init (start tracking the folder), and push it (upload it) to a new repo you own. Then save the folder on your computer where the code lives — the next session needs it.',
    why:
      'The code stops being hostage. It is a copy you can read, diff and hand to anyone, while your builder keeps running the app exactly as it does now.',
    proves:
      'The repo opens and the file list is your source, not a build artifact. We record which way your builder syncs, because that decides how safely the harness can write.',
    checkpoint:
      'Show me the repo page and read the top level file names. Then, on a clean clone, run the install and the build. If it does not install, that is the work — we do not move on.',
  },
  {
    n: 3,
    slug: 'stand-up-your-harness',
    stage: 1,
    name: 'Stand up your harness',
    // The evidence here is text — the assistant's answer, and whether the app started — not a URL.
    artefactKind: 'note',
    goal:
      'A coding assistant on your own computer, pointed at your repo — and a verified answer on whether the code runs outside the builder.',
    youDo:
      'Work through these with Morgan, one at a time. She gives you the exact command for your computer and waits for what you see before the next one — you do not have to work out any of it yourself.',
    steps: [
      {
        title: 'Open the terminal',
        detail:
          'On a Mac: press Command and Space, type Terminal, press Enter. On Windows: press the Windows key, type PowerShell, press Enter. Tell Morgan when the window is open.',
      },
      {
        title: 'Check Node is installed',
        detail:
          'Paste this and press Enter. If you see a number like v20 or higher, you are good. If it says "command not found" or "not recognized", stop and tell Morgan — she will help you install Node first.',
        command: 'node --version',
      },
      {
        title: 'Install the coding assistant',
        detail:
          'Paste this and press Enter. It may take a minute. Copy the last line and tell Morgan what it says.',
        command: 'npm install -g @anthropic-ai/claude-code',
      },
      {
        title: 'Go to your repo folder',
        detail:
          'Use the folder path you saved in Session 2 — the command below is filled in for you. If it is blank, go back to Session 2 and add the folder.',
        command: 'cd path/to/your-repo',
      },
      {
        title: 'Start the assistant',
        detail:
          'Paste this and press Enter. The first time it asks you to sign in — follow the prompt and Morgan will walk you through it.',
        command: 'claude',
      },
      {
        title: 'Ask it about your own app',
        detail:
          'Paste this question into the assistant and press Enter. Copy its answer into your notes below — that answer is the check.',
        command: 'Explain what the home page of this app renders.',
      },
      {
        title: 'Start your app on your computer',
        detail:
          'Paste the first line, wait for it to finish, then the second. If the app starts, note the local address. If it errors, copy the first error line into your notes.',
        command: 'npm install\nnpm run dev',
      },
      {
        title: 'Stop it and write your notes',
        detail:
          'Press Control and C to stop the app, then fill in "What you found" below: what the assistant said, whether the app started, and any error.',
      },
    ],
    why:
      'You get a second way to change the code that spends no credits and waits for no builder. Then we probe whether the code actually runs outside the platform.',
    proves:
      'The assistant answers a question about your own repo, and the probe records one of three outcomes: runs, runs with dependencies, or does not run.',
    checkpoint:
      'Ask the assistant what your home page renders, and paste its answer. Then tell me: did the app start on your computer? If it did not, read me the first error.',
  },
  {
    n: 4,
    slug: 'make-it-safe',
    stage: 1,
    name: 'Make it safe',
    artefactKind: 'link',
    goal: 'A repo guide and one rule: the assistant never writes main while your builder owns it.',
    youDo:
      'Write the repo guide. Add the rule: never push to main (the main copy of your code). Make the first branch (a separate copy you can try things on) and let the assistant change one line on it.',
    why:
      'Trying things becomes safe. Nothing the assistant does can touch the app your customers are using, and nothing it does spends a credit.',
    proves:
      'The guide names your own off-limits paths, and the change lives on a branch, not on main.',
    checkpoint:
      'Show me the repo guide and the branch name. Read the rule back to me in your own words, then tell me what would happen if the assistant edited main.',
  },
  {
    n: 5,
    slug: 'work-the-loop',
    stage: 2,
    name: 'Work the loop',
    artefactKind: 'link',
    goal: 'Take a change from idea to merged code on a main you control.',
    youDo:
      'Pick a one-line change. Branch, edit, run it, open a pull request (a request to merge your change), review the diff (the exact lines that changed), merge.',
    why:
      'This is the loop every engineer already uses, which is why you can now hire one, or be one.',
    proves: 'The change is on a main you control, and you can explain each step back.',
    checkpoint:
      'Show me the merged change and walk me through it: branch, edit, test, review, merge. If I asked you to undo it, what would you do?',
  },
  {
    n: 6,
    slug: 'own-the-runtime',
    stage: 2,
    name: 'Own the runtime',
    artefactKind: 'link',
    goal: 'It deploys from your repo, on your accounts, with your secrets — and you can roll back.',
    youDo:
      'Connect the repo to a host. Set the environment variables (settings like API keys). Deploy (put it live). Point the domain (your web address) at it. Perform a rollback (undo the deploy).',
    why: 'Secrets, data and domain stop being leverage the builder holds over you.',
    proves: 'The URL loads from your deploy, and the rollback was shown, not described.',
    checkpoint:
      'Open the URL from your own deploy, then show me the rollback working. Not described — performed.',
  },
]

export const GLOSSARY: { term: string; gloss: string }[] = [
  { term: 'repo', gloss: 'the folder of your code that lives on GitHub' },
  { term: 'harness', gloss: 'an AI assistant on your own computer that can edit your code' },
  { term: 'commit', gloss: 'a saved snapshot you can go back to' },
  { term: 'branch', gloss: 'a separate copy you can try things on' },
  { term: 'main', gloss: 'the main copy of your code' },
  { term: 'pull request', gloss: 'a request to merge your change, with the diff visible' },
  { term: 'diff', gloss: 'the exact lines that changed' },
  { term: 'deploy', gloss: 'put it live on a server' },
  { term: 'rollback', gloss: 'undo the deploy' },
  { term: 'domain', gloss: 'your web address' },
]

export function moduleBySlug(slug: string): CourseModule | undefined {
  return COURSE_MODULES.find((m) => m.slug === slug)
}

/** The next module the student has not passed, respecting stage order. */
export function nextModule(passedSlugs: string[]): CourseModule | undefined {
  return COURSE_MODULES.find((m) => !passedSlugs.includes(m.slug))
}
