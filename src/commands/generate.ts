/**
 * `rb generate` -- Generate an image from a text prompt, in the cloud.
 *
 * Job-command shape mirrors `rb ffmpeg`: submit, wait via `waitForJob`
 * (WebSocket machine-context + HTTP-poll fallback), then resolve the output.
 * Unlike `rb ffmpeg`, the result is never auto-downloaded -- the generated
 * image's URL is always printed (pipeable via stdout); `--output` additionally
 * saves it to disk. There's no ffmpeg-style argv passthrough here: every flag
 * is a well-defined, named option, so parsing is a plain argv scan rather than
 * `parseFfmpegArgs`'s input/output detection.
 */
import { defineCommand } from "citty";
import pc from "picocolors";
import { isApiError } from "@rendobar/sdk";
import { getDashboardBaseUrl } from "../lib/auth.js";
import { openSession } from "../lib/session.js";
import { deliverFlagsOrExit, finishDeliveries } from "../lib/deliver.js";
import { buildGenParams, parseIntFlag, parseFloatFlag } from "../lib/image-params.js";
import { outputFormatWarning, showImages } from "../lib/image-output.js";
import { StepRenderer, waitForJob, type MachineContext } from "../lib/progress.js";

// ── Flags ──────────────────────────────────────────────────────

export interface GenerateFlags {
  prompt: string | null;
  model: string | null;
  width: number | null;
  height: number | null;
  seed: number | null;
  count: number | null;
  format: string | null;
  aspectRatio: string | null;
  enhance: boolean;
  negative: string | null;
  guidance: number | null;
  steps: number | null;
  output: string | null;
  json: boolean;
  quiet: boolean;
  noWait: boolean;
  urlOnly: boolean;
}

/** Everything after the `generate` subcommand name in argv. */
export function extractGenerateArgs(argv: string[]): string[] {
  const idx = argv.indexOf("generate");
  if (idx === -1) return [];
  return argv.slice(idx + 1);
}

export function parseGenerateFlags(args: string[]): GenerateFlags {
  const flags: GenerateFlags = {
    prompt: null, model: null, width: null, height: null, seed: null,
    count: null, format: null, aspectRatio: null, enhance: false, negative: null, guidance: null, steps: null, output: null,
    json: false, quiet: false, noWait: false, urlOnly: false,
  };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === "--prompt" && i + 1 < args.length) flags.prompt = args[++i]!;
    else if (arg === "--model" && i + 1 < args.length) flags.model = args[++i]!;
    else if (arg === "--width" && i + 1 < args.length) flags.width = parseIntFlag(args[++i]);
    else if (arg === "--height" && i + 1 < args.length) flags.height = parseIntFlag(args[++i]);
    else if (arg === "--seed" && i + 1 < args.length) flags.seed = parseIntFlag(args[++i]);
    else if (arg === "--count" && i + 1 < args.length) flags.count = parseIntFlag(args[++i]);
    else if (arg === "--format" && i + 1 < args.length) flags.format = args[++i]!;
    else if (arg === "--aspect-ratio" && i + 1 < args.length) flags.aspectRatio = args[++i]!;
    else if (arg === "--enhance") flags.enhance = true;
    else if (arg === "--negative" && i + 1 < args.length) flags.negative = args[++i]!;
    else if (arg === "--guidance" && i + 1 < args.length) flags.guidance = parseFloatFlag(args[++i]);
    else if (arg === "--steps" && i + 1 < args.length) flags.steps = parseIntFlag(args[++i]);
    else if (arg === "--output" && i + 1 < args.length) flags.output = args[++i]!;
    else if (arg === "--json") flags.json = true;
    else if (arg === "--quiet") flags.quiet = true;
    else if (arg === "--no-wait") flags.noWait = true;
    else if (arg === "--url-only") flags.urlOnly = true;
  }
  return flags;
}

// ── Help ───────────────────────────────────────────────────────

