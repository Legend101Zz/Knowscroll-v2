---
status: research
date: 2026-09-09
author: research agent C
summary: >
  A 2026-09-09 study of ~40 agentic/multi-agent video systems (Mora, MovieAgent, Anim-Director, Kubrick,
  DreamFactory, MAViS, ViMax, AniMaker, VGoT, CineForge, VideoWeaver and 2026 successors), the continuity
  techniques they and the vendors rely on (first/last-frame, elements/reference images, extension, session
  continuation, LoRA, inpainting), the real-time landscape (MiniMax H3 Max Director WebRTC sessions,
  LTX-2.5, CausVid/Self-Forcing/MAGI-1, Decart, Odyssey-2, Genie 3) with dated vendor prices and limits,
  evaluation methods and MLLM-judge failure modes (Artifact-Bench: best model 47.5% vs humans 87.7%),
  provider API lifecycles (fal, Replicate, MiniMax, Runway, Luma, Veo, Sora - removed 2026-09-24, Kling),
  and seven cloned open-source agent repos. Findings: every system is script->shots->keyframes->clips;
  identity holds only via reference images or LoRA, not text handover; ViMax's camera-tree DAG and
  keyframe-first FLF2V are the mechanisms that make parallel, branchable generation possible; best-of-2
  selection with a VLM beats retry loops; LLM-synthesized pipelines and text-only review fail. Latency:
  queued models deliver nothing before completion (20 s to 6 min); only H3 Max (~3 s per 5 s) and
  session/causal models get under 10 s, so a generate-ahead reel feed needs prefetch depth, keyframe-first
  parallelism, a cheap fast lane, aggressive caching and cancel-capable providers.
---

# Agentic video generation, continuity, real-time models, evaluation, provider APIs — a study to inform a video harness

Written 2026-09-09. Sources are cited inline. Every claim is tagged **VERIFIED** (I read the primary source on this date, or read the code) or **INFERRED** (my interpretation, or a secondary source). Vendor numbers (latency, price, duration) are quoted with the page and date; where a number is hearsay it is marked as such.

Scope reminder: this is a study, not a design. The consumer of this document is a design pass for an LLM-driven orchestration layer over video-generation and editing engines whose primary workload is an infinite short-form reel feed that must produce continuations, branches and repairs ahead of the viewer.

Method notes:
- GitHub MCP was down; repos were read via `git clone --depth 1` into scratch, or via arXiv HTML/abs pages.
- Where a repo or page could not be reached, that is recorded rather than guessed.

Reading path note: arXiv pages were read through a fetch-and-summarize tool that returns quoted passages; "VERIFIED" for a paper means the abs/HTML page was fetched on 2026-09-09 and the quoted text came back from that page. Where the summarizer only had the abstract, I say so.

---

## PART 1 — Agentic / multi-agent video generation systems

Organizing frame used throughout: every system is described as **stages → roles → state passed → consistency mechanism → critique loop → open source → weakness**. The recurring skeleton across almost all of them is `idea → script → shot list → (character refs) → keyframes → clips → assembly`, with the differences being (a) what the keyframe is (image vs. latent vs. Blender scene), (b) what conditions the clip generator (text only / first frame / first+last / reference images / LoRA), and (c) whether anything looks at the output before it is accepted.

### 1.1 Mora — arXiv:2403.13248, "Mora: Enabling Generalist Video Generation via A Multi-Agent Framework" (2024, v3 Oct 2024)
- VERIFIED (abs + HTML): five agents: A1 prompt selection/generation (GPT-4 / Llama), A2 text-to-image, A3 image-to-image ("modifies source images based on detailed textual instructions"), A4 image-to-video ("transitions static images into dynamic video sequences"), A5 video connection ("creates seamless transition videos from two input videos by leveraging keyframes and identifying common elements and styles").
- VERIFIED: six tasks: T2V, I2V, extend video, V2V editing, connect videos, simulate digital worlds. Base models in the SVD variant: SDXL (T2I), InstructPix2Pix (I2I), Stable Video Diffusion (I2V); Open-Sora-Plan variant uses SD3 and open video models.
- VERIFIED: state passed is images/videos plus "modulation embeddings that are concatenated with the text embedding of the enhanced prompt" (self-modulated fine-tuning; the modulation factor is "the L2 norm of the embedding").
- VERIFIED: critique loop exists only for **training data curation**, not at inference: candidate videos are judged by LLaVA-OneVision and Qwen2-VL; "When multiple multimodal LLMs agree on the best video from a set, it is directly included in the training dataset", otherwise humans pick.
- VERIFIED: code at https://github.com/lichao-sun/Mora. Training used 8×H100.
- INFERRED weakness: the "extend" and "connect" tasks are the same primitive as everything else (an I2V model conditioned on the last frame / two keyframes), so continuity is image handover, not latent handover; the authors themselves report Sora leading on connect and digital-world tasks. No inference-time verifier.

### 1.2 MovieAgent — arXiv:2503.07314, "Automated Movie Generation via Multi-Agent CoT Planning" (Mar 2025)
- VERIFIED (abs only): "multiple LLM agents to simulate the roles of a director, screenwriter, storyboard artist, and location manager"; input is "a script and character bank"; output "multi-scene, multi-shot long-form videos with a coherent narrative". Code: https://github.com/showlab/MovieAgent.
- The abstract does not state the conditioning mechanism; see the HTML-page read below (1.2b) if it resolved.

### 1.3 Anim-Director — arXiv:2408.09787, "Anim-Director: A Large Multimodal Model Powered Agent for Controllable Animation Video Generation" (Aug 2024, SIGGRAPH Asia 2024)
- VERIFIED (HTML): six stages: story refinement → script generation (GPT-4 "identifies characters and their settings within the story and unifies their formats") → scene image generation (4 candidates/scene) → scene image improvement/selection → video production (10 candidate clips/scene) → video quality enhancement/selection → splice.
- VERIFIED: state passed: refined story text → script with character/setting descriptions → scene images (+ character reference images) → selected images → clips → final video.
- VERIFIED consistency: "Image + Text → Image" (prior character/setting images used as conditioning for scene images); SAM segmentation + "the image region replacement capability of Midjourney to refine generated images"; GPT-4 "check[s] the character consistency between the generated scene and prior characters' images"; "The outputs of this step are also fed into the previous step until passing the consistency inspection".
- VERIFIED critique loop: yes, at both image and video stage: GPT-4 selects best-of-4 images ("content is consistent with scene descriptions and image layout is reasonable") and best-of-10 clips using "distortion detection and subject/background consistency evaluation"; GPT-4 also "predicts the most effective parameter settings" for the video generator.
- VERIFIED tools: Midjourney (images), Pika (video), SAM, GPT-4. Repo https://github.com/HITsz-TMG/Anim-Director (orchestration only; every generator is proprietary).
- INFERRED weakness: best-of-N with N=10 clips per scene is the consistency mechanism; that is 10× generation cost per accepted shot. Nothing about latency. No latent handover; every clip is I2V from a still.

### 1.4 Kubrick — arXiv:2408.10453, "Kubrick: Multimodal Agent Collaborations for Synthetic Video Generation" (Aug 2024; CVPR 2025 AI4CC workshop)
- VERIFIED (HTML): three agents. LLM-Director decomposes the prompt into five mise-en-scène sub-processes "Scene, Character, Motion, Lighting, and Cinematography"; LLM-Programmer turns each into Blender Python "using a set of function libraries"; VLM-Reviewer (GPT-4V) scores rendered frames and returns "text format as bulletin reviews".
- VERIFIED loop: Reviewer issues binary "Pass"/"Reject" plus suggestions ("change color"); feedback targets both function parameters and function selection; up to N_max = 15 iterations; a "Library Updating Phase" edits the function library when feedback is complex.
- VERIFIED: state is `sub-process description γᵢ → script sᵢ → rendered vᵢ → review r`. Evaluated against Gen-2, Pika, Luma, CogVideoX, Wan-2.1, Mochi, LTX-Video on FVD/FID/CLIP-SIM.
- VERIFIED limitation: "VLM-Reviewer may generate incorrect understanding of subtle 3D visual information"; "minor human-in-the-loop involvement will increase the successful rate". Not open source per the page.
- INFERRED relevance: the only system in this list whose "clip" is a deterministic, re-renderable program (a Blender script). That makes repairs cheap and exact (edit the script, re-render), which is precisely what diffusion pipelines lack. The cost is photorealism and asset availability.

### 1.5 DreamFactory — arXiv:2408.11788, "DreamFactory: Pioneering Multi-Scene Long Video Generation with a Multi-Agent Framework" (Aug 2024)
- VERIFIED (HTML): roles CEO, Director, Film Producer, Screenwriter, Filmmaker/Artist, Reviewer/Monitor; phases task definition → style decision → story prompting → script design → keyframe design → video synthesis.
- VERIFIED "Key Frames Iteration Design Method": the first keyframe is produced by painter+director+monitor; the monitor extracts a "Base Description" (B_D: "style, background, and character traits"); each later keyframe is `O_t = Gen(p_t, d_t, S_t, C_{t-1})` where C_{t-1} = M(O_{t-1}) is a text "contextual environment" extracted from the previous frame by the monitor. That is: long-term consistency is turned into a **text summary carried from frame to frame**, plus a fixed base description.
- VERIFIED: "there is a review process after the generation of each frame". Models: DALL-E 3 / Midjourney / diffusion for images; Runway and SVD for video. Metrics: Cross-Scene Face Distance (face_recognition library pairwise similarity), Cross-Scene Style Consistency (GPT-4V classifies each keyframe into a style category; score = share of most frequent class), average keyframe CLIP score.
- VERIFIED: "We will make our framework and datasets public after paper acceptance" (I did not find a released repo).
- INFERRED weakness: consistency by text-summary handover only; the paper's own metric (face distance) is exactly the thing text handover cannot guarantee.

### 1.6 StoryAgent — arXiv:2411.04925, "StoryAgent: Customized Storytelling Video Generation via Multi-Agent Collaboration" (Nov 2024)
- VERIFIED (HTML): five agents: Story Designer (GPT-4/Claude/Gemini), Storyboard Generator, Video Creator, Agent Manager, Observer (optional aesthetic-quality assessor). Steps: storyline → storyboard → video.
- VERIFIED: the storyboard generator takes "story descriptions p and protagonist videos V_ref"; the video creator is a Customized Image-to-Video (CIV) model built on DynamiCrafter with "LoRA-BE": "LoRA parameters inside each attention block and block-wise token embeddings" and a localization loss forcing "tokens' cross-attention maps to focus on the subject". Storyboards via StoryDiffusion / fine-tuned AnyDoor.
- VERIFIED: "current AQA methods remain unreliable" so the Observer can be swapped for a human. Code "will be released upon the acceptance" (not found).
- INFERRED: this is the "identity via per-subject LoRA on the I2V model" lineage; expensive per subject, strong identity, no free branching.

### 1.7 MAViS — arXiv:2508.08487, "MAViS: A Multi-Agent Framework for Long-Sequence Video Storytelling" (Aug 2025)
- VERIFIED (HTML): six stages, each with generator + reviewer agents: script writing (Scriptwriter; Structure/Content/Style Reviewers) → shot designing (Shot Designer; Shot Reviewer) → character modeling (prompt + caption generators; T2I/I2V evaluators and refiners) → keyframe generation (T2I prompt generator + T2I models) → video animation (I2V prompt generator + I2V models) → audio (Voice Designer picks music/voice IDs; Subtitle Refiner syncs timing).
- VERIFIED state: shot descriptions carry seven elements (background, character pose, action, props, camera position/movement, lighting); characters become **LoRA models trained from multi-view character images** (MUDI); keyframes → clips → audio.
- VERIFIED "3E principle" per stage: Explore (candidates) → Examine (review) → Enhance (refine) "until the output fully satisfies the specification".
- VERIFIED consistency rules that are really *authoring* constraints: script guidelines discourage "successive shots in the same background"; shot guidelines specify a single action per 5-second clip. INFERRED: these are workarounds for I2V models — write the story so that the generator's weaknesses are not exercised.
- VERIFIED model pools: T2I FLUX.1 / SD3.5 / GPT-Image; I2V Veo2 / Gen-3 / Gen-4 / Luma / HunyuanVideo-I2V / Wan2.1; T2A MiniMax Hailuo; orchestration AutoGen + GPT-4o.
- INFERRED weakness: review is text-level (does the prompt satisfy the spec), not pixel-level for most stages; the only pixel review is candidate selection.

### 1.8 ViMax — arXiv:2606.07649, "ViMax: Agentic Video Generation" (Jun 2026; HKUDS)
- VERIFIED (HTML v1): agents: screenwriting, shot planning, image generation (keyframes + reference images), video generation, VLM-based quality control.
- VERIFIED narrative engine: recursive decomposition events → scenes → shots (`N_{d,1..k} = Decomp(N_{d-1,i})`) with RAG over the source screenplay/novel: `T'_{d,j} = Enrich(T_{d,j}, C_{d,j})`.
- VERIFIED consistency: a **directed dependency graph** over shots built from shared characters/environments/objects; generation in topological order, "shots without dependencies can be generated in parallel, while dependent shots incorporate visual references from their prerequisite nodes" (`V_i = GenConditioned(T_i, {V_j : j ∈ Prerequisites(i)})`); explicit transition videos between camera angles `V_trans = GenTransition(C_i, C_j, S)` as "geometric consistency anchors".
- VERIFIED critique loop: best-of-k with a VLM judge, `score_j = VLM-Judge(C_j, S_i)` over "visual fidelity, narrative consistency, and shot specification adherence"; ablation: removing selection lowers global consistency 3.8%; "Best-of-2 yields the strongest consistency, while Best-of-3 and Best-of-4 do not bring gains".
- VERIFIED models: Wan2.2 and Veo 3.1. Code: https://github.com/HKUDS/ViMax. Metrics: cross-scene / intra-scene / global consistency via pairwise cosine similarity between shots; NarrativeQA-style planning scores; human win-rates.
- INFERRED: the dependency graph + topological parallelism is the single most transferable idea in Part 1 for a feed that needs branches — it is a DAG scheduler over conditioning references. The best-of-2 result is a usable cost bound.

### 1.9 VideoGen-of-Thought (VGoT) — arXiv:2412.02259, "VideoGen-of-Thought: Step-by-step generating multi-shot video with minimal manual intervention" (Dec 2024, rev. Oct 2025)
- VERIFIED (abs): training-free pipeline; (1) "dynamic storyline modeling" turns the prompt into shot drafts then expands into five domains (character dynamics, background continuity, relationship evolution, camera movements, HDR lighting) "with self-validation to ensure logical progress"; (2) "identity-aware cross-shot propagation builds identity-preserving portrait (IPP) tokens"; (3) "adjacent latent transition mechanisms implement boundary-aware reset strategies that process adjacent shots' features at transition points".
- VERIFIED: reported +20.4% within-shot face consistency, +17.4% style consistency, "10x fewer manual adjustments". Code and webpage available (links in paper).
- INFERRED: this is one of the few systems doing **latent-level** shot boundaries (adjacent-shot latent transitions) rather than image handover; requires owning the diffusion model, not an API.

### 1.10 VideoDirectorGPT — arXiv:2309.15091, "VideoDirectorGPT: Consistent Multi-scene Video Generation via LLM-Guided Planning" (Sep 2023, rev. Jul 2024)
- VERIFIED (abs): GPT-4 video planner emits a "video plan" with "scene descriptions, the entities with their respective layouts, the background for each scene, and consistency groupings of the entities"; Layout2Vid generator (built on ModelScopeT2V, per the paper; abs does not name it) with spatial layout control and shared entity embeddings for grouped entities.
- INFERRED: the "consistency groupings" field is a data-structure idea worth keeping: the plan explicitly names which entities must look the same across which scenes, so the generator can share an embedding. No critique loop.

### 1.11 Vlogger — arXiv:2401.09414, "Vlogger: Make Your Dream A Vlog" (Jan 2024)
- VERIFIED (abs): roles Director (LLM), Scriptwriter, Actor, ShowMaker (videographer), Voicer; stages script → actor → ShowMaker → voicer; "over 5-minute vlogs"; ShowMaker is a video diffusion model that takes the script (text) and actor (reference image) as prompts and is trained for "both T2V generation and prediction" (i.e., continuation from previous frames). Code + model: https://github.com/zhuangshaobin/Vlogger.
- INFERRED: the "prediction" mode is video extension conditioned on prior frames; the actor image is an identity reference. No reviewer.

### 1.12 DreamRunner — arXiv:2411.16657 (Nov 2024, rev. Nov 2025)
- VERIFIED (abs): LLM planning at two grains ("coarse-grained scene planning as well as fine-grained object-level layout planning"); "retrieval-augmented test-time adaptation" to learn motion priors from retrieved videos; SR3AI "spatial-temporal region-based 3D attention and prior injection" for object-motion binding. Character customization via test-time adaptation (abs does not say LoRA explicitly). No review loop stated.
- INFERRED: research-grade, tied to a specific open T2V backbone; not an API-level pattern.

