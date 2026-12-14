
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/requireAdmin";
import Customer from "@/models/Customer";

export async function GET(req: NextRequest) {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const search = req.nextUrl.searchParams.get("search")?.trim() || "";
    const includeArchived =
      req.nextUrl.searchParams.get("archived") === "true";

    const filter: any = includeArchived ? {} : { isArchived: false };

    if (search) {
      filter.$or = [
        { customerName: { $regex: search, $options: "i" } },
        { customerGSTIN: { $regex: search, $options: "i" } },
        { contactNo: { $regex: search, $options: "i" } },
      ];
    }

    const customers = await Customer.find(filter)
      .sort({ customerName: 1 })
      .limit(200)
      .lean();

    return NextResponse.json(customers);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Could not load customers" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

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
      const existing = await Customer.findOne({ customerGSTIN });
      if (existing) {
        return NextResponse.json(
          { error: "A customer with this GSTIN already exists." },
          { status: 409 },
        );
      }
    }

    const customer = await Customer.create({
      customerName,
      customerGSTIN,
      customerAddress: data.customerAddress || "",
      customerState: data.customerState || "Gujarat",
      contactPerson: data.contactPerson || "",
      contactNo: data.contactNo || "",
      email: data.email || "",
      siteAddress: data.siteAddress || "",
    });

    return NextResponse.json(customer, { status: 201 });
  } catch (error: any) {
    const duplicate = error.code === 11000;
    return NextResponse.json(
      {
        error: duplicate
          ? "A customer with this GSTIN already exists."
          : error.message || "Could not create customer",
      },
      { status: duplicate ? 409 : 400 },
    );
  }
}
