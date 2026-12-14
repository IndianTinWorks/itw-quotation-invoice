import mongoose, { Schema, models, model } from "mongoose";
const ItemSchema = new Schema(
  {
    description: { type: String, required: true },
    hsn: { type: String, default: "" },
    qty: { type: Number, default: 1 },
    unit: { type: String, default: "Nos" },
    rate: { type: Number, default: 0 },
    amount: { type: Number, default: 0 },
  },
  { _id: false },
);
const DocumentSchema = new Schema(
  {
    type: { type: String, enum: ["quotation", "invoice"], required: true },
    number: { type: String, required: true },
    date: { type: String, required: true },
    validUntil: String,
    customerId: {
      type: Schema.Types.ObjectId,
      ref: "ITWCustomer",
      default: null,
    },
    customerName: { type: String, required: true },
    customerAddress: String,
    customerGSTIN: String,
    customerState: String,
    contactPerson: String,
    contactNo: String,
    siteAddress: String,
    signatureDataUrl: { type: String, default: "" },
    reference: String,
    items: [ItemSchema],
    packing: Number,
    discount: Number,
    taxMode: { type: String, enum: ["intra", "inter"], default: "intra" },
    gstRate: Number,
    subtotal: Number,
    taxable: Number,
    cgst: Number,
    sgst: Number,
    igst: Number,
    total: Number,
    amountWords: String,
    terms: [String],
    notes: String,
    status: { type: String, default: "draft" },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);
DocumentSchema.index({ number: 1, type: 1 }, { unique: true });
export default models.ITWDocument || model("ITWDocument", DocumentSchema);
