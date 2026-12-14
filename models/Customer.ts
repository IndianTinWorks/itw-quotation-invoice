
import mongoose, { Schema, models, model } from "mongoose";

const CustomerSchema = new Schema(
  {
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    customerGSTIN: {
      type: String,
      default: "",
      trim: true,
      uppercase: true,
    },
    customerAddress: { type: String, default: "" },
    customerState: { type: String, default: "Gujarat" },
    contactPerson: { type: String, default: "" },
    contactNo: { type: String, default: "" },
    email: { type: String, default: "", lowercase: true, trim: true },
    siteAddress: { type: String, default: "" },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true },
);

CustomerSchema.index(
  { customerGSTIN: 1 },
  {
    unique: true,
    partialFilterExpression: { customerGSTIN: { $gt: "" } },
  },
);

export default models.ITWCustomer ||
  model("ITWCustomer", CustomerSchema);
