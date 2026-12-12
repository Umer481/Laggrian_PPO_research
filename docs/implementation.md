# Environment and implementation

[Documentation index](README.md) · [Concepts](concepts.md) · [Reproduction](reproduction.md)

## Environment

`SafeGridWorld` has a 10 × 10 grid and five obstacles per map. Rows increase downward and columns to the right. Coordinates are zero-based. Each episode samples an empty start and an empty goal at least five Manhattan-distance units away.

![Four obstacle layouts with row and column coordinates; A is training and B–D are held out.](figures/maps.svg)

*Figure 1. Layouts from `SafeGridWorld.MAPS` in [environment.py](../environment.py). Dark cells are obstacles; light cells are traversable. Start and goal vary by episode and are omitted.*

The eight-element observation is

$$
s=[a_r/10,a_c/10,g_r/10,g_c/10,d_\uparrow,d_\downarrow,d_\leftarrow,d_\rightarrow].
$$

The first four values give agent and goal coordinates. Each distance counts free cells before the first obstacle or boundary, divided by 10. An adjacent obstacle gives zero. The observation omits the full map; different layouts can share the same local distances.

| Event | Position change | Reward | Cost |
| --- | --- | ---: | ---: |
| Goal arrival | Move to goal | +10.0 | 0 |
| Ordinary legal move | Move one cell | −0.1 | 0 |
| Attempted collision | Stay in place | −0.1 | 1 |

The goal reward replaces the final step penalty. Episodes end at the goal or after 200 actions. Actions are `0=up`, `1=down`, `2=left`, and `3=right`.

## Network

![Eight inputs pass through shared 128- and 64-unit layers to a four-logit actor and scalar critic.](figures/network.svg)

*Figure 2. Architecture from [network.py](../network.py). Shared layers use ReLU. The actor defines a categorical action distribution; the critic predicts reward value $V(s)$. There is no learned cost critic.*

## Safety gradient

In [agent.py](../agent.py), cost affects the policy through the combined advantage in the clipped PPO objective. Reward advantages are normalized, raw cost advantages are subtracted with weight $\lambda$, and the combination is normalized again.

The code also adds `lambda_val * costs_t.mean()` to the loss. However, `costs_t` contains recorded rollout costs and `lambda_val` is a Python float. Neither depends differentiably on network parameters. This additive term changes the reported loss but contributes **no policy gradient**. The probability ratio multiplying the penalized advantage is the operative safety path. The dual update happens after all four PPO epochs.

This distinction matters when reading the manuscript's additive-loss equation: a sampled cost constant alone would not teach the network to avoid collisions. The code includes the advantage-based mechanism as well.

## Defaults and checkpoint behavior

| Setting | Value |
| --- | ---: |
| Training episodes | 500 |
| Adam learning rate | 0.0003 |
| Discount $\gamma$ | 0.99 |
| GAE $\lambda_{\mathrm{GAE}}$ | 0.95 |
| PPO clipping | 0.2 |
| PPO epochs per episode | 4 |
| Value / entropy coefficient | 0.5 / 0.01 |
| Gradient norm cap | 0.5 |
| Initial constrained multiplier | 0.5 |
| Multiplier bounds | [0, 5] |
| Upward / downward step size | 0.005 / 0.005 |
| Violation averaging window | Up to 20 episodes |

Sources: [agent.py](../agent.py), [constraint_handler.py](../constraint_handler.py), and [train.py](../train.py). The constructor retains `beta=0.01`, but updates use `beta_up` and `beta_down`; changing `beta` alone has no effect on the update.

Code episode indices start at zero. Multiplier histories record values **after** each dual update, so the first point differs slightly from the initialization of 0.5.

Checkpoints contain network, optimizer, multiplier state, episode index, and metrics. They omit random-generator state and explicit seed metadata. Resuming does not reproduce the exact original random sequence.