### 1.2b MovieAgent (HTML read) — details
- VERIFIED (HTML): three-tier CoT: Director agent splits the script into sub-scripts 𝒮 "by major event shift, emotional climax, new setting introduction"; Scene Plan agent produces scene compositions 𝒫 with "involved characters, plot, emotional tone, visual style, and cinematography notes"; Shot Plan agent produces shot compositions 𝒱 with "characters, plot, camera movements, shot type, and character subtitles".
- VERIFIED character bank: `C = {[char_k, I_k, A_k]}` where I_k are "portrait images" and A_k "audio samples of the character". Keyframes `F_Image(V_j^i, C)` then `F_Video` (I2V). Consistency by "IP-Adapter, ROICtrl and In-context LoRA"; talking heads via Hallo2; voice via VALL-E X. Generators: StoryDiffusion + CogVideoX (two-stage) or Magic-Me (end-to-end).
- VERIFIED: "No explicit review loop"; failure cases listed: "heavy distortions and artifacts", "character identity inconsistencies", prompt following. Eval: human 0–5 on Visual Appeal / Script Faithfulness / Narrative Coherence / Character Consistency / Physical Law + VBench subject/background consistency and motion smoothness.
- INFERRED: the character bank tuple (name, portrait set, voice sample) is the minimal "cast" record; MovieAgent shows it is enough to drive IP-Adapter-class keyframes and a talking-head model, but not enough to stop identity drift in the I2V step.

### 1.13 FilmAgent — arXiv:2501.12909, "FilmAgent: A Multi-Agent Framework for End-to-End Film Automation in Virtual 3D Spaces" (Jan 2025; HIT Shenzhen / Tsinghua)
- VERIFIED (HTML v1): three stages. Idea development (Director: character profiles name/gender/age/occupation/personality/speaking style; scene outline "where, what, and who"). Scriptwriting (Screenwriter drafts dialogue + positions + actions from a 21-action Mixamo space; Director↔Screenwriter and Actor↔Director↔Screenwriter Critique-Correct-Verify rounds). Cinematography (two Cinematographers + Director in Debate-Judge over 9 shot types: 3 static, 6 dynamic).
- VERIFIED collaboration algorithms: **Critique-Correct-Verify** = action agent drafts → critique agent writes critiques → action agent revises → critique agent verifies; max 3 iterations. **Debate-Judge** = two peers propose independently, exchange feedback over rounds, Director judges.
- VERIFIED artifacts are JSON at each stage: scene outline (subtopic, characters, location, plot, dialogue goal) → annotated script (scene info, initial positions, dialogue, actions standing/sitting, movements, current positions) → script with per-line camera setup → Unity render synced to ChatTTS audio (shot/action duration follows audio length).
- VERIFIED world: 15 locations, 32 standing + 33 sitting points per location, 165 static + 107 dynamic camera presets. Human eval 3.98/5; multi-agent revisions preferred 66.7% / 73.3% (scriptwriting) but only 44% (cinematography). GPT-4o-2024-05-13.
- VERIFIED limitations: "No multimodal LLM feedback integration"; coarse line-level control; "struggles with fine-grained animation control". Project https://filmagent.github.io/ ("open-source Unity 3D spaces, codes and videos"), CC BY 4.0.
- INFERRED: the 44% cinematography preference is a useful negative result: debate among LLMs did not improve shot choice, only text. Also note that in a deterministic 3D world, review is text-only because the render cannot fail; the moment the renderer is a diffusion model, text-only review is insufficient.

### 1.14 Co-Director — arXiv:2604.24842, "Co-Director: Agentic Generative Video Storytelling" (Apr 2026)
- VERIFIED (abs only; the PDF exceeded the fetch limit): "a hierarchical multi-agent framework formalizing video storytelling as a global optimization problem"; a **multi-armed bandit** for "global creative direction identification"; "a local multimodal self-refinement loop [that] mitigates identity drift and ensures sequence-level consistency"; "hierarchical parameterization". Models, human-in-the-loop details and code status not in the abstract.
- INFERRED: bandit-over-directions + local self-refinement is the first explicit statement of "explore several creative branches, allocate budget to the winner" in this literature — directly relevant to a feed that must branch.

### 1.15 "Agentic Video Generation: From Text to Executable Event Graphs via Tool-Constrained LLM Planning" — arXiv:2604.10383 (Apr 2026)
- VERIFIED (HTML): representation is GEST, "a directed graph whose nodes are events (actions with multiple entities, performed by actors in specific locations) and whose edges carry temporal constraints from Allen's interval algebra". Principle: "the LLM should decide what should happen; a programmatic backend should decide what is allowed to happen". Backend exposes "more than 30 validated tools" enforcing POI capacity, object lifecycles, cycle detection, synchronized interactions; tools are transactional and reject invalid ops with explanatory errors that drive replanning. Execution is deterministic in GTA San Andreas (Multi Theft Auto) with per-frame ground truth.
- VERIFIED: "every specification the agents emit is valid by construction"; no post-execution correction. 80% executability (20/25) vs 0/50 for a staged pipeline baseline; event-matching F1 0.83. Code "in supplementary materials".
- INFERRED: this is the "typed tool schema + transactional validation" pattern from coding agents transplanted into video planning. It works because the renderer is a game engine; for diffusion renderers the same structure could validate continuity constraints (who is where, what is held) even though it cannot validate pixels.

### 1.16 "One Sentence, One Drama: Personalized Short-Form Drama Generation via Multi-Agent Systems" — arXiv:2605.22144 (May 2026)
- VERIFIED (abs): "a multi-agent debate-based story generation module that enforces short-drama pacing"; "a 3D-grounded first-frame generation mechanism that establishes a shared spatial reference for consistent character positioning and scene layout across clips"; "multi-stage reviewer loops that perform comprehensive error detection and targeted revision across script, visual, and video generation stages"; "scene-level BGM matching and scene transition planning"; introduces Short-Drama-Bench. Video models and code status not in abstract.
- INFERRED: the closest published target to a reel feed (short-form drama, pacing-aware). The "3D-grounded first frame" idea — build a coarse 3D layout once, render first frames from it — is a cheap geometry anchor that survives across I2V clips.

### 1.17 ShotDirector — arXiv:2512.10286 (Dec 2025)
- VERIFIED (abs): multi-shot generation in one model with "parameter-level camera control" (6-DoF poses + intrinsics) and "hierarchical editing-pattern-aware prompting" with a "shot-aware mask mechanism"; dataset ShotWeaver40K of film editing patterns; new metrics for controllable multi-shot generation. Base model / release not in abstract.
- INFERRED: represents the model-side trend of making the *generator* multi-shot-aware so the orchestration layer does not have to stitch. Requires model ownership.

### 1.18 MovieDreamer — arXiv:2407.16655 (Jul 2024)
- VERIFIED (abs): "autoregressive models for global narrative coherence, predicting sequences of visual tokens that are subsequently transformed into high-quality video frames through diffusion rendering"; a "multimodal script" with "detailed character information and visual style". Identity mechanism and release not in abstract. INFERRED: keyframe-token AR then per-keyframe diffusion — the hierarchical "plan in a compressed space, render locally" pattern.

### 1.19 Animate-A-Story — arXiv:2307.06940 (Jul 2023; VideoCrafter)
- VERIFIED (abs): "Motion Structure Retrieval" (retrieve clips matching text; extract depth as structure) + "Structure-Guided Text-to-Video Synthesis"; "concept personalization approach, which allows the specification of the desired character identities through text prompts" (TimeInv in the paper). Repo https://github.com/VideoCrafter/Animate-A-Story.
- INFERRED: retrieval-of-motion-structure is a real technique for controllability: depth/pose from stock video becomes the skeleton, appearance from prompt/personalization. Cheap, and works with any depth-conditioned generator.

### 1.20 AutoStudio — arXiv:2406.01388 (Jun 2024; images, multi-turn)
- VERIFIED (abs): Subject Manager, Layout Generator ("fine-grained bounding boxes"), Supervisor ("suggestions for layout refinements"), Drawer (Parallel-UNet with "two parallel cross-attention modules for exploiting subject-aware features"); subject database persists across turns; training-free.
- INFERRED: a subject database + layout + supervisor-before-render is the image-level ancestor of the ViMax dependency graph.

### 1.21 VideoAgent (generation) — arXiv:2410.10076, "VideoAgent: Self-Improving Video Generation" (Oct 2024)
- VERIFIED (abs): refines generated video *plans* for robot manipulation via "self-conditioning consistency" at inference, plus feedback collected during execution in the environment; MetaWorld / iTHOR; code at https://video-as-agent.github.io. Not a media pipeline; INFERRED relevance is only the idea of a refinement model that takes (video, feedback) → better video.

### 1.22 ComfyBench / ComfyAgent — arXiv:2409.01392 (Sep 2024) [the id I expected to be GenAgent resolved to this]
- VERIFIED (abs): workflows "represent[ed] with code, which can be reversibly converted into workflows and executed"; multi-agent system learns from existing workflows to generate new ones; 200 tasks, 3,205 annotated nodes, 20 workflows; "ComfyAgent has resolved only 15% of creative tasks".
- INFERRED: strong negative result for "let the LLM assemble the pipeline graph at runtime": even with a benchmark and a code representation, creative-task success is 15%. A harness should ship fixed, tested pipelines and let the LLM choose among them and fill parameters, not synthesize graphs.

### 1.23 ComfyGen — arXiv:2410.01731, "ComfyGen: Prompt-Adaptive Workflows for Text-to-Image Generation" (Oct 2024)
- VERIFIED (search-result summary of abs): task = "automatically tailor a workflow to each user prompt"; two methods, "a tuning-based method that learns from user-preference data, and a training-free method that uses the LLM to select existing flows"; ComfyUI pipelines "represented as a JSON, which is a natural format for an LLM to predict"; both beat monolithic models and generic workflows. INFERRED: the winning variant *selects among existing flows*; together with ComfyBench's 15% this is the second data point for "select, don't synthesize".

### 1.24 GenAgent — arXiv:2409.01392 (Sep 2024) [same id as ComfyBench above per the abs page; the HF paper page titles it GenAgent]
- VERIFIED (search-result summary): "representing workflows with code, alongside constructing workflows with collaborative agents in a step-by-step manner"; benchmark OpenComfy; better run-level and task-level success than baselines. Related 2025–2026 follow-ups: ComfyGPT (arXiv:2503.17671, "self-optimizing multi-agent system") and "Knowledge-Centric Agents for Workflow Generation in ComfyUI" (arXiv:2607.15845). Not read in depth.

### 1.25 StoryDiffusion — arXiv:2405.01434 (May 2024)
- VERIFIED (abs): "Consistent Self-Attention" shares attention tokens across a batch of images, training-free, "augments prevalent pretrained diffusion-based text-to-image models in a zero-shot manner"; "Semantic Motion Predictor" predicts transitions between keyframes in semantic space for video; SDXL base; open source. INFERRED: the keyframe-set generator most of the agent systems above call; the video half is a keyframe-interpolation model (image handover).

### 1.26 SkyReels-V2 — arXiv:2504.13074, "SkyReels-V2: Infinite-length Film Generative Model" (Apr 2025)
- VERIFIED (abs): Diffusion Forcing with "non-decreasing noise schedules" so chunks are generated autoregressively with earlier frames conditioning later ones; 1.3B/5B/14B; SkyCaptioner-V1 combines "general descriptions by the Multi-modal LLM and the detailed shot language by sub-expert models"; "Motion-specific Reinforcement Learning (RL) training with human-annotated and synthetic distortion data"; code+models https://github.com/SkyworkAI/SkyReels-V2.
- INFERRED: the open-weights entry point for latent-level extension (see Part 2); the same diffusion-forcing idea underlies CausVid / Self-Forcing / MAGI-1 in Part 3.

### 1.27 SkyReels-A2 — arXiv:2504.02436, "SkyReels-A2: Compose Anything in Video Diffusion Transformers" (Apr 2025)
- VERIFIED (abs): "elements-to-video (E2V)" = "assembling arbitrary visual elements (e.g., characters, objects, backgrounds) into synthesized videos based on textual prompts while maintaining strict consistency with reference images for each element"; "image-text joint embedding model to inject multi-element representations"; A2-Bench; "the first open-source commercial grade model for the generation of E2V".

### 1.28 TTT-Video — arXiv:2504.05298, "One-Minute Video Generation with Test-Time Training" (Apr 2025)
- VERIFIED (abs): TTT layers added to CogVideo-X 5B ("hidden states themselves can be neural networks"); one-minute videos from storyboard-format multi-scene prompts, in 3-second segments; Tom-and-Jerry dataset; +34 Elo vs Mamba 2 / Gated DeltaNet / sliding-window; artifacts attributed to "the limited capability of the pre-trained 5B model". Code/videos released.
- INFERRED: the "long context inside the model" approach; not usable via any API today, and the segment size (3 s) is the same order as API clip lengths.

### 1.29 StoryMaker — arXiv:2409.12576 (Sep 2024; images)
- VERIFIED (abs): preserves "facial consistency but also clothing, hairstyles, and body consistency" via face-ID + cropped character image through a Positional-aware Perceiver Resampler; multi-character separation with "MSE loss with segmentation masks" on cross-attention; pose decoupled via ControlNet; LoRA for fidelity; code + weights released. INFERRED: the reference-image identity encoder lineage (IP-Adapter family) — cheap, no per-subject training, weaker than LoRA on fine identity.

### 1.30 In-Context LoRA — arXiv:2410.23775 (Oct 2024; images)
- VERIFIED (abs): concatenate images into one canvas, joint caption, "task-specific LoRA tuning using small datasets (e.g., 20~100 samples)"; FLUX base; tasks include storyboard and film strip; code/data/models released, CC BY 4.0. INFERRED: the cheapest way to get a *set* of mutually consistent keyframes from one call — used by MovieAgent.

### 1.31 "Multi-Shot Character Consistency for Text-to-Video Generation" (Video Storyboarding) — arXiv:2412.07750 (Dec 2024; NVIDIA)
- VERIFIED (abs): training-free; query-feature (Q) injection across shots; explicit finding: "Q affects not only layout, but...also has a strong effect on subject identity, making it hard to transfer motion without the side-effect of transferring identity"; VideoCrafter2 and Wan 2.1 bases; "10 times more efficient" zero-shot motion transfer. INFERRED: a clean statement of the identity–motion coupling that every reference-conditioning scheme fights.

### 1.32 VideoStudio (VideoDrafter) — arXiv:2401.01256 (Jan 2024, ECCV 2024)
- VERIFIED (abs): LLM converts prompt to a multi-scene script with per-scene "event descriptions, foreground/background entities, and camera movements"; shared entities are described once and rendered by VideoStudio-Img into reference images reused by VideoStudio-Vid, which conditions on reference images + event prompt + camera movement; open source. INFERRED: the earliest clean "entity table → reference image → per-scene conditioning" pipeline.

### 1.33 VideoAgent (understanding) — arXiv:2403.10517 (Mar 2024)
- VERIFIED (abs): an LLM "iteratively identif[ies] and compil[es] crucial information to answer a question" using CLIP frame retrieval + VLM captioning, stopping when it judges it has enough; "8.4 and 8.2 frames used on average" on EgoSchema / NExT-QA at 54.1% / 71.3%. INFERRED for Part 4: a judge does not need every frame; an agentic judge that samples ~8 frames and asks targeted questions is a real design point for cheap gates.

### 1.34 AniMaker — arXiv:2506.10540, "AniMaker: Multi-Agent Animated Storytelling with MCTS-Driven Clip Generation" (Jun 2025; SIGGRAPH Asia 2025; HITsz-TMG, code under Anim-Director repo `/AniMaker`)
- VERIFIED (search summary): Director Agent (storyboards), Photography Agent (clip generation with **MCTS-Gen**, "an MCTS-inspired strategy, to efficiently generate multiple candidate clips and select high-potential ones"), Reviewer Agent (**AniEval**, "the first evaluation framework for multi-shot animation", scoring "story consistency, action completion, and animation-specific attributes" by "analyzing each clip in the context of its preceding and succeeding clips"), Post-Production Agent (edit/assemble). Code: https://github.com/HITsz-TMG/Anim-Director/tree/main/AniMaker.
- Detail read follows in 1.34b.

### 1.35 "The Script is All You Need: An Agentic Framework for Long-Horizon Dialogue-to-Cinematic Video Generation" — arXiv:2601.17737 (Jan 2026)
- VERIFIED (search summary): ScripterAgent (trained model that turns "coarse dialogue into a fine-grained, executable cinematic script"), DirectorAgent ("orchestrates state-of-the-art video models using a cross-scene continuous generation strategy"), CriticAgent (evaluation); ScriptBench benchmark. Detail read follows.

### 1.36 Other 2026 entries surfaced, read at abstract level or not yet: CineForge (arXiv:2608.29621, "Self-Improving Agents for Long-Horizon Video Generation"), VideoWeaver (arXiv:2606.08091, "Evaluating and Evolving Skills for Agentic Long Video Generation"), CineBench (arXiv:2604.10456, "Multi-Agent Cinematic Compilation"). See 1.37–1.39.

