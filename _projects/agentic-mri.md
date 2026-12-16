---
title: "Agentic MRI Sequence Design for Small Lesion Visibility"
team: ["Rachit Saluja"]
tagline: "We tasked a coding agent with increasing mean lesion contrast-to-noise ratio in simulated MRI scans to make small lesions easier for radiologists to see."
thumbnail: assets/projects/agentic-mri/brain-segmentation.png
youtube_id: "iIs8c4Nksqs"
---

## Problem

Small brain metastases can be difficult to identify when the lesion and surrounding tissue have
similar signal intensities. Increasing both signals equally need not improve lesion visibility.
The timing of radiofrequency (RF) pulses and readouts affects the signal from each tissue. For a fixed
number of excitations, longer recovery intervals increase scan time.

We study whether a coding agent can modify the MRI pulse sequence to improve lesion–background
separation under a prescribed acquisition-time budget. A second requirement is that the acquisition
preserve sufficient contrast to distinguish the surrounding brain tissues.

## Approach

**Simulated lesions.** We used five BrainWeb anatomies with assigned T1, T2, and proton-density maps
at 3 T. We introduced spherical contrast-enhancing lesions of 2, 4, and 6 mm at randomly selected
locations. The initial search used one anatomy with a separate white-matter location for each lesion size.

**Sequence search.** We used CORAL with a Codex agent running GPT-6 Astra. The agent revised a
PyPulseq program specifying the RF pulses, gradients, and delays. MRzeroCore simulated each acquisition.
The tissue maps, reconstruction, and evaluation masks remained fixed within each case. A separate
grader checked acquisition time and hardware limits and returned the score or the cause of failure
to the agent.

**Lesion contrast-to-noise ratio (CNR).** We quantify how far the mean lesion signal exceeds the
mean signal of adjacent normal tissue in units of the noise standard deviation. For each lesion,
we compute the signed CNR as

<p class="text-center"><i>CNR</i> = (μ<sub>lesion</sub> − μ<sub>background</sub>) / σ<sub>noise</sub>.</p>

The lesion mask includes voxels with at least 50% lesion occupancy. The background mask contains
normal gray and white matter 1–3 mm outside the lesion boundary. We compute both regional means
from the mean magnitude image over 32 noise realizations. To estimate σ<sub>noise</sub>, we compute
the variance across realizations at each voxel, average these variances over both masks, and take
the square root. The search objective weights the three lesion diameters equally.

**Surrounding tissue segmentation.** Optimizing lesion CNR alone produced some sequences that were
infeasible for whole-brain assessment. A lesion could have high contrast relative to its immediate
background even when gray and white matter were difficult to distinguish. We therefore added a
Dice constraint using SynthSeg, which assigns anatomical labels to the reconstructed volume.
For each tissue, we measured the spatial overlap between the candidate mask *A* and the corresponding
reference mask *B* using the Dice similarity coefficient,

<p class="text-center"><i>Dice</i>(<i>A</i>, <i>B</i>) = 2|<i>A</i> ∩ <i>B</i>| / (|<i>A</i>| + |<i>B</i>|).</p>

A Dice score of 1 indicates complete agreement and 0 indicates no overlap. This additional measure
allowed us to evaluate tissue delineation beyond the regions used to compute lesion CNR.

## Results

Under the initial 7.48 s per-slice budget, mean CNR increased from **12.74 to 77.56**. The gradient-echo
(GRE) reference acquired one line per excitation. The selected echo-planar imaging (EPI) sequence
acquired 18–19 lines per shot and applied flip-back pulses before recovery.

| Sequence | Lines per shot | Time (s/slice) | Mean CNR |
|---|---:|---:|---:|
| GRE reference | 1 | 7.48 | 12.74 |
| 12-shot EPI (submission 23) | 18–19 | 7.48 | 77.56 |
| 24-shot EPI (submission 82) | 9–10 | 11.55 | **82.23** |
{: .table .table-sm}

At submission 25, we doubled the time limit to 14.96 s per slice. Across 85 submissions, the highest
mean CNR was **82.23** at 11.55 s per slice. Relative to submission 23, this represents a 6.0% increase
in mean CNR for an additional 4.07 s per slice.

[![Mean lesion CNR across 85 submissions. The dashed line marks the increase in the scan-time limit.](assets/projects/agentic-mri/search-history.png)](assets/projects/agentic-mri/search-history.png)

For the 6 mm lesion shown below, CNR was 83.17 for the selected EPI, 38.76 for eight-echo EPI,
and 6.01 for inversion-prepared GRE. All reconstructions share the same magnitude window.

[![Matched axial reconstructions of a 6 mm lesion with enlarged views of the same region.](assets/projects/agentic-mri/lesion-comparison.png)](assets/projects/agentic-mri/lesion-comparison.png)

## Lessons learned

**Acquisition time.** Grouping several readouts per excitation allowed longer recovery intervals
within the original time budget. Most of the CNR improvement occurred under this constraint.

**Anatomical contrast.** The cortical surfaces obtained with SynthSeg appeared similar for the selected
EPI and the post-contrast T1-weighted reference. On axial sections, however, the gray–white matter
boundary was less continuous in the EPI segmentation. Adding the Dice constraint produced little
qualitative improvement in cortical delineation.

[![SynthSeg surface and axial views. The left half of each view shows the selected EPI and the right half shows the T1-weighted reference.](assets/projects/agentic-mri/brain-segmentation.png)](assets/projects/agentic-mri/brain-segmentation.png)

The observed differences may reflect reduced gray–white matter contrast or sensitivity of SynthSeg
to the appearance of EPI images. To separate these effects, we would measure gray–white matter
contrast directly in the reconstructed images using the known tissue labels of the digital phantoms.

**Lesion detection.** The reported CNR values measure contrast at known locations. The next step is to
measure detection sensitivity at a fixed false-positive rate on unseen anatomies with lesion locations
withheld from the reader.