function showHelp(): void {
  process.stderr.write(`
${pc.bold("Usage:")} rb generate --prompt <text> [flags]

${pc.bold("Examples:")}
  rb generate --prompt "a red fox in a snowy forest"
  rb generate --prompt "cyberpunk city at night" --model premium --width 1024 --height 1024
  rb generate --prompt "logo mockup, flat vector style" --seed 42 --output logo.webp
  rb generate --prompt "a red bicycle on a beach" --count 4 --aspect-ratio 16:9 --format jpeg --output bike.jpeg

${pc.bold("Flags:")}
  --prompt <text>      Text prompt to generate from (required)
  --model <id|tier>    Model id or tier alias (default: economy; economy, standard, premium)
  --width <n>          Output width in pixels
  --height <n>         Output height in pixels
  --aspect-ratio <r>   Shape instead of width/height: 1:1, 16:9, 9:16, 4:3, 3:4, 3:2, 2:3, 21:9
  --count <n>          Images to make in one run, 1-10 (seeds seed, seed+1, ...)
  --format <f>         webp (default), png or jpeg
  --seed <n>           Seed for reproducible output
  --enhance            Let the model expand/enhance your prompt
  --negative <text>    Negative prompt -- what to avoid
  --guidance <n>       Guidance / CFG scale
  --steps <n>          Diffusion steps
  --output <path>      Also download the image to this path (a set saves name-1.ext, name-2.ext, ...)
  --json               Output full JSON result to stdout
  --quiet              No output, exit code only
  --no-wait            Submit and exit immediately (prints job ID)
  --url-only           Print the result URL only, download nothing
  --deliver <uri>      Also write the output to connected storage, e.g. storage://prod-media/exports (repeatable)

${pc.dim("Always prints each generated image's URL; add --output to also save them locally.")}
${pc.dim("Full model list: see `GET /models?job=image.generate` -- not hardcoded here, it drifts.")}
`);
}

// ── Command ────────────────────────────────────────────────────

