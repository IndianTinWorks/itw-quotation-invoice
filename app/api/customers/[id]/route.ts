
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/requireAdmin";
import Customer from "@/models/Customer";

type Context = { params: Promise<{ id: string }> };

export async function GET(_: NextRequest, { params }: Context) {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid customer ID" }, { status: 400 });
    }

    const customer = await Customer.findById(id);
    if (!customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    return NextResponse.json(customer);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Could not load customer" },
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest, { params }: Context) {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid customer ID" }, { status: 400 });
    }

    const data = await req.json();
    const customerName = String(data.customerName || "").trim();
    const customerGSTIN = String(data.customerGSTIN || "")
      .trim()
      .toUpperCase();

    if (!customerName) {
      return NextResponse.json(
        { error: "Customer name is required." },
        { status: 400 },
      );
    }

    if (customerGSTIN) {
      const existing = await Customer.findOne({
        customerGSTIN,
        _id: { $ne: id },
      });

      if (existing) {
        return NextResponse.json(
          { error: "Another customer already uses this GSTIN." },
          { status: 409 },
        );
      }
    }

    const customer = await Customer.findByIdAndUpdate(
      id,
      {
        customerName,
        customerGSTIN,
        customerAddress: data.customerAddress || "",
        customerState: data.customerState || "Gujarat",
        contactPerson: data.contactPerson || "",
        contactNo: data.contactNo || "",
        email: data.email || "",
        siteAddress: data.siteAddress || "",
      },
      { new: true, runValidators: true },
    );

    if (!customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    return NextResponse.json(customer);
  } catch (error: any) {
    const duplicate = error.code === 11000;
    return NextResponse.json(
      {
        error: duplicate
          ? "Another customer already uses this GSTIN."
          : error.message || "Could not update customer",
      },
      { status: duplicate ? 409 : 400 },
    );
  }
}

export async function DELETE(_: NextRequest, { params }: Context) {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid customer ID" }, { status: 400 });
    }

    const customer = await Customer.findByIdAndUpdate(
      id,
      { isArchived: true },
      { new: true },
    );

    if (!customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, customer });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Could not archive customer" },
      { status: 500 },
    );
  }
}
