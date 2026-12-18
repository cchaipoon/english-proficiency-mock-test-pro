# Contributing to EngMock Pro

Thank you for helping improve **EngMock Pro** — a free, open-source, zero-cost English proficiency self-study platform!

## Core Project Principles

1. **\$0 Running Cost Forever:** Every feature must run 100% locally in the learner's browser (no paid APIs, no required API keys, no backend databases, no tracking scripts).
2. **Original Content Only:** All practice passages, listening scripts, questions, and sample essays must be original educational content—never copy from copyrighted exam books or official test sources.
3. **Privacy-First:** Progress, highlights, notes, audio recordings, and flashcards stay strictly on the user's device (`localStorage` / in-memory `MediaRecorder`).

## How to Contribute

1. Fork this repository and create a new branch from `main`.
2. Install dependencies and run the local quality gates:
   ```bash
   npm install
   npm test
   npm run lint
   npm run build:pages
   ```
3. Make sure your changes pass all tests and type-checks with zero errors.
4. Open a Pull Request describing what you fixed or added.

## Great Areas to Help

- Fixing mismatched sample essays or typos across the 1,000 practice sets.
- Expanding reading passage length and realistic distractors.
- Improving mobile/tablet accessibility and keyboard navigation.
- Refining the free on-device Writing & Speaking rubric heuristics in `src/utils/localEvaluator.ts`.
