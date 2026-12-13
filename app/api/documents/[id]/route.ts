import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Document from "@/models/Document";
import { requireAdmin } from "@/lib/requireAdmin";
export async function GET(
  _: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
    if (!(await requireAdmin())) {
  return NextResponse.json(
    { error: "Unauthorized" },
    { status: 401 }
  );
}
  try {
    await connectDB();
    const { id } = await params;
    const d = await Document.findById(id);
    if (!d) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(d);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
    if (!(await requireAdmin())) {
  return NextResponse.json(
    { error: "Unauthorized" },
    { status: 401 }
  );
}
  try {
    await connectDB();
    const { id } = await params;
    const d = await Document.findByIdAndUpdate(id, await req.json(), {
      new: true,
      runValidators: true,
    });
    if (!d) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(d);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
export async function DELETE(
  _: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
    if (!(await requireAdmin())) {
  return NextResponse.json(
    { error: "Unauthorized" },
    { status: 401 }
  );
}
  try {
    await connectDB();
    const { id } = await params;
    await Document.findByIdAndDelete(id);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