### 1.34b AniMaker (HTML read) — the search and the judge
- VERIFIED: MCTS-Gen builds a path of clips one clip per iteration; each node holds candidate generations; w₁ initial candidates (figure: 3) then w₂ UCT-guided expansions (figure: 3); `UCT(node_j) = 2.0/(rank(node_j)+1) + α·sqrt(2.0/(child_count(node_j)+1))` with rank from AniEval and α = 1; "The node with the highest AniEval score is added to the chosen path"; claims "50% compression compared to exhaustive search".
- VERIFIED AniEval = 14 metrics in four domains: overall quality (VQA_A, VQA_T, MUSIQ), text–video alignment (text-video consistency, text-story consistency, Detection-Score, Count-Score), video consistency (DreamSim to adjacent clips, Face Consistency, Warping Error, Semantic Consistency), motion (Action Recognition via MMAction2 + VideoMAE V2, Action Strength, Motion AC-Score). Tools: CLIP, BLIP2, SAMTrack, InceptionNeXt, RAFT optical flow. i.e. **no MLLM judge in the loop; the reviewer is a metric stack.**
- VERIFIED storyboard: `B_char = {(c, I_c^char)}`, `B_bg = {(b, I_b^bg)}`, keyframe `F_k = Visualize({I_c^char | c ∈ C_k}, I_{B_k}^bg, d_k)`; characters via Hunyuan3D (so the character reference is a rendered 3D asset), backgrounds via FLUX.1-dev, clips via Wan 2.1, voice CosyVoice2, planning Gemini 2.0 Flash / GPT-4o. No runtime/cost reported. Code/data: https://animaker-dev.github.io/.
- INFERRED: with w₁=3 and w₂=3 the pipeline generates ~6 clips per accepted clip; the UCT rank term is a plain "best-so-far" bias. The metric-stack reviewer is fast and deterministic but only measures what it measures (no "did the joke land").

### 1.35b "The Script is All You Need" (HTML read)
- VERIFIED: script is JSON per shot: shot type, camera movement, characters + actions, dialogue, visual description, timestamps ("[00:00:00 00:00:08]"), appearance details ("Approximately 180cm tall").
- VERIFIED continuity mechanism is plain **last-frame handover**: "The final frame of a generated scene i is extracted and used as a visual anchor or conditioning image for the generation of the subsequent scene i+1", plus a "First-Last Frame Connection Mechanism" and prompt text "Continuing from the previous scene".
- VERIFIED models tested: Vidu2, Seedance 1.5 Pro, Kling 2.6, Wan 2.6, HunyuanVideo 1.5, Sora 2 Pro, Veo 3.1. CriticAgent = Gemini 2.5 Pro scoring scripts (format compliance, shot division, completeness, coherence) and videos (camera articulation, blocking, descriptive fidelity, emotional arc/micro-expressions, pacing) — **post-hoc only, "does not describe critic feedback triggering regeneration"**. ScriptBench: 1,750 instances, mean clip ~15.4 s. Code: https://github.com/Tencent/digitalhuman/tree/main/ScriptAgent.

### 1.37 CineForge — arXiv:2608.29621, "CineForge: Self-Improving Agents for Long-Horizon Video Generation" (Aug 2026)
- VERIFIED (HTML): two components. CineForge-Produce keeps "typed narrative, character, spatial, and cinematic states" and records a "canonical production trajectory"; CineForge-Evolve updates a persistent policy `H_r = (C_stage, R_prompt, Θ_prod, R_review, P_style)` = stage contracts, prompt-rendering rules, production thresholds, review-routing rules, style profiles.
- VERIFIED loop "Case-to-Pattern-to-Policy Evolution": issues from "pipeline review, local-video review, and global-video review" → recurring patterns across productions → "bounded, stage-local policy patch[es]" through validation gates. Continuity via ledgers tracking "identity, position, facing, gaze, visual anchors, and state transitions across scenes"; "deterministic contracts validate schemas, identifiers, atom coverage, state consistency, durations, and provider constraints"; "bounded Review-Rewrite repairs affected artifacts". CineScope benchmark: 100 scripts; Spearman 0.710 / Bradley-Terry 0.810 vs experts. Base video models not named; no repo found.
- INFERRED: the most harness-shaped paper in the set: typed state + deterministic contracts + bounded repair + a policy that is patched from evidence rather than a prompt that is edited by hand. It also names the three review scopes (pipeline / local clip / global film) that a feed harness would need.

### 1.38 VideoWeaver — arXiv:2606.08091, "VideoWeaver: Evaluating and Evolving Skills for Agentic Long Video Generation" (Jun 2026)
- VERIFIED (abs): the agent "turns a single instruction into a long video by composing foundation skills into its own workflow rather than following a predefined pipeline"; an **agent-as-judge** "inspects both the execution trace and the final video, grounding its scores in evidence such as metadata and intermediate files"; a skill-evolution algorithm "refines and merges the agent's skills"; 16 task categories / 285 cases; evaluated with Claude Code, Codex and OpenClaw as the agent systems. Code: https://github.com/JianhuiWei7/VideoWeaver (CC-BY-4.0).
- INFERRED: direct evidence that coding-agent harnesses (Claude Code et al.) are already being used as the orchestration layer for video, with skills as the unit of capability. The judge reading the *trace and intermediate files*, not only the final video, is a pattern worth copying.

### 1.39 CineBench / CineAgents — arXiv:2604.10456 (Apr 2026)
- VERIFIED (abs): compilation (editing existing footage into shorts from instructions), not generation; "design-and-compose" with script reverse-engineering into hierarchical narrative memory; failure modes named "contextual collapse and temporal fragmentation". Relevant only as an editing-side analogue.

