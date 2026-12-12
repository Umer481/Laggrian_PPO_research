# Reproducing and extending the experiment

[Documentation index](README.md) · [Implementation](implementation.md) · [Results](results.md)

## Setup

Use the working-clone and virtual-environment commands in the [README](../README.md#quick-start). Runtime requirements are NumPy, PyTorch, and Matplotlib. Their versions are not pinned. Record Python, package versions, hardware, and device for every new experiment.

```bash
python --version
python -m pip freeze
```

The commands below run from the repository root with the environment activated. They create separate run directories because training writes metric JSON under the current working directory and checkpoint names do not include seeds.

## Train all four conditions across three seeds

PowerShell:

```powershell
$repo = (Get-Location).Path
foreach ($seed in 0, 1, 2) {
    $run = Join-Path $repo "runs/seed$seed"
    New-Item -ItemType Directory -Force $run | Out-Null
    Push-Location $run
    try {
        foreach ($mode in 'unconstrained', 'standard', 'curriculum', 'fixed_ablation') {
            python "$repo/train.py" --mode $mode --map_id A --n_episodes 500 --seed $seed --checkpoint_dir checkpoints
            if ($LASTEXITCODE -ne 0) { throw "Training failed: $mode, seed $seed" }
        }
    } finally {
        Pop-Location
    }
}
```

This produces `runs/seed0/`, `runs/seed1/`, and `runs/seed2/`, each containing its own `checkpoints/` and `results/`. Rerunning a seed/mode in the same directory overwrites its outputs. Use a new directory for independent experiments.

For a resumed run, `--n_episodes` is the total intended episode count, not the number of additional episodes:

```powershell
Push-Location runs/seed0
python ../../train.py --mode curriculum --n_episodes 500 --seed 0 --resume_from checkpoints/curriculum_ep250.pt --checkpoint_dir checkpoints
Pop-Location
```

The checkpoint restores optimizer and multiplier history but not random-generator state. This is continuation, not exact replay.

## Evaluate a selected checkpoint set

To evaluate seed 2 from the run layout above:

```powershell
Push-Location runs/seed2
python ../../evaluate.py
Pop-Location
```

The script reads `checkpoints/{mode}_latest.pt` in the current directory and writes `results/generalization_results.json`. It evaluates unconstrained, standard, and curriculum on B, C, and D with 100 stochastic and 100 greedy episodes per map. It skips missing checkpoints and does not evaluate the fixed ablation. Check console output before treating an evaluation file as complete.

No command-line parser is implemented in `evaluate.py`. To set other paths or evaluation counts, call `run_generalization_experiment(checkpoint_dir=..., n_eval=..., out_path=...)` from Python. The evaluator does not set random seeds. For a stronger experiment, record evaluation seeds and evaluate every training-seed checkpoint separately; do not overwrite one result file repeatedly.

The supplied checkpoints lack explicit seed metadata. The manuscript identifies the supplied generalization run as seed 2; filenames alone cannot verify that identity.

## Plot individual training runs

```powershell
python plot.py --metrics_path runs/seed0/results/curriculum_metrics_seed0.json --smooth 25
```

Plots are saved beside the chosen JSON. `plot.py` uses method-only PNG names; plotting multiple seeds into one directory overwrites earlier figures. The separate run directories avoid that ambiguity. These are single-run figures, not across-seed aggregates.

## Documentation figures and numerical checks

The documentation adds a separate Node.js/Vega generator. It reads the tracked metrics and map definitions, checks the aggregate summaries against all 12 per-seed JSON files, and regenerates labeled SVG figures. This tool is for documentation and is not a training dependency.

```bash
npm install --prefix docs
node docs/build-figures.mjs
```

The chart specification uses means and population standard deviations, and the generalization bars use the stochastic records exactly as stored. The generated maps use coordinates extracted from `environment.py`. No manuscript PDF is required. SVG figures are self-contained and display directly on GitHub.

For future scientific runs, preserve a manifest containing the training commit, parameters, training and evaluation seeds, checkpoint hashes, software versions, and aggregation definitions. The current artifacts do not include all of that information.
