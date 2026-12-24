import { NextResponse } from "next/server";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const runtime = "nodejs";

const execFileAsync = promisify(execFile);

const BROWSER_CANDIDATES = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];

async function findBrowserExecutable(): Promise<string | null> {
  for (const candidate of BROWSER_CANDIDATES) {
    try {
      await fs.access(candidate);
      return candidate;
    } catch {
      // Try next candidate
    }
  }
  return null;
}

export async function POST(request: Request) {
  let tempDir: string | null = null;
  try {
    const body = await request.json().catch(() => null);
    const html = body?.html;
    const rawName =
      typeof body?.filename === "string" && body.filename.trim()
        ? body.filename.trim()
        : "HCM_Review_with_Contractors.pdf";
    const safeFilename = rawName.replace(/[^a-zA-Z0-9._-]/g, "_");

    if (typeof html !== "string" || html.length === 0 || html.length > 20_000_000) {
      return NextResponse.json(
        { success: false, error: "Invalid report HTML payload" },
        { status: 400 }
      );
    }

    const browserPath = await findBrowserExecutable();
    if (!browserPath) {
      return NextResponse.json(
        { success: false, error: "No headless Chromium/Edge browser found on server" },
        { status: 500 }
      );
    }

    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "hcm-pdf-"));
    const htmlPath = path.join(tempDir, "report.html");
    const pdfPath = path.join(tempDir, "report.pdf");

    await fs.writeFile(htmlPath, html, "utf8");

    await execFileAsync(
      browserPath,
      [
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--no-pdf-header-footer",
        "--allow-file-access-from-files",
        `--print-to-pdf=${pdfPath}`,
        pathToFileURL(htmlPath).href,
      ],
      { timeout: 60_000, windowsHide: true }
    );

    const pdfBytes = await fs.readFile(pdfPath);
    if (!pdfBytes || pdfBytes.length === 0) {
      throw new Error("Generated PDF was empty");
    }

    return new NextResponse(new Uint8Array(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${safeFilename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("HCM PDF export error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to generate PDF",
      },
      { status: 500 }
    );
  } finally {
    if (tempDir) {
      await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}
