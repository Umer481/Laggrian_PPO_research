# Research concepts

[Documentation index](README.md) · [Implementation](implementation.md) · [Results](results.md)

## Reinforcement learning and constraints

An agent observes its environment, chooses an action, and receives feedback. A policy specifies how actions are chosen. Here, reward favors reaching a goal quickly, while cost records attempted collisions. Keeping these signals separate allows task performance and safety behavior to be measured independently.

A constrained Markov decision process (CMDP) maximizes expected return subject to a cost budget ([Altman, 1999](references.md#altman-1999)). A common discounted formulation is

$$
\max_\pi J_R(\pi) \quad \text{subject to}\quad J_C(\pi)\le d,
\qquad J_R=\mathbb E_\pi[\sum_t\gamma^t r_t],\quad J_C=\mathbb E_\pi[\sum_t\gamma^t c_t].
$$

Here $\pi$ is the policy, $\gamma$ the discount factor, $r_t$ reward, and $c_t$ cost. This code does not directly enforce a discounted-cost constraint: its controller compares a moving average of **per-episode collision fractions** with a rate target. A 5% rate target and a discounted total-cost budget have different units.

## Lagrangian relaxation

The conceptual Lagrangian is $\mathcal L(\pi,\lambda)=J_R(\pi)-\lambda(J_C(\pi)-d)$, with $\lambda\ge0$. Increasing the multiplier gives cost more influence relative to reward. The saddle problem is $\min_{\lambda\ge0}\max_\pi\mathcal L$. Its multiplier step is descent in this sign convention, often described operationally as ascent on constraint violation.

Let $v_e$ be the collision fraction in episode $e$ and $\bar v_e$ its mean over up to 20 recent episodes. The code uses

$$
\lambda_{e+1}=\operatorname{clip}_{[0,5]}[\lambda_e+\beta(\bar v_e-d_e)],\qquad \beta=0.005.
$$

For $\bar v_e=0.15$ and $d_e=0.30$, the multiplier decreases by 0.00075 before clipping. With the same violation rate and $d_e=0.05$, it increases by 0.00050. A permissive target can therefore weaken the cost signal even while collisions occur. A target does not guarantee constraint satisfaction.

See [Ray et al. (2019)](references.md#ray-2019) for constrained-RL baselines, [Stooke et al. (2020)](references.md#stooke-2020) for PID control, and [Spoor et al. (2025)](references.md#spoor-2025) for multiplier sensitivity. Neither PID control nor a safety shield is implemented here.

## PPO and generalized advantage estimation

An advantage estimates whether an action is better than the state's usual outcome. Generalized advantage estimation (GAE) combines temporal-difference residuals to trade off bias and variance ([Schulman et al., 2015](references.md#schulman-2015)). Reward GAE uses a learned value baseline; this code applies the recurrence to costs with a zero baseline.

The implementation normalizes reward advantages, subtracts $\lambda$ times unnormalized cost advantages, and normalizes the combination again. Thus $\lambda$ changes the relative cost contribution before final normalization; it is not a direct penalty in reward units.

PPO limits the incentive for large policy changes with a clipped probability ratio ([Schulman et al., 2017](references.md#schulman-2017)):

$$
L^{\mathrm{CLIP}}=\mathbb E_t[\min(\rho_t\widehat A_t,\operatorname{clip}(\rho_t,1-\epsilon,1+\epsilon)\widehat A_t)],
\qquad \rho_t=\frac{\pi_\theta(a_t\mid s_t)}{\pi_{\mathrm{old}}(a_t\mid s_t)}.
$$

Here $\widehat A_t$ is the combined advantage and $\epsilon=0.2$. The loss also trains the reward-value critic and rewards policy entropy. PPO clipping does not block unsafe actions.

## Curriculum, ablation, and generalization

Other safe-RL curricula change tasks or interventions ([Turchetta et al., 2020](references.md#turchetta-2020); [Koprulu et al., 2025](references.md#koprulu-2025)). This experiment changes the rate target on one fixed map.

| Episode | Code index | Curriculum target |
| --- | --- | ---: |
| 1–150 | 0–149 | 30% |
| 151–300 | 150–299 | 15% |
| 301–500 | 300–499 | 5% |

The fixed-multiplier ablation removes adaptation but retains the cost-weighted advantage. It tests this particular setting, $\lambda=0.5$; it cannot prove that every fixed penalty fails. Unconstrained PPO is a baseline, not a guaranteed performance ceiling.

Zero-shot evaluation tests a policy on new obstacle arrangements without updating its weights. Three training seeds describe some training variability. One checkpoint per method in the saved generalization experiment does not describe variability across trained policies. This distinction is central to [interpreting the results](results.md).
