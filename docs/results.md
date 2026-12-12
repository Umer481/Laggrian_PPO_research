# Results and limitations

[Documentation index](README.md) · [Reproduction](reproduction.md)

## What each metric measures

| Metric | Definition and aggregation |
| --- | --- |
| Episode reward | Sum of rewards within an episode |
| Episode violation | Collision attempts divided by actions in that episode |
| Training success | Fraction of episodes that reach the goal |
| Final-50 summary | Mean over episodes 451–500, then mean across three seeds |
| Across-seed SD | Population SD of the three run summaries; not a confidence interval |
| `lambda_stability` | Population SD of post-update multipliers in episodes 301–500, calculated per seed and then averaged |
| Evaluation collision (%) | 100 times the mean of per-episode collision fractions |
| Evaluation success (%) | 100 times successful episodes divided by evaluation episodes |

The mean of episode collision fractions gives each episode equal weight. It is not the pooled collision count divided by pooled action count. Training JSON stores rates as fractions; evaluation JSON stores percentages.

## Multiplier dynamics

![Multiplier trajectories for standard, curriculum, and fixed-multiplier PPO, with curriculum stage boundaries.](figures/multiplier.svg)

*Figure 1. Mean post-update multiplier across seeds 0, 1, and 2 over 500 episodes; bands show ±1 population SD across seeds at each episode. Dashed lines separate episodes 150/151 and 300/301. Targets shown above the plot apply only to curriculum. Source: `results/*_metrics_seed*.json`. Unconstrained PPO stays at zero and is omitted for readability.*

Curriculum starts near 0.5, falls toward 0.37, and ends near 0.419 on average. Standard ends near 0.673. Consequently, describing curriculum as staying between 0.38 and 0.42 throughout training excludes its initial descent and understates its minimum.

| Method | Mean final multiplier | Mean final-200 temporal SD |
| --- | ---: | ---: |
| Standard | 0.6726 | 0.0131 |
| Curriculum | 0.4189 | 0.0136 |
| Fixed multiplier | 0.5000 | 0.0000 |
| Unconstrained | 0.0000 | 0.0000 |

Final multipliers are calculated from the last history element per seed; stability values come from the [aggregate summary](../results/seed_aggregate_summary.json). The recorded metric does not support the previous README's claim of “2× lower variance.” Temporal drift, oscillation, across-seed variability, and equilibrium magnitude are different properties. A flat fixed multiplier scores zero temporal SD regardless of policy quality.

## Training outcomes

The [README table](../README.md#saved-results) reports the final-50 training summaries. Standard has higher mean success than curriculum (62.0% versus 54.0%), while curriculum has a slightly lower mean violation rate (8.3% versus 9.0%). Curriculum success varies substantially across three seeds: its SD rounds to 15.0 percentage points.

The fixed-multiplier ablation has the lowest mean violation rate (7.3%), but its 29.3% success remains below both adaptive methods. This supports a comparison among the tested settings, not a universal claim that adaptive multipliers are necessary. Unconstrained PPO actually has the lowest success in this experiment. No method's final mean violation rate meets 5%.

## Held-out map evaluation

![Stochastic success by method and held-out map, with bar labels in percent.](figures/generalization.svg)

*Figure 2. Stochastic evaluation on Maps B–D, 100 episodes per method and map. One checkpoint per method; the manuscript identifies seed 2, but the JSON does not store that provenance. No across-seed error bars are available. Source: [generalization_results.json](../results/generalization_results.json).*

| Method | B success (%) | C success (%) | D success (%) | Mean success (%) | Mean collision (%) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Unconstrained | 23 | 11 | 23 | 19.0 | 36.1 |
| Standard | 72 | 74 | 80 | 75.3 | 8.1 |
| Curriculum | 48 | 61 | 60 | 56.3 | 7.5 |

Means give equal weight to the three maps. Standard's success advantage over curriculum is 24, 13, and 20 percentage points, respectively, averaging 19.0 points. The fixed ablation is not included in the supplied evaluation.

The JSON also contains greedy evaluation. Greedy success is only 0–3% across the supplied method/map combinations. Stochastic results therefore describe sampled policies and must not be presented as deterministic deployment performance. The evaluation script samples fresh starts, goals, and actions without setting an evaluation seed.

## Interpretation and limits

The target schedule explains the direction of the multiplier update: when recent violations are below a permissive target, the multiplier falls. It does not by itself establish that the lower final multiplier causes poorer transfer. The agents follow different training trajectories, and advantage normalization further affects the penalty's scale.

The study uses one small training environment, three training seeds, a hand-designed schedule, one tested dual step size, and single-checkpoint generalization. There are no confidence intervals or hypothesis tests establishing a general curriculum effect. Constant penalties, different initial multipliers, matched final multipliers, more seeds, and repeated held-out evaluations would help distinguish competing explanations.

The supplied manuscript motivated this documentation, but numerical descriptions here follow the tracked JSON and code where they differ. No new training or evaluation results are introduced.
