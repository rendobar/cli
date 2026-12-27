/**
 * `rb edit` -- Edit one or more images from a text instruction, in the cloud.
 *
 * Same job-command shape as `rb generate` (submit → `waitForJob` → resolve
 * output, URL always printed, `--output` additionally downloads). The one
 * extra step is image resolution: each `--image` value becomes `inputs.images`
 * verbatim if it's already a URL, or gets uploaded first via the CLI's
 * existing `uploadLocalFiles` flow (the same one `rb ffmpeg`/`rb ffprobe` use
 * for local `-i` inputs) if it's a local path -- `isLocalPath` is the same
 * single source of truth for that check. `--mask` takes the same path and
 * becomes `inputs.mask`.
 */
import { defineCommand } from "citty";
import pc from "picocolors";
import { isApiError } from "@rendobar/sdk";
import { getDashboardBaseUrl } from "../lib/auth.js";
import { openSession } from "../lib/session.js";
import { deliverFlagsOrExit, finishDeliveries } from "../lib/deliver.js";
import { buildGenParams, parseIntFlag } from "../lib/image-params.js";
import { isLocalPath, type ParsedInput } from "../lib/parse-ffmpeg-args.js";
import { uploadLocalFiles } from "../lib/upload.js";
import { outputFormatWarning, showImages } from "../lib/image-output.js";
import { StepRenderer, waitForJob, fmtBytes, type MachineContext } from "../lib/progress.js";

// Schema-level cap (`inputs.images(1, MAX_REF_IMAGES)` in the API's shared job
// registry) -- true for every model. Some models cap lower (e.g. 3); that's
// left for the API to reject with a clear error rather than duplicated here.
const MAX_IMAGES = 4;

// ── Flags ──────────────────────────────────────────────────────

export interface EditFlags {
  prompt: string | null;
  images: string[];
  mask: string | null;
  model: string | null;
  seed: number | null;
  count: number | null;
  format: string | null;
  aspectRatio: string | null;
  output: string | null;
  json: boolean;
  quiet: boolean;
  noWait: boolean;
  urlOnly: boolean;
}

/** Everything after the `edit` subcommand name in argv. */
export function extractEditArgs(argv: string[]): string[] {
  const idx = argv.indexOf("edit");
  if (idx === -1) return [];
  return argv.slice(idx + 1);
}

export function parseEditFlags(args: string[]): EditFlags {
  const flags: EditFlags = {
    prompt: null, images: [], mask: null, model: null, seed: null,
    count: null, format: null, aspectRatio: null, output: null,
    json: false, quiet: false, noWait: false, urlOnly: false,
  };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === "--prompt" && i + 1 < args.length) flags.prompt = args[++i]!;
    else if (arg === "--image" && i + 1 < args.length) flags.images.push(args[++i]!);
    else if (arg === "--mask" && i + 1 < args.length) flags.mask = args[++i]!;
    else if (arg === "--model" && i + 1 < args.length) flags.model = args[++i]!;
    else if (arg === "--seed" && i + 1 < args.length) flags.seed = parseIntFlag(args[++i]);
    else if (arg === "--count" && i + 1 < args.length) flags.count = parseIntFlag(args[++i]);
    else if (arg === "--format" && i + 1 < args.length) flags.format = args[++i]!;
    else if (arg === "--aspect-ratio" && i + 1 < args.length) flags.aspectRatio = args[++i]!;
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
${pc.bold("Usage:")} rb edit --prompt <text> --image <url|path> [--image <url|path> ...] [flags]

${pc.bold("Examples:")}
  rb edit --prompt "make the sky purple" --image https://cdn.rendobar.com/uploads/a.png
  rb edit --prompt "combine these into one scene" --image ./a.png --image ./b.png
  rb edit --prompt "remove the logo" --image ./photo.jpg --output edited.webp
  rb edit --prompt "a green velvet armchair" --image ./room.jpg --mask ./sofa-mask.png --count 3

