import { NextRequest, NextResponse } from "next/server";
import { GeminiService } from "@/lib/gemini-service";
import { extractTextFromPdfBuffer } from "@/lib/extract-pdf-text";
import mammoth from "mammoth";

export const runtime = "nodejs";

function isPdfFile(file: File): boolean {
  if (file.type === "application/pdf") return true;
  return file.name.toLowerCase().endsWith(".pdf");
}

function isWordFile(file: File): boolean {
  const t = file.type;
  if (
    t === "application/msword" ||
    t === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return true;
  }
  const n = file.name.toLowerCase();
  return n.endsWith(".doc") || n.endsWith(".docx");
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;
    const jobDescription = formData.get("jobDescription") as string | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (!isPdfFile(file) && !isWordFile(file)) {
      return NextResponse.json(
        { error: "Invalid file type. Please upload a PDF, DOC, or DOCX file." },
        { status: 400 }
      );
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      return NextResponse.json(
        {
          error: "File size too large. Please upload a file smaller than 10MB.",
        },
        { status: 400 }
      );
    }

    // Extract text locally based on file type
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    let extractedText = "";

    try {
      if (isPdfFile(file)) {
        extractedText = await extractTextFromPdfBuffer(buffer);
      } else {
        const result = await mammoth.extractRawText({ buffer: buffer });
        extractedText = result.value;
      }
    } catch (parseError) {
      console.error("Error parsing document locally:", parseError);
      return NextResponse.json(
        { error: "Failed to parse document text. Ensure the file is a valid, readable PDF or DOCX." },
        { status: 400 }
      );
    }

    if (!extractedText || extractedText.trim().length === 0) {
      return NextResponse.json(
        { error: "No text could be extracted from the document." },
        { status: 400 }
      );
    }

    // Process with Gemini AI
    const geminiService = new GeminiService();
    const result = await geminiService.processResumeWithGemini(
      extractedText,
      file.name,
      jobDescription || undefined
    );

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to process resume" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: result.data,
      message: "Resume processed successfully",
    });
  } catch (error) {
    console.error("Error processing resume:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
