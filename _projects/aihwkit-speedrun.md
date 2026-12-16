---
title: "AIHWKit Speedrun"
team: ["Zhaoxian Wu"]
tagline: "Codex improved AIHWKit simulator throughput 5.35× on a fixed analog training workload."
thumbnail: assets/projects/aihwkit-speedrun/thumbnail.png
code: https://github.com/Zhaoxian-Wu/aihwkit-speedrun
---

[Visit the project website and explore the interactive throughput chart](https://zhaoxian-wu.github.io/aihwkit-speedrun/).

## Problem

AIHWKit simulates analog in-memory training before hardware fabrication. Modeling read noise, finite converter precision, and pulse-based weight updates makes each training update expensive. I used AIHWKit to study how much of a library performance search a coding agent could carry out on its own.

## Approach

I set up a workflow for Codex to profile complete optimizer updates, implement candidates in isolated Git worktrees, and run numerical and random-number checks before timing each candidate against controls. Codex iterated for about three weeks with almost no human intervention. The changes included reuse of unchanged row products during bound-management retries, fused loss and row statistics, parallel output conversion, and ordered input-conversion compaction.

## Results

On a fixed Tiny Llama 17M workload with one NVIDIA B300, throughput rose from **54,036 to 288,969 tokens/s** in the prespecified confirmation, **5.35×** the original baseline. The first replicate reached a historical peak of **304,084 tokens/s**. The final row classifier itself reduced complete-update time by **0.36–0.94%** against the two matched controls in the confirmation job. The broader throughput history spans multiple jobs, builds, and timing windows.

![SAMP throughput across 25 selected runs, rising from 54,036 to 288,969 tokens per second in the confirmation run](assets/projects/aihwkit-speedrun/thumbnail.png)

## Lessons learned

Runtime injection helped isolate a candidate on a fixed build, then added integration work when the change moved into the native runtime. The review also moved experiment controls out of the public API and called for hardware guards based on validated capabilities. The benchmark harness helped the agent search for speedups. Human review helped turn the resulting changes into maintainable library code.
