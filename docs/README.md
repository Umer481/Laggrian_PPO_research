# Research documentation

Begin with [concepts](concepts.md), continue with [implementation](implementation.md), and then read [results](results.md). Use [reproduction](reproduction.md) to run experiments and [references](references.md) for the bibliography.

## Glossary

| Term | Meaning here |
| --- | --- |
| Policy | Distribution over up, down, left, and right actions |
| Reward | Goal-reaching incentive and step penalty |
| Cost | Indicator of an attempted wall or obstacle collision |
| Violation rate | Collision attempts divided by episode length |
| Target / budget | Desired recent mean violation rate, not a hard action restriction |
| Multiplier, $\lambda$ | Nonnegative weight on the cost advantage |
| GAE parameter, $\lambda_{\mathrm{GAE}}$ | Separate parameter controlling advantage estimation |
| Seed | Initialization of random number generators for training |
| Ablation | Comparison that removes or fixes one mechanism |
| Zero-shot | Evaluation without further training |
| Stochastic / greedy | Sample from the policy / take the largest logit |

## Writing and evidence conventions

This guide adapts the four [official IELTS writing criteria](https://ielts.org/take-a-test/preparation-resources/writing-test-resources) to technical prose: answer the research question, organize ideas logically, use precise vocabulary, and write accurate sentences. Each explanation develops a central idea supported by code, data, or a citation. The [official band descriptors](https://ielts.org/cdn/Guides/ielts-writing-band-descriptors.pdf) inform this editorial approach; no IELTS band score is claimed.

Exam timing, essay word counts, and continuous-prose formatting do not govern a repository README. Headings, equations, tables, and diagrams help readers navigate the research. References use author–year formatting and primary publication links where available.

Figure numbers are local to each page. Quantitative captions identify data, aggregation, units, and scope. The manuscript was consulted locally; neither its PDF nor extracted text is included here.
