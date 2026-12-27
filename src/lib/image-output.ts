/**
 * Shared output handling for `rb generate` and `rb edit`: print every image URL
 * (pipeable on stdout) and, with `--output`, save each one locally.
 *
 * A single image arrives in `output.file`. A set (`--count` above 1) leaves
 * `output.file` null and lists every image, in order, in `output.files`.
 */
import * as path from "node:path";
import pc from "picocolors";
import { downloadUrlToFile, type StepRenderer } from "./progress.js";

export interface ImageFile {
  url: string;
  meta?: { width?: number | null; height?: number | null } | null;
}

export interface ImageOutput {
  file?: ImageFile | null;
  files?: ImageFile[] | null;
  /** `{ requested, produced }` when a set came back short. */
  data?: unknown;
}

export function outputImages(out: ImageOutput | null | undefined): ImageFile[] {
  if (!out) return [];
  if (out.file) return [out.file];
  return out.files ?? [];
}

/** "2 of 4 images finished" for a set that came back short, else null. */
export function shortSetNote(out: ImageOutput | null | undefined): string | null {
  const data = out?.data;
  if (typeof data !== "object" || data === null) return null;
  const { requested, produced } = data as { requested?: unknown; produced?: unknown };
  if (typeof requested !== "number" || typeof produced !== "number" || produced >= requested) return null;
  return `${produced} of ${requested} images finished; the rest stopped (see the job's logs).`;
}

/**
 * A warning when `--output`'s extension names another format than the job
 * writes (`--format`, webp by default), else null. The file would be saved
 * under a name that lies about its bytes.
 */
export function outputFormatWarning(output: string | null, format: string | null): string | null {
  if (!output) return null;
  const ext = path.extname(output).slice(1).toLowerCase();
  if (!ext) return null;
  const wanted = format ?? "webp";
  const named = ext === "jpg" ? "jpeg" : ext;
  if (named === wanted) return null;
  const fix = ["webp", "png", "jpeg"].includes(named) ? `Add --format ${named} or rename the file.` : "Rename the file.";
  return `--output ends in .${ext} but the image will be ${wanted}. ${fix}`;
}

/** `--output shot.webp` for a set of 3 becomes shot-1.webp, shot-2.webp, shot-3.webp. */
export function numberedPath(output: string, index: number, total: number): string {
  if (total === 1) return output;
  const ext = path.extname(output);
  return `${output.slice(0, output.length - ext.length)}-${index + 1}${ext}`;
}

export async function showImages(
  out: ImageOutput | null | undefined,
  opts: {
    urlOnly: boolean;
    quiet: boolean;
    output: string | null;
    isTTY: boolean;
    steps: StepRenderer;
    signal: AbortSignal;
    dashboardLine: string;
  },
): Promise<void> {
  const images = outputImages(out);
  const note = shortSetNote(out);
  if (note && !opts.quiet) process.stderr.write(`  ${pc.yellow("!")} ${note}\n`);
  if (opts.urlOnly) {
    for (const image of images) console.log(image.url);
    return;
  }
  if (images.length === 0) {
    // No file in output (unexpected) -- point at the dashboard.
    if (!opts.quiet && opts.isTTY) process.stderr.write(`\n${opts.dashboardLine}`);
    return;
  }

  // Always print the URLs -- pipeable, and the default way to get the result.
  if (!opts.quiet) for (const image of images) console.log(image.url);

  const output = opts.output;
  if (output) {
    const saved = await opts.steps.step("Saving", async (update) => {
      const paths: string[] = [];
      for (const [i, image] of images.entries()) {
        if (images.length > 1) update(`${i + 1}/${images.length}`);
        const outputPath = path.resolve(numberedPath(output, i, images.length));
        await downloadUrlToFile(image.url, outputPath, opts.signal);
        paths.push(outputPath);
      }
      return paths;
    });

    if (!opts.quiet && opts.isTTY) {
      process.stderr.write("\n");
      for (const [i, outputPath] of saved.entries()) {
        const meta = images[i]?.meta;
        const dims = meta?.width && meta?.height ? ` ${pc.dim(`${meta.width}×${meta.height}`)}` : "";
        process.stderr.write(`  ${pc.green("→")} ${pc.bold(path.relative(process.cwd(), outputPath) || outputPath)}${dims}\n`);
      }
    }
  }

  if (!opts.quiet && opts.isTTY) process.stderr.write(opts.dashboardLine);
}
