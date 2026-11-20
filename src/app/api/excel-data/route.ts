import { NextResponse } from "next/server";
import excelData from "@/data/excel-data.json";

export async function GET() {
  try {
    return NextResponse.json({ success: true, data: excelData });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Failed to load Excel data" },
      { status: 500 }
    );
  }
}
