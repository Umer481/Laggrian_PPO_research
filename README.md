# Curriculum Constraint Tightening in Lagrangian PPO

This repository studies whether progressively tightening a collision budget helps a reinforcement learning agent navigate safely and transfer to unfamiliar maps. It compares unconstrained PPO, fixed-target Lagrangian PPO, curriculum Lagrangian PPO, and a fixed-multiplier ablation in a 10 × 10 gridworld.

**Main result:** standard Lagrangian PPO achieves **75.3%** mean success on three unseen maps in the saved stochastic evaluation, compared with **56.3%** for curriculum PPO. These are single-checkpoint results, not averages across training seeds. The curriculum changes the multiplier trajectory, but the recorded final-200-episode stability metric does **not** establish better stability. See [results and limitations](docs/results.md).

## Research question and approach

Reward encourages the agent to reach its goal. A separate cost records attempted collisions with walls or obstacles. The Lagrange multiplier, $\lambda$, weights the cost contribution to the policy advantage. After each episode, it increases when the recent violation rate exceeds the target and decreases when it is below the target.

The curriculum changes this target while keeping the training map fixed. This is a **constraint-budget curriculum**, rather than a sequence of increasingly difficult maps. PPO and generalized advantage estimation provide the policy update; see [research concepts](docs/concepts.md) and [references](docs/references.md).

| Training mode | Collision-rate target | Multiplier |
| --- | --- | --- |
| `unconstrained` | Not enforced | Fixed at 0 |
| `standard` | 5% throughout | Adaptive; starts at 0.5 |
| `curriculum` | 30% → 15% → 5% | Adaptive; starts at 0.5 |
| `fixed_ablation` | No adaptive enforcement | Fixed at 0.5 |

The three curriculum stages cover episodes 1–150, 151–300, and 301–500. The last stage lasts 200 episodes. All methods train on Map A; Maps B, C, and D are held out.

![Training loop showing rollout collection, penalized advantages, PPO updates, and the next episode's multiplier.](docs/figures/training-loop.svg)

*Figure 1. One training iteration. PPO uses the current multiplier; the dual update supplies the multiplier for the next episode. Source: `agent.py`, `constraint_handler.py`, and `train.py`.*

## Saved results

Training values summarize the final 50 episodes per run, then average across seeds 0, 1, and 2. The ± values are population standard deviations across seed summaries, not confidence intervals.

| Method | Episode reward | Success (%) | Violation (%) |
| --- | ---: | ---: | ---: |
| Unconstrained | −15.74 ± 0.44 | 17.3 ± 3.4 | 56.0 ± 17.5 |
| Standard Lagrangian | −6.56 ± 1.99 | 62.0 ± 7.5 | 9.0 ± 1.0 |
| Curriculum Lagrangian | −8.92 ± 3.23 | 54.0 ± 15.0 | 8.3 ± 0.4 |
| Fixed multiplier | −13.68 ± 2.09 | 29.3 ± 10.5 | 7.3 ± 1.5 |

Source: [seed aggregate summary](results/seed_aggregate_summary.json). None of these mean violation rates meets the final 5% target.

![Grouped bar chart showing stochastic success on Maps B, C, and D, with standard PPO highest on each map.](docs/figures/generalization.svg)

*Figure 2. Saved zero-shot success: 100 stochastic episodes per map and method, using seed-2 checkpoints according to the study manuscript. The JSON does not encode checkpoint seed provenance. No retraining occurs on these maps. Error bars are omitted because repeated evaluations are not supplied. Source: [generalization results](results/generalization_results.json).*

The 19.0-percentage-point mean success gap favors standard PPO in this evaluation. Curriculum has a slightly lower mean collision rate (7.5% versus 8.1%). This comparison does not establish that multiplier magnitude alone causes the success gap.

## Quick start

Use a normal working clone for training; a bare mirror has no checked-out source files.

```bash
git clone https://github.com/Umer481/Laggrian_PPO_research.git
cd Laggrian_PPO_research
python -m venv .venv
```

Activate with `.venv\Scripts\Activate.ps1` in PowerShell or `source .venv/bin/activate` in a POSIX shell, then install dependencies:

```bash
python -m pip install -r requirements.txt
```

For a short training check, write to a separate run directory to preserve the supplied artifacts:

```bash
mkdir runs
cd runs
mkdir smoke
cd smoke
python ../../train.py --mode curriculum --map_id A --n_episodes 10 --seed 0 --checkpoint_dir checkpoints
```

For the full 12-run experiment, evaluation, and plotting, follow [reproduction instructions](docs/reproduction.md). Dependencies are unpinned and the original Python/PyTorch versions are not recorded; exact numerical replication is not guaranteed.

## Documentation and source map

| Guide | Contents |
| --- | --- |
| [Documentation index](docs/README.md) | Reading order and glossary |
| [Research concepts](docs/concepts.md) | CMDPs, PPO, GAE, curricula, and ablation |
| [Implementation](docs/implementation.md) | Maps, network, and actual gradient path |
| [Results](docs/results.md) | Metrics, figures, evidence, and limitations |
| [Reproduction](docs/reproduction.md) | Commands, outputs, and evaluation details |
| [References](docs/references.md) | Author–year bibliography and study attribution |

| File or directory | Role |
| --- | --- |
| `environment.py` | Gridworld, maps, rewards, and costs |
| `network.py` | Shared actor–critic network |
| `constraint_handler.py` | Target schedule and multiplier update |
| `agent.py` | Episode collection, GAE, and PPO optimization |
| `train.py` | Training, checkpoints, and metric export |
| `evaluate.py` | Stochastic and greedy held-out evaluation |
| `plot.py` | Per-run Matplotlib plots |
| `checkpoints/` | Supplied trained checkpoints |
| `results/` | Supplied JSON metrics and PNG plots |
| `demo/demo_video.mp4` | Existing demonstration video |
| `docs/` | Research guide and reproducible documentation figures |

## Study attribution

**Authors:** Shah Nawaz Ali Asghar and Umar Hanif  
**Affiliation (both authors):** National University of Sciences and Technology (NUST), Pakistan.

Asghar, S. N. A., & Hanif, U. (n.d.). *Curriculum constraint tightening in Lagrangian PPO: A controlled empirical study of λ stability and generalization in discrete navigation* [Unpublished preprint]. National University of Sciences and Technology, Pakistan.

The title follows the supplied manuscript; the author attribution has been updated for this repository. No publication year or DOI is stated. The manuscript credits the [original source repository](https://github.com/shahnawaz05/Safe_cirriculum). This repository preserves its Git history and adds documentation. The manuscript PDF is not distributed here. See [citation guidance](docs/references.md#citing-this-study).
