
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/requireAdmin";
import Document from "@/models/Document";

// GET: List saved quotations and invoices
export async function GET(req: NextRequest) {
  // Require administrator login
  if (!(await requireAdmin())) {
    return NextResponse.json(
      { error: "Unauthorized. Please log in." },
      { status: 401 }
    );
  }

  try {
    await connectDB();

    const type = req.nextUrl.searchParams.get("type");
    const q = type ? { type } : {};

    const docs = await Document.find(q)
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return NextResponse.json(docs);
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message },
      { status: 500 }
    );
  }
}

// POST: Create a quotation or invoice
export async function POST(req: NextRequest) {
  // Require administrator login
  if (!(await requireAdmin())) {
    return NextResponse.json(
      { error: "Unauthorized. Please log in." },
      { status: 401 }
    );
  }

  try {
    await connectDB();

    const data = await req.json();

    if (
      !data.customerName ||
      !data.number ||
      !data.items?.length
    ) {
      return NextResponse.json(
        {
          error:
            "Customer, document number and at least one line item are required.",
        },
        { status: 400 }
      );
    }

    const doc = await Document.create(data);

    return NextResponse.json(doc, { status: 201 });
  } catch (e: any) {
    return NextResponse.json(
      {
        error:
          e.code === 11000
            ? "Document number already exists."
            : e.message,
      },
      { status: 400 }
    );
  }
}
