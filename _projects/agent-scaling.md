---
title: "Scaling Coding Agents on EdgeBench"
team: ["Kian Mahmoodi"]
youtube_id: "DQmpZRANEU0"
tagline: "An empirical study of context length, team size, and coordination in long-running coding tasks."
thumbnail: assets/projects/agent-scaling/thumbnail.svg
---

## Abstract

Coding agents can use additional inference compute to retain more interaction history or to explore multiple solutions in parallel. This study evaluates both strategies in separate experiments on [EdgeBench](https://arxiv.org/abs/2607.05155). Across six tasks and three models, increasing the context window from 64K to 180K tokens reduced the number of compactions by 79% and increased estimated inference costs by 18% to 62%. Median score changes ranged from −0.6 to +1.2 points. In a separate four-task evaluation, three eight-agent teams achieved mean scores ranging from 41.0 to 49.5 at similar inference costs. The experiments used different models and task sets, which precludes a direct comparison of the two strategies at equal cost.

## Context length and task performance

The first experiment examined whether less frequent compaction improves performance on long-running EdgeBench tasks. Agents had up to two hours per task.

GLM-4.7 Flash, GLM-4.7, and Kimi K3 each attempted all six tasks in the Pi coding harness with context windows of 64K and 180K tokens.

For each of the 18 model–task pairs, the analysis compares the best graded submissions at the two context limits. Figure 1 summarizes the paired score differences and the estimated inference cost per task for each model.

[![Moving from 64K to 180K reduced compactions for all models. Mean scores changed by +2.0, −1.9, and +0.8 points for GLM-4.7 Flash, GLM-4.7, and Kimi K3, respectively. Mean cost per task rose from $0.73 to $0.87 for Flash, $1.67 to $2.70 for GLM-4.7, and $16.49 to $19.40 for Kimi K3.](assets/projects/agent-scaling/context.svg)](assets/projects/agent-scaling/context.svg)

*Figure 1. Total compactions, changes in task score, and mean estimated inference cost per task across six EdgeBench tasks. Changes are relative to the 64K window.*

Increasing the context limit reduced total compactions from 226 to 47. The median score increased by 1.2 points for GLM-4.7 Flash and decreased by 0.1 points for GLM-4.7 and 0.6 points for Kimi K3. The larger window therefore reduced compaction frequency across all three models, while the direction of the score change varied by model.

### Information recovery and inference cost

One of the six tasks required agents to modify the configuration system of Schemathesis, an API testing tool. Increasing the context window from 64K to 180K reduced the number of compactions for Kimi K3 from 18 to three, yet its score rose by just 3.2 points. Repeated tool calls and file revisits after compaction, including their results, accounted for an average of 17.3% of input tokens per request at 64K, compared with 5.1% at 180K. The additional work at 64K may help explain the relatively small score difference, since reopening files and rerunning tests can restore information omitted from a summary. Although the reasons for abandoning an approach are harder to recover from files and tests, the similar scores suggest that the summaries may have preserved enough of this reasoning for the models to continue making progress.

The reduction in repeated file reads and tool calls on Schemathesis suggests that a larger context window could lower inference costs. However, retaining more history also increases the amount of input processed on each subsequent turn. Across the six tasks, moving from 64K to 180K increased total input tokens by 61% to 117%, while output tokens fell by 18% to 28%. Even with discounts for cached input, the additional input cost outweighed the savings on output. As Figure 1 shows, mean inference cost per task rose by 19% for GLM-4.7 Flash, 62% for GLM-4.7, and 18% for Kimi K3.

### Related work

Two related studies illustrate how much the performance gains from retaining more history can vary. In the six-task evaluation here, all three models incurred higher costs at 180K, but only one showed a positive median score change.

The original [EdgeBench study](https://arxiv.org/pdf/2607.05155#page=14) found a more consistent benefit. Across 42 tasks, Claude Opus 4.8 scored 5.8 points higher on average with a 1M-token window than with a 200K-token window after two hours. The advantage persisted at 4.4 points after twelve hours. The gain was already apparent within the two-hour limit used here, although the studies differed in model choice, task coverage, and context lengths.

In November 2026, after the context experiments reported here, NVIDIA released [*You don’t need long context*](https://arxiv.org/pdf/2611.05306#page=22). Its findings on SWE-bench Verified more closely resemble the results of this study. Claude Opus 4.5 resolved 70.0% of issues with the full interaction history and 68.8% with a 16K window that triggered compaction at 12K. In both studies, more frequent compaction had little apparent effect on performance in these settings, although NVIDIA observed [larger losses for some models](https://arxiv.org/pdf/2611.05306#page=24).

## Team size and coordination

Given the limited gains from increasing the context window, we next explore whether teams of four or eight agents working in parallel can outperform a single agent under the same deadline.

We selected four EdgeBench tasks to compare two forms of parallelism. In **ad placement**, agents had to arrange rectangular ads without overlap while matching their target areas. In **VLIW kernel optimization**, they had to minimize the number of simulated cycles needed to execute a correct kernel. Both tasks allowed teams to test competing algorithms in parallel for one hour and submit the best solution.

The other two tasks required teams to **add reporting features to Schemathesis** and **complete proofs in Lean**. Each task had a two-hour deadline. Agents could work on separate features or proofs in parallel, but the team had to combine those contributions into a single working solution.

### Division of work

For both types of tasks, we evaluated three team structures that differ in who assigns work and who selects the final solution (Figure 2). All workers used Inkling 2 Mini.

<picture>
  <source media="(max-width: 767px)" srcset="assets/projects/agent-scaling/team-structures-mobile.svg" />
  <img src="assets/projects/agent-scaling/team-structures.svg" alt="Three four-agent teams. A lead works with three helpers, a dedicated coordinator directs three workers, or four peers coordinate directly." />
</picture>

*Figure 2. The three team structures, each shown with four agents. Team size includes the lead or coordinator when present.*

- **Lead and helpers.** The lead writes code alongside the helpers. It can assign tasks directly or let helpers claim them from a shared board. The lead reviews their changes and decides which to integrate.
- **Dedicated coordinator.** A coordinator assigns work, monitors progress, and selects solutions. The workers implement and test the code.
- **Equal peers.** Each agent chooses an approach, shares findings with the other agents, and can submit a solution independently.

We compared solo agents and teams of four and eight using their average scores across the four tasks.

### Lead and helpers

We tested this structure in Claude Code and Codex. In our initial Claude Code runs, we let the lead decide when to recruit helpers. It worked alone on three of the four tasks, leaving most of the available parallelism unused. We therefore repeated the experiment with explicit instructions to use all available helpers. The lead then recruited the full team on every task, but the teams still scored below the solo Claude Code baseline on average. One possible explanation is that Inkling 2 Mini received little explicit training in when to delegate work and how to integrate other agents’ contributions.

Since requiring delegation alone did not improve on the solo baseline in Claude Code, we tested a more explicit division of work in Codex. We added a shared board where the lead could post tasks and helpers could claim them. We also added a review queue so helpers could submit tested changes and move on to another task while the lead reviewed their work. As shown in [Figure 3](#inference-cost), the mean score rose from 35.1 points for a solo Codex agent to 39.6 with three helpers, then fell to 38.7 with seven helpers.

### Dedicated coordinator

Adding seven helpers improved the mean score by only 3.6 points compared to a solo agent. We therefore tested whether the team would perform better if the lead could focus entirely on coordination. We assigned Terra to distribute work among the other agents, review their results, and select solutions for submission.

We initially let Terra decide how to divide each task. On ad placement, Terra assigned its seven workers to different approaches. Once one algorithm showed promise, however, Terra redirected five workers toward it, leaving fewer workers to explore alternatives. The team scored 27.9 points.

This early convergence on a single algorithm motivated us to test whether task-specific instructions would help Terra distribute the work more effectively. For implementation tasks, Terra assigned each worker a specific feature or task. For optimization tasks, it kept one worker refining the leading solution while the others explored alternatives. On the same ad placement task, the team continued to explore multiple approaches in parallel and scored 62.2 points, a 34.3-point improvement over the initial run. Across all four tasks, the eight-agent team averaged 35.5 points with open-ended instructions, while teams of four and eight averaged 41.9 and 49.5 points, respectively, with task-specific instructions.

### Equal peers

Next, we examined whether a team of equal peers could match the performance of a team with a dedicated coordinator.

We first tested [CORAL](https://github.com/Human-Agent-Society/CORAL), a framework that lets agents share experimental findings through a common notebook. Across the four tasks, CORAL averaged 33.7 points with four agents and 41.0 with eight, compared with 35.1 for a single Codex agent. The notebook allowed agents to build on one another’s results, but a discovery could go unnoticed until a teammate checked for updates. Under a fixed deadline, that delay could leave little time to test the idea or incorporate it into a solution.

This motivated us to test whether peers could coordinate earlier, while deciding which approaches to pursue. We forked Codex and added a mode in which each agent shared its plan with the team before starting implementation. When plans overlapped, peers could divide the work through direct messages. As experiments progressed, they could broadcast findings and post tested changes to a shared board for others to evaluate on their own branches.

The custom Codex peers outperformed CORAL at both team sizes, averaging 43.1 points with four agents and 47.5 with eight. These scores were 1.2 points above Terra’s team with four agents and 2.0 points below it with eight.

### Inference cost

Agent teams often achieved higher scores than a single agent, but at a substantially higher inference cost (Figure 3). Across the four tasks, the solo Codex agent averaged 35.1 points at a total cost of $1.26. Estimated costs ranged from $5.29 to $7.55 for four agents and from $9.26 to $11.20 for eight. At both team sizes, Terra’s team scored within two points of the custom Codex peers at a slightly lower cost. These results suggest that the choice of team topology warrants as much attention as team size when allocating an inference budget.

[![Four-task mean scores and total estimated inference costs. Solo Codex scored 35.1 for $1.26. The Codex lead scored 39.6 with three helpers for $5.94 and 38.7 with seven helpers for $9.26. At eight agents, Terra scored 49.5 for $10.96, CORAL 41.0 for $10.88, and custom Codex 47.5 for $11.20.](assets/projects/agent-scaling/teams.svg)](assets/projects/agent-scaling/teams.svg)

*Figure 3. Mean score and total estimated inference cost across four tasks. Lead + helpers denotes the Codex team with a shared task board and review queue. Cost estimates exclude tool execution and grading.*

## Conclusion

Increasing the context window reduced compactions and raised inference costs without consistently improving task scores. Running agents in parallel often improved performance, but the gains depended on how teams divided the work and shared results. These findings suggest that the choice of team structure should reflect which parts of a task agents can pursue independently and how they will combine their contributions.