export default defineCommand({
  meta: { name: "generate", description: "Generate an image from a text prompt" },
  async run() {
    const args = extractGenerateArgs(process.argv);
    const flags = parseGenerateFlags(args);

    if (args.length === 0) { showHelp(); process.exit(0); }
    if (!flags.prompt) {
      process.stderr.write(pc.red("  ✗ --prompt is required.\n"));
      process.exit(2);
    }
    const prompt = flags.prompt; // narrowed non-null by the check above
    const destinations = deliverFlagsOrExit(process.argv);
    const formatWarning = outputFormatWarning(flags.output, flags.format);
    if (formatWarning && !flags.quiet) process.stderr.write(pc.yellow(`  ! ${formatWarning}\n`));

    const { client, cred, baseUrl } = await openSession();
    const isTTY = Boolean(process.stderr.isTTY);
    const steps = new StepRenderer({ isTTY, quiet: flags.quiet });

    const controller = new AbortController();
    let jobId: string | undefined;

    process.on("SIGINT", async () => {
      controller.abort();
      if (jobId) {
        if (!flags.quiet) process.stderr.write(pc.yellow(`\n  Cancelling job ${jobId}...\n`));
        // Best-effort cancellation with 3s hard timeout
        try { await Promise.race([client.jobs.cancel(jobId), new Promise((r) => setTimeout(r, 3000))]); } catch { /* best-effort */ }
      }
      process.exit(130);
    });

    try {
      // ── 1. Submit ────────────────────────────────────────
      const params = buildGenParams({
        prompt,
        model: flags.model,
        width: flags.width,
        height: flags.height,
        seed: flags.seed,
        count: flags.count,
        format: flags.format,
        aspectRatio: flags.aspectRatio,
        enhance: flags.enhance,
        negative: flags.negative,
        guidance: flags.guidance,
        steps: flags.steps,
      });

      const job = await steps.step("Submitting", async () => {
        return client.jobs.create(
          { type: "image.generate", params, ...(destinations.length > 0 ? { destinations } : {}) },
          { signal: controller.signal },
        );
      });

      jobId = job.id;

      if (flags.noWait) {
        if (flags.json) console.log(JSON.stringify({ id: job.id, status: job.status }));
        else if (!flags.quiet) console.log(job.id);
        process.exit(0);
      }

      // ── 2. Wait for cloud execution ──────────────────────
      let machine: MachineContext | undefined;
      const queuedStart = Date.now();

      steps.startSpinnerRaw("Queued");

      const token = cred.type === "apikey" ? cred.apiKey : cred.accessToken;
      const result = await waitForJob({
        jobId: job.id,
        token,
        baseUrl,
        client,
        signal: controller.signal,
        onContext(ctx) {
          machine = ctx;
          const queuedElapsed = Date.now() - queuedStart;
          steps.stopSpinnerRaw();
          if (!flags.quiet) steps.done("Queued", queuedElapsed);
          const label = `${ctx.machine} · ${ctx.cpu} vCPU · ${ctx.memory} GB${ctx.region ? ` · ${ctx.region}` : ""}`;
          steps.startSpinnerRaw("Executing");
          steps.updateSpinnerSuffix(label);
        },
      });

      steps.stopSpinnerRaw();

      if (!flags.quiet) {
        const machineStr = machine
          ? ` ${pc.dim("·")} ${pc.dim(`${machine.machine} · ${machine.cpu} vCPU · ${machine.memory} GB`)}`
          : "";
        if (!machine) steps.done("Generated", result.dispatchMs + result.queueMs + result.execMs);
        else steps.done("Generated", result.execMs, machineStr);
      }

      // ── Handle failure ───────────────────────────────────
      if (result.status === "failed") {
        if (flags.json) console.log(JSON.stringify(result));
        else if (!flags.quiet) {
          const err = result.error;
          const headline = err ? `${err.code}: ${err.message}` : "Job failed";
          steps.info(pc.red(`✗ ${headline}`));
          if (err?.detail) {
            for (const line of err.detail.trimEnd().split("\n")) steps.info(pc.dim(line));
          }
        }
        process.exit(1);
      }
      if (result.status === "cancelled") process.exit(130);

      // The job is already complete, so Ctrl+C from here on has nothing to
      // cancel. Clearing jobId keeps the SIGINT handler from posting a
      // cancel for a job that already finished.
      jobId = undefined;
      const exitCode = await finishDeliveries(steps, client, job.id, result, {
        signal: controller.signal,
        quiet: flags.quiet,
        requested: destinations.length > 0,
      });

      if (flags.json) { console.log(JSON.stringify(result)); process.exit(exitCode); }

      // ── 3. Resolve output ─────────────────────────────────
      await showImages(result.output, {
        urlOnly: flags.urlOnly,
        quiet: flags.quiet,
        output: flags.output,
        isTTY,
        steps,
        signal: controller.signal,
        dashboardLine: `    ${pc.dim(`${getDashboardBaseUrl()}/jobs/${job.id}`)}\n`,
      });
      process.exit(exitCode);

    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") process.exit(130);
      if (isApiError(err)) {
        if (err.code === "INSUFFICIENT_CREDITS") {
          process.stderr.write(pc.red(`  ✗ Insufficient credits. ${err.message}\n`));
          process.stderr.write(`    Top up: ${pc.cyan(`${getDashboardBaseUrl()}/billing`)}\n`);
          process.exit(2);
        }
        if (flags.json) console.log(JSON.stringify({ error: { code: err.code, message: err.message } }));
        else if (!flags.quiet) process.stderr.write(pc.red(`  ✗ ${err.message}\n`));
        process.exit(1);
      }
      if (!flags.quiet) process.stderr.write(pc.red(`  ✗ ${err instanceof Error ? err.message : String(err)}\n`));
      process.exit(1);
    }
  },
});