${pc.bold("Flags:")}
  --prompt <text>      Edit instruction (required)
  --image <url|path>   Image to edit -- repeatable, 1-${MAX_IMAGES} (required); local paths are uploaded first
  --mask <url|path>    Change only the white area of the first image (black stays, grey blends); local paths are uploaded first
  --model <id|tier>    Model id or tier alias (default: economy; economy, standard, premium)
  --aspect-ratio <r>   Output shape: 1:1, 16:9, 9:16, 4:3, 3:4, 3:2, 2:3, 21:9 (not with --mask)
  --count <n>          Variations to make in one run, 1-10 (seeds seed, seed+1, ...)
  --format <f>         webp (default), png or jpeg
  --seed <n>           Seed for reproducible output
  --output <path>      Also download the image to this path (a set saves name-1.ext, name-2.ext, ...)
  --json               Output full JSON result to stdout
  --quiet              No output, exit code only
  --no-wait            Submit and exit immediately (prints job ID)
  --url-only           Print the result URL only, download nothing
  --deliver <uri>      Also write the output to connected storage, e.g. storage://prod-media/exports (repeatable)

${pc.dim("Always prints each edited image's URL; add --output to also save them locally.")}
${pc.dim("Full model list: see `GET /models?job=image.edit` -- not hardcoded here, it drifts.")}
`);
}

// ── Command ────────────────────────────────────────────────────

export default defineCommand({
  meta: { name: "edit", description: "Edit one or more images from a text instruction" },
  async run() {
    const args = extractEditArgs(process.argv);
    const flags = parseEditFlags(args);

    if (args.length === 0) { showHelp(); process.exit(0); }
    if (!flags.prompt) {
      process.stderr.write(pc.red("  ✗ --prompt is required.\n"));
      process.exit(2);
    }
    const prompt = flags.prompt; // narrowed non-null by the check above
    if (flags.images.length === 0) {
      process.stderr.write(pc.red("  ✗ At least one --image is required.\n"));
      process.exit(2);
    }
    if (flags.images.length > MAX_IMAGES) {
      process.stderr.write(pc.red(`  ✗ Too many --image flags (${flags.images.length}). Max ${MAX_IMAGES}.\n`));
      process.exit(2);
    }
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
      // ── 1. Upload (local images and mask only) ───────────
      // The mask rides at the end of the upload list and is split off after.
      const values = flags.mask ? [...flags.images, flags.mask] : flags.images;
      const parsedValues: ParsedInput[] = values.map((value, index) => ({ index, value, isLocal: isLocalPath(value) }));
      const localCount = parsedValues.filter((p) => p.isLocal).length;

      let resolved = values;
      if (localCount > 0) {
        resolved = await steps.step("Uploading", async (update) => {
          const filePrefix = (index: number, count: number) => (count > 1 ? `${index + 1}/${count} ` : "");
          return uploadLocalFiles(values, parsedValues, client, {
            onFileStart: (filename, size, index, count) => update(`${filePrefix(index, count)}${filename} · ${fmtBytes(size)}`),
            onFileProgress: (filename, loaded, size, index, count) => update(`${filePrefix(index, count)}${filename} · ${fmtBytes(loaded)} / ${fmtBytes(size)}`),
          });
        });
      }

      const images = resolved.slice(0, flags.images.length);
      const mask = flags.mask ? resolved[flags.images.length] : undefined;

      // ── 2. Submit ────────────────────────────────────────
      const params = buildGenParams({
        prompt,
        model: flags.model,
        seed: flags.seed,
        count: flags.count,
        format: flags.format,
        aspectRatio: flags.aspectRatio,
      });

      const job = await steps.step("Submitting", async () => {
        return client.jobs.create(
          { type: "image.edit", params, inputs: mask ? { images, mask } : { images }, ...(destinations.length > 0 ? { destinations } : {}) },
          { signal: controller.signal },
        );
      });

      jobId = job.id;

      if (flags.noWait) {
        if (flags.json) console.log(JSON.stringify({ id: job.id, status: job.status }));
        else if (!flags.quiet) console.log(job.id);
        process.exit(0);
      }

      // ── 3. Wait for cloud execution ──────────────────────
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
        if (!machine) steps.done("Edited", result.dispatchMs + result.queueMs + result.execMs);
        else steps.done("Edited", result.execMs, machineStr);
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

      // ── 4. Resolve output ─────────────────────────────────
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