### Part 1 synthesis (INFERRED unless noted)
1. Every pipeline is `script → shot list → keyframes → clips → assembly`. The shot record has converged on roughly: characters present, action, background, camera type + movement, lighting, duration, dialogue/subtitle (MAViS's seven fields; MovieAgent's 𝒱; Script-is-all-you-need's JSON). This is the schema the field has settled on.
2. Consistency is done at three levels, in increasing cost: (a) **text handover** (DreamFactory's C_{t-1}, prompt scaffolds) — cheap, weak; (b) **image handover** (last-frame → first-frame: Script-is-all-you-need; keyframe → I2V: nearly all) — the production default; (c) **reference-conditioned generation** (character bank → IP-Adapter / elements / LoRA: MovieAgent, MAViS, ViMax, StoryAgent) — the only thing that holds identity across non-adjacent shots. Latent-level handover (VGoT, SkyReels-V2 diffusion forcing) requires owning the model.
3. Critique loops split into: text-only review before render (FilmAgent, MAViS reviewers) — cheap, does not catch pixel failures; **best-of-k selection** after render with a VLM (Anim-Director N=4/10, ViMax k=2, AniMaker w₁=3 w₂=3) — works, costs k×; and **metric stacks** (AniMaker AniEval, DreamFactory CSFD) — fast, narrow. Only Kubrick and Anim-Director actually *feed critique back into regeneration*; most others select rather than repair. The published cost bound for selection is ViMax's "best-of-2 is enough".
4. Two data structures recur and are transferable: the **character/background bank** (name → reference image(s) [+ voice]) and the **shot dependency DAG** (ViMax) that orders generation and parallelizes independent shots.
5. The strongest negative results: LLM-synthesized pipelines succeed on 15% of creative tasks (ComfyBench); LLM debate did not improve camera choice (FilmAgent 44%); MLLM aesthetic judges are "unreliable" enough that StoryAgent offers a human swap; DreamFactory's own metric shows text handover loses faces.
6. Latency is essentially never reported (AniMaker: none; Anim-Director: none; MAViS: none). These systems are offline film-makers; none is designed to run ahead of a viewer.

---

## PART 2 — Continuity and consistency techniques

Definitions used below. *Identity* = the same character/object looks the same; *geometry* = same room/layout/camera pose relationships; *motion* = movement continues without a velocity discontinuity; *style* = palette/grain/lighting look. "Cost" is relative to one plain T2V clip of the same length.

### 2.1 First-frame conditioning (I2V)
- What it is: the generator is given an image that becomes (approximately or exactly) frame 0. Every major model exposes it (Kling, Runway Gen-4/4.5, Luma, Veo, Sora 2, Wan, LTX, Hailuo/MiniMax, Seedance).
- VERIFIED (fal H3 Max Director schema, 2026-09-09): `image_url` — "URL of the image to use as the exact first frame". Wording "exact" matters: some models treat the image as a soft reference (Runway's References), others pin it.
- Preserves: identity and geometry at t=0, style. Fails at: identity drift after ~3–5 s for faces and text; motion (no velocity information — a clip that starts from a still starts from rest, so a cut-on-motion looks like a freeze then restart); lighting continuity if the prompt changes it.
- Cost/latency: none beyond the clip; the image must be uploaded/hosted (URL round trip).
- INFERRED: the frame you hand over should be a *clean* frame (no motion blur, no mid-blink); systems that pick "the last frame" blindly hand over blur. Anim-Director's practice of best-of-4 keyframes is really a clean-frame selection step.

### 2.2 First + last frame (FLF2V) and keyframe interpolation
- VERIFIED: H3 Max Director has `end_image_url` — "One-shot exact final frame for the first chunk"; Wan 2.1 shipped a FLF2V-14B model; VACE supports "first frame, last frame, first-last, and any-frame conditioning" (arXiv:2503.07598 abs read); Luma's API keyframes accept frame0/frame1 (see 2.6). Kling has start/end frame in image-to-video (vendor docs; hearsay level here, confirmed generally by fal Kling pages).
- Preserves: both endpoints' identity and geometry; lets the harness pre-decide the join frame between two shots so that shot B can be generated *in parallel* with shot A. Fails at: motion in the middle (the model invents a path; large pose gaps yield morphing), and it constrains the model so hard that prompt adherence drops.
- INFERRED for a feed: FLF2V is the mechanism that turns a sequential chain into a parallel one — generate keyframes K0..Kn first (cheap, image model), then clips between adjacent keyframes concurrently.

### 2.3 Reference images ("elements", "ingredients", subject references)
- **Kling Elements / multi-image reference** — VERIFIED (search summary of https://kling.ai/document-api/apiReference/model/multiImageToVideo): `image_list` "required array parameter that supports up to 4 images", each as URL or base64; fal exposes `fal-ai/kling-video/v1.6/standard/elements` ("up to 4 images that will appear as elements in the video"). Kling's dev page describes "native support for multi-image reference, element reference, and video reference". Detail read follows in 2.3b.
- **Runway Gen-4 References** — VERIFIED (search summary of Runway docs): `referenceImages` is 1–3 objects with `uri` and `tag`; tags (e.g. "model", "cloth") name what each reference is; images up to 720×720 (1:1) or 1280×720 (16:9). Note: Gen-4 References is an **image** model (gen4_image); video continuity via references means generating the keyframe with references, then I2V.
- **Veo 3.1 reference images** — the Gemini API docs page read on 2026-09-09 says Veo 3.1 "supports features like video extension, frame-specific generation, and image-based direction" and — notably — "recommends using Gemini Omni Flash as your default model for video generation". Parameter-level detail follows in 2.3c once the model page is read.
- **Wan VACE** — VERIFIED (abs): "Video Condition Unit (VCU)" takes text + frames + masks; unifies reference-to-video, video-to-video, and masked video-to-video (inpainting, outpainting, extension, depth/pose control); "Context Adapter"; Wan 2.1 and LTX bases; "on par with task-specific models". Open weights (Wan2.1-VACE-1.3B/14B).
- **Phantom** (ByteDance, arXiv:2502.11079) — VERIFIED (abs): subject-to-video from one or several reference images via a "joint text-image injection model" trained on "text-image-video triplet data"; targets "image content leakage and multi-subject confusion". Weights were later released (Phantom-Wan-1.3B/14B) — INFERRED from community usage, not verified today.
- **SkyReels-A2** — see 1.27: elements-to-video, open weights.
- **MiniMax H3 reference-to-video** — fal has `minimax/h3/reference-to-video`; read follows in 2.3d.
- Preserves: identity of the referenced subject(s) across *non-adjacent* shots (the thing image handover cannot do); style if a style reference is included. Fails at: (a) "content leakage" — the reference's pose/background bleeds into the shot (Phantom names it); (b) multi-subject confusion above ~2–3 subjects; (c) fine identity (faces at distance, logos, text); (d) the reference count cap (3–4) forces a choice between characters, props and location.
- Cost/latency: typically same tier as I2V or one tier above; the reference set must be pre-generated (image model call, seconds) and hosted.

### 2.4 Reference video (motion / camera transfer)
- Kling "video reference" (vendor claim, above); Runway Act-Two (performance transfer from a driving video); Wan VACE control via pose/depth extracted from a video; Higgsfield motion-control (visible in this session's tool list as `hf_mult_motion_control`); Animate-A-Story's depth-structure retrieval (1.19).
- Preserves: motion trajectory and camera path; identity comes from the reference image/prompt. Fails at: identity–motion coupling (NVIDIA 1.31: query features carry identity), scale mismatches, and it needs a *source* video of the right motion, which a feed rarely has ready.
- INFERRED: useful for repairs of the form "same shot, better motion", less for continuation.

### 2.5 Video extension / continuation — what "extend this video" means at the model level
Three mechanically different things are sold under the same name:
1. **Image handover extension** (most APIs): the provider takes the last frame (sometimes last few frames), runs I2V, and concatenates. Continuity is frame-0 continuity only; motion restarts. Evidence: "The Script is All You Need" implements exactly this against seven commercial models and calls it the cross-scene strategy (1.35b). INFERRED that Runway, Kling and Luma "extend" are of this family unless the vendor states latent continuity — vendor docs read in 2.6.
2. **Latent / multi-frame conditioning extension** (VACE any-frame, SkyReels-V2 diffusion forcing, FramePack, LTX-2 conditioning on prior frames, Mora's "extend" via SVD): the model sees several prior frames (as latents) and continues with velocity. Preserves motion, identity for a few seconds, geometry. Fails at drift/error accumulation beyond ~10–30 s and repetition.
3. **Session-native continuation** (MiniMax H3 Max Director, Odyssey/Genie-style world models, StreamDiffusion): the model never stops; a new prompt steers an ongoing autoregressive stream. VERIFIED (fal Director schema): `memory` = "Number of prior segment prompts retained as context" (default 12, 1–50); `prompt` messages carry `prompt_version` and `replan` ("busts the planned prompt queue so the new direction applies"); chunks of 5–15 s (default 10) arrive as `chunk` messages with `chunk_index`, `playback_seconds`, `generated_frame_count`; `stream_exhausted` reasons "stopped" | "session_limit"; fal's marketing copy states a context window "of up to 2 minutes". This is the only family where "continue" is not a new job.

### 2.6 Vendor extension/edit facilities (read 2026-09-09; details appended below as each page was read)

**Luma Dream Machine (docs.lumalabs.ai/docs/video-generation, read 2026-09-09)** — VERIFIED: models `ray-2`, `ray-flash-2`; `keyframes` object with `frame0` / `frame1`, each `{type: "image", url}` or `{type: "generation", id}`. Semantics: start frame = `frame0` image; end frame = `frame1` image; **extend = `frame0` as a prior generation** ("prompt describes continuation"); **reverse extend = `frame1` as a generation**; **interpolate = both frames are different generations**. Params `prompt`, `aspect_ratio`, `loop`, `resolution` 540p/720p/1080p/4k, `duration` "5s" | "9s", `callback_url`. Lifecycle POST /generations → `{id, state}`; states `queued → dreaming → completed | failed`; result at `assets.video`; `DELETE /generations/{id}` exists, "No explicit cancellation endpoint documented"; no URL expiry stated on the page.
- INFERRED: Luma's "extend" is a generation-to-generation keyframe link, i.e., the provider holds the prior video and conditions on its end; whether that is latent or last-frame is not stated. The "interpolate two generations" primitive is a hosted FLF2V between two *videos*, which is what a "transition between two already-generated reels" needs.

**MiniMax H3 reference-to-video on fal (fal.ai/models/minimax/h3/reference-to-video/api, read 2026-09-09)** — VERIFIED: `prompt` refers to assets "by modality and order (e.g., 'Image 1', 'Video 1', 'Audio 1')"; `reference_image_urls` up to 9; `reference_video_urls` "Motion reference clips (2-15 seconds each, max 15 seconds combined)"; `reference_audio_urls` (2–15 s each, ≤15 s combined); "Reference images, videos, and audio clips must add up to at most 12 files"; `duration` (default 5), `resolution` 480P/768P/2K/4K (default 2K), `aspect_ratio` adaptive/21:9/16:9/4:3/1:1/3:4/9:16, `seed`, `prompt_expansion_mode` fast/balanced/quality, `sync_mode` (base64 return), output `video{url,content_type,file_name,file_size}` + `expanded_prompt`. No price or latency on the page.
- INFERRED: this is the widest reference surface on any hosted model today (9 images + video + audio in one call, indexed by name in the prompt). The returned `expanded_prompt` is worth logging: it is what the model actually saw.

**Runway API (docs.dev.runwayml.com/api, read 2026-09-09)** — VERIFIED endpoints: `/v1/image_to_video`, `/v1/text_to_video`, `/v1/video_to_video` (Aleph), `/v1/text_to_image` (References), `/v1/image_upscale`, `/v1/video_upscale`, `/v1/video_to_hdr`, `/v1/character_performance` (Act-Two), audio endpoints; plus "Realtime Sessions", "Model Router", "Workflows", "Recipes". Lifecycle: POST → task id; `GET /v1/tasks/{id}`; statuses `PENDING, THROTTLED, RUNNING, SUCCEEDED, FAILED, CANCELLED`; `DELETE /v1/tasks/{id}` cancels. Parameter detail is in 2.6b.

**Google Veo 3.1 (search-result summary of ai.google.dev/gemini-api/docs/veo and cloud docs, 2026-09-09)** — VERIFIED at summary level: 8-second videos at 720p/1080p/4K with native audio; "up to three reference images to guide the content"; **extension**: "Veo 3.1 can extend videos that were previously generated using Veo. Videos are stored for 2 days, but if a video is referenced for extension, its 2-day storage timer resets. You can only extend videos that were generated or referenced in the last two days." Billing note seen: "5,792 tokens per second of 720p video" (secondary source; treat as hearsay until the pricing page is read in Part 5). Page detail in 2.6c.
- INFERRED: Veo extension is server-side, keyed by a prior generation id — like Luma. The 2-day retention is a hard constraint for a feed: a branch point older than 48 h cannot be extended natively; you must re-anchor from a stored frame.

**Open-weights autoregressive extension (the latent-handover family)** — read 2026-09-09:
- FramePack (arXiv:2504.12626): compresses "frame-wise importance so that more frames can be encoded within a fixed context length, with more important frames having longer contexts" (time proximity / feature similarity / hybrid); anti-drift via "early-established endpoints, adjusted sampling orders, and discrete history representation"; "inference with thousands of frames"; fine-tunes existing models (HunyuanVideo in the release); open source.
- CausVid (arXiv:2412.07772, CVPR 2025): block-wise causal attention; DMD distils "50-step diffusion model into a 4-step generator"; "Initial latency ~1.3 seconds" then "9.4 FPS on a single GPU thanks to KV caching"; supports T2V, I2V, **video extension**, and "dynamic prompting in a zero-shot manner"; VBench-Long 84.27.
- Self Forcing (arXiv:2506.08009, NeurIPS 2025 spotlight): trains with "autoregressive rollout with key-value (KV) caching during training" and a video-level holistic loss; few-step; "rolling KV cache" for extrapolation; "real-time streaming video generation with sub-second latency on a single GPU" (Wan2.1-1.3B base in the release).
- MAGI-1 (arXiv:2505.13211, Sand AI): "24-frame chunks with concurrent pipelined denoising"; 4.5B and 24B; "controllable generation via chunk-wise prompting"; "constant peak inference cost, regardless of video length"; open code + models.
- SkyReels-V2 (1.26): diffusion forcing, open.
- StreamDiffusionV2 (arXiv:2511.07399): training-free streaming system; "renders the first frame within 0.5s and attains 58.28 FPS with a 14B-parameter model and 64.52 FPS with a 1.3B-parameter model on four H100 GPUs"; "sink-token-guided rolling KV cache, a motion-aware noise controller"; SLO-aware batching (V2V live streaming, i.e., needs an input video stream).
- Preserves: motion continuity and short-range identity; cost grows linearly with seconds; INFERRED failure: drift after tens of seconds (all of these papers include an anti-drift mechanism for that reason), and none of them is hosted as a "continue from this URL" API except as ComfyUI/self-host.

### 2.7 Latent handover vs image handover — summary (INFERRED from the above)
| | image handover (last frame → I2V) | latent / multi-frame handover (AR models, VACE any-frame) | session-native (H3 Max Director) |
|---|---|---|---|
| works over any API | yes | only self-hosted or VACE-style endpoints | one vendor, WebRTC session |
| motion continuity | no (restarts from rest) | yes | yes |
| identity across the join | good at the join, drifts after | good for seconds, drifts later | good for the session's `memory` window |
| can branch | trivially (same frame → N prompts) | yes if you snapshot the KV/latent (self-host only) | one stream per session; branch = new session from `image_url` |
| can start in parallel | yes with FLF2V keyframes | no (sequential) | no |
| repair granularity | re-run one clip | re-run from a chunk | `prompt` with `replan` for the *future* only |

### 2.8 Character sheets / identity embeddings / style LoRAs / seeds / prompt scaffolds
- Character sheets: MovieAgent's `[char, portraits, audio]`, AniMaker's 3D-rendered `I_c^char`, MAViS's multi-view images → LoRA. VERIFIED across 1.x. INFERRED: for API models the sheet is what you feed into `reference_image_urls` / `image_list` / `referenceImages`; the multi-view (front/side/back, neutral lighting) sheet is the practical minimum because a single portrait leaks its pose.
- Identity embeddings (IP-Adapter / ArcFace-conditioned): StoryMaker, Phantom, VGoT's IPP tokens; API-side this is hidden inside "elements".
- LoRA: StoryAgent (LoRA-BE on the I2V model), MAViS (MUDI LoRA per character), In-Context LoRA (per-*task*, 20–100 samples). Cost: minutes of training per subject on a GPU; INFERRED not viable per-viewer in a feed, viable per-series/per-cast.
- Seeds: every hosted API here exposes `seed` (fal H3, Runway, Luma via API, Kling); VERIFIED for H3 (`seed: integer | null`). INFERRED determinism caveat: same seed ≠ same video across model versions or hardware batches; treat seed as "reduce variance", not "reproduce".
- Prompt scaffolds / scene bibles: DreamFactory's Base Description B_D; Script-is-all-you-need's appearance strings ("Approximately 180cm tall"); H3 Director's `memory` of prior segment prompts (default 12). Preserves style and coarse identity; fails at faces.

### 2.9 Inpainting / outpainting / region edits / restyle — what "replace this section" means
- VACE masked video-to-video (open): give a mask + reference + text; the model regenerates the masked spatio-temporal region. Preserves everything outside the mask exactly (it is copied), fixes geometry to the surrounding context.
- Runway Aleph (`/v1/video_to_video`): prompt-driven edit of an existing clip (add/remove objects, change angle, restyle) — detail in 2.6b; INFERRED from Runway's own description: it regenerates the whole clip conditioned on the source, so untouched regions are *approximately* preserved, not copied.
- Kling video edits / Pika "modify": same family (regenerate-conditioned-on-source). Hearsay-level; not read directly today.
- Temporal "replace this section" (cut out seconds 4–6 and regenerate) has no hosted primitive except FLF2V between the boundary frames (Luma interpolate; VACE any-frame). The regenerated section will not preserve motion continuity at either boundary unless the model conditions on multiple frames (VACE).
- Cost: Aleph-class edits cost about a full clip; VACE self-host is a full clip plus VAE encode of the source.

### 2.6c Veo 3.1 parameter detail (ai.google.dev/gemini-api/docs/veo, read 2026-09-09) — VERIFIED
- Model ids: `veo-3.1-generate-preview`, `veo-3.1-fast-generate-preview`, `veo-3.1-lite-generate-preview`; `veo-3.0-generate-001` deprecated.
- Config: `aspect_ratio` "16:9" (default) | "9:16"; `resolution` "720p" (default) | "1080p" | "4k" ("4k not available for Veo 3.1 Lite"; "720p only for extension"); `duration_seconds` "4" | "6" | "8" — "Must be '8' with 1080p, 4k, reference images, or extension"; `person_generation` "allow_all" (T2V/extension) | "allow_adult" (image modes); `number_of_videos` = 1.
- Inputs: `image` (first frame); `last_frame` (interpolation, paired with `image`); `reference_images` up to 3 with `reference_type: "asset"`; `video` = a previous Veo generation for extension. Extension input must be 9:16 or 16:9, 720p, "141 seconds or less"; output "up to 148 seconds"; Veo 3.1 and 3.1 Fast only.
- Lifecycle: `client.operations.get(operation)` loop on `operation.done`; recommended poll 10 s; "Generated videos are stored on the server for 2 days"; latency "Min: 11 seconds; Max: 6 minutes (during peak hours)". No `negative_prompt` or `seed` documented for 3.1 (seed for Veo 3 only).
- Pricing (ai.google.dev/gemini-api/docs/pricing, page states "Last Updated: 2026-09-08 UTC"): Veo 3.1 standard "$0.40 (720p and 1080p)" and "$0.60 (4k)" per second with audio; Fast "$0.10 (720p)", "$0.12 (1080p)", "$0.30 (4k)"; Lite "$0.05 (720p)", "$0.08 (1080p)". Also listed: "Gemini Omni Flash" video output at "$17.50 (video)" per 1M tokens, "equivalent price of approximately $0.10 per second" of 720p — i.e., Google now sells video generation through a Gemini-family model as well; the Veo docs page "recommends using Gemini Omni Flash as your default model for video generation".
- INFERRED: `duration_seconds` being forced to 8 whenever references or extension are used means the *cheap short* path (4 s) and the *consistent* path (references) are mutually exclusive on Veo.

### 2.6b Runway detail (search-result summaries of docs.dev.runwayml.com/guides/pricing and third-party pages, 2026-09-09; endpoint page could not be fetched — treat parameters as hearsay)
- Pricing as reported: Gen-4.5 12 credits/s ($0.12/s at $0.01/credit); Gen-4 Turbo 5 credits/s ($0.05/s); "Aleph 2.0 (Gen-4 Aleph)" 28 credits/s with a 56-credit minimum. `promptImage` accepts a single URI or an array with `position: "first" | "last"` (hearsay; matches Runway's public docs as I recall them, not read today). Durations 5/10 s.

### 2.3b Kling (search-result summaries only; the official docs page returned an empty shell to the fetcher)
- `image_list` up to 4 images (URL or base64) on the multi-image-to-video endpoint; fal's `kling-video/v1.6/standard/elements` takes "up to 4 images that will appear as elements in the video"; third-party summaries say Kling 3.0 (2026) adds "multi-shot storytelling up to 6 connected shots". Pricing reports vary wildly by source ($0.029/s to $0.112/s) — do not trust any of them without the fal page; see Part 3 table.

### 2.10 What actually holds identity today (INFERRED ranking, most to least reliable, with cost)
1. Per-subject LoRA on an open model you host (MAViS, StoryAgent): strongest; minutes to train; hosting burden.
2. Multi-reference elements on hosted models (H3 up to 9 refs; Kling 4; Veo 3; Runway 3 for images): good for one or two subjects; degrades with count; forces 8 s on Veo.
3. Keyframe-first: generate the frame with a reference-capable image model (Gen-4 Image references, FLUX + IC-LoRA), then I2V: cheap, identity fixed at t=0 only.
4. Last-frame handover: free; adjacent shots only.
5. Prompt/scene-bible text: free; style only.

---

## PART 3 — Real-time / streaming / low-latency video models

All prices and limits below were read on 2026-09-09 from the page named; "reported" = from a search-result summary of a vendor page, not the page itself. fal's MiniMax H3 prices are under a 75%-off promotion "until September 14" (2026); both promo and standard rates are given.

### 3.1 MiniMax H3 / H3 Max / H3 Max Director (fal)
- VERIFIED (fal.ai/minimax-h3): open-weights model; "a 5-second clip renders in under 3 seconds" (H3 Max); "Every generation includes native stereo audio"; 5–15 s at 24 fps; 2K output ("1440 pixels on short edge"); endpoints text-to-video, image-to-video (first & last frame), reference-to-video, Director; "Accepts up to 9 images, 3 video clips, and 3 audio tracks in single generation"; prompts up to 7,000 chars; 7 aspect ratios incl. 9:16.
- VERIFIED (fal.ai/models/minimax/h3-max/text-to-video): promo "$0.0125 per second" 480p, "$0.02" 768p, "$0.04" 1080p; standard "$0.05/second", "$0.08/second", "$0.16/second". The page's example run shows inference time "2.5285604159580544" seconds (one sample; consistent with the <3 s claim).
- VERIFIED (fal.ai/models/minimax/h3-max/director): promo "$0.02 per second of video generated", standard "$0.08 per second", 1080p "2× the standard rate", "Minimum charge per session: $1.20", "Default session length is up to 15 minutes" (longer on request); a target audio input: "Video follows this audio across scenes until it ends"; optional first/last frame inputs. VERIFIED (API page, 2.5 above): WebRTC/`fal.realtime.open`, chunks 5–15 s (default 10), 24 fps, Opus audio, `memory` 1–50 prior prompts, `replan`, `stop`, `stream_exhausted{reason: stopped|session_limit}`, `session_metrics`.
- INFERRED: at $0.08/s standard, a 15-minute session is $72 (promo $18) — a Director session is a *per-viewer-minute* cost, not a per-clip cost, and the $1.20 minimum means a session shorter than 15 s (standard) is wasted money. Time-to-first-chunk is not published; the first chunk is by default 10 s of video, and if generation is ~2× real-time (5 s in <3 s) the first chunk plausibly lands in 4–6 s wall-clock — this is an estimate, not a measurement.

### 3.2 LTX-2 / LTX-2.5 (Lightricks)
- Reported (search summaries, 2026-09-09): LTX-2 open-sourced 2026-01-06 with weights + training code; "synchronized video and audio up to 20 seconds long, rendered at native 4K resolution and 50 frames per second"; distilled variant for faster inference. LTX help center: "LTX-2 (ltx-2-fast / ltx-2-pro) is deprecated; removed after Aug 15, 2026", current is LTX-2.5 with tiers `ltx-2.5-fast` / `ltx-2.5-pro`; legacy prices ltx-2-fast $0.04/s (1080p), $0.08 (1440p), $0.16 (4K); ltx-2-pro $0.06/$0.12/$0.24; LTX-2.5-fast $0.09 (720p), $0.13 (1080p), $0.19 (1440p), $0.30 (4K); modes i2v, t2v, "retake". The pricing page itself failed to fetch (header overflow). Hosted on fal and Replicate as well.
- INFERRED: LTX's "faster than real-time" claims date from LTX-Video 0.9 (2024–25) at low resolution; the 2.5 API is a queued endpoint, not a stream. "Retake" mode is a hosted region/section regeneration primitive worth reading in the design pass.

### 3.3 Self-hosted streaming models (numbers from the papers, read 2026-09-09; all single-GPU unless stated)
- CausVid: "Initial latency ~1.3 seconds", "9.4 FPS on a single GPU" (arXiv:2412.07772).
- Self Forcing: "real-time streaming video generation with sub-second latency on a single GPU" (arXiv:2506.08009); Wan2.1-1.3B base; project reports ~17 fps on H100 (hearsay; not on the abs page).
- StreamDiffusionV2: "renders the first frame within 0.5s and attains 58.28 FPS with a 14B-parameter model and 64.52 FPS with a 1.3B-parameter model on four H100 GPUs" (arXiv:2511.07399) — V2V on a live input stream.
- MAGI-1: 24-frame chunks, pipelined; "constant peak inference cost, regardless of video length"; 4.5B/24B open (arXiv:2505.13211).
- FramePack: constant context regardless of length; consumer GPUs (arXiv:2504.12626).
- INFERRED: at 480p-ish resolution, 1.3B-class causal models generate faster than real-time on one H100, so a self-hosted "continue forever" stream is feasible today at low quality; the 14B tier needs 4 GPUs for >30 fps. None of these has native audio.

### 3.4 World models
- Decart: reported (search summaries; docs.decart.ai did not resolve): MirageLSD "20 frames per second at 768×432 resolution and a latency of 100 milliseconds per frame"; Lucy "live video editing model with latency under 40 milliseconds"; Oasis 2.0 restyles a Minecraft feed at "1080p and 30 frames per second"; "usage-based pricing". These are V2V on a live input (camera/game), not T2V from nothing.
- Odyssey-2 (odyssey.ml/introducing-odyssey-2, read): "Producing a new frame of video every 50 milliseconds (meaning imagined video is streamed at 20 frames per second)"; steered "in real time using natural text prompts"; "multi-minute"; "Our API is coming soon!"; resolution not stated.
- Genie 3 (reported): 720p, 24 fps, "consistency over several minutes", promptable world events; research preview, "available to select researchers and creators" as of today.
- INFERRED: world models solve *continuation* natively and have no notion of a shot or a cut; their visual quality (2025–26 demos) is below queued models; only Decart sells an API today, and it wants an input stream.

### 3.5 Queued models — duration, price, latency (2026-09-09)
- Veo 3.1 (VERIFIED, ai.google.dev): 4/6/8 s (8 s forced with refs/extension/1080p/4K); 720p/1080p/4K; native audio; latency "Min: 11 seconds; Max: 6 minutes (during peak hours)"; $0.40/s standard, $0.10/s Fast (720p), $0.05/s Lite (720p). On fal (VERIFIED, veo3.1/fast/image-to-video page): "$0.10" without audio, "$0.15" with audio (720p/1080p), 4K $0.30/$0.35.
- Sora 2 (reported): `v1/videos`; $0.10/s (sora-2, 720p), Pro $0.30/$0.50/$0.70 by size; batch half price with up to 24 h; **"the Videos API, sora-2, sora-2-pro ... will be removed on September 24, 2026"** with no listed replacement (verification against the OpenAI deprecations page is in 5.x).
- Kling v3 on fal (reported): 3–15 s; Standard $0.084/s audio off, $0.126/s audio on (+$0.154 with voice control); Pro from $0.112/s; Turbo Standard $0.112/s; Turbo Pro $0.14/s; 4K $0.42/s; "multi-prompt support for multi-shot narrative control".
- Seedance 2.0 on fal (reported): 4–15 s; 720p standard t2v $0.3034/s, i2v $0.3024/s; fast $0.2419/s; 1080p $0.682/s; audio included. Seedance 1.0 Pro (VERIFIED fal page): "Each 1080p 5 second video costs roughly $0.62"; Lite "$0.18 per 720p 5 second video"; token formula "tokens(video) = (height x width x FPS x duration) / 1024".
- Wan 2.6 (reported, fal, "as of August 28, 2026"): $0.10/s 720p, $0.15/s 1080p; Flash $0.025–$0.075/s; 5/10/15 s; reference-to-video ≤10 s; Wan 2.7 also listed.
- Runway (VERIFIED docs.dev.runwayml.com/guides/pricing): `gen4.5` 12 credits/s, `gen4_turbo` 5, `act_two` 5, `aleph2` 28 (56 minimum), `veo3.1` 40 with audio / 20 without; `gen4_image` 5–8 credits/image, `gen4_image_turbo` 2; $0.01/credit.
- Luma Ray 2 (VERIFIED docs): 5 s / 9 s; 540p–4k. Price not on the page read.
- Latency for queued models other than Veo is not published on the pages read; INFERRED from fal's sample timers and community reports: Veo 3.1 Fast ~30–90 s for 8 s; Kling 2.x/3 ~1–4 min for 5–10 s; Seedance ~40–120 s; Wan 2.6 ~30–90 s; H3 Max ~3–5 s. These are hearsay-class and should be measured, not trusted.

### 3.5b Additions read after the narrative above (2026-09-09)
- **OpenAI Sora (developers.openai.com/api/docs/guides/video-generation, VERIFIED)**: `POST /v1/videos`, `GET /v1/videos/{video_id}`, `GET /v1/videos/{video_id}/content` (with `variant` thumbnail/spritesheet), `POST /v1/videos/extensions` ("Continue completed videos"), `POST /v1/videos/edits`, `POST /v1/videos/characters` ("Upload reusable character assets"), `DELETE`; models `sora-2`, `sora-2-pro`; `size` e.g. `1280x720`, `1920x1080`, `1080x1920`; `seconds` 4/8/12/16/20; `input_reference` (opening frame); `characters` array of character ids; statuses `queued`, `in_progress`, `completed`, `failed` with a `progress` percentage; webhooks `video.completed` / `video.failed`; "MP4 download URLs expire within one hour". **Deprecation (developers.openai.com/api/docs/deprecations, VERIFIED)**: "On March 24th, 2026, we notified developers using the Videos API and Sora 2 video generation model aliases and snapshots of their deprecation and removal from the API on September 24, 2026." No replacement listed. INFERRED: do not build on Sora's API; it disappears in 15 days from the date of this document.
- **LTX-2.5 on fal (reported)**: 720p $0.09/s, 1080p $0.13/s, 1440p $0.19/s, 4K $0.30/s; LTX-2 Fast "supports durations up to 20 seconds, but clips longer than 10 seconds require 25 FPS and 1080p"; LTX-2.3 lists t2v, i2v, audio-to-video, **extend**, **retake**; native audio at every resolution.
- **MiniMax direct API (platform.minimax.io, VERIFIED)**: `POST https://api.minimax.io/v2/video_generation`; `model` "MiniMax-H3" (t2v, i2v first/last frame, reference-to-video; 768P/2K; 4–15 s) or "MiniMax-H3-Max" (t2v/i2v only; 480P/768P; 5–15 s); `content[]` items `{type: text}`, `{type: image_url, role: first_frame|last_frame}`, `{type: video_url, role: reference_video}`, `{type: audio_url, role: reference_audio}`; `resolution`, `duration`, `ratio`, `callback_url`; no `seed`. Query `GET /v2/query/video_generation/{task_id}` → `queued | running | succeeded | failed`, `content.url` "time-limited", `usage{total_seconds, output_seconds, total_tokens...}`; "Tasks can only be queried from the past 7 days"; no cancel endpoint documented.
- **Kling v3 Standard i2v on fal (VERIFIED page)**: "$0.084 (audio off) or $0.126 (audio on), if voice control is used while generating audio you will be charged $0.154" per second; inputs Start Image Url, Prompt with multi-prompt "Add item", End Image Url, Generate Audio, **Elements** ("custom element support with frontal images and reference images"), Voice Id; example duration shown 12 s.
- **Decart Lucy 2.5 (reported; fal.ai/models/decart/lucy-2-5/realtime + docs.platform.decart.ai)**: WebRTC real-time V2V "sub-40ms latency at 30 FPS", 1080p; "$0.02 per active generation second" at 720p realtime, "$0.04 per generated second" async; on fal $0.04/s.

### 3.6 Table — real-time / streaming / queued models (2026-09-09)
Legend: V = verified on the named page today; R = reported (search summary of a vendor page); H = hearsay/estimate. "TTFF" = time to first playable frame. Rows marked (see Add.N) were corrected after the addenda reads.

| Model | Hosted | Duration | Res | Conditioning | Wall-clock latency | Price / s (dated) | Chunked out | Cancel | Seed | Audio |
|---|---|---|---|---|---|---|---|---|---|---|
| MiniMax H3 Max Director | fal (WebRTC session) | continuous; chunks 5–15 s; session ≤15 min default (V) | 480p/768p/1080p (V) | first frame `image_url`, `end_image_url` (first chunk), `audio_url`, prompt queue with `memory` 1–50 (V) | not published; H3 Max "5-second clip in under 3 seconds" (V) ⇒ TTFF est. 4–6 s for a 10 s first chunk (H) | $0.08/s std, promo $0.02/s; 1080p 2×; $1.20 min/session (V, fal, 2026-09-09) | **yes** (`chunk` msgs) | `stop` msg (V) | `seed` (V) | yes, Opus (V) |
| MiniMax H3 Max t2v/i2v | fal queue; MiniMax direct | 5–15 s (V) | 480p/768p (direct: no 2K) (V) | first/last frame (V) | ~2.5 s for a sample (V, one timer) | $0.05/$0.08/$0.16 std; promo $0.0125/$0.02/$0.04 (V) | no | fal cancel (queue-only guaranteed) | seed on fal (V); none on direct API (V) | yes |
| MiniMax H3 reference-to-video | fal; direct | 4–15 s (V) | up to 4K on fal; 2K direct (V) | ≤9 images + ≤3 videos + ≤3 audio, ≤12 files (V) | not published (H: 10–40 s) | not on page | no | fal cancel | seed (V) | yes |
| Veo 3.1 / Fast / Lite | Gemini API, Vertex, fal, Runway router | 4/6/8 s; 8 s forced w/ refs, ext, ≥1080p (V) | 720p/1080p/4K (V) | `image`, `last_frame`, `reference_images` ≤3 asset, `video` extension ≤141 s in → ≤148 s out (V) | "Min: 11 seconds; Max: 6 minutes (during peak hours)" (V) | $0.40 std, $0.10 Fast 720p, $0.05 Lite 720p (V, Google 2026-09-08); fal $0.10/$0.15 w/ audio (V) | no | not documented (operations API) | none on 3.1 (V) | yes |
| Sora 2 / 2 Pro | OpenAI `v1/videos` | 4/8/12/16/20 s (V) | 720p–1080p (V) | `input_reference`, `characters`, extensions, edits (V) | not published (H: 1–5 min) | $0.10/s; Pro $0.30–0.70 (R) | no; `progress` % | delete only (V) | — | yes |
| Kling v3 / O3 (Std/Pro/Turbo/4K) | fal; Kling API | 3–15 s (R) | up to 4K (R) | start/end image, Elements (frontal + refs), multi-prompt multi-shot, voice id (V, fal page) | O3 Std "~94 seconds" for 5 s, O3 Pro "~318 seconds" (V, fal O3 page; see Add.2) | $0.084 / $0.126 audio / $0.154 voice (V, fal); Pro from $0.112; 4K $0.42 (R) | no | fal cancel | — | yes |
| Seedance 2.0 | fal | 4–15 s (R) | 480p/720p/1080p (R) | i2v, refs (R) | not published (H: 40–120 s) | 720p $0.3034/s std, $0.2419 fast; 1080p $0.682 (R, fal) | no | fal cancel | seed (1.0 page shows seed) | yes (R) |
| Wan 2.6 / 2.7 | fal, Alibaba | 5/10/15 s; r2v ≤10 s (R) | 720p/1080p (R) | i2v, reference-to-video w/ character+voice (R) | not published (H: 30–90 s) | $0.10 720p, $0.15 1080p; Flash $0.025–0.075 (R, fal 2026-08-28) | no | fal cancel | yes (open model) | yes (2.5+) |
| Runway Gen-4.5 / Gen-4 Turbo / Aleph 2 | Runway API | 5/10 s (R) | 720p-class (R) | promptImage first/last (R), Aleph V2V (V endpoints) | not published (H: 30–120 s) | 12 / 5 / 28 credits/s @ $0.01 (V) | no | `DELETE /v1/tasks/{id}` (V) | seed (R) | via veo3.1 router only |
| Luma Ray 2 / Flash 2 | Luma API | 5 s / 9 s (V) | 540p–4k (V) | keyframes frame0/frame1 image or generation; extend / reverse / interpolate (V) | not published | not on page | no | `DELETE /generations/{id}` (V) | — | — |
| LTX-2.5 Fast/Pro | LTX API, fal, Replicate, self-host | up to 20 s (>10 s needs 25 fps 1080p) (R) | 720p–4K (R) | t2v, i2v, extend, retake, a2v (R) | not published; open weights allow self-host | $0.09/0.13/0.19/0.30 by res (R) | no (API) | fal cancel | yes (open) | yes |
| CausVid / Self Forcing / MAGI-1 / SkyReels-V2 DF / FramePack | self-host (open) | unbounded (chunked) | 480p–720p typical | text; I2V; prior frames (latent) | TTFF 0.5–1.3 s; 9–17 fps single GPU (V, papers) | GPU cost only | yes (frames/chunks) | process control | yes | no |
| StreamDiffusionV2 | self-host | unbounded V2V | — | live input video + prompt | first frame <0.5 s; 58 fps 14B on 4×H100 (V) | GPU | yes | process | yes | no |
| Decart Lucy 2.5 / Mirage | Decart API, fal realtime | unbounded V2V | 720p–1080p (R) | live input video + prompt | <40 ms/frame, 30 fps (R) | $0.02/s realtime 720p, $0.04/s async (R) | yes | session close | — | no |
| Odyssey-2 | web demo; "API coming soon" (V) | multi-minute (V) | not stated | text prompts during playback (V) | 50 ms/frame, 20 fps (V) | not disclosed | yes | — | — | — |
| Genie 3 | research preview (R) | minutes (R) | 720p 24 fps (R) | text + actions + world events (R) | real-time (R) | n/a | yes | — | — | — |

### 3.7 Time-to-first-playable-frame for a 5–15 s 9:16 reel (INFERRED from the numbers above; all three paths include ~1–3 s for upload of a conditioning image, queue admission and CDN fetch)
(a) **Queued generation** (Veo/Kling/Seedance/Wan/Runway/Luma): nothing is playable until the whole clip exists. Realistic TTFF = queue wait + generation + download ≈ **20 s (Veo Fast at best, H3 Max ~5 s) to 4–6 min (Veo peak, Kling Pro)**. Veo's own published range is 11 s–6 min. There is no partial result; `progress` (Sora) or `queue_position` (fal) is the only signal.
(b) **Chunked / autoregressive** (H3 Max Director; self-hosted CausVid-class): the first chunk is playable when it lands. H3 Max Director's default first chunk is 10 s of video; if H3 Max runs at ≥1.7× real-time (5 s in <3 s), TTFF is plausibly **4–8 s**, then chunks keep arriving faster than playback. Self-hosted 1.3B causal models: **TTFF ≈ 1 s**, sustained ≥ real-time at 480p on one H100. Cost: a session, billed per second whether or not the viewer watches (H3 Director $1.20 minimum).
(c) **Real-time models** (Lucy/Mirage, Odyssey, Genie): TTFF **< 1 s**, but they either need an input video stream (Decart) or are not sold as an API (Odyssey, Genie), and none produces shot-structured, audio-bearing, 9:16 reel content at queued-model quality.

Implication for generate-ahead-of-a-scrolling-viewer: with queued models the system must have the *next* reel finished before the viewer finishes the current one — with a 15 s reel and 60–120 s typical generation, that means **≥4–8 reels in flight per viewer** (or a shared pool), and the prefetch decision must be made before the viewer's choice is known, i.e., the system generates branches speculatively. With H3-Max-class (~3 s per 5 s clip) the ratio drops to ~1 in flight and speculative branching becomes affordable; with a Director session the "next reel" is not a job at all but a `prompt` message, at the price of a per-second session that must be kept warm.

---

## PART 4 — Evaluation and self-review

### 4.1 Benchmarks and learned scorers (read 2026-09-09)
- **VBench (1.0)** — 16 dimensions: subject consistency, background consistency, temporal flickering, motion smoothness, dynamic degree, aesthetic quality, imaging quality, object class, multiple objects, human action, color, spatial relationship, scene, appearance style, temporal style, overall consistency (first six VERIFIED via the VBench-2.0 abs; remainder from memory of the VBench paper, arXiv:2311.17982 — INFERRED). Each dimension is a specialist model (DINO for subject consistency, CLIP for background, RAFT for motion, LAION aesthetic predictor, MUSIQ for imaging quality, etc.).
- **VBench-2.0** — arXiv:2503.21755 (Mar 2025), VERIFIED (abs): five dimensions "Human Fidelity, Controllability, Creativity, Physics, and Commonsense", 18 capabilities; "integrates generalists such as SOTA VLMs and LLMs, and specialists, including anomaly detection methods proposed for video generation"; validated with "extensive human annotations". Open source.
- **VideoScore** — arXiv:2406.15252 (Jun 2024), VERIFIED (abs): VideoFeedback dataset "37.6K synthesized videos from 11 existing video generative models" rated on visual quality, temporal consistency, dynamic degree, text-to-video alignment, factual consistency; model "initialized from Mantis"; "Spearman correlation between VideoScore and humans can reach 77.1 on VideoFeedback-test, beating the prior best metrics by about 50 points"; higher correlation than other metrics on EvalCrafter/GenAI-Bench/VBench. INFERRED: a single 8B-class VLM forward pass per clip; the cheapest learned "overall quality" gate available.
- **EvalCrafter** — arXiv:2310.11440 (Oct 2023), VERIFIED (abs): 700 prompts "based on an analysis of real-world user data"; 17 objective metrics in visual quality / content quality / motion quality / text-video alignment (VQA_A, VQA_T, IS, CLIP-Score, BLIP-BLEU, SD-Score, detection/count/color scores, celebrity ID, OCR, action score, motion AC-score, flow score, warping error, face consistency, CLIP-temp); "fit a series of coefficients to align the objective metrics to the users' opinions". AniMaker's AniEval (1.34b) is essentially this stack plus adjacent-clip context.
- **T2V-CompBench** — arXiv:2407.14505 (Jul 2024), VERIFIED (abs): 1400 prompts across "consistent attribute binding, dynamic attribute binding, spatial relationships, motion binding, action binding, object interactions, and generative numeracy"; MLLM-, detection- and tracking-based metrics; "compositional text-to-video generation is highly challenging for current models". Open source.
- **FETV** — arXiv:2311.01813 (NeurIPS 2023 D&B), VERIFIED (abs): categories over "the major content, the attributes to control and the prompt complexity", temporal-aware; "existing automatic metrics (e.g., CLIPScore and FVD) correlate poorly with human evaluation"; proposes FVD-UMT and UMTScore. https://github.com/llyx97/FETV.

### 4.2 Video-LLMs as judges — capabilities and costs
- **Gemini** (ai.google.dev/gemini-api/docs/video-understanding, VERIFIED): default "1 frame per second (1 FPS)"; "Approximately 100 tokens per second of video at default (low) media resolution", "Approximately 300 tokens per second of video at high media resolution"; clipping via `start_offset` / `end_offset`, custom `fps`; inline data "< 100MB", File API up to 20 GB; timestamps "MM:SS"; an "agentic video understanding" mode on Gemini 3.5–3.8 Flash that "dynamically navigates the video timeline, loading only the content it needs" ("up to 88% fewer tokens"). Pricing (pricing page, 2026-09-08): Gemini 2.5 Flash "$0.30" per 1M input tokens (text/image/video); Gemini 3 "$0.75 through December 31, 2026", "$1.50 starting January 1, 2027".
  - INFERRED cost of one judge call on a 10 s reel at 1 fps low-res: ~1,000 video tokens + prompt ≈ well under $0.001 on Flash; at 5 fps (Artifact-Bench's setting) ~5,000 tokens. Latency is dominated by upload + model time, ~2–8 s (estimate).
- **GPT-4o / GPT-5 family**: frames must be sampled and sent as images (no native video input on the Chat/Responses API at the time of writing — INFERRED, not re-verified today).
- **Qwen2.5-VL / Qwen3-VL, InternVL3.5**: open video-LLMs with native frame sampling; tested in Artifact-Bench (below). Self-hostable judge.
- **Twelve Labs** (docs.twelvelabs.io, VERIFIED at overview level): Marengo = embeddings/search ("people, brand logos, spoken phrases, actions, and objects"), Pegasus = "Analyze videos and generate text based on their content". Requires indexing first (INFERRED from product design; the page read did not state indexing time). Not a good fit for a per-clip sub-second gate.
- **MiniMax multimodal**: not read today.

### 4.3 Known failure modes of MLLM judges (read 2026-09-09)
- **Artifact-Bench** — arXiv:2605.18984 (May 2026), VERIFIED (HTML): 3-level taxonomy (Surface Artifacts / Structural Defects / Temporal-Semantic Violations; 30 fine types incl. identity, motion, color & exposure); 1,350 videos, 1,100 annotated samples; 19 models incl. Gemini 3.1 Pro, Gemini 3 Flash, Qwen3-VL 8B/30B/32B, InternVL3.5, Molmo2, MiMo-VL, Keye-VL, and specialists Skyra / BusterX++ / VideoVeritas. Findings: "Almost all models achieve less than 10% average accuracy" at fine-grained artifact identification; best overall (Gemini 3.1 Pro) 47.5% vs humans 87.7%; "Fine-grained and temporal-spatial perception remain critical bottlenecks"; "Scaling model size or enabling explicit reasoning does not necessarily improve artifact detection capability"; sampling 5 fps.
  - INFERRED: a general MLLM asked "are there artifacts?" is near-chance on small/local defects (extra fingers, garbled text, flicker). It is usable for *semantic* checks (is the right character present, is the action performed, is the framing right) and unusable as the sole gate for *pixel* defects, which need specialists (OCR, face ID, flow).
- **MM-JudgeBias** — arXiv:2604.18164 (Apr 2026), VERIFIED (abs): 1,800+ samples from 29 benchmarks, 26 MLLMs; judges "fail to reliably integrate key visual or textual cues, yielding unreliable evaluations when evidence is missing or mismatched", show "instability under semantically irrelevant perturbations", "systematic modality neglect and asymmetric evaluation tendencies"; metrics Bias-Deviation and Bias-Conformity.
- **"MLLM-as-a-Judge Exhibits Model Preference Bias"** — arXiv:2604.11589 (Apr 2026), reported: self-preference and within-family mutual preference "potentially driven by reused connectors and overlapping instruction-tuning resources".
- Classic LLM-judge biases carry over (position, verbosity/polish, leniency) — "From Generation to Judgment" survey arXiv:2411.16594 (reported).
- Practical failure modes to design around (INFERRED, consistent with the above and with StoryAgent's "AQA methods remain unreliable"): (1) **prompt leakage** — if the judge sees the generation prompt it grades prompt-plausibility, not the video; give it the *brief/spec* and the video, not the model prompt; (2) **rewarding polish** — a beautiful clip that ignores the brief scores high; anchor with per-shot yes/no questions; (3) **missing brief errors** — wrong character, missing prop, wrong action are missed unless asked explicitly; (4) **temporal blindness** — 1 fps sampling cannot see a 6-frame glitch; (5) **self-preference** — do not judge Gemini-generated (Veo) output only with Gemini if you can help it, or at least calibrate.

### 4.4 Deterministic checks (cheap, fast, always-on)
- Container/stream sanity: `ffprobe -show_streams -show_format` (duration, fps, resolution, audio present, codec). Sub-second.
- ffmpeg filters (ffmpeg filter docs; standard, not re-fetched today): `blackdetect` (black frames), `freezedetect` (frozen frames; `noise`, `duration` thresholds), `silencedetect` (audio gaps), `signalstats` (luma range/flicker proxies), `scdet`/`select='gt(scene,0.4)'` (scene cuts). Real-time or faster on CPU.
- Scene-cut detection: PySceneDetect (VERIFIED docs): ContentDetector ("weighted average of HSV changes"), AdaptiveDetector ("rolling average of HSL changes"), ThresholdDetector (fades, "average pixel intensity changes in RGB"), HistogramDetector, HashDetector; `detect()` returns "a list of FrameTimecode pairs". Use: assert *no* cut inside a single-shot clip; find the join for repairs.
- OCR for text artifacts: run OCR (PaddleOCR/Tesseract) on sampled frames; any high-confidence gibberish text in a shot that should have none is a fail. EvalCrafter includes an OCR score.
- Identity / consistency metrics: CLIP frame-to-frame cosine (cheap, coarse), DINO subject consistency (VBench), ArcFace/insightface face embedding distance between the character reference and detected faces (DreamFactory CSFD, EvalCrafter face consistency, AniEval Face Consistency), DreamSim between adjacent clips (AniEval), RAFT optical-flow warping error and flow magnitude for smoothness/dynamic degree (EvalCrafter, AniEval, VBench).
- Audio: ASR (Whisper) to detect unwanted speech or lyrics; compare to the intended caption/dialogue (word error rate) for caption alignment; loudness (EBU R128 via `loudnorm`), clipping.
- INFERRED wall-clock for the full deterministic stack on a 10 s 720p clip on one CPU core + a small GPU: ffprobe+filters ≈ 1–2 s; scene detect ≈ 1 s; OCR on 5 frames ≈ 1–2 s; face/DINO/CLIP on 10 frames ≈ 1–2 s; ASR ≈ 1–3 s. Total ≈ 5–10 s serial, ≈ 2–3 s parallel.

### 4.5 What a practical "did this shot come out right?" gate looks like (INFERRED synthesis)
Layered, cheapest first, each layer able to fail fast:
1. **Structural** (≤1 s): ffprobe duration within ±0.25 s of requested, fps, resolution, audio track present iff requested, no black/frozen segment > 0.3 s, no internal scene cut (for single-shot clips).
2. **Continuity** (≤2 s): first-frame vs. handed-over frame similarity above threshold (CLIP/DINO); face-ID distance to the cast reference below threshold when a face is visible; adjacent-clip DreamSim within band; flow magnitude within the shot's expected dynamic band (not frozen, not chaotic).
3. **Brief adherence** (2–8 s): one MLLM call with the shot *spec* (not the model prompt) and 8–16 sampled frames, asking closed questions: character present? action performed? setting correct? camera move as specified? on-screen text? — returning JSON booleans + a short defect list. Sample at ≥4 fps on the shortest edge if artifact detection matters, accepting that it is near-chance for small defects.
4. **Global** (only at assembly): cross-shot identity matrix (pairwise face/DINO), style consistency (CLIP style embedding variance), pacing (shot durations vs. plan), audio continuity across joins.
Cost: layers 1–2 are ~free; layer 3 is ~$0.001–0.01 and 2–8 s; the whole gate is small compared with a $0.50–$3.00, 30–180 s clip, so gating every clip is rational; **the expensive thing is the regeneration the gate triggers**, which is why best-of-2 (ViMax) beats retry-until-pass.

---

## PART 5 — Provider API shapes (read 2026-09-09 unless marked)

### 5.1 fal.ai queue API (fal.ai/docs/model-endpoints/queue, VERIFIED)
- Submit: `POST https://queue.fal.run/{model_id}` → `{request_id, response_url, status_url, cancel_url, queue_position}`.
- Status: `GET .../requests/{request_id}/status` → `IN_QUEUE` ("Request is received and stored. Waiting for an available runner.") | `IN_PROGRESS` ("fal's dispatcher has routed the request to a runner.") | `COMPLETED` ("Result is stored and available for retrieval, or sent to your webhook."), with `queue_position` and optional `logs`. **Status stream**: `GET .../status/stream` returns SSE — a push channel for progress without polling.
- Result: `GET .../requests/{request_id}`. Cancel: `PUT .../cancel` — "If IN_QUEUE: removed immediately, never processed. If IN_PROGRESS: cancellation signal sent; request may still complete depending on app implementation"; responses 202 / 400 (already completed) / 404.
- Webhooks: `?fal_webhook=https://...` (or `webhook_url`); payload `{request_id, status: "OK"|"ERROR", payload}`; "fal may retry failed deliveries; use request_id for idempotency".
- Options: `priority` "low" | "normal" (per-endpoint queue); `start_timeout` (server-side deadline), `client_timeout`. Sync alternative `fal.run/{model}`. Result URLs "publicly accessible and subject to your media expiration settings".
- Realtime: `fal.realtime.connect(model, {onResult, onError})` over WebSocket with "binary msgpack protocol" (reported, docs.fal.ai/serverless/development/realtime); H3 Max Director uses `fal.realtime.open(...)` with `receive: ["video","audio"]` and `onMedia` (VERIFIED on the Director API page) — a WebRTC media session rather than msgpack results.
- No idempotency key on submit (INFERRED from the docs read; dedupe client-side by your own job key).

### 5.2 Replicate (replicate.com/docs/reference/http and predictions lifecycle, VERIFIED)
- Create: `POST /v1/predictions` with `version`, `input` (files as URLs >256 KB or data URLs), `webhook`, `webhook_events_filter` ∈ {`start`,`output`,`logs`,`completed`}; or `POST /v1/models/{owner}/{name}/predictions` for official models. `Prefer: wait=n` (1–60 s) holds the request open; default returns `starting`.
- Response: `id`, `status` ∈ `starting | processing | succeeded | failed | canceled` (+ `aborted` when a deadline passes before start), `urls.get`, `urls.cancel`, `urls.stream` (when the model streams).
- Cancel: `POST /v1/predictions/{id}/cancel`; "canceled predictions are billed for actual compute time used before cancellation"; aborted = no charge. "Predictions time out after running for 30 minutes."
- Retention: "All input parameters, output values, and logs are automatically removed after an hour, by default"; outputs served from `replicate.delivery`. Rate limits: 600 creates/min, 3000 other/min. No idempotency key documented.

### 5.3 MiniMax direct (platform.minimax.io, VERIFIED) — see 3.5b
- `POST /v2/video_generation` → `task_id`; `GET /v2/query/video_generation/{task_id}` → `queued | running | succeeded | failed`, `content.url` (time-limited), `usage`; `callback_url` supported; 7-day query window; no cancel; no seed. HTTP 402 insufficient balance, 422 sensitive content, 429 rate limit.

### 5.4 Runway (docs.dev.runwayml.com, VERIFIED endpoints/lifecycle)
- POST per task type → `id`; `GET /v1/tasks/{id}` → `PENDING | THROTTLED | RUNNING | SUCCEEDED | FAILED | CANCELLED`; `DELETE /v1/tasks/{id}` cancels. Note `THROTTLED` — a provider-side backpressure state the adapter must treat as "queued, not started". Credits $0.01; per-model per-second prices in 3.5. Output URL expiry not on the pages read (Runway's docs historically say output URLs are ephemeral — hearsay).

### 5.5 Luma (docs.lumalabs.ai, VERIFIED) — see 2.6
- `POST /generations` → `{id, state}`; `queued → dreaming → completed | failed`; `callback_url`; result `assets.video`; `DELETE /generations/{id}`; generation ids are first-class conditioning inputs (`keyframes.frame0/1 = {type: "generation", id}`), which is the cleanest "extend/interpolate by reference to a prior job" design among the vendors.

### 5.6 Google Veo via Gemini API (ai.google.dev, VERIFIED) — see 2.6c
- `generate_videos` returns a long-running operation; poll `operations.get` (10 s recommended) until `done`; outputs stored 2 days (timer resets on extension use); latency 11 s–6 min; no cancel documented on the page read; extension by passing the prior `video`. Vertex AI exposes the same via `predictLongRunning` + `fetchPredictOperation` (from memory — INFERRED).

### 5.7 OpenAI Sora (developers.openai.com, VERIFIED) — see 3.5b
- `POST /v1/videos` → `{id, status: queued|in_progress|completed|failed, progress}`; `GET /v1/videos/{id}`; `GET .../content?variant=`; `POST /v1/videos/extensions`, `/edits`, `/characters`; webhooks `video.completed` / `video.failed`; MP4 URLs expire within one hour. **Removed on 2026-09-24.**

### 5.8 Kling (official page unreadable — JS shell; fields from the useapi.net mirror, treat as hearsay)
- `model_name` "kling-v3-0" | "kling-v1-6"; images `image_0..image_3` (v1.6 up to 4) or `element_1..3` saved element ids (v3.0, max 3); `prompt` ≤2500 chars; `negative_prompt`; `duration` v3.0 "3 to 15 seconds (default 5)", v1.6 5 | 10; `mode` std | pro | 4k; `enable_audio`; statuses "submitted, failed, processing, succeed"; result in `works[]`. Kling's own API returns `task_id` + `task_status` and supports `callback_url` and `external_task_id` (from memory of the official docs — INFERRED). Saved **element ids** are a provider-side character registry: the harness can create an element once and reuse the id.

### 5.9 Normalizing a provider port (INFERRED design notes, not a design)
| concern | fal | Replicate | MiniMax | Runway | Luma | Veo | Sora | Kling |
|---|---|---|---|---|---|---|---|---|
| submit → handle | `request_id` | `id` | `task_id` | `id` | `id` | operation name | `id` | `task_id` |
| states | IN_QUEUE / IN_PROGRESS / COMPLETED (+ error in payload) | starting / processing / succeeded / failed / canceled / aborted | queued / running / succeeded / failed | PENDING / THROTTLED / RUNNING / SUCCEEDED / FAILED / CANCELLED | queued / dreaming / completed / failed | done: false/true (+ error) | queued / in_progress / completed / failed | submitted / processing / succeed / failed |
| push | webhook + SSE status stream | webhook (start/output/logs/completed) | callback_url | — | callback_url | — | webhook events | callback_url |
| cancel | yes (queue-guaranteed) | yes (billed to date) | no | yes | delete only | not documented | delete only | not documented |
| progress signal | queue_position, logs | logs | — | — | — | — | `progress` % | — |
| output | URL (media expiry setting) | URL (~1 h) | URL (time-limited) | URL | URL | server-held 2 days | URL (1 h) | URL |
| prior-job as input | via URL | via URL | via URL | via URL | **generation id** | **video handle** | **video id / character id** | **element id** |
| idempotency | none (use request_id on webhook) | none | none | none | none | none | none | external_task_id (H) |
- Canonical states for an adapter: `queued` (incl. THROTTLED, submitted, starting), `running`, `succeeded`, `failed{retryable?}`, `cancelled`. Every provider's URL is ephemeral (1 h to "time-limited"), so the harness must copy outputs to its own store immediately on `succeeded`; that copy is also the only durable branch point for later extension on providers without server-side handles.
- "Streaming partial result": only fal's SSE status stream (progress, not pixels), Sora's `progress` %, and the WebRTC session models (H3 Max Director, Decart) deliver anything before completion. No queued video model returns partial frames.

---

## PART 6 — Open-source AI video editing / agent repos (2025–2026)

Repos marked **cloned** were shallow-cloned on 2026-09-09 into scratch and read (README + the files named); the rest are from GitHub search summaries only.

### 6.1 HKUDS/ViMax — https://github.com/HKUDS/ViMax (MIT; v1.2.0 2026-07-20) — **cloned**
- Representation (VERIFIED, `interfaces/*.py`, pydantic): `ShotBriefDescription{idx, is_last, cam_idx, visual_desc (characters as <Alice> tokens, dialogue inline), audio_desc}`; `Frame{shot_idx, frame_type: first|last, cam_idx, vis_char_idxs}`; `CharacterInScene{identifier_in_scene, is_visible, static_features, dynamic_features}` / `CharacterInEvent{active_scenes: {scene_idx: identifier}}` — i.e., identity has a *static* part (face/body) and a *dynamic* part (clothes) tracked per scene; `Camera{idx, active_shot_idxs, parent_cam_idx, parent_shot_idx, is_parent_fully_covers_child, missing_info, reason}` — **the dependency graph from the paper is a camera tree**: shots are grouped by camera setup, a child camera's first frame is generated *from the parent camera's first frame* (with `missing_info` naming what to replace), and `_collect_priority_shot_idxs` schedules "Shot indices that other cameras depend on" first.
- Loop (VERIFIED, `pipelines/script2video_pipeline.py`): per camera, generate first frame of the first shot (reference selection via `ReferenceImageSelector` → image gen; if a parent exists, wait on `frame_events[parent]["first_frame"]` and prompt "The composition and background are correct but some elements may be wrong... replace the characters in the image with the provided character portraits. Don't change the background."), then first/last frames for the remaining shots; priority tasks `asyncio.gather` before normal ones; `generate_video_for_single_shot` waits on the frame events and calls the video generator with `[first_frame, last_frame?]` as `reference_image_paths`. Every stage writes its JSON/PNG to `working_dir/shots/{idx}/` and **skips if the file exists** (resume by filesystem).
- Judge (VERIFIED, `agents/best_image_selector.py`): system prompt asks for Character Consistency (gender, ethnicity, age, facial features, body shape, outlook, hairstyle), Spatial Consistency (left/right, layout, perspective vs. the reference) and Description Accuracy, with explicit anti-leak guidance ("the text description describes the target image we want, which is not an editing instruction") and "Prioritize images without white borders"; output `BestImageResponse{best_image_index, reason}`; tenacity retry ×3. Note: this judge selects **images**, not videos.
- Provider port (VERIFIED, `tools/protocols.py`): `ImageGenerator.generate_single_image(prompt, reference_image_paths, **kwargs) -> ImageOutput` and `VideoGenerator.generate_single_video(prompt, reference_image_paths, **kwargs) -> VideoOutput` — duck-typed; backends for Google Veo, Yunwu/Doubao Seedance, Omni, OpenRouter; `utils/rate_limiter.py`, `utils/retry.py`, `utils/robust_json_parser.py` (trailing-comma-tolerant pydantic parser).
- Also ships an `agent_runtime/` (loop, tool_executor, context_compactor, session_index) — a coding-agent-style loop over the pipeline, plus a TUI and Web UI with "render checkpoints".
- Reusable: the interface dataclasses, the camera-tree scheduling, the selector prompt. Weak: no video-level judge in the code path read; no latency awareness; sequential per camera.

### 6.2 calesthio/OpenMontage — https://github.com/calesthio/OpenMontage (AGPLv3) — **cloned**
- Representation (VERIFIED): JSON-schema artifacts under `schemas/artifacts/` — `brief`, `research_brief`, `script`, `scene_plan`, `character_design`, `character_qa_report`, `pose_library`, `rig_plan`, `action_timeline`, `asset_manifest`, `edit_decisions`, `render_report`, `review`, `final_review`, `decision_log`, `cost_log`, `publish_log`, `proposal_packet`, `source_media_review`, `video_analysis_brief`; `schemas/checkpoints/checkpoint.schema.json` = "Full resumable snapshot after each pipeline stage" with `status ∈ completed|failed|awaiting_human|in_progress`, `checkpoint_policy ∈ guided|manual_all|auto_noncreative`, `human_approval_required/approved`, `artifacts{}`, `review{}`, `cost_snapshot{total_spent_usd, total_reserved_usd, budget_remaining_usd}`.
- Loop (VERIFIED, `AGENT_GUIDE.md`): "Rule Zero — All Production Goes Through a Pipeline"; 13 pipeline manifests (`animated-explainer, animation, avatar-spokesperson, character-animation, cinematic, clip-factory, documentary-montage, hybrid, localization-dub, podcast-repurpose, screen-demo, talking-head, framework-smoke`); per stage the agent reads a "stage director skill" markdown, then "Layer 3" provider-specific skills before calling a tool; "Python = tools + persistence. No orchestration logic, creative decisions, review logic, or checkpoint policy in Python code." Cost is a first-class artifact (README examples: 60 s Pixar-style short from 6 Kling v3 clips "Total cost: $1.33"). "Backlot" living storyboard derives UI from project files.
- Reusable: the artifact schema set and the checkpoint/cost-snapshot shape; the "reference video → grounded plan" entry point. Weak for a feed: human-in-the-loop by design, stage-serial, nothing real-time.

### 6.3 KyaniteLabs/kinocut (formerly mcp-video) — https://github.com/KyaniteLabs/kinocut (Apache-2.0; 1.15.1, 2026-08-31) — **cloned**
- VERIFIED: MCP server + Python client + `kino` CLI; "201 MCP / 172 CLI" tools on tip; typed FFmpeg operations with preflight validation and **Video Receipts** (per-step input/output sha256, determinism caveat, resume via `resume_receipt`); `video_workflow_plan` (dry-run op graph, zero media rendered) → `video_workflow_render`; `video_review_run` ("offline metric floor under a review policy"), `video_review_decide` (human accept/reject/revise), `video_release_checkpoint` ("Hard quality gate plus thumbnail/storyboard artifacts before publishing"); `docs/AI_VIDEO_REVIEW_AND_SALVAGE.md` describes a governed flow: ingest exact bytes → `video_preflight` + `video_inspect_temporal` → acceptance contract → human decision → `video_verdict` (fails closed without human evidence) → protected elements → one bounded derivative (`video_body_swap`, `video_salvage`) → re-review; "Failure means stop".
- Reusable: the receipt/plan-then-render split and the deterministic-checks vocabulary (preflight, temporal inspect, release checkpoint). Weak for a feed: deliberately slow and human-gated.

### 6.4 artokun/comfyui-mcp — https://github.com/artokun/comfyui-mcp — **cloned**
- VERIFIED: "38 MCP tools | 42 AI skills | 56 installer packs"; skills include `minimax-h3-video`, `ltxv2-video`, `ltx-director`, `wan-flf-video`, `wan-t2v-video`, `video-extend`, `video-upscale`, `train-character-lora`, `director`, `prompt-engineering`; the agent "authors and edits the graph node by node" and a built-in "LLM Arena" scores models on ComfyUI tasks. Reusable: per-model prompting/parameter skills; `video-extend` and `wan-flf-video` recipes. Weak: local GPU assumption.

### 6.5 poseljacob/agentic-video-editor — https://github.com/poseljacob/agentic-video-editor — **cloned**
- VERIFIED: footage → `[Preprocess]` (scene detection, transcription, shot index) → `[Director]` writes an `EditPlan{entries[{shot_id, start_trim, end_trim, position, text_overlay, transition}], music_path, total_duration}` → `[Trim Refiner]` → `[Editor]` FFmpeg → `[Reviewer]` (Gemini 3.1 Pro, native video) returns `ReviewScore{adherence, pacing, visual_quality, watchability, overall, feedback}`; pipeline YAML `retry_if: {metric: overall, threshold: 0.65, max_retries: 2, feedback_target: director}`; reviewer prompt requires "specific actionable suggestions that reference beats, clip numbers, or timestamps" when overall < 0.7 and forbids vague feedback; `overall` is "NOT a plain mean".
- Reusable: the smallest clean example of a **score-gated retry loop with structured feedback routed to a named upstream agent**. Editing-only (no generation).

### 6.6 JianhuiWei7/VideoWeaver — https://github.com/JianhuiWei7/VideoWeaver (CC-BY-4.0) — **cloned**
- VERIFIED: 31 foundation skills (`video-gen` = Seedance 2.0 with prompt-rewrite rules incl. "Shot cut", "向后续写" continuation, "接" track-fill, multi-image/audio/video reference phrasing; `merge-video`, `video-shot-split`, `extract-video-frame`, `grid-generate`, `vision-understanding`, `audio-understanding`, `automatic-speech-recognition`, `output-eval`, `process-eval`, `skill-creator`, `skill-optimizer`, `pair-wise-skill-merge`, `task-tracker`...); harness adapters for Claude Code / Codex / OpenClaw; `output-eval/SKILL.md` prescribes a cache (`meta.json`, `audio.mp3`, `transcript.srt`, `shots.json`, `grid_overview.jpg` at 2 s intervals 6 columns, `shot_grid.jpg`, `bg_grid.jpg`, `overview.json` story card) then one model call per rubric atom O2–O8 (requirement fulfilment, reference fidelity, visual consistency, audio consistency, physical anomalies, plot coherence, AV sync), 3-level scores {0, 0.5, 1}, "deterministic numbers go through ffprobe, not the LLM", "feedback only negative", and **coarse-to-fine sampling** ("if an atom finds something suspicious in an interval, re-sample that interval at 0.5 s and confirm").
- Reusable: the eval cache + grid-then-zoom sampling pattern is the most concrete cheap-judge recipe found in this pass; the Seedance prompt grammar documents what a modern model expects for continuation/multi-shot.

### 6.7 FireRedTeam/FireRed-OpenStoryline — https://github.com/FireRedTeam/FireRed-OpenStoryline (Apache-2.0; open-sourced 2026-02-10) — **cloned**
- VERIFIED: an editing agent over *found* footage: prompts/tasks for `understand_clips`, `filter_clips` (rule: keep >80% of clips, remove near-duplicates by `aes_score`/duration), `group_clips`, `generate_script`, `generate_voiceover`, `select_bgm`, `generate_title`, `speech_rough_cut`, and `generate_ai_transition` (2026-04-02): given last frame of clip A and first frame of clip B, write an FLF2V prompt beginning "Smooth continuous single shot, seamlessly morphing from the start frame to the end frame...", lock the camera ("Extremely steady forward zoom"), **mandate a masking medium** ("blinded by a massive warm lens flare", "camera passes through a thick motion blur", "explodes into glowing particles") because "It is strictly forbidden to let two entities with drastically different physical forms morph directly into each other", and end with an anti-hallucination suffix. README warns AI transitions are costly and "somewhat unpredictable". Editing workflows are saved as reusable "Style Skills".
- Reusable: the transition-prompt recipe is a production-tested answer to "how do I join two shots with a generated bridge".

### 6.8 Others (search-summary level, not cloned)
- Areeba-Riazz/prompt-to-video — LangGraph state machine with explicit state types and branching over LLM story → TTS → image → video composition; React dashboard.
- HL-hanlin/VideoDirectorGPT — official code for 1.10.
- AEmotionStudio/ComfyUI-FFMPEGA — natural language → FFmpeg command node inside ComfyUI.
- SlavaSexton/ComfyUI-Agent-Kit — one skill for Claude Code/Codex/Gemini CLI/Qwen Code with "75 model prompt recipes, 581 templates", standalone Seedance/Krea/MiniMax H3 skills, multi-shot video.
- MCKRUZ/ComfyUI-Expert — session-scoped Claude Code agent for ComfyUI video production (LoRA training, voice cloning, FFmpeg/Remotion assembly).
- heshengtao/comfyui_LLM_party — LLM agent framework as ComfyUI nodes.
- stephengpope/remotion-media-mcp — MCP that generates images/video/music/SFX/speech/subtitles for Remotion projects; mcp-use/remotion-mcp-app — model writes React/Remotion, server compiles, live player in chat; wilwaldon/Claude-Code-Video-Toolkit — skills + MCP for Remotion/Manim/FFmpeg; Remotion's own MCP is marked deprecated on remotion.dev.
- mazsola2k/ai-video-editor — vision-LLM classification of long footage into compressed timelines.
- Dojo Coding "Claude Code Video Production Studio" plugin — Remotion + voiceovers + captions + "AI review loop", 5 MCP servers; and an unnamed "open-source, local-first conversational AI video editor with a professional multi-track timeline, Agent Skills, MCP integration, and Remotion rendering" (name not captured by the search summary).
- INFERRED: the ecosystem has converged on **coding-agent harness + skills + MCP tool servers** (Claude Code / Codex / OpenClaw as the runtime), with Remotion or FFmpeg as the deterministic assembly engine and ComfyUI or hosted APIs as the generator. None of these is latency-aware; all are "make a video" batch tools.

### 6.9 Addendum from the manifest/loop reads (VERIFIED, 2026-09-09)
- OpenMontage `pipeline_defs/clip-factory.yaml`: `orchestration: {mode: executive-producer, budget_default_usd: 1.00, max_revisions_per_stage: 3, max_send_backs: 3, max_wall_time_minutes: 12}`; each stage declares `skill`, `required_artifacts_in` / `optional_artifacts_in`, `produces`, `required_tools` / `optional_tools`, `checkpoint_required`, `human_approval_default`, `review_focus[]` (natural-language bullets for the reviewer) and `success_criteria[]` (e.g., "Schema-valid brief artifact"). This is the most explicit **stage contract** format found: inputs, outputs, tools, budget, revision caps and wall-clock cap in one YAML.
- ViMax `construct_camera_tree` is itself an LLM call (`camera_image_generator.construct_camera_tree(cameras, shot_descs)`) that decides parent/child cameras and `missing_info`; the result is cached to `camera_tree.json`. ViMax `agent_runtime/loop.py`: `MAX_TOOL_PASSES = 50`, token-pressure context compaction with a synthetic summary message, prompt-trace events — a Claude-Code-shaped loop wrapped around the pipeline.

---

## CLOSING SECTIONS

### A. Comparison tables

#### A.1 Agentic systems (Part 1)
| System (year) | Roles | Keyframe → clip mechanism | Identity mechanism | Critique loop | Feedback → regen? | Open code | Latency reported |
|---|---|---|---|---|---|---|---|
| Mora (2024) | 5 chained agents | T2I → I2V (SVD); connect via keyframes | modulation embeddings | data-curation only | no | yes | no |
| VideoDirectorGPT (2023) | planner + Layout2Vid | layout-conditioned T2V | consistency groupings (shared embeddings) | none | no | yes | no |
| Vlogger (2024) | Director/Script/Actor/ShowMaker/Voicer | T2V + prediction (extension) | actor reference image | none | no | yes | no |
| VideoStudio (2024) | LLM script + Img + Vid | reference-image-conditioned T2V | entity reference images | none | no | yes | no |
| Anim-Director (2024) | GPT-4 director | Midjourney → Pika I2V | Image+Text→Image, SAM region replace | best-of-4 img, best-of-10 clip; iterative consistency check | yes (re-feed) | orchestration only | no |
| Kubrick (2024) | Director/Programmer/Reviewer | Blender script render | scene is code | Pass/Reject ×≤15 | yes | no | no |
| DreamFactory (2024) | 6 film roles | keyframe iteration → Runway/SVD | text context C_{t-1} + base description | per-frame monitor | yes (text) | not found | no |
| StoryAgent (2024) | 5 agents | StoryDiffusion → CIV (DynamiCrafter+LoRA-BE) | per-subject LoRA | optional observer | weak | not released | no |
| DreamRunner (2024) | LLM planner + SR3AI | region-attention T2V | test-time adaptation | none | no | website | no |
| MovieAgent (2025) | Director/Scene/Shot agents | keyframes (IP-Adapter/ROICtrl/IC-LoRA) → CogVideoX | character bank {portraits, audio} | none | no | yes | no |
| FilmAgent (2025) | Director/Screenwriter/Actors/Cinematographers | Unity render | 3D assets | Critique-Correct-Verify ×3; Debate-Judge | yes (text) | yes | no |
| VGoT (2024–25) | single pipeline | latent-level shot transitions | IPP tokens | self-validation of script | no | yes | no |
| AniMaker (2025) | Director/Photography/Reviewer/Post | FLUX/Hunyuan3D → Wan 2.1 | 3D character renders | MCTS-Gen + AniEval (14 metrics) | selection | yes | no |
| MAViS (2025) | 6 stages × reviewers | FLUX/SD3.5 → Veo2/Gen-3/4/Luma/Hunyuan/Wan | per-character LoRA (MUDI) | Explore/Examine/Enhance per stage | yes (text + candidates) | partly | no |
| "Script is all you need" (2026) | Scripter/Director/Critic | last-frame handover across 7 commercial models | appearance text + anchor frame | Gemini 2.5 Pro critic | no (post-hoc) | yes | no |
| Co-Director (2026) | hierarchical + bandit | diffusion clips | local self-refinement | multimodal self-refinement | yes | ? | no |
| Event graphs / GEST (2026) | planner + 30 validated tools | GTA engine execution | world state | validity by construction | replan on tool error | suppl. | no |
| One Sentence One Drama (2026) | debate story + reviewers | 3D-grounded first frames | shared spatial reference | multi-stage reviewer loops | yes | ? | no |
| ViMax (2026) | screenwriting/shot/image/video/QC | first(+last)-frame I2V (Wan2.2/Veo 3.1/Seedance) | camera tree + character portraits | VLM best-of-k (k=2) on images | selection | yes (MIT) | no |
| VideoWeaver (2026) | coding-agent harness + skills | Seedance 2.0 skills | prompt grammar refs | agent-as-judge on trace + video | skill evolution | yes | no |
| CineForge (2026) | Produce + Evolve | unnamed | typed ledgers | pipeline/local/global review; bounded repair | policy patches | no | no |

#### A.2 Continuity techniques (Part 2)
| Technique | Preserves | Fails at | Extra cost | Parallelizable | Hosted today |
|---|---|---|---|---|---|
| First frame (I2V) | identity/geometry at t=0, style | motion restart, drift after ~3–5 s | none | yes | all |
| First+last (FLF2V) | both endpoints | mid-path invention, prompt adherence | none | **yes** (keyframes first) | H3, Wan, Kling, Luma, Veo, VACE |
| Reference images (elements) | identity across non-adjacent shots | leakage, >2–3 subjects, faces at distance; forces 8 s on Veo | ~0–1 tier | yes | H3 (9), Kling (3–4), Veo (3), Runway image (3), Wan r2v |
| Reference video | motion/camera | identity coupling; needs source | 1 clip | yes | H3, Kling, Runway Act-Two |
| Last-frame extension | join frame | motion, drift | 1 clip | no | all ("extend") |
| Latent/multi-frame extension | motion + short-range identity | drift after tens of s | 1 clip + self-host | no | VACE / open AR models only |
| Session continuation (Director) | everything within `memory` | no cuts, per-second billing | session | no | H3 Max Director |
| Per-subject LoRA | identity strongly | minutes to train, hosting | training | n/a | self-host |
| Masked inpaint (VACE) | everything outside mask exactly | needs self-host | 1 clip | yes | self-host |
| Aleph-class V2V edit | approximate everything | exactness | 1 clip (28 cr/s) | yes | Runway, Kling, LTX retake |
| Scene bible / prompt memory | style, coarse identity | faces | none | yes | all |

#### A.3 Real-time / streaming models — see 3.6.

#### A.4 Evaluators (Part 4)
| Evaluator | Type | Signal | Cost/time per 10 s clip | Human corr. | Blind spots |
|---|---|---|---|---|---|
| ffprobe / blackdetect / freezedetect / silencedetect | deterministic | structural | <1 s CPU | n/a | semantics |
| PySceneDetect | deterministic | cuts/fades | ~1 s | n/a | slow dissolves |
| CLIP/DINO frame similarity | embedding | coarse consistency | ~1 s GPU | weak | identity detail |
| ArcFace/insightface | embedding | face identity | ~1 s | good for faces | non-face subjects |
| RAFT flow / warping error | optical flow | smoothness, dynamics | ~1–2 s | moderate | semantics |
| OCR | detector | text artifacts | ~1 s | n/a | stylized text |
| ASR (Whisper) | speech | unwanted speech, caption WER | 1–3 s | n/a | music lyrics |
| VideoScore (Mantis 8B) | learned VLM | 5 aspects | ~2 s GPU | Spearman 77.1 | narrow to its aspects |
| VBench 1.0 stack | specialists | 16 dims | seconds–minutes | validated | brief adherence |
| VBench-2.0 | VLM+LLM+specialists | physics/commonsense/fidelity | minutes | validated | too slow for a gate |
| AniEval (AniMaker) | 14 specialists w/ adjacent-clip context | story/action/animation | seconds | not reported | no semantics |
| Gemini Flash judge | MLLM | brief adherence, semantics | ~$0.001, 2–8 s | good for semantics | small artifacts (<10% acc.), self-preference, missing evidence |
| Gemini 3.1 Pro judge | MLLM | as above, stronger | ~$0.01, 5–15 s | 47.5% on Artifact-Bench | same |
| Agent-as-judge (VideoWeaver) | MLLM + tools | trace + evidence | tens of s | reported aligned | latency |

#### A.5 Provider APIs — see 5.9.

### B. What transfers to a video harness (INFERRED, grounded in the citations above)
Mechanisms worth borrowing:
1. **The shot record schema** that the field converged on (characters present via `<Name>` tokens, action, background, camera type+movement, lighting, duration, dialogue, audio) — ViMax `ShotBriefDescription`, MAViS's 7 fields, Script-is-all-you-need JSON. Add `first_frame_ref`, `last_frame_ref`, `reference_ids[]`, `provider_hints`.
2. **A cast/asset bank keyed by id** with static vs. dynamic features (ViMax `CharacterInScene`), multi-view reference images, and — where the provider supports it — a provider-side handle (Kling element id, Sora character id, Veo/Luma generation id) so identity is reused without re-upload.
3. **The dependency DAG / camera tree** (ViMax) as the scheduler: keyframes first, priority to shots others depend on, then clips in parallel; the harness's "generate ahead" is exactly this DAG with a deadline per node.
4. **Keyframe-first, FLF2V-second** as the default continuity contract: it is the only pattern that lets the next reel start before the current one finishes rendering and that supports branching (one keyframe → N prompts).
5. **Best-of-2 with a VLM selector on images** (ViMax's ablation), and a **metric stack + closed-question MLLM gate on clips** (Part 4.5) — select, do not loop indefinitely; route structured negative-only feedback to the named upstream stage (agentic-video-editor's `feedback_target`, VideoWeaver's "feedback only negative").
6. **Typed state + deterministic contracts + bounded repair** (CineForge, GEST, OpenMontage stage manifests with budget/revision/wall-time caps, kinocut receipts): validate schemas, durations, provider constraints and continuity state *before* spending on a generation; "the LLM decides what should happen; a programmatic backend decides what is allowed to happen".
7. **Filesystem-as-checkpoint** (ViMax skips existing artifacts; OpenMontage checkpoint schema with cost snapshot): every stage output is a file with a hash; resume and branch are directory operations.
8. **Provider-neutral port** as narrow as ViMax's `generate_single_video(prompt, reference_image_paths, **kwargs)` plus the normalized lifecycle in 5.9 (queued/running/succeeded/failed/cancelled, push where available, copy-out on success, prior-job handles where the provider has them).
9. **Transition-bridge prompting** (OpenStoryline's masked-morph recipe; Luma interpolate; H3 `end_image_url`) for joins between non-adjacent shots.
10. **Coarse-to-fine judge sampling** (VideoWeaver: 2 s grid, then 0.5 s re-sample of suspicious intervals; VideoAgent-understanding's ~8 frames) to keep judge cost flat.

Looks good in papers, does not survive production:
- LLM-synthesized pipelines/workflow graphs at runtime (ComfyBench 15%): ship fixed pipelines, let the LLM pick and parameterize.
- LLM debate for visual decisions (FilmAgent's 44% on cinematography): debate improves text, not shots.
- Text-only review as the consistency mechanism (DreamFactory's C_{t-1}): faces drift; pixels must be checked with face/DINO metrics.
- MLLMs as artifact detectors (Artifact-Bench <10% fine-grained, 47.5% best overall): use them for semantics only.
- Per-subject LoRA at feed scale: fine per series, impossible per viewer per minute.
- Exhaustive best-of-N (Anim-Director N=10; AniMaker 6 per accepted clip): cost multiplies; use N=2 and fix the prompt/refs instead.
- Session-native streaming as the default path: per-second billing with a session minimum and no cuts; use it as a *special* lane (continuous-world reels), not the general one.
- Sora 2 as a dependency: removed 2026-09-24.

### C. The latency reality (INFERRED from the verified numbers in Part 3)
- Today's queued models deliver a 5–15 s 9:16 clip in roughly **20 s to 6 min** (Veo's published range is 11 s–6 min; H3 Max on fal is the outlier at ~3 s for 5 s). There is **no partial delivery** from any queued model; the only sub-completion signals are queue position / progress %.
- A feed that must never stall therefore needs, per viewer, **prefetch depth D ≥ ceil(T_gen / T_watch)** reels already rendered, where T_watch is the expected dwell (5–15 s). With Veo-Fast-class T_gen≈60 s that is D≈4–12; with H3-Max-class T_gen≈5–10 s it is D≈1–2. Every unit of D is money spent on reels that may never be watched, so D is a cost knob, not a free parameter: at $0.10–0.15/s (Veo Fast on fal, Wan 2.6, Kling std) a 10 s reel is $1.00–1.50; at H3 Max standard $0.08/s it is $0.80; at H3 Max promo $0.20.
- **Cheap-vs-expensive lanes** are mandatory: (a) a *fast lane* (H3 Max / Wan Flash / LTX-2.5 Fast / self-hosted causal model at 480p) that can produce a playable continuation in ≤10 s and covers "the viewer scrolled faster than expected"; (b) a *quality lane* (Veo 3.1 / Kling v3 Pro / Seedance 2.0) filled speculatively for the most likely branches; (c) a *repair lane* that regenerates one shot from a keyframe pair. Cache keys should include (keyframe hash, prompt hash, refs hash, model, seed) so a repeated branch is free.
- **Parallelism** is the main lever because per-clip latency is not controllable: keyframes for the next K shots are cheap images (seconds), and with FLF2V every clip between adjacent keyframes can be in flight simultaneously — ViMax's camera-tree priority order is the scheduling rule. Provider concurrency limits and fal's per-endpoint queue priority (`low`/`normal`) should be treated as capacity, and `THROTTLED`/`IN_QUEUE` as a signal to fail over to another provider or lane.
- **Chunked delivery** only exists in the Director-style session (chunks of 5–15 s over WebRTC, `memory` of prior prompts, `replan`) and in self-hosted causal models (TTFF ≈ 1 s, ≥ real-time at 480p on one H100). A session gives "continue forever, steer now" but not cuts, branching, or per-clip repair; it costs per second with a $1.20 minimum, so it should be opened only when a viewer is actually in a continuous-world reel, and closed on scroll-away (`stop`).
- **Cancellation** is real on fal (guaranteed only while queued) and Runway, absent on MiniMax direct, Veo and Luma; therefore speculative work on those providers is sunk cost the moment it starts. Prefer providers with cancel for speculation; prefer cheap lanes for deep speculation.
- **Time-to-first-frame is dominated by the model, but the second-order costs are ours**: upload of conditioning images (host them once, pass URLs), output copy-out (every URL expires in ~1 h to "time-limited"), judge latency (2–8 s for an MLLM call; ~2–3 s for the deterministic stack in parallel), and the LLM planning call itself. A gate that adds 5 s to a 60 s clip is fine; a gate that adds 5 s to a 3 s H3 Max clip doubles TTFF — the fast lane needs the deterministic gate only.
- Net: **ahead-of-the-viewer generation is achievable today only by (1) prefetching several reels per viewer, (2) making keyframes first so clips render in parallel, (3) keeping a ≤10 s fast lane for misses, (4) reusing keyframes/refs aggressively so branches are cheap, and (5) accepting a quality gap between lanes**. What is not achievable today: a single queued call that starts playing before it finishes.

### D. Open questions (for the design pass; not answered here)
1. Measured, not published, latencies: fal H3 Max Director time-to-first-chunk; Kling v3 / Seedance 2.0 / Wan 2.6 p50/p95 on fal at 9:16 10 s; Veo 3.1 Fast at peak. Needs an instrumented probe run.
2. Does H3 Max Director's `image_url` at `configure` let a session be *forked* from a stored frame with the same `memory` prompts replayed, i.e., is a branch reproducible? And what does `session_limit` correspond to in seconds?
3. Whether any hosted "extend" (Luma generation-id, Veo video handle, Kling, Runway) conditions on more than the last frame — the docs do not say; a motion-continuity probe (moving subject across the join, flow discontinuity metric) would settle it.
4. How well 4–9 reference images actually hold identity for *two* characters across ten 9:16 shots on H3 / Kling v3 Elements / Veo 3.1 — the papers measure one subject.
5. What the practical false-negative rate of a Flash-class judge is for *brief* errors (wrong prop, missing action) at 1 fps vs 4 fps sampling on 9:16 content; Artifact-Bench measured artifacts, not brief adherence.
6. Whether ViMax's "best-of-2 is enough" holds for video candidates (they measured images) and under which provider it is cheaper than one better-conditioned call.
7. Whether an open causal model (Self Forcing / CausVid / MAGI-1 4.5B) at 480p 9:16 is *watchable* as a fast-lane filler next to Veo-class content, or whether the quality gap breaks the feed.
8. LTX-2.5 "retake" semantics: is it a masked temporal regeneration with multi-frame conditioning (VACE-like) or a full re-render? This would be the first hosted "replace this section" primitive if the former.
9. Google's "Gemini Omni Flash" video generation (recommended by Google's own docs over Veo, ~$0.10/s): conditioning and limits are now in Add.1 (3–10 s, ≤40 s by multi-turn, up to 6 refs, FLF, append-only extension, conversational edit via `previous_interaction_id`); **latency remains unmeasured**.
10. Seeds: how stable is same-seed regeneration across a provider's silent model updates — needed for cache validity and reproducible repairs.


---

## ADDENDA — late reads (2026-09-09, after the closing sections were written; they refine but do not overturn the conclusions)

### Add.1 Google "Gemini Omni Flash" video generation (ai.google.dev/gemini-api/docs/omni, VERIFIED) — resolves open question D.9
- Model id `gemini-omni-1.1-flash` (GA; search summary says the `gemini-omni-flash-preview` endpoint "will be deprecated on September 30, 2026"). Uses the **Interactions API** (`client.interactions.create()`), not `generateContent`.
- Output: "360p output resolution", "720p output resolution (default)", "1080p output (upscaled)", "4K output (upscaled)"; aspect "9:16" and "16:9"; search summary: 3–10 s per generation at 24 fps.
- Inputs: text; one image (I2V); two images (first + last frame); multiple reference images ("up to 6 shown in examples for subject reference"); uploaded video via Files API for editing/extension, "10 seconds or less in length when uploading".
- **Conversational editing**: "Iteratively refine and edit your videos through natural language conversation...while preserving the parts of the video you want to keep", chained by `previous_interaction_id`. **Extension**: "3–10 second continuation"; "Extension is limited to appending to the end of the video. You cannot prepend content or extend the middle of a clip."; maximum total length appears to be 40 s via multi-turn. Not available for editing/extension in the EEA, Switzerland and the UK.
- Latency: "Video generation times vary based on duration, resolution, and current API load" (no numbers). Price (pricing page, 2.6c): "$17.50 (video)" per 1M output tokens, "approximately $0.10 per second" of 720p.
- INFERRED: this is the first hosted model whose primary interface is *a conversation with a prior generation as state* rather than a job with parameters; `previous_interaction_id` is a server-side handle for continuation and edit (like Luma's generation id, but for edits too). "Preserving the parts you want to keep" is a claim, not a copied-pixels guarantee. Six reference images beats Veo's three. It is a strong candidate for the "repair" and "short continuation" lanes if its latency measures well — which nobody has published.

### Add.2 Kling O3 on fal (fal.ai/models/fal-ai/kling-video/o3/standard/image-to-video, VERIFIED) — the one page-printed queued latency found
- O3 Standard "the more affordable sibling to O3 Pro, sharing the same model generation"; "$0.084" per second audio off, "$0.112" audio on; 3–15 s; `image_url`, `end_image_url`, multi-prompt/multi-shot, audio in Chinese/English. **"For a 5-second generation, O3 Standard completed the job in ~94 seconds, roughly 3x faster than Pro (~318 seconds)."** That is 19× real-time for Standard and 64× real-time for Pro on a 5 s clip — consistent with the hearsay band used in 3.5/3.7 and the reason the prefetch-depth arithmetic in C holds.

### Add.3 Seedance 2.0 on fal (fal.ai/models/bytedance/seedance-2.0/image-to-video, VERIFIED)
- "$0.3024 / sec" 720p standard (10 s ≈ $3.02), "$0.682/second" 1080p, fast "$0.2419 / sec" (720p max); token form "$0.014 / 1,000 tokens" (480p–1080p); duration "4 to 15 seconds" or "auto"; resolutions 480p/720p/1080p; aspect "auto (inferred from image), 21:9, 16:9, 4:3, 1:1, 3:4, 9:16"; params `prompt`, `image_url`, `end_image_url`, `generate_audio` (default true), `seed`, `end_user_id`. No reference-image/video params on this endpoint (VideoWeaver's Seedance skill in 6.6 documents the prompt grammar for references on ByteDance's own API).

### Add.4 LTX-2.5 Fast on fal (fal.ai/models/lightricks/ltx-2.5/image-to-video/fast, VERIFIED)
- "$0.09" 720p, "$0.13" 1080p, "$0.19" 1440p, "$0.30" 4K per second; 25 fps output; start image + optional end image + prompt. ($1 ≈ 11 s at 720p.)

### Add.5 Wan 2.6 reference-to-video on fal (fal.ai/models/wan/v2.6/reference-to-video/api, VERIFIED)
- References are **videos**: `video_urls` "1-3 videos", each "2-30 seconds", "FPS must be at least 16 FPS", ≤30 MB, addressed in the prompt as `@Video1..@Video3`; `duration` 5 | 10; `resolution` 720p | 1080p; `aspect_ratio` incl. 9:16; `multi_shots` boolean (default true); `enable_prompt_expansion`; `seed`; output `video`, `seed`, `actual_prompt`. "Cannot be used with audio_url". Price not on the page.
- INFERRED: a `multi_shots` flag means the model will *insert cuts on its own* unless told not to — a harness that wants single-shot clips must set it false (the same lesson as VideoWeaver's "全程单镜头 / 一镜到底" keyword for Seedance).

### Add.6 Pika Swaps v2 on fal (fal.ai/models/fal-ai/pika/v2/pikaswaps/api, VERIFIED)
- Hosted video-to-video inpainting: `video_url`, `image_url` (replacement), `modify_region` ("Text describing the object/region to modify"), `prompt`, `negative_prompt`, `seed` → `video`. i.e., a **text-addressed region replace** with no mask upload; limits and price not on the page. Pika's other tools (Pikaffects, Pikadditions, Pikaframes = FLF2V) are UI-first; search summaries say several are not exposed over the API.

### Add.7 Runway Aleph (runway.com/research/introducing-runway-aleph, VERIFIED) and "Realtime Sessions"
- Aleph: "a state-of-the-art in-context video model" for "adding, removing, and transforming objects", "generating any angle of a scene", "modifying style and lighting". No input-length, output-length or preservation statements on the page. API price 28 credits/s, 56 minimum (5.4).
- Runway's "Realtime Sessions" (`POST /v1/realtime_sessions`) belong to the **Characters** (avatar) API — conversational avatars, max 5 minutes per session — not a streaming video-generation facility. Corrects any impression from 5.4.

### Add.8 Evaluation addenda
- VBench (arXiv:2311.17982, VERIFIED abs): dimensions include "subject identity inconsistency, motion smoothness, temporal flickering, and spatial relationship, etc"; ships "a dataset of human preference annotations to validate our benchmarks' alignment with human perception, for each evaluation dimension respectively"; fully open-sourced. (The full 16-dimension list in 4.1 remains INFERRED from memory.)
- VideoJudge (arXiv:2509.21451, VERIFIED abs): a 3B/7B MLLM judge for video-conditioned text; bootstrapped by a generator that targets ratings and an evaluator that filters mismatches; "VideoJudge-7B outperforms larger MLLM judge baselines such as Qwen2.5-VL (32B and 72B)"; "LLM judges (Qwen3) models perform worse than MLLM judges" and chain-of-thought gives no benefit. INFERRED: for a cheap self-hosted gate, a small *purpose-trained* judge beats a large general one; the same lesson as VideoScore.

### Add.9 Effect on the latency reality (C)
- With Kling O3's printed 94 s (Std) / 318 s (Pro) for 5 s, the queued-lane prefetch depth for Kling-class quality at a 10 s dwell is D ≈ 10–32 reels per viewer — clearly only affordable as a *shared* pool (many viewers drawing from the same speculative branches), not per-viewer. H3 Max (~3 s) and possibly Omni Flash (unmeasured) are the only hosted candidates for a per-viewer fast lane. This strengthens, not changes, C's conclusions: pool the expensive lane, personalize on the cheap lane, and make keyframes (images, seconds) the unit of personalization.

